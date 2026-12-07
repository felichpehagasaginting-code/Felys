import { getVerifiedUid, requireAdminDb } from "@/lib/firebase/auth-helpers";
import { adjustBalanceSchema, stdSuccess, stdError } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/finance/accounts/adjust — atomik + jurnal ledger + upsert aman bila akun belum tersinkron */
export async function POST(req: Request) {
  try {
    const uid = await getVerifiedUid(req);
    if (!uid) return stdError("UNAUTHORIZED", "Silakan login ulang.", 401);
    const body = await req.json();
    const parsed = adjustBalanceSchema.safeParse({
      ...body,
      newBalance: Number(body?.newBalance),
    });
    if (!parsed.success) {
      return stdError("BAD_REQUEST", "Data penyesuaian tidak valid.", 400, parsed.error.issues);
    }

    const { accountId, newBalance, reason, idempotencyKey, accountSnapshot } = parsed.data;
    const db = requireAdminDb();
    const userRef = db.collection("users").doc(uid);
    const accRef = userRef.collection("accounts").doc(accountId);

    const out = await db.runTransaction(async (tx) => {
      // Idempotency guard untuk mencegah replay offline menulis ledger ganda
      if (idempotencyKey) {
        const ledgerByKeyRef = userRef.collection("ledger_entries").doc(`idem_${idempotencyKey}`);
        const existingKey = await tx.get(ledgerByKeyRef);
        if (existingKey.exists) {
          const data = existingKey.data() || {};
          return {
            accountId,
            balanceBefore: Number(data.balanceBefore || 0),
            balanceAfter: Number(data.balanceAfter ?? newBalance),
            deduped: true,
          };
        }
      }

      const snap = await tx.get(accRef);
      const nowIso = new Date().toISOString();
      let before = 0;

      if (snap.exists) {
        before = Number(snap.data()?.currentBalance || 0);
        tx.update(accRef, { currentBalance: newBalance, updatedAt: nowIso });
      } else if (accountSnapshot) {
        tx.set(
          accRef,
          {
            name: accountSnapshot.name,
            provider: accountSnapshot.provider,
            color: accountSnapshot.color || "#7C5CFA",
            ...(accountSnapshot.accountNumber ? { accountNumber: accountSnapshot.accountNumber } : {}),
            currentBalance: newBalance,
            createdAt: nowIso,
            updatedAt: nowIso,
          },
          { merge: true }
        );
      } else {
        throw new Error("Akun tidak ditemukan.");
      }

      const ledgerRef = idempotencyKey
        ? userRef.collection("ledger_entries").doc(`idem_${idempotencyKey}`)
        : userRef.collection("ledger_entries").doc();

      tx.set(ledgerRef, {
        accountId,
        transactionId: null,
        delta: newBalance - before,
        balanceBefore: before,
        balanceAfter: newBalance,
        reason: "account_adjust",
        note: reason,
        createdAt: nowIso,
      });

      return { accountId, balanceBefore: before, balanceAfter: newBalance };
    });

    return stdSuccess(out, "Saldo disesuaikan & tercatat di jurnal.");
  } catch (e: unknown) {
    return stdError("INTERNAL_ERROR", e instanceof Error ? e.message : "Gagal adjust saldo.", 500);
  }
}
