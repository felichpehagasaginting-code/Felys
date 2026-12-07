import { getVerifiedUid, requireAdminDb } from "@/lib/firebase/auth-helpers";
import { transactionSchema, stdSuccess, stdError } from "@/lib/validation";
import { createTransactionAtomic } from "@/server/services/transaction-writer.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/finance/transactions — atomic: transaction + budget spent + account balance + ledger */
export async function POST(req: Request) {
  try {
    const uid = await getVerifiedUid(req);
    if (!uid) return stdError("UNAUTHORIZED", "Silakan login ulang.", 401);
    const db = requireAdminDb();

    const body = await req.json();
    const parsed = transactionSchema.safeParse({
      ...body,
      amount: Number(body?.amount),
    });
    if (!parsed.success) {
      return stdError("BAD_REQUEST", "Data transaksi tidak valid.", 400, parsed.error.issues);
    }
    const t = parsed.data;

    const result = await createTransactionAtomic(db, uid, {
      type: t.type,
      amount: t.amount,
      categoryId: t.categoryId,
      categoryName: t.categoryName || null,
      categoryIcon: t.categoryIcon || null,
      categoryColor: t.categoryColor || null,
      note: t.note ?? null,
      date: t.date,
      accountId: t.accountId || null,
      provider: t.provider || null,
      source: t.source || null,
    });

    return stdSuccess(result, "Transaksi tercatat.");
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Gagal mencatat transaksi.";
    return stdError("INTERNAL_ERROR", msg, 500);
  }
}

/** GET /api/finance/transactions?month&year&type&categoryId&limit — paginated server-side */
export async function GET(req: Request) {
  try {
    const uid = await getVerifiedUid(req);
    if (!uid) return stdError("UNAUTHORIZED", "Silakan login ulang.", 401);
    const db = requireAdminDb();
    const url = new URL(req.url);
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") || 50)));

    let q: FirebaseFirestore.Query = db
      .collection("users")
      .doc(uid)
      .collection("transactions")
      .orderBy("date", "desc")
      .limit(limit);
    const type = url.searchParams.get("type");
    const categoryId = url.searchParams.get("categoryId");
    if (type === "expense" || type === "income") q = q.where("type", "==", type);
    if (categoryId) q = q.where("categoryId", "==", categoryId);

    const snap = await q.get();
    const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    return stdSuccess(data);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Gagal memuat transaksi.";
    return stdError("INTERNAL_ERROR", msg, 500);
  }
}
