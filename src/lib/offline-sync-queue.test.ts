import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  enqueueOfflineMutation,
  loadOfflineQueue,
  clearOfflineQueue,
  flushOfflineQueue,
  getOfflineQueueCount,
} from "./offline-sync-queue";

const memoryStorage = new Map<string, string>();

beforeEach(() => {
  memoryStorage.clear();
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => memoryStorage.get(k) ?? null,
    setItem: (k: string, v: string) => memoryStorage.set(k, v),
    removeItem: (k: string) => memoryStorage.delete(k),
  });
  clearOfflineQueue();
});

describe("offline-sync-queue", () => {
  it("enqueues and deduplicates by idempotencyKey", () => {
    enqueueOfflineMutation({
      idempotencyKey: "adj_acc1_1",
      endpoint: "/api/finance/accounts/adjust",
      method: "POST",
      payload: { accountId: "acc1", newBalance: 100000 },
      context: "adjustAccountBalance",
    });
    enqueueOfflineMutation({
      idempotencyKey: "adj_acc1_1",
      endpoint: "/api/finance/accounts/adjust",
      method: "POST",
      payload: { accountId: "acc1", newBalance: 15558000 },
      context: "adjustAccountBalance",
    });

    const queue = loadOfflineQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].payload.newBalance).toBe(15558000);
  });

  it("flushes queued mutations in FIFO order when online", async () => {
    enqueueOfflineMutation({
      idempotencyKey: "k1",
      endpoint: "/api/finance/accounts/adjust",
      method: "POST",
      payload: { accountId: "acc1", newBalance: 15558000 },
      context: "adjustAccountBalance",
    });

    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal("fetch", fetchMock);

    const res = await flushOfflineQueue(async () => "fake-token");
    expect(res).toEqual({ synced: 1, remaining: 0 });
    expect(getOfflineQueueCount()).toBe(0);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/finance/accounts/adjust",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ Authorization: "Bearer fake-token" }),
      })
    );
  });

  it("retains queued mutations when network fails during flush", async () => {
    enqueueOfflineMutation({
      idempotencyKey: "k2",
      endpoint: "/api/finance/accounts/adjust",
      method: "POST",
      payload: { accountId: "acc1", newBalance: 15558000 },
      context: "adjustAccountBalance",
    });

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Failed to fetch")));
    const res = await flushOfflineQueue(async () => "fake-token");
    expect(res).toEqual({ synced: 0, remaining: 1 });
    expect(getOfflineQueueCount()).toBe(1);
  });
});
