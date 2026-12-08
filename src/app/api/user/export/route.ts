import { getVerifiedUid, requireAdminDb } from "@/lib/firebase/auth-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Koleksi milik user yang ikut di-backup.
 * `integrations` (token Google Calendar) dan `push_subscriptions` (endpoint +
 * kunci push) sengaja TIDAK diikutkan karena berisi kredensial perangkat.
 */
const EXPORTABLE_COLLECTIONS = [
  "courses",
  "tasks",
  "categories",
  "transactions",
  "budgets",
  "accounts",
  "ledger_entries",
  "savings_goals",
  "recurring_bills",
  "debts",
  "ai_insights",
  "ai_messages",
  "pomodoro_sessions",
  "notes",
  "career_opportunities",
  "career_portfolio",
  "career_skills",
];

const MAX_DOCS_PER_COLLECTION = 5000;

/** GET /api/user/export — unduh seluruh data user sebagai JSON. */
export async function GET(req: Request) {
  try {
    const uid = await getVerifiedUid(req);
    if (!uid) {
      return Response.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Silakan masuk akun terlebih dahulu." } },
        { status: 401 }
      );
    }

    const db = requireAdminDb();
    const userRef = db.collection("users").doc(uid);
    const userSnap = await userRef.get();

    const data: Record<string, unknown[]> = {};
    const truncated: string[] = [];

    for (const name of EXPORTABLE_COLLECTIONS) {
      const snap = await userRef.collection(name).limit(MAX_DOCS_PER_COLLECTION).get();
      data[name] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (snap.size >= MAX_DOCS_PER_COLLECTION) truncated.push(name);
    }

    const payload = {
      app: "Felys",
      exportVersion: 1,
      exportedAt: new Date().toISOString(),
      uid,
      profile: userSnap.exists ? userSnap.data() : null,
      data,
      truncatedCollections: truncated,
    };

    const date = new Date().toISOString().slice(0, 10);
    return new Response(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="felys-backup-${date}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Gagal menyiapkan backup data.";
    return Response.json(
      { success: false, error: { code: "INTERNAL_ERROR", message } },
      { status: 500 }
    );
  }
}
