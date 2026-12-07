import { getVerifiedUid, requireAdminDb } from "@/lib/firebase/auth-helpers";
import { backupImportSchema, IMPORTABLE_COLLECTIONS } from "@/lib/backup-import";
import { stdError, stdSuccess } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_SET = new Set<string>(IMPORTABLE_COLLECTIONS);
const BATCH_LIMIT = 400;

/**
 * POST /api/user/import — pulihkan data dari file backup JSON hasil /api/user/export.
 * Menggunakan mode merge berdasarkan ID sehingga tidak menghapus data baru user.
 */
export async function POST(req: Request) {
  try {
    const uid = await getVerifiedUid(req);
    if (!uid) {
      return stdError("UNAUTHORIZED", "Silakan masuk akun terlebih dahulu.", 401);
    }

    const body = await req.json().catch(() => null);
    const parsed = backupImportSchema.safeParse(body);
    if (!parsed.success) {
      return stdError(
        "BAD_REQUEST",
        "Format file backup tidak valid. Pastikan file berasal dari Export Backup Felys.",
        400,
        parsed.error.issues
      );
    }

    const db = requireAdminDb();
    const userRef = db.collection("users").doc(uid);

    const summary: Record<string, number> = {};
    let totalRestored = 0;

    for (const [colName, docs] of Object.entries(parsed.data.data)) {
      if (!ALLOWED_SET.has(colName) || docs.length === 0) continue;

      for (let i = 0; i < docs.length; i += BATCH_LIMIT) {
        const chunk = docs.slice(i, i + BATCH_LIMIT);
        const batch = db.batch();
        for (const item of chunk) {
          const { id, ...rest } = item;
          const ref = userRef.collection(colName).doc(id);
          batch.set(ref, rest, { merge: true });
        }
        await batch.commit();
      }

      summary[colName] = docs.length;
      totalRestored += docs.length;
    }

    return stdSuccess(
      { totalRestored, collections: summary },
      `${totalRestored} data berhasil dipulihkan ke akunmu.`
    );
  } catch (e: unknown) {
    return stdError(
      "INTERNAL_ERROR",
      e instanceof Error ? e.message : "Gagal memulihkan backup data.",
      500
    );
  }
}
