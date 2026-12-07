import { randomInt } from "crypto";
import { adminDb } from "@/lib/firebase/admin";
import { parseStudentNLP } from "@/lib/nlp-parser";
import { parseBankMutation } from "@/lib/mutation-parser";
import { formatCurrencyIDR, formatDateRelative } from "@/lib/utils";
import { RateLimiterService } from "./rate-limiter.service";

/**
 * Telegram pairing & link state.
 *
 * Sebelumnya seluruh state disimpan di Map dalam memori proses. Di Vercel,
 * setiap cold start menghapus pairing user. Sekarang state dipersist ke
 * Firestore:
 *   - telegram_pairing_codes/{code}  -> { uid, expiresAt }  (TTL policy)
 *   - telegram_links/{chatId}        -> { uid }
 *   - users/{uid}.telegramChatId     -> chatId
 *
 * Fallback memori hanya untuk dev lokal / unit test tanpa Admin SDK.
 */

export const TELEGRAM_PAIRING_COLLECTION = "telegram_pairing_codes";
export const TELEGRAM_LINKS_COLLECTION = "telegram_links";
const PAIRING_TTL_MS = 10 * 60 * 1000;

interface PairingRecord {
  uid: string;
  expiresAt: number;
}

const memoryPairing = new Map<string, PairingRecord>();
const memoryChatToUid = new Map<string, string>();
const memoryUidToChat = new Map<string, string>();

type Backend = "firestore" | "memory";

function backend(): Backend {
  if (process.env.FELYS_TELEGRAM_BACKEND === "memory") return "memory";
  if (process.env.NODE_ENV === "test") return "memory";
  return adminDb ? "firestore" : "memory";
}

function generateSixDigitCode(): string {
  return randomInt(100000, 1000000).toString();
}

export class TelegramBotService {
  /**
   * Generates a 6-digit numeric pairing code valid for 10 minutes.
   */
  public static async generatePairingCode(uid: string): Promise<string> {
    const expiresAt = Date.now() + PAIRING_TTL_MS;

    if (backend() === "firestore" && adminDb) {
      // Hindari tabrakan kode (ruang 900k, tabrakan sangat jarang tapi murah dicek).
      for (let attempt = 0; attempt < 5; attempt++) {
        const code = generateSixDigitCode();
        const ref = adminDb.collection(TELEGRAM_PAIRING_COLLECTION).doc(code);
        const snap = await ref.get();
        if (!snap.exists) {
          await ref.set({
            uid,
            expiresAt: new Date(expiresAt),
            createdAt: new Date(),
          });
          return code;
        }
      }
      throw new Error("Gagal membuat kode pairing unik. Coba lagi.");
    }

    const code = generateSixDigitCode();
    memoryPairing.set(code, { uid, expiresAt });
    return code;
  }

  /**
   * Verifies pairing code from Telegram and associates chatId with user uid.
   */
  public static async verifyPairing(
    code: string,
    chatId: string
  ): Promise<{ success: boolean; uid?: string; message: string }> {
    const normalized = code.trim();

    // Anti brute-force: 6 digit code hanya 900k kemungkinan. Batasi percobaan
    // per chat agar webhook publik tidak bisa dijadikan oracle.
    const attemptLimit = await RateLimiterService.checkRateLimit(
      `telegram:${chatId}`,
      "telegram_pairing",
      { windowMs: PAIRING_TTL_MS, maxRequests: 10 }
    );
    if (!attemptLimit.allowed) {
      return {
        success: false,
        message: `Terlalu banyak percobaan pairing. Coba lagi dalam ${Math.ceil(
          attemptLimit.resetInSeconds / 60
        )} menit.`,
      };
    }

    if (backend() === "firestore" && adminDb) {
      const codeRef = adminDb.collection(TELEGRAM_PAIRING_COLLECTION).doc(normalized);
      const snap = await codeRef.get();

      if (!snap.exists) {
        return {
          success: false,
          message:
            "Kode pairing tidak ditemukan atau salah. Buka menu Pengaturan di web Felys untuk membuat kode baru.",
        };
      }

      const data = snap.data() as { uid?: string; expiresAt?: { toDate?: () => Date } | Date };
      const expiresAt =
        data.expiresAt instanceof Date
          ? data.expiresAt.getTime()
          : data.expiresAt?.toDate?.().getTime() ?? 0;

      if (!data.uid || Date.now() > expiresAt) {
        await codeRef.delete().catch(() => {});
        return {
          success: false,
          message:
            "Kode pairing sudah kedaluwarsa. Silakan buat kode baru di menu Pengaturan web Felys.",
        };
      }

      const uid = data.uid;
      const userRef = adminDb.collection("users").doc(uid);
      const userSnap = await userRef.get();
      const previousChatId = (userSnap.data()?.telegramChatId as string | undefined) || null;

      const batch = adminDb.batch();
      batch.set(adminDb.collection(TELEGRAM_LINKS_COLLECTION).doc(chatId), {
        uid,
        createdAt: new Date(),
      });
      batch.set(
        userRef,
        { telegramChatId: chatId, telegramPairedAt: new Date().toISOString() },
        { merge: true }
      );
      if (previousChatId && previousChatId !== chatId) {
        batch.delete(adminDb.collection(TELEGRAM_LINKS_COLLECTION).doc(previousChatId));
      }
      batch.delete(codeRef);
      await batch.commit();

      return {
        success: true,
        uid,
        message:
          "Akun Telegram berhasil terhubung dengan akun Felys kamu!\nSekarang kamu bisa langsung ketik atau kirim pesan pengeluaran atau tugas kuliah di sini.",
      };
    }

    const record = memoryPairing.get(normalized);

    if (!record) {
      return {
        success: false,
        message:
          "Kode pairing tidak ditemukan atau salah. Buka menu Pengaturan di web Felys untuk membuat kode baru.",
      };
    }

    if (Date.now() > record.expiresAt) {
      memoryPairing.delete(normalized);
      return {
        success: false,
        message:
          "Kode pairing sudah kedaluwarsa. Silakan buat kode baru di menu Pengaturan web Felys.",
      };
    }

    const previousChatId = memoryUidToChat.get(record.uid);
    if (previousChatId && previousChatId !== chatId) {
      memoryChatToUid.delete(previousChatId);
    }

    memoryChatToUid.set(chatId, record.uid);
    memoryUidToChat.set(record.uid, chatId);
    memoryPairing.delete(normalized);

    return {
      success: true,
      uid: record.uid,
      message:
        "Akun Telegram berhasil terhubung dengan akun Felys kamu!\nSekarang kamu bisa langsung ketik atau kirim pesan pengeluaran atau tugas kuliah di sini.",
    };
  }

  /**
   * Resolves user uid from chatId
   */
  public static async getUidByChatId(chatId: string): Promise<string | null> {
    if (backend() === "firestore" && adminDb) {
      const snap = await adminDb.collection(TELEGRAM_LINKS_COLLECTION).doc(chatId).get();
      return (snap.data()?.uid as string | undefined) || null;
    }
    return memoryChatToUid.get(chatId) || null;
  }

  /**
   * Resolves chatId from uid
   */
  public static async getChatIdByUid(uid: string): Promise<string | null> {
    if (backend() === "firestore" && adminDb) {
      const snap = await adminDb.collection("users").doc(uid).get();
      return (snap.data()?.telegramChatId as string | undefined) || null;
    }
    return memoryUidToChat.get(uid) || null;
  }

  /**
   * Checks if user is paired
   */
  public static async isUserPaired(uid: string): Promise<boolean> {
    return (await this.getChatIdByUid(uid)) !== null;
  }

  /**
   * Unpairs user
   */
  public static async unpairUser(uid: string): Promise<boolean> {
    const chatId = await this.getChatIdByUid(uid);
    if (!chatId) return false;

    if (backend() === "firestore" && adminDb) {
      const batch = adminDb.batch();
      batch.delete(adminDb.collection(TELEGRAM_LINKS_COLLECTION).doc(chatId));
      batch.set(
        adminDb.collection("users").doc(uid),
        { telegramChatId: null, telegramPairedAt: null },
        { merge: true }
      );
      await batch.commit();
      return true;
    }

    memoryChatToUid.delete(chatId);
    memoryUidToChat.delete(uid);
    return true;
  }

  /**
   * Unpairs by Telegram chat id (dipakai command /unlink).
   */
  public static async unpairByChatId(chatId: string): Promise<boolean> {
    const uid = await this.getUidByChatId(chatId);
    if (!uid) return false;
    return this.unpairUser(uid);
  }

  /**
   * Processes incoming text message from Telegram.
   */
  public static async processIncomingText(
    text: string,
    chatId: string
  ): Promise<{
    replyText: string;
    action?: "task_added" | "transaction_added" | "paired" | "unpaired" | "help";
    data?: any;
  }> {
    const trimmed = text.trim();

    // 1. Handle commands
    if (trimmed.startsWith("/start") || trimmed.startsWith("/link")) {
      const parts = trimmed.split(" ");
      if (parts.length > 1 && parts[1]) {
        const res = await this.verifyPairing(parts[1], chatId);
        return { replyText: res.message, action: res.success ? "paired" : undefined };
      }
      return {
        replyText: `Hai Mahasiswa!\nSelamat datang di Bot Asisten Felys.\n\nUntuk menghubungkan bot ini ke akun kamu, buka web Felys > Pengaturan > Bot Chat, lalu kirim perintah:\n/link KODE\n(Contoh: /link 123456)`,
        action: "help",
      };
    }

    if (trimmed === "/unlink" || trimmed === "/putus") {
      const removed = await this.unpairByChatId(chatId);
      return {
        replyText: removed
          ? "Koneksi akun Felys sudah diputuskan dari chat ini. Kamu bisa pairing ulang lewat Pengaturan."
          : "Chat ini belum terhubung ke akun Felys mana pun.",
        action: "unpaired",
      };
    }

    if (trimmed === "/help" || trimmed === "/bantuan") {
      return {
        replyText: `Panduan Pintas Bot Felys\n\n• Catat Pengeluaran: "Beli geprek 18rb pake gopay" atau "Makan siang 15000"\n• Catat Pemasukan: "Dikasih uang saku 200rb"\n• Catat Tugas: "Tugas kalkulus jumat jam 23:59" atau "Makalah AI lusa"\n• Paste SMS Bank: Cukup tempelkan SMS/notifikasi mutasi BCA/SeaBank kamu di sini!\n• Putuskan koneksi: /unlink`,
        action: "help",
      };
    }

    // 2. Check if it's an academic task or student natural expense first
    const isAcademicQuery = /tugas|makalah|\bpr\b|deadline|ujian|uts|uas|baca|resume|skripsi|presentasi/i.test(trimmed);
    const nlpResult = parseStudentNLP(trimmed);

    if (nlpResult && (isAcademicQuery || nlpResult.type === "task")) {
      if (nlpResult.type === "task" && nlpResult.taskData) {
        return {
          replyText: `Tugas Berhasil Dijadwalkan!\n\n• Judul: ${nlpResult.taskData.title}\n• Mata Kuliah: ${nlpResult.taskData.courseName || "Umum"}\n• Deadline: ${formatDateRelative(nlpResult.taskData.deadline)}\n• Prioritas: ${nlpResult.taskData.priority.toUpperCase()}\n\nStatus: Sudah masuk ke papan tugas Felys kamu.`,
          action: "task_added",
          data: nlpResult.taskData,
        };
      }
    }

    // 3. Try parsing bank/e-wallet mutation
    const hasBankKeyword = /bca|gopay|seabank|ovo|dana|shopee|transfer|berhasil|m-transfer|qris|rekening|saldo|atm/i.test(trimmed);
    if (hasBankKeyword) {
      const bankMutation = parseBankMutation(trimmed);
      if (bankMutation) {
        return {
          replyText: `Transaksi Mutasi Dicatat!\n\n• Rekening: ${bankMutation.provider.toUpperCase()}\n• Tipe: ${bankMutation.type === "income" ? "Pemasukan" : "Pengeluaran"}\n• Nominal: ${formatCurrencyIDR(bankMutation.amount)}\n• Keterangan: ${bankMutation.merchantOrNote}\n\nStatus: Transaksi berhasil dicatat.`,
          action: "transaction_added",
          data: bankMutation,
        };
      }
    }

    // 4. Try parsing natural language transaction
    if (nlpResult && nlpResult.type === "transaction" && nlpResult.transactionData) {
      return {
        replyText: `Pengeluaran Berhasil Dicatat!\n\n• Nominal: ${formatCurrencyIDR(nlpResult.transactionData.amount)}\n• Kategori: ${nlpResult.transactionData.categoryName || "Umum"}\n• Keterangan: ${nlpResult.transactionData.note}\n\nStatus: Saldo jatah harianmu telah disesuaikan di Felys.`,
        action: "transaction_added",
        data: nlpResult.transactionData,
      };
    }

    // 5. Default friendly prompt
    return {
      replyText: `Fio kurang memahami teks ini.\nCoba ketik seperti ini:\n• "Makan siang 15rb"\n• "Tugas algoritma selasa jam 12:00"\n\nAtau ketik /bantuan untuk melihat contoh.`,
      action: "help",
    };
  }

  /** Test-only: bersihkan state memori. */
  public static _resetMemoryStore() {
    memoryPairing.clear();
    memoryChatToUid.clear();
    memoryUidToChat.clear();
  }
}
