import { describe, it, expect } from "vitest";
import { createTransactionAtomic } from "./transaction-writer.service";

/**
 * Fake Firestore minimal untuk menguji invariant terpenting:
 * transaksi, budget, saldo akun, dan ledger harus berubah bersama.
 */
function createFakeDb(seed: Record<string, any> = {}) {
  const store = new Map<string, any>(Object.entries(seed));

  const makeRef = (path: string): any => ({
    path,
    id: path.split("/").pop()!,
    get: async () => ({
      exists: store.has(path),
      data: () => store.get(path),
    }),
    set: async (data: any, opts?: { merge?: boolean }) => {
      store.set(path, opts?.merge ? { ...(store.get(path) || {}), ...data } : data);
    },
    update: async (data: any) => {
      store.set(path, { ...(store.get(path) || {}), ...data });
    },
    delete: async () => {
      store.delete(path);
    },
    collection: (sub: string) => makeCollection(`${path}/${sub}`),
  });

  const makeCollection = (path: string): any => ({
    doc: (id?: string) => makeRef(`${path}/${id ?? "auto_1"}`),
    limit: () => ({ get: async () => ({ docs: [] }) }),
  });

  const db: any = {
    collection: (name: string) => makeCollection(name),
    runTransaction: async (fn: any) => {
      const tx = {
        get: (ref: any) => ref.get(),
        set: (ref: any, data: any, opts?: any) => ref.set(data, opts),
        update: (ref: any, data: any) => ref.update(data),
        delete: (ref: any) => ref.delete(),
      };
      return fn(tx);
    },
  };

  return { db, store };
}

const DATE = "2026-09-15T12:00:00.000Z";

describe("createTransactionAtomic", () => {
  it("expense: updates transaction, budget, account balance, and ledger together", async () => {
    const { db, store } = createFakeDb({
      "users/u1/accounts/acc1": { currentBalance: 100000 },
      "users/u1/budgets/2026_9_cat_makan": { monthlyLimit: 500000, spentAmount: 100000 },
    });

    const result = await createTransactionAtomic(db, "u1", {
      type: "expense",
      amount: 20000,
      categoryId: "cat_makan",
      categoryName: "Makan",
      date: DATE,
      accountId: "acc1",
    });

    expect(result.balanceAfter).toBe(80000);
    expect(store.get("users/u1/accounts/acc1").currentBalance).toBe(80000);
    expect(store.get("users/u1/budgets/2026_9_cat_makan").spentAmount).toBe(120000);
    expect(store.get("users/u1/budgets/2026_9_cat_makan").status).toBe("safe");
    expect(store.get(`users/u1/transactions/${result.id}`).amount).toBe(20000);
    expect(store.get("users/u1/ledger_entries/auto_1")).toMatchObject({
      accountId: "acc1",
      delta: -20000,
      balanceBefore: 100000,
      balanceAfter: 80000,
      reason: "transaction_create",
    });
  });

  it("income: increases balance but never touches the expense budget", async () => {
    const { db, store } = createFakeDb({
      "users/u1/accounts/acc1": { currentBalance: 100000 },
      "users/u1/budgets/2026_9_cat_makan": { monthlyLimit: 500000, spentAmount: 100000 },
    });

    const result = await createTransactionAtomic(db, "u1", {
      type: "income",
      amount: 50000,
      categoryId: "cat_makan",
      categoryName: "Makan",
      date: DATE,
      accountId: "acc1",
    });

    expect(result.balanceAfter).toBe(150000);
    expect(store.get("users/u1/accounts/acc1").currentBalance).toBe(150000);
    expect(store.get("users/u1/budgets/2026_9_cat_makan").spentAmount).toBe(100000);
    expect(store.get("users/u1/ledger_entries/auto_1").delta).toBe(50000);
  });

  it("rejects when the referenced account does not exist (no partial write)", async () => {
    const { db, store } = createFakeDb({});

    await expect(
      createTransactionAtomic(db, "u1", {
        type: "expense",
        amount: 10000,
        categoryId: "cat_makan",
        date: DATE,
        accountId: "missing",
      })
    ).rejects.toThrow("Akun tidak ditemukan.");

    expect(store.size).toBe(0);
  });
});
