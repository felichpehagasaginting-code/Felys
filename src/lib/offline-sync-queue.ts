"use client";

/**
 * Antrean mutasi offline persisten (localStorage) dengan idempotencyKey.
 * Ketika perangkat offline atau jaringan putus saat mengirim mutasi keuangan,
 * item disimpan di sini lalu otomatis di-replay saat event `window.online` aktif.
 */

export interface OfflineMutationItem {
  id: string;
  idempotencyKey: string;
  endpoint: string;
  method: "POST" | "PATCH" | "DELETE";
  payload: Record<string, unknown>;
  context: string;
  createdAt: number;
  retryCount: number;
}

const STORAGE_KEY = "felys_offline_queue";
const MAX_RETRIES = 5;

type QueueListener = (count: number) => void;
const listeners = new Set<QueueListener>();

function emitCount(count: number) {
  for (const fn of listeners) {
    try {
      fn(count);
    } catch {
      // Abaikan error listener individual
    }
  }
}

export function loadOfflineQueue(): OfflineMutationItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineMutationItem[]) : [];
  } catch {
    return [];
  }
}

function saveOfflineQueue(items: OfflineMutationItem[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage penuh/diblokir
  }
  emitCount(items.length);
}

export function getOfflineQueueCount(): number {
  return loadOfflineQueue().length;
}

export function subscribeOfflineQueue(listener: QueueListener): () => void {
  listeners.add(listener);
  listener(getOfflineQueueCount());
  return () => {
    listeners.delete(listener);
  };
}

export function enqueueOfflineMutation(
  item: Omit<OfflineMutationItem, "id" | "createdAt" | "retryCount">
): OfflineMutationItem {
  const queue = loadOfflineQueue();
  const existingIdx = queue.findIndex((q) => q.idempotencyKey === item.idempotencyKey);
  const entry: OfflineMutationItem = {
    ...item,
    id: `oq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
    retryCount: 0,
  };

  if (existingIdx >= 0) {
    queue[existingIdx] = entry;
  } else {
    queue.push(entry);
  }
  saveOfflineQueue(queue);
  return entry;
}

export function clearOfflineQueue(): void {
  saveOfflineQueue([]);
}

let isFlushing = false;

/**
 * Mengirim ulang seluruh mutasi tertunda secara berurutan (FIFO).
 * Item yang sukses atau gagal permanen (4xx selain 401/429) dihapus dari antrean;
 * error jaringan/5xx/429 dipertahankan hingga batas MAX_RETRIES.
 */
export async function flushOfflineQueue(
  getAuthToken: () => Promise<string>
): Promise<{ synced: number; remaining: number }> {
  if (isFlushing) {
    return { synced: 0, remaining: getOfflineQueueCount() };
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { synced: 0, remaining: getOfflineQueueCount() };
  }

  const queue = loadOfflineQueue();
  if (queue.length === 0) {
    return { synced: 0, remaining: 0 };
  }

  isFlushing = true;
  let synced = 0;
  const remaining: OfflineMutationItem[] = [];

  try {
    const token = await getAuthToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      try {
        const res = await fetch(item.endpoint, {
          method: item.method,
          headers,
          body: JSON.stringify({
            ...item.payload,
            idempotencyKey: item.idempotencyKey,
          }),
        });

        if (res.ok) {
          synced++;
          continue;
        }

        // 401: sesi habis — berhenti flush dulu agar bisa dicoba ulang setelah login
        if (res.status === 401) {
          remaining.push(item, ...queue.slice(i + 1));
          break;
        }

        // 4xx lain (kecuali 429): payload tidak valid / tidak ada — jangan ulangi selamanya
        if (res.status >= 400 && res.status < 500 && res.status !== 429) {
          continue;
        }

        // 5xx / 429: simpan untuk dicoba ulang sampai MAX_RETRIES
        if (item.retryCount + 1 < MAX_RETRIES) {
          remaining.push({ ...item, retryCount: item.retryCount + 1 });
        }
      } catch {
        // Jaringan putus saat flush: pertahankan item ini dan sisanya
        remaining.push(item, ...queue.slice(i + 1));
        break;
      }
    }

    saveOfflineQueue(remaining);
    return { synced, remaining: remaining.length };
  } finally {
    isFlushing = false;
  }
}

export function isLikelyNetworkError(err: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("network request failed") ||
    msg.includes("load failed") ||
    msg.includes("network down")
  );
}
