import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { useDataStore } from "./use-data-store";
import { useAuthStore } from "./use-auth-store";
import { Transaction } from "@/types/finance";

function makeTransaction(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: "trx_1",
    type: "expense",
    amount: 25000,
    categoryId: "cat_makan",
    categoryName: "Makan",
    note: "Geprek",
    date: new Date("2026-09-01T10:00:00.000Z").toISOString(),
    createdAt: new Date("2026-09-01T10:00:00.000Z").toISOString(),
    ...overrides,
  } as Transaction;
}

function installBrowserStubs() {
  const storage: Record<string, string> = {};
  (globalThis as any).window = {};
  (globalThis as any).localStorage = {
    getItem: (key: string) => storage[key] ?? null,
    setItem: (key: string, val: string) => {
      storage[key] = val;
    },
    removeItem: (key: string) => {
      delete storage[key];
    },
  };
  return storage;
}

describe("useDataStore — money write integrity", () => {
  let storage: Record<string, string>;

  beforeEach(() => {
    storage = installBrowserStubs();
    useAuthStore.setState({ user: null });
    useDataStore.setState({
      transactions: [],
      accounts: [],
      syncError: null,
      insights: [],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete (globalThis as any).window;
    delete (globalThis as any).localStorage;
    useAuthStore.setState({ user: null });
  });

  it("guest mode: records transaction locally without calling the server", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    await useDataStore.getState().addTransaction({
      type: "expense",
      amount: 18000,
      categoryId: "cat_makan",
      categoryName: "Makan",
      date: new Date().toISOString(),
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    const txs = useDataStore.getState().transactions;
    expect(txs).toHaveLength(1);
    expect(txs[0].amount).toBe(18000);
    expect(JSON.parse(storage.felys_transactions)).toHaveLength(1);
  });

  it("logged-in: posts to the atomic API and reconciles the server id", async () => {
    useAuthStore.setState({ user: { uid: "u1" } as any });

    const serverTx = makeTransaction({ id: "srv_1", amount: 20000 });
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: serverTx }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    await useDataStore.getState().addTransaction({
      type: "expense",
      amount: 20000,
      categoryId: "cat_makan",
      categoryName: "Makan",
      date: new Date().toISOString(),
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(String(fetchSpy.mock.calls[0][0])).toBe("/api/finance/transactions");
    const txs = useDataStore.getState().transactions;
    expect(txs).toHaveLength(1);
    expect(txs[0].id).toBe("srv_1");
    expect(useDataStore.getState().syncError).toBeNull();
  });

  it("logged-in: keeps optimistic data but surfaces syncError when the API fails", async () => {
    useAuthStore.setState({ user: { uid: "u1" } as any });
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"));

    await useDataStore.getState().addTransaction({
      type: "expense",
      amount: 30000,
      categoryId: "cat_makan",
      categoryName: "Makan",
      date: new Date().toISOString(),
    });

    expect(useDataStore.getState().transactions).toHaveLength(1);
    const syncError = useDataStore.getState().syncError;
    expect(syncError?.context).toBe("addTransaction");
    expect(syncError?.message).toContain("network down");
  });

  it("updateTransaction merges the atomic server response", async () => {
    useAuthStore.setState({ user: { uid: "u1" } as any });
    const original = makeTransaction();
    useDataStore.setState({ transactions: [original] });

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ success: true, data: { ...original, amount: 99000 } }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    await useDataStore.getState().updateTransaction("trx_1", { amount: 99000 });

    expect(useDataStore.getState().transactions[0].amount).toBe(99000);
  });

  it("updateTransaction rejects and leaves state untouched when the API fails (no unsafe Firestore fallback)", async () => {
    useAuthStore.setState({ user: { uid: "u1" } as any });
    const original = makeTransaction();
    useDataStore.setState({ transactions: [original] });

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ success: false, error: { message: "Budget terkunci." } }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      )
    );

    await expect(
      useDataStore.getState().updateTransaction("trx_1", { amount: 500000 })
    ).rejects.toThrow("Budget terkunci.");

    expect(useDataStore.getState().transactions[0].amount).toBe(original.amount);
  });

  it("deleteTransaction reverts local state and throws when the server rejects", async () => {
    useAuthStore.setState({ user: { uid: "u1" } as any });
    const original = makeTransaction();
    useDataStore.setState({ transactions: [original], accounts: [] });

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ success: false, error: { message: "Gagal menghapus." } }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      )
    );

    await expect(useDataStore.getState().deleteTransaction("trx_1")).rejects.toThrow(
      "Gagal menghapus."
    );

    expect(useDataStore.getState().transactions).toHaveLength(1);
    expect(useDataStore.getState().transactions[0].id).toBe("trx_1");
    expect(useDataStore.getState().syncError?.context).toBe("deleteTransaction");
  });

  it("payRecurringBill marks lastPaidDate so the bill cannot be paid twice unnoticed", async () => {
    useAuthStore.setState({ user: null });
    useDataStore.setState({
      recurringBills: [
        {
          id: "bill_1",
          name: "Kos",
          amount: 800000,
          categoryId: "cat_tempat",
          categoryName: "Tempat Tinggal",
          dueDay: 5,
          lastPaidDate: null,
          createdAt: new Date().toISOString(),
        } as any,
      ],
    });

    await useDataStore.getState().payRecurringBill("bill_1");

    const bill = useDataStore.getState().recurringBills[0];
    expect(bill.lastPaidDate).toBeTruthy();
    expect(useDataStore.getState().transactions[0].amount).toBe(800000);
  });

  it("adjustAccountBalance posts to /api/finance/accounts/adjust so balance syncs across devices", async () => {
    useAuthStore.setState({ user: { uid: "u1" } as any });
    useDataStore.setState({
      accounts: [
        {
          id: "acc_superbank",
          name: "Superbank",
          provider: "superbank",
          color: "#121212",
          currentBalance: 10000000,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
    });

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { balanceAfter: 15558000 } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    await useDataStore.getState().adjustAccountBalance("acc_superbank", 15558000);

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/finance/accounts/adjust",
      expect.objectContaining({ method: "POST" })
    );
    expect(useDataStore.getState().accounts[0].currentBalance).toBe(15558000);
  });

  it("adjustAccountBalance rolls back and throws when server rejects", async () => {
    useAuthStore.setState({ user: { uid: "u1" } as any });
    useDataStore.setState({
      accounts: [
        {
          id: "acc_superbank",
          name: "Superbank",
          provider: "superbank",
          color: "#121212",
          currentBalance: 10000000,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
    });

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ success: false, error: { message: "Sesi login berakhir." } }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      )
    );

    await expect(
      useDataStore.getState().adjustAccountBalance("acc_superbank", 15558000)
    ).rejects.toThrow("Sesi login berakhir.");

    expect(useDataStore.getState().accounts[0].currentBalance).toBe(10000000);
  });
});
