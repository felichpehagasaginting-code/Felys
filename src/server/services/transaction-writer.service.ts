import type { Firestore } from "firebase-admin/firestore";
import { budgetIdFor, monthYearFromDate, statusFromPct } from "./finance-ledger.service";

export interface TransactionInput {
  type: "expense" | "income";
  amount: number;
  categoryId: string;
  categoryName?: string | null;
  categoryIcon?: string | null;
  categoryColor?: string | null;
  note?: string | null;
  date: string;
  accountId?: string | null;
  provider?: string | null;
  source?: string | null;
}

export interface CreatedTransaction extends TransactionInput {
  id: string;
  createdAt: string;
  updatedAt: string;
  balanceAfter: number | null;
}

/**
 * Satu-satunya jalur penulisan transaksi baru di server.
 *
 * Semua pemanggil (API route, webhook Telegram, cron) WAJIB lewat sini supaya
 * transaksi, agregat budget, saldo akun, dan ledger_entries selalu berubah
 * dalam satu Firestore transaction. Jalur tulis langsung ke koleksi
 * `transactions` akan membuat saldo & ledger tidak sinkron.
 */
export async function createTransactionAtomic(
  db: Firestore,
  uid: string,
  input: TransactionInput
): Promise<CreatedTransaction> {
  const { month, year } = monthYearFromDate(input.date);
  const budgetId = budgetIdFor(year, month, input.categoryId);

  const userRef = db.collection("users").doc(uid);
  const trxRef = userRef.collection("transactions").doc();
  const budgetRef = userRef.collection("budgets").doc(budgetId);
  const ledgerRef = userRef.collection("ledger_entries").doc();
  const accountRef = input.accountId ? userRef.collection("accounts").doc(input.accountId) : null;

  return db.runTransaction(async (tx) => {
    const budgetSnap = await tx.get(budgetRef);
    const prevSpent = Number(budgetSnap.exists ? budgetSnap.data()?.spentAmount || 0 : 0);
    const monthlyLimit = Number(budgetSnap.exists ? budgetSnap.data()?.monthlyLimit || 0 : 0);

    let balanceBefore: number | null = null;
    let balanceAfter: number | null = null;

    if (accountRef) {
      const accSnap = await tx.get(accountRef);
      if (!accSnap.exists) throw new Error("Akun tidak ditemukan.");
      balanceBefore = Number(accSnap.data()?.currentBalance || 0);
      const delta = input.type === "income" ? input.amount : -input.amount;
      balanceAfter = Math.max(0, balanceBefore + delta);
    }

    const isExpense = input.type === "expense";
    const newSpent = isExpense ? prevSpent + input.amount : prevSpent;
    const usedPct = monthlyLimit > 0 ? Math.round((newSpent / monthlyLimit) * 100) : 0;

    const nowIso = new Date().toISOString();
    const trxData = {
      ...input,
      date: new Date(input.date).toISOString(),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    tx.set(trxRef, trxData);

    if (isExpense) {
      tx.set(
        budgetRef,
        {
          categoryId: input.categoryId,
          categoryName: input.categoryName || null,
          monthlyLimit,
          month,
          year,
          spentAmount: newSpent,
          usedPercentage: usedPct,
          status: statusFromPct(usedPct),
          updatedAt: nowIso,
        },
        { merge: true }
      );
    }

    if (accountRef && balanceBefore !== null && balanceAfter !== null) {
      tx.update(accountRef, {
        currentBalance: balanceAfter,
        updatedAt: nowIso,
      });
      tx.set(ledgerRef, {
        accountId: input.accountId,
        transactionId: trxRef.id,
        delta: input.type === "income" ? input.amount : -input.amount,
        balanceBefore,
        balanceAfter,
        reason: "transaction_create",
        note: input.note || null,
        createdAt: nowIso,
      });
    }

    return { id: trxRef.id, ...trxData, balanceAfter };
  });
}
