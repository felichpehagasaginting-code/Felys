/**
 * rate-limiter.service.ts — Felys Rate Limiting Engine (serverless-safe)
 *
 * Backend utama: Firestore fixed-window counter yang dibagi semua instance
 * serverless. Setiap request menulis satu dokumen kecil di
 * `system_rate_limits/{hash}` dengan `expiresAt` untuk TTL policy.
 *
 * Fallback in-memory dipakai hanya saat Admin SDK tidak tersedia (dev lokal
 * tanpa service account, atau unit test). Fallback ini TIDAK boleh diandalkan
 * di production karena tiap instance Vercel punya memori sendiri.
 *
 * Catatan operasional: aktifkan TTL policy Firestore pada
 * `system_rate_limits.expiresAt` agar dokumen lama terhapus otomatis.
 */

import { createHash } from "crypto";
import { adminDb } from "@/lib/firebase/admin";

interface RateLimitRecord {
  timestamps: number[];
}

interface RateLimitOptions {
  windowMs: number; // Durasi jendela waktu dalam milidetik (misal: 60000 = 1 menit)
  maxRequests: number; // Maksimal request yang diperbolehkan dalam jendela tersebut
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetInSeconds: number;
  totalLimit: number;
  /** Backend yang benar-benar dipakai — berguna untuk telemetri & test. */
  backend?: "firestore" | "memory";
}

export const RATE_LIMIT_COLLECTION = "system_rate_limits";

// In-memory fallback per identifier (UID atau IP)
const memoryStore = new Map<string, RateLimitRecord>();

// Bersihkan cache secara periodik agar tidak terjadi memory leak di Node.js long-running
let lastCleanup = Date.now();
function pruneStaleRecords(windowMs: number) {
  const now = Date.now();
  if (now - lastCleanup < 60000) return; // Bersihkan maksimal setiap 1 menit
  lastCleanup = now;

  for (const [key, record] of memoryStore.entries()) {
    const validTimestamps = record.timestamps.filter((ts) => now - ts < windowMs);
    if (validTimestamps.length === 0) {
      memoryStore.delete(key);
    } else {
      record.timestamps = validTimestamps;
    }
  }
}

function hashKey(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 40);
}

/** Backend memory dipakai untuk test & saat Admin SDK tidak tersedia. */
function shouldUseFirestoreBackend(): boolean {
  if (process.env.FELYS_RATE_LIMIT_BACKEND === "memory") return false;
  if (process.env.NODE_ENV === "test") return false;
  return adminDb !== null;
}

export class RateLimiterService {
  /**
   * Ekstrak identitas pemanggil (User ID jika login, atau Client IP sebagai fallback).
   */
  public static getClientIdentifier(req: Request, uid?: string | null): string {
    if (uid) return `user:${uid}`;

    // Ekstrak IP dari standard headers (Vercel / Cloudflare / Proxy)
    const forwardedFor = req.headers.get("x-forwarded-for");
    if (forwardedFor) {
      const clientIp = forwardedFor.split(",")[0].trim();
      if (clientIp) return `ip:${clientIp}`;
    }

    const realIp = req.headers.get("x-real-ip");
    if (realIp) return `ip:${realIp.trim()}`;

    const cfConnectingIp = req.headers.get("cf-connecting-ip");
    if (cfConnectingIp) return `ip:${cfConnectingIp.trim()}`;

    return "ip:anonymous";
  }

  /**
   * Cek limit dengan fixed window terdistribusi (Firestore) atau sliding window
   * in-memory sebagai fallback.
   */
  public static async checkRateLimit(
    identifier: string,
    actionKey: string,
    options: RateLimitOptions = { windowMs: 60_000, maxRequests: 10 }
  ): Promise<RateLimitResult> {
    if (shouldUseFirestoreBackend()) {
      try {
        return await this.checkFirestore(identifier, actionKey, options);
      } catch (err) {
        console.warn("RateLimiterService Firestore backend error, falling back to memory:", err);
      }
    }

    return this.checkMemory(identifier, actionKey, options);
  }

  /**
   * Fixed-window counter atomik. Dokumen ditentukan oleh hash(window) sehingga
   * tidak ada read-before-write race antar instance.
   */
  private static async checkFirestore(
    identifier: string,
    actionKey: string,
    options: RateLimitOptions
  ): Promise<RateLimitResult> {
    const db = adminDb;
    if (!db) throw new Error("Admin Firestore tidak tersedia.");

    const now = Date.now();
    const windowStart = Math.floor(now / options.windowMs) * options.windowMs;
    const windowEnd = windowStart + options.windowMs;
    const storageKey = `${actionKey}:${identifier}`;
    const docId = hashKey(`${storageKey}:${windowStart}`);
    const ref = db.collection(RATE_LIMIT_COLLECTION).doc(docId);

    const count = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const current = snap.exists ? Number(snap.get("count") || 0) : 0;

      if (current >= options.maxRequests) {
        return current;
      }

      tx.set(
        ref,
        {
          key: storageKey.slice(0, 300),
          count: current + 1,
          windowStart,
          // TTL policy menghapus dokumen ini otomatis setelah window lewat.
          expiresAt: new Date(windowEnd + 60_000),
          updatedAt: new Date(now),
        },
        { merge: true }
      );

      return current + 1;
    });

    const allowed = count <= options.maxRequests;
    const remaining = Math.max(0, options.maxRequests - count);
    const resetInSeconds = Math.max(1, Math.ceil((windowEnd - now) / 1000));

    return {
      allowed,
      remaining,
      resetInSeconds,
      totalLimit: options.maxRequests,
      backend: "firestore",
    };
  }

  private static checkMemory(
    identifier: string,
    actionKey: string,
    options: RateLimitOptions
  ): RateLimitResult {
    const now = Date.now();
    const storageKey = `${actionKey}:${identifier}`;

    pruneStaleRecords(options.windowMs);

    let record = memoryStore.get(storageKey);
    if (!record) {
      record = { timestamps: [] };
      memoryStore.set(storageKey, record);
    }

    // Filter hanya timestamp yang masih berada dalam window berjalan
    record.timestamps = record.timestamps.filter((ts) => now - ts < options.windowMs);

    const count = record.timestamps.length;

    if (count >= options.maxRequests) {
      const oldestTimestamp = record.timestamps[0] || now;
      const timeUntilExpiry = Math.max(1, Math.ceil((oldestTimestamp + options.windowMs - now) / 1000));

      return {
        allowed: false,
        remaining: 0,
        resetInSeconds: timeUntilExpiry,
        totalLimit: options.maxRequests,
        backend: "memory",
      };
    }

    record.timestamps.push(now);

    const remaining = Math.max(0, options.maxRequests - record.timestamps.length);
    const oldestTimestamp = record.timestamps[0] || now;
    const resetInSeconds = Math.max(1, Math.ceil((oldestTimestamp + options.windowMs - now) / 1000));

    return {
      allowed: true,
      remaining,
      resetInSeconds,
      totalLimit: options.maxRequests,
      backend: "memory",
    };
  }

  /**
   * Helper untuk mereset memori (berguna untuk testing)
   */
  public static _resetStore() {
    memoryStore.clear();
  }
}
