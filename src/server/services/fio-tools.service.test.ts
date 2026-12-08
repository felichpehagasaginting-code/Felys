import { describe, it, expect, vi } from "vitest";
import type { Firestore } from "firebase-admin/firestore";
import { createFioCrudTools } from "./fio-tools.service";

interface MemStore {
  [collectionPath: string]: Map<string, Record<string, unknown>>;
}

function createFakeAdminDb(initial?: Record<string, Record<string, Record<string, unknown>>>) {
  const store: MemStore = {};
  if (initial) {
    for (const [col, docs] of Object.entries(initial)) {
      store[col] = new Map(Object.entries(docs));
    }
  }
  let autoId = 1;

  const ensureCol = (path: string) => {
    if (!store[path]) store[path] = new Map();
    return store[path];
  };

  const makeDocRef = (colPath: string, docId: string) => {
    const ref = {
      id: docId,
      path: `${colPath}/${docId}`,
      collection: (sub: string) => makeColRef(`${colPath}/${docId}/${sub}`),
      get: async () => {
        const data = ensureCol(colPath).get(docId);
        return { exists: Boolean(data), id: docId, data: () => data };
      },
      set: async (data: Record<string, unknown>, opts?: { merge?: boolean }) => {
        const col = ensureCol(colPath);
        const prev = opts?.merge ? col.get(docId) || {} : {};
        col.set(docId, { ...prev, ...data });
      },
      update: async (data: Record<string, unknown>) => {
        const col = ensureCol(colPath);
        const prev = col.get(docId) || {};
        col.set(docId, { ...prev, ...data });
      },
      delete: async () => {
        ensureCol(colPath).delete(docId);
      },
    };
    return ref;
  };

  const makeColRef = (colPath: string) => {
    const colApi = {
      doc: (id?: string) => makeDocRef(colPath, id || `auto_${autoId++}`),
      get: async () => {
        const col = ensureCol(colPath);
        const docs = Array.from(col.entries()).map(([id, data]) => ({
          id,
          data: () => data,
        }));
        return { docs, size: docs.length, empty: docs.length === 0 };
      },
      orderBy: () => colApi,
      limit: () => colApi,
    };
    return colApi;
  };

  const db = {
    collection: (name: string) => makeColRef(name),
    runTransaction: async <T,>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
      const tx = {
        get: (ref: { get: () => Promise<unknown> }) => ref.get(),
        set: (ref: { set: (d: Record<string, unknown>, o?: { merge?: boolean }) => Promise<void> }, data: Record<string, unknown>, opts?: { merge?: boolean }) => {
          void ref.set(data, opts);
        },
        update: (ref: { update: (d: Record<string, unknown>) => Promise<void> }, data: Record<string, unknown>) => {
          void ref.update(data);
        },
        delete: (ref: { delete: () => Promise<void> }) => {
          void ref.delete();
        },
      };
      return fn(tx);
    },
  };

  return { db: db as unknown as Firestore, store };
}

const dummyExecCtx = { toolCallId: "tc_1", messages: [] };

describe("createFioCrudTools", () => {
  it("adjust_account_balance matches Superbank case-insensitively, updates balance to 15.558.000, and writes ledger", async () => {
    const { db, store } = createFakeAdminDb({
      "users/u1/accounts": {
        acc_sb: { name: "Superbank", provider: "superbank", currentBalance: 10000000 },
      },
    });
    const mutations: string[] = [];
    const tools = createFioCrudTools(db, "u1", (m) => mutations.push(m));

    const res = await tools.adjust_account_balance.execute(
      { accountQuery: "superbank", newBalance: 15558000 },
      dummyExecCtx
    );

    expect(res).toMatchObject({
      ok: true,
      accountId: "acc_sb",
      accountName: "Superbank",
      balanceBefore: 10000000,
      balanceAfter: 15558000,
    });
    expect(store["users/u1/accounts"].get("acc_sb")?.currentBalance).toBe(15558000);
    expect(store["users/u1/ledger_entries"].size).toBe(1);
    expect(mutations).toHaveLength(1);
  });

  it("transfer_between_accounts moves funds atomically and rejects insufficient balance", async () => {
    const { db, store } = createFakeAdminDb({
      "users/u1/accounts": {
        acc_bca: { name: "BCA", provider: "bca", currentBalance: 500000 },
        acc_gopay: { name: "GoPay", provider: "gopay", currentBalance: 50000 },
      },
    });
    const tools = createFioCrudTools(db, "u1");

    const okRes = await tools.transfer_between_accounts.execute(
      { fromAccountQuery: "BCA", toAccountQuery: "GoPay", amount: 200000 },
      dummyExecCtx
    );
    expect(okRes).toMatchObject({ ok: true, fromBalanceAfter: 300000, toBalanceAfter: 250000 });
    expect(store["users/u1/ledger_entries"].size).toBe(2);

    const failRes = await tools.transfer_between_accounts.execute(
      { fromAccountQuery: "BCA", toAccountQuery: "GoPay", amount: 900000 },
      dummyExecCtx
    );
    expect(failRes.ok).toBe(false);
  });

  it("delete_account requires explicit confirmation before deleting", async () => {
    const { db, store } = createFakeAdminDb({
      "users/u1/accounts": {
        acc_sb: { name: "Superbank", provider: "superbank", currentBalance: 15558000 },
      },
    });
    const tools = createFioCrudTools(db, "u1");

    const blocked = await tools.delete_account.execute(
      { accountQuery: "Superbank", confirmed: false },
      dummyExecCtx
    );
    expect(blocked).toMatchObject({ ok: false, needsConfirmation: true });
    expect(store["users/u1/accounts"].has("acc_sb")).toBe(true);

    const deleted = await tools.delete_account.execute(
      { accountQuery: "Superbank", confirmed: true },
      dummyExecCtx
    );
    expect(deleted).toMatchObject({ ok: true, deletedId: "acc_sb" });
    expect(store["users/u1/accounts"].has("acc_sb")).toBe(false);
  });

  it("create_task and update_task handle academic CRUD with ambiguity detection", async () => {
    const { db, store } = createFakeAdminDb({
      "users/u1/courses": {
        c_ai: { name: "Kecerdasan Buatan", color: "#7C5CFA" },
      },
    });
    const onMutation = vi.fn();
    const tools = createFioCrudTools(db, "u1", onMutation);

    const created = await tools.create_task.execute(
      {
        title: "Makalah AI",
        courseName: "Kecerdasan Buatan",
        deadlineIso: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
        priority: "high",
        estimatedHours: 4,
      },
      dummyExecCtx
    );
    expect(created.ok).toBe(true);
    expect(store["users/u1/tasks"].size).toBe(1);

    const updated = await tools.update_task.execute(
      { taskQuery: "Makalah AI", status: "done" },
      dummyExecCtx
    );
    expect(updated).toMatchObject({ ok: true, status: "done" });
    expect(onMutation).toHaveBeenCalledTimes(2);
  });

  it("create_career_opportunity detects class schedule conflict and suggests free slots", async () => {
    const { db, store } = createFakeAdminDb({
      "users/u1/courses": {
        c_sec: {
          name: "Security Networking",
          color: "#7C5CFA",
          sks: 3,
          schedules: [{ id: "s1", dayOfWeek: 2, startTime: "12:30", endTime: "15:00", room: "Lab B" }],
        },
      },
    });
    const tools = createFioCrudTools(db, "u1");

    // 2026-12-08 adalah Selasa (dayOfWeek = 2), jam 13:00 bentrok kelas 12:30-15:00
    const res = await tools.create_career_opportunity.execute(
      {
        company: "GoTo",
        role: "Frontend Intern",
        interviewDateIso: "2026-12-08T13:00:00",
        interviewDurationMinutes: 60,
      },
      dummyExecCtx
    );

    expect(res).toMatchObject({
      ok: true,
      company: "GoTo",
      stage: "test_interview",
      hasClassConflict: true,
    });
    expect(res.scheduleConflicts).toHaveLength(1);
    expect(res.scheduleConflicts[0].courseName).toBe("Security Networking");
    expect(res.suggestedFreeSlots).toContain("08:00–12:30");
    expect(store["users/u1/career_opportunities"].size).toBe(1);
  });

  it("delete_career_opportunity enforces confirmation guard before deleting", async () => {
    const { db, store } = createFakeAdminDb({
      "users/u1/career_opportunities": {
        opp_1: { company: "Shopee", role: "Backend Intern", stage: "applied" },
      },
    });
    const tools = createFioCrudTools(db, "u1");

    const blocked = await tools.delete_career_opportunity.execute(
      { opportunityQuery: "Shopee", confirmed: false },
      dummyExecCtx
    );
    expect(blocked).toMatchObject({ ok: false, needsConfirmation: true });
    expect(store["users/u1/career_opportunities"].has("opp_1")).toBe(true);

    const deleted = await tools.delete_career_opportunity.execute(
      { opportunityQuery: "Shopee", confirmed: true },
      dummyExecCtx
    );
    expect(deleted).toMatchObject({ ok: true, deletedId: "opp_1" });
    expect(store["users/u1/career_opportunities"].has("opp_1")).toBe(false);
  });
});
