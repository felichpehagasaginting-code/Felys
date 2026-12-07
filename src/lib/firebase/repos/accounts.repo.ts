import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  Unsubscribe,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { FinancialAccount } from "@/types/finance";

function cleanData<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) cleaned[k] = v;
  }
  return cleaned as Partial<T>;
}

/**
 * Repository khusus domain Financial Accounts (Dompet & Rekening).
 * Dipisahkan dari firestore-service.ts agar modular dan mudah diuji.
 */
export const AccountsRepo = {
  subscribe(userId: string, callback: (accounts: FinancialAccount[]) => void): Unsubscribe {
    const ref = collection(db, "users", userId, "accounts");
    return onSnapshot(
      ref,
      (snapshot) => {
        const list: FinancialAccount[] = snapshot.docs.map((d) => ({
          ...(d.data() as Omit<FinancialAccount, "id">),
          id: d.id,
        }));
        callback(list);
      },
      (error) => console.warn("Accounts listener error:", error)
    );
  },

  async add(
    userId: string,
    account: Omit<FinancialAccount, "id">,
    customId?: string
  ): Promise<string> {
    const docId = customId || doc(collection(db, "users", userId, "accounts")).id;
    const ref = doc(db, "users", userId, "accounts", docId);
    const nowIso = new Date().toISOString();
    const payload = cleanData({
      ...account,
      createdAt: account.createdAt || nowIso,
      updatedAt: nowIso,
    });
    await setDoc(ref, payload);
    return docId;
  },

  async update(
    userId: string,
    accountId: string,
    updates: Partial<FinancialAccount>
  ): Promise<void> {
    const ref = doc(db, "users", userId, "accounts", accountId);
    const payload = cleanData({
      ...updates,
      updatedAt: new Date().toISOString(),
    });
    await setDoc(ref, payload, { merge: true });
  },

  async adjustBalance(
    userId: string,
    accountId: string,
    newBalance: number
  ): Promise<void> {
    const ref = doc(db, "users", userId, "accounts", accountId);
    await setDoc(
      ref,
      cleanData({
        currentBalance: newBalance,
        updatedAt: new Date().toISOString(),
      }),
      { merge: true }
    );
  },

  async remove(userId: string, accountId: string): Promise<void> {
    const ref = doc(db, "users", userId, "accounts", accountId);
    await deleteDoc(ref);
  },
};
