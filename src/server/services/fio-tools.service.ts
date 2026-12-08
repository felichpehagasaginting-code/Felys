import { tool } from "ai";
import { z } from "zod";
import type { Firestore } from "firebase-admin/firestore";
import { createTransactionAtomic } from "./transaction-writer.service";
import { budgetIdFor, monthYearFromDate, statusFromPct } from "./finance-ledger.service";
import { UrgencyService } from "./urgency.service";
import {
  detectClassScheduleConflicts,
  suggestFreeSlotsForDay,
} from "./career-readiness.service";
import type { AccountProvider } from "@/types/finance";
import type { Course } from "@/types/academic";

interface NamedDoc {
  id: string;
  label: string;
  data: Record<string, unknown>;
}

type ResolveResult =
  | { status: "found"; item: NamedDoc }
  | { status: "not_found" }
  | { status: "ambiguous"; candidates: { id: string; label: string }[] };

function formatIDR(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

function resolveByNameOrId(
  docs: NamedDoc[],
  idOrName: string
): ResolveResult {
  const q = idOrName.trim().toLowerCase();
  if (!q) return { status: "not_found" };

  // 1. Exact ID match
  const byId = docs.find((d) => d.id.toLowerCase() === q);
  if (byId) return { status: "found", item: byId };

  // 2. Exact label match (case-insensitive)
  const exact = docs.filter((d) => d.label.toLowerCase() === q);
  if (exact.length === 1) return { status: "found", item: exact[0] };
  if (exact.length > 1) {
    return {
      status: "ambiguous",
      candidates: exact.map((d) => ({ id: d.id, label: d.label })),
    };
  }

  // 3. Partial substring match (label includes query OR query includes label)
  const partial = docs.filter(
    (d) => d.label.toLowerCase().includes(q) || q.includes(d.label.toLowerCase())
  );
  if (partial.length === 1) return { status: "found", item: partial[0] };
  if (partial.length > 1) {
    return {
      status: "ambiguous",
      candidates: partial.slice(0, 5).map((d) => ({ id: d.id, label: d.label })),
    };
  }

  return { status: "not_found" };
}

const PROVIDER_COLORS: Record<string, string> = {
  gopay: "#00AED6",
  superbank: "#121212",
  seabank: "#FF5722",
  dana: "#118EEA",
  ovo: "#4C2A86",
  shopeepay: "#EE4D2D",
  bca: "#005EAA",
  mandiri: "#003876",
  bri: "#00529C",
  bni: "#005E54",
  cash: "#10B981",
  custom: "#7C5CFA",
};

function inferProvider(name: string, explicit?: string): AccountProvider {
  const candidates = `${explicit || ""} ${name}`.toLowerCase();
  const known: AccountProvider[] = [
    "superbank",
    "seabank",
    "gopay",
    "dana",
    "ovo",
    "shopeepay",
    "bca",
    "mandiri",
    "bri",
    "bni",
    "cash",
  ];
  for (const p of known) {
    if (candidates.includes(p)) return p;
  }
  if (candidates.includes("tunai") || candidates.includes("dompet")) return "cash";
  return "custom";
}

/**
 * Membangun kumpulan Vercel AI SDK tools untuk kemampuan Full CRUD Fio AI
 * pada seluruh koleksi milik user (`users/{uid}/...`) via Firebase Admin SDK.
 */
export function createFioCrudTools(
  db: Firestore,
  uid: string,
  onMutation?: (summary: string) => void
) {
  const userRef = db.collection("users").doc(uid);

  const loadCollection = async (colName: string, labelField: string): Promise<NamedDoc[]> => {
    const snap = await userRef.collection(colName).get();
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        label: String(data[labelField] || d.id),
        data,
      };
    });
  };

  return {
    // =========================================================================
    // 1. KEUANGAN — AKUN & SALDO
    // =========================================================================
    list_accounts: tool({
      description: "Membaca daftar semua rekening bank, e-wallet, dan dompet tunai user beserta saldo terkininya.",
      parameters: z.object({}),
      execute: async () => {
        const accounts = await loadCollection("accounts", "name");
        const items = accounts.map((a) => ({
          id: a.id,
          name: a.label,
          provider: String(a.data.provider || "custom"),
          currentBalance: Number(a.data.currentBalance || 0),
        }));
        const totalBalance = items.reduce((s, a) => s + a.currentBalance, 0);
        return { ok: true, count: items.length, totalBalance, accounts: items };
      },
    }),

    create_account: tool({
      description: "Membuat akun keuangan / rekening bank / e-wallet baru (misal Superbank, SeaBank, GoPay, BCA, Cash).",
      parameters: z.object({
        name: z.string().min(1).max(100).describe("Nama rekening atau e-wallet, misal Superbank"),
        provider: z
          .enum(["gopay", "superbank", "seabank", "dana", "ovo", "shopeepay", "bca", "mandiri", "bri", "bni", "cash", "custom"])
          .optional()
          .describe("Kode provider bank/e-wallet"),
        initialBalance: z.number().min(0).max(100_000_000_000).describe("Saldo awal dalam rupiah (angka bulat)"),
        accountNumber: z.string().max(40).optional().describe("4 digit terakhir atau nomor rekening (opsional)"),
      }),
      execute: async ({ name, provider, initialBalance, accountNumber }) => {
        const resolvedProvider = inferProvider(name, provider);
        const nowIso = new Date().toISOString();
        const ref = userRef.collection("accounts").doc(`acc_${Date.now()}`);
        await ref.set({
          name: name.trim(),
          provider: resolvedProvider,
          color: PROVIDER_COLORS[resolvedProvider] || "#7C5CFA",
          ...(accountNumber ? { accountNumber: accountNumber.trim() } : {}),
          currentBalance: Math.round(initialBalance),
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        const msg = `Akun **${name.trim()}** berhasil dibuat dengan saldo ${formatIDR(initialBalance)}.`;
        onMutation?.(msg);
        return { ok: true, id: ref.id, name: name.trim(), currentBalance: Math.round(initialBalance) };
      },
    }),

    adjust_account_balance: tool({
      description:
        "Mengubah/menyesuaikan saldo suatu rekening bank atau e-wallet (misal ubah saldo Superbank menjadi 15558000) secara atomik beserta jurnal ledger.",
      parameters: z.object({
        accountQuery: z.string().min(1).describe("Nama atau ID akun, misal 'Superbank', 'GoPay', 'BCA'"),
        newBalance: z.number().min(0).max(100_000_000_000).describe("Nominal saldo baru dalam Rupiah (angka murni tanpa titik)"),
        reason: z.string().max(200).optional().describe("Alasan penyesuaian saldo (opsional)"),
      }),
      execute: async ({ accountQuery, newBalance, reason }) => {
        const accounts = await loadCollection("accounts", "name");
        const resolved = resolveByNameOrId(accounts, accountQuery);
        if (resolved.status === "not_found") {
          return {
            ok: false,
            error: `Akun "${accountQuery}" tidak ditemukan.`,
            availableAccounts: accounts.map((a) => a.label),
          };
        }
        if (resolved.status === "ambiguous") {
          return {
            ok: false,
            ambiguous: true,
            error: `Ada beberapa akun yang mirip dengan "${accountQuery}". Minta user memilih salah satu.`,
            candidates: resolved.candidates,
          };
        }

        const target = resolved.item;
        const accRef = userRef.collection("accounts").doc(target.id);
        const roundedNew = Math.round(newBalance);
        const nowIso = new Date().toISOString();

        const result = await db.runTransaction(async (tx) => {
          const snap = await tx.get(accRef);
          if (!snap.exists) throw new Error("Akun tidak ditemukan.");
          const before = Number(snap.data()?.currentBalance || 0);
          tx.update(accRef, { currentBalance: roundedNew, updatedAt: nowIso });
          tx.set(userRef.collection("ledger_entries").doc(), {
            accountId: target.id,
            transactionId: null,
            delta: roundedNew - before,
            balanceBefore: before,
            balanceAfter: roundedNew,
            reason: "account_adjust",
            note: reason || "Penyesuaian saldo via Fio AI",
            createdAt: nowIso,
          });
          return { before, after: roundedNew };
        });

        const msg = `Saldo **${target.label}** diubah: ${formatIDR(result.before)} → **${formatIDR(result.after)}**.`;
        onMutation?.(msg);
        return {
          ok: true,
          accountId: target.id,
          accountName: target.label,
          balanceBefore: result.before,
          balanceAfter: result.after,
        };
      },
    }),

    transfer_between_accounts: tool({
      description: "Memindahkan / transfer saldo dari satu akun ke akun lainnya secara atomik.",
      parameters: z.object({
        fromAccountQuery: z.string().min(1).describe("Nama atau ID akun asal"),
        toAccountQuery: z.string().min(1).describe("Nama atau ID akun tujuan"),
        amount: z.number().positive().max(1_000_000_000).describe("Nominal transfer dalam Rupiah"),
        note: z.string().max(200).optional().describe("Catatan transfer opsional"),
      }),
      execute: async ({ fromAccountQuery, toAccountQuery, amount, note }) => {
        const accounts = await loadCollection("accounts", "name");
        const fromRes = resolveByNameOrId(accounts, fromAccountQuery);
        const toRes = resolveByNameOrId(accounts, toAccountQuery);

        if (fromRes.status !== "found") {
          return {
            ok: false,
            error: `Akun asal "${fromAccountQuery}" tidak ditemukan atau ambigu.`,
            availableAccounts: accounts.map((a) => a.label),
          };
        }
        if (toRes.status !== "found") {
          return {
            ok: false,
            error: `Akun tujuan "${toAccountQuery}" tidak ditemukan atau ambigu.`,
            availableAccounts: accounts.map((a) => a.label),
          };
        }
        if (fromRes.item.id === toRes.item.id) {
          return { ok: false, error: "Akun asal dan akun tujuan harus berbeda." };
        }

        const roundedAmt = Math.round(amount);
        const nowIso = new Date().toISOString();
        const fromRef = userRef.collection("accounts").doc(fromRes.item.id);
        const toRef = userRef.collection("accounts").doc(toRes.item.id);

        try {
          const out = await db.runTransaction(async (tx) => {
            const [fs, ts] = await Promise.all([tx.get(fromRef), tx.get(toRef)]);
            if (!fs.exists || !ts.exists) throw new Error("Salah satu akun tidak ditemukan.");
            const fromBal = Number(fs.data()?.currentBalance || 0);
            if (fromBal < roundedAmt) {
              throw new Error(`Saldo ${fromRes.item.label} (${formatIDR(fromBal)}) tidak mencukupi untuk transfer ${formatIDR(roundedAmt)}.`);
            }
            const toBal = Number(ts.data()?.currentBalance || 0);
            const newFrom = fromBal - roundedAmt;
            const newTo = toBal + roundedAmt;
            tx.update(fromRef, { currentBalance: newFrom, updatedAt: nowIso });
            tx.update(toRef, { currentBalance: newTo, updatedAt: nowIso });
            const ledgerCol = userRef.collection("ledger_entries");
            tx.set(ledgerCol.doc(), {
              accountId: fromRes.item.id,
              delta: -roundedAmt,
              balanceBefore: fromBal,
              balanceAfter: newFrom,
              reason: "account_transfer_out",
              note: note || `Transfer ke ${toRes.item.label} via Fio AI`,
              createdAt: nowIso,
            });
            tx.set(ledgerCol.doc(), {
              accountId: toRes.item.id,
              delta: roundedAmt,
              balanceBefore: toBal,
              balanceAfter: newTo,
              reason: "account_transfer_in",
              note: note || `Transfer dari ${fromRes.item.label} via Fio AI`,
              createdAt: nowIso,
            });
            return { newFrom, newTo };
          });

          const msg = `Transfer **${formatIDR(roundedAmt)}** dari **${fromRes.item.label}** ke **${toRes.item.label}** berhasil.`;
          onMutation?.(msg);
          return {
            ok: true,
            fromAccount: fromRes.item.label,
            toAccount: toRes.item.label,
            amount: roundedAmt,
            fromBalanceAfter: out.newFrom,
            toBalanceAfter: out.newTo,
          };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : "Gagal transfer." };
        }
      },
    }),

    delete_account: tool({
      description: "Menghapus rekening bank / e-wallet. WAJIB meminta konfirmasi user terlebih dahulu sebelum mengirim confirmed=true.",
      parameters: z.object({
        accountQuery: z.string().min(1).describe("Nama atau ID akun yang ingin dihapus"),
        confirmed: z.boolean().describe("Harus true HANYA jika user sudah mengonfirmasi penghapusan di pesan terbaru"),
      }),
      execute: async ({ accountQuery, confirmed }) => {
        const accounts = await loadCollection("accounts", "name");
        const resolved = resolveByNameOrId(accounts, accountQuery);
        if (resolved.status !== "found") {
          return {
            ok: false,
            error: `Akun "${accountQuery}" tidak ditemukan atau ambigu.`,
            availableAccounts: accounts.map((a) => a.label),
          };
        }
        if (!confirmed) {
          return {
            ok: false,
            needsConfirmation: true,
            message: `Tanyakan konfirmasi dulu ke user sebelum menghapus rekening "${resolved.item.label}" (saldo ${formatIDR(Number(resolved.item.data.currentBalance || 0))}).`,
          };
        }
        await userRef.collection("accounts").doc(resolved.item.id).delete();
        const msg = `Rekening **${resolved.item.label}** berhasil dihapus.`;
        onMutation?.(msg);
        return { ok: true, deletedId: resolved.item.id, name: resolved.item.label };
      },
    }),

    // =========================================================================
    // 2. KEUANGAN — TRANSAKSI (ATOMIK)
    // =========================================================================
    list_recent_transactions: tool({
      description: "Membaca daftar transaksi keuangan terakhir untuk melihat riwayat atau mencari ID transaksi sebelum edit/hapus.",
      parameters: z.object({
        limit: z.number().int().min(1).max(20).optional().describe("Jumlah transaksi (default 10)"),
      }),
      execute: async ({ limit }) => {
        const snap = await userRef
          .collection("transactions")
          .orderBy("date", "desc")
          .limit(limit || 10)
          .get();
        const items = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            type: data.type,
            amount: Number(data.amount || 0),
            categoryName: data.categoryName || data.categoryId || "Umum",
            accountName: data.accountName || null,
            note: data.note || "",
            date: data.date,
          };
        });
        return { ok: true, count: items.length, transactions: items };
      },
    }),

    create_transaction: tool({
      description:
        "Mencatat transaksi pengeluaran atau pemasukan baru secara atomik (otomatis memperbarui saldo akun, budget bulanan, dan jurnal ledger).",
      parameters: z.object({
        type: z.enum(["expense", "income"]).describe("'expense' untuk pengeluaran, 'income' untuk pemasukan"),
        amount: z.number().positive().max(1_000_000_000).describe("Nominal transaksi dalam Rupiah"),
        categoryName: z.string().min(1).max(80).describe("Nama kategori, misal 'Makan & Minum', 'Transportasi', 'Uang Saku'"),
        note: z.string().max(250).optional().describe("Catatan/keterangan transaksi, misal 'Ayam geprek'"),
        accountQuery: z.string().max(80).optional().describe("Nama akun sumber/tujuan (opsional), misal 'GoPay', 'Superbank'"),
        date: z.string().optional().describe("Tanggal ISO (opsional, default hari ini)"),
      }),
      execute: async ({ type, amount, categoryName, note, accountQuery, date }) => {
        const categories = await loadCollection("categories", "name");
        const matchedCat = resolveByNameOrId(categories, categoryName);
        const catId = matchedCat.status === "found" ? matchedCat.item.id : "cat_general";
        const catName = matchedCat.status === "found" ? matchedCat.item.label : categoryName.trim();
        const catIcon = matchedCat.status === "found" ? String(matchedCat.item.data.icon || "Sparkles") : "Sparkles";
        const catColor = matchedCat.status === "found" ? String(matchedCat.item.data.color || "#7FE3C0") : "#7FE3C0";

        let accountId: string | null = null;
        let accountName: string | null = null;
        if (accountQuery) {
          const accounts = await loadCollection("accounts", "name");
          const matchedAcc = resolveByNameOrId(accounts, accountQuery);
          if (matchedAcc.status === "found") {
            accountId = matchedAcc.item.id;
            accountName = matchedAcc.item.label;
          }
        }

        const created = await createTransactionAtomic(db, uid, {
          type,
          amount: Math.round(amount),
          categoryId: catId,
          categoryName: catName,
          categoryIcon: catIcon,
          categoryColor: catColor,
          accountId,
          note: note?.trim() || null,
          date: date || new Date().toISOString(),
          source: "fio_ai",
        });

        const kind = type === "expense" ? "Pengeluaran" : "Pemasukan";
        const msg = `${kind} **${formatIDR(created.amount)}** (${catName}${note ? ` — ${note}` : ""}${accountName ? `, akun ${accountName}` : ""}) berhasil dicatat.`;
        onMutation?.(msg);
        return {
          ok: true,
          id: created.id,
          type,
          amount: created.amount,
          categoryName: catName,
          accountName,
          balanceAfter: created.balanceAfter,
        };
      },
    }),

    update_transaction: tool({
      description: "Mengubah nominal atau catatan transaksi yang sudah ada berdasarkan ID transaksi (gunakan list_recent_transactions dulu jika belum tahu ID).",
      parameters: z.object({
        transactionId: z.string().min(1).describe("ID transaksi yang akan diubah"),
        amount: z.number().positive().max(1_000_000_000).optional().describe("Nominal baru dalam Rupiah"),
        note: z.string().max(250).optional().describe("Catatan baru"),
      }),
      execute: async ({ transactionId, amount, note }) => {
        const trxRef = userRef.collection("transactions").doc(transactionId);
        try {
          const updated = await db.runTransaction(async (tx) => {
            const snap = await tx.get(trxRef);
            if (!snap.exists) throw new Error("Transaksi tidak ditemukan.");
            const old = snap.data() as {
              type: "expense" | "income";
              amount: number;
              categoryId: string;
              date: string;
              accountId?: string;
              note?: string | null;
            };
            const nextAmount = amount !== undefined ? Math.round(amount) : Number(old.amount || 0);
            const deltaAmount = nextAmount - Number(old.amount || 0);
            const nowIso = new Date().toISOString();

            if (old.type === "expense" && deltaAmount !== 0) {
              const { month, year } = monthYearFromDate(old.date);
              const bRef = userRef.collection("budgets").doc(budgetIdFor(year, month, old.categoryId));
              const bSnap = await tx.get(bRef);
              if (bSnap.exists) {
                const prev = Number(bSnap.data()?.spentAmount || 0);
                const limit = Number(bSnap.data()?.monthlyLimit || 0);
                const nextSpent = Math.max(0, prev + deltaAmount);
                const pct = limit > 0 ? Math.round((nextSpent / limit) * 100) : 0;
                tx.set(
                  bRef,
                  { spentAmount: nextSpent, usedPercentage: pct, status: statusFromPct(pct), updatedAt: nowIso },
                  { merge: true }
                );
              }
            }

            if (old.accountId && deltaAmount !== 0) {
              const accRef = userRef.collection("accounts").doc(old.accountId);
              const aSnap = await tx.get(accRef);
              if (aSnap.exists) {
                const before = Number(aSnap.data()?.currentBalance || 0);
                const accDelta = old.type === "income" ? deltaAmount : -deltaAmount;
                const after = Math.max(0, before + accDelta);
                tx.update(accRef, { currentBalance: after, updatedAt: nowIso });
                tx.set(userRef.collection("ledger_entries").doc(), {
                  accountId: old.accountId,
                  transactionId,
                  delta: accDelta,
                  balanceBefore: before,
                  balanceAfter: after,
                  reason: "transaction_adjust",
                  note: "Edit transaksi via Fio AI",
                  createdAt: nowIso,
                });
              }
            }

            tx.update(trxRef, {
              amount: nextAmount,
              ...(note !== undefined ? { note: note.trim() || null } : {}),
              updatedAt: nowIso,
            });
            return { amount: nextAmount, note: note !== undefined ? note.trim() : old.note || "" };
          });

          const msg = `Transaksi berhasil diperbarui menjadi **${formatIDR(updated.amount)}**.`;
          onMutation?.(msg);
          return { ok: true, transactionId, ...updated };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : "Gagal memperbarui transaksi." };
        }
      },
    }),

    delete_transaction: tool({
      description:
        "Menghapus transaksi secara atomik dan mengembalikan saldo akun & budget. WAJIB meminta konfirmasi user terlebih dahulu sebelum mengirim confirmed=true.",
      parameters: z.object({
        transactionId: z.string().min(1).describe("ID transaksi yang akan dihapus"),
        confirmed: z.boolean().describe("Harus true HANYA jika user sudah mengonfirmasi penghapusan"),
      }),
      execute: async ({ transactionId, confirmed }) => {
        const trxRef = userRef.collection("transactions").doc(transactionId);
        const preview = await trxRef.get();
        if (!preview.exists) {
          return { ok: false, error: "Transaksi tidak ditemukan." };
        }
        const previewData = preview.data() as { amount?: number; categoryName?: string; note?: string };
        if (!confirmed) {
          return {
            ok: false,
            needsConfirmation: true,
            message: `Minta konfirmasi user dulu untuk menghapus transaksi ${previewData.categoryName || "Keuangan"} sebesar ${formatIDR(Number(previewData.amount || 0))}${previewData.note ? ` (${previewData.note})` : ""}.`,
          };
        }

        await db.runTransaction(async (tx) => {
          const snap = await tx.get(trxRef);
          if (!snap.exists) throw new Error("Transaksi tidak ditemukan.");
          const t = snap.data() as {
            type: string;
            amount: number;
            categoryId: string;
            date: string;
            accountId?: string;
          };
          const nowIso = new Date().toISOString();

          if (t.type === "expense") {
            const { month, year } = monthYearFromDate(t.date);
            const budgetRef = userRef.collection("budgets").doc(budgetIdFor(year, month, t.categoryId));
            const bSnap = await tx.get(budgetRef);
            if (bSnap.exists) {
              const prev = Number(bSnap.data()?.spentAmount || 0);
              const limit = Number(bSnap.data()?.monthlyLimit || 0);
              const next = Math.max(0, prev - Number(t.amount || 0));
              const pct = limit > 0 ? Math.round((next / limit) * 100) : 0;
              tx.set(
                budgetRef,
                { spentAmount: next, usedPercentage: pct, status: statusFromPct(pct), updatedAt: nowIso },
                { merge: true }
              );
            }
          }

          if (t.accountId) {
            const accRef = userRef.collection("accounts").doc(t.accountId);
            const aSnap = await tx.get(accRef);
            if (aSnap.exists) {
              const before = Number(aSnap.data()?.currentBalance || 0);
              const reverse = t.type === "income" ? -Number(t.amount) : Number(t.amount);
              const after = Math.max(0, before + reverse);
              tx.update(accRef, { currentBalance: after, updatedAt: nowIso });
              tx.set(userRef.collection("ledger_entries").doc(), {
                accountId: t.accountId,
                transactionId,
                delta: reverse,
                balanceBefore: before,
                balanceAfter: after,
                reason: "transaction_delete",
                note: "Hapus transaksi via Fio AI",
                createdAt: nowIso,
              });
            }
          }

          tx.delete(trxRef);
        });

        const msg = `Transaksi **${formatIDR(Number(previewData.amount || 0))}** berhasil dihapus dan saldo sudah dikoreksi.`;
        onMutation?.(msg);
        return { ok: true, deletedId: transactionId };
      },
    }),

    // =========================================================================
    // 3. KEUANGAN — BUDGET, TABUNGAN, UTANG, TAGIHAN RUTIN
    // =========================================================================
    set_budget_limit: tool({
      description: "Mengatur atau memperbarui batas anggaran (budget) bulanan untuk kategori tertentu.",
      parameters: z.object({
        categoryName: z.string().min(1).describe("Nama kategori budget, misal 'Makan & Minum', 'Kopi & Jajan'"),
        monthlyLimit: z.number().min(0).max(1_000_000_000).describe("Limit bulanan dalam Rupiah"),
      }),
      execute: async ({ categoryName, monthlyLimit }) => {
        const categories = await loadCollection("categories", "name");
        const resolved = resolveByNameOrId(categories, categoryName);
        if (resolved.status !== "found") {
          return {
            ok: false,
            error: `Kategori "${categoryName}" tidak ditemukan.`,
            availableCategories: categories.map((c) => c.label),
          };
        }

        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const bId = budgetIdFor(year, month, resolved.item.id);
        const bRef = userRef.collection("budgets").doc(bId);
        const snap = await bRef.get();
        const spent = Number(snap.exists ? snap.data()?.spentAmount || 0 : 0);
        const roundedLimit = Math.round(monthlyLimit);
        const pct = roundedLimit > 0 ? Math.round((spent / roundedLimit) * 100) : 0;

        await bRef.set(
          {
            categoryId: resolved.item.id,
            categoryName: resolved.item.label,
            monthlyLimit: roundedLimit,
            month,
            year,
            spentAmount: spent,
            usedPercentage: pct,
            status: statusFromPct(pct),
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );

        const msg = `Limit budget **${resolved.item.label}** bulan ini diatur menjadi **${formatIDR(roundedLimit)}**.`;
        onMutation?.(msg);
        return { ok: true, categoryName: resolved.item.label, monthlyLimit: roundedLimit, usedPercentage: pct };
      },
    }),

    manage_savings_goal: tool({
      description: "Membuat target tabungan baru, menambah setoran tabungan, atau menghapus target tabungan.",
      parameters: z.object({
        action: z.enum(["create", "add_funds", "delete"]),
        title: z.string().min(1).max(150).describe("Nama target tabungan, misal 'Laptop Baru'"),
        targetAmount: z.number().positive().optional().describe("Target nominal (wajib untuk create)"),
        amount: z.number().min(0).optional().describe("Nominal awal atau setoran tambahan"),
        confirmed: z.boolean().optional().describe("Wajib true untuk action=delete setelah user mengonfirmasi"),
      }),
      execute: async ({ action, title, targetAmount, amount, confirmed }) => {
        const nowIso = new Date().toISOString();
        if (action === "create") {
          if (!targetAmount) return { ok: false, error: "Target nominal wajib diisi untuk membuat tabungan." };
          const current = Math.round(amount || 0);
          const target = Math.round(targetAmount);
          const ref = userRef.collection("savings_goals").doc(`sav_${Date.now()}`);
          await ref.set({
            title: title.trim(),
            targetAmount: target,
            currentAmount: current,
            isCompleted: current >= target,
            createdAt: nowIso,
          });
          const msg = `Target tabungan **${title.trim()}** (${formatIDR(target)}) berhasil dibuat.`;
          onMutation?.(msg);
          return { ok: true, id: ref.id, title: title.trim(), targetAmount: target, currentAmount: current };
        }

        const goals = await loadCollection("savings_goals", "title");
        const resolved = resolveByNameOrId(goals, title);
        if (resolved.status !== "found") {
          return { ok: false, error: `Target tabungan "${title}" tidak ditemukan.`, availableGoals: goals.map((g) => g.label) };
        }

        if (action === "add_funds") {
          const addAmt = Math.round(amount || 0);
          if (addAmt <= 0) return { ok: false, error: "Nominal setoran harus lebih dari 0." };
          const nextCurrent = Number(resolved.item.data.currentAmount || 0) + addAmt;
          const targetAmt = Number(resolved.item.data.targetAmount || 0);
          await userRef.collection("savings_goals").doc(resolved.item.id).set(
            { currentAmount: nextCurrent, isCompleted: targetAmt > 0 && nextCurrent >= targetAmt },
            { merge: true }
          );
          const msg = `Setoran **${formatIDR(addAmt)}** ditambahkan ke tabungan **${resolved.item.label}** (total: ${formatIDR(nextCurrent)}).`;
          onMutation?.(msg);
          return { ok: true, title: resolved.item.label, currentAmount: nextCurrent, targetAmount: targetAmt };
        }

        if (!confirmed) {
          return {
            ok: false,
            needsConfirmation: true,
            message: `Konfirmasi dulu dengan user sebelum menghapus tabungan "${resolved.item.label}".`,
          };
        }
        await userRef.collection("savings_goals").doc(resolved.item.id).delete();
        const msg = `Target tabungan **${resolved.item.label}** berhasil dihapus.`;
        onMutation?.(msg);
        return { ok: true, deletedId: resolved.item.id };
      },
    }),

    manage_debt: tool({
      description: "Mencatat utang/piutang teman, menandai lunas, atau menghapus catatan utang.",
      parameters: z.object({
        action: z.enum(["create", "settle", "delete"]),
        friendName: z.string().min(1).max(120).describe("Nama teman"),
        amount: z.number().positive().optional().describe("Nominal utang/piutang (wajib untuk create)"),
        type: z.enum(["they_owe_me", "i_owe_them"]).optional().describe("'they_owe_me' jika teman berutang ke user, 'i_owe_them' jika user berutang"),
        description: z.string().max(200).optional().describe("Keterangan singkat"),
        confirmed: z.boolean().optional().describe("Wajib true untuk action=delete"),
      }),
      execute: async ({ action, friendName, amount, type, description, confirmed }) => {
        const nowIso = new Date().toISOString();
        if (action === "create") {
          if (!amount) return { ok: false, error: "Nominal utang/piutang wajib diisi." };
          const ref = userRef.collection("debts").doc(`debt_${Date.now()}`);
          await ref.set({
            friendName: friendName.trim(),
            amount: Math.round(amount),
            description: description?.trim() || "Catatan utang via Fio AI",
            type: type || "i_owe_them",
            isSettled: false,
            settledDate: null,
            createdAt: nowIso,
          });
          const msg = `Catatan ${type === "they_owe_me" ? "piutang dari" : "utang ke"} **${friendName.trim()}** sebesar **${formatIDR(amount)}** disimpan.`;
          onMutation?.(msg);
          return { ok: true, id: ref.id, friendName: friendName.trim(), amount: Math.round(amount) };
        }

        const debts = await loadCollection("debts", "friendName");
        const activeDebts = debts.filter((d) => action !== "settle" || !d.data.isSettled);
        const resolved = resolveByNameOrId(activeDebts.length > 0 ? activeDebts : debts, friendName);
        if (resolved.status !== "found") {
          return { ok: false, error: `Catatan utang dengan "${friendName}" tidak ditemukan.` };
        }

        if (action === "settle") {
          await userRef.collection("debts").doc(resolved.item.id).set(
            { isSettled: true, settledDate: nowIso },
            { merge: true }
          );
          const msg = `Catatan utang/piutang dengan **${resolved.item.label}** ditandai **Lunas**.`;
          onMutation?.(msg);
          return { ok: true, id: resolved.item.id, friendName: resolved.item.label, isSettled: true };
        }

        if (!confirmed) {
          return {
            ok: false,
            needsConfirmation: true,
            message: `Konfirmasi dulu dengan user sebelum menghapus catatan utang "${resolved.item.label}".`,
          };
        }
        await userRef.collection("debts").doc(resolved.item.id).delete();
        const msg = `Catatan utang dengan **${resolved.item.label}** dihapus.`;
        onMutation?.(msg);
        return { ok: true, deletedId: resolved.item.id };
      },
    }),

    manage_recurring_bill: tool({
      description: "Menambah atau menghapus tagihan rutin bulanan/tahunan (misal Kos, WiFi, Spotify).",
      parameters: z.object({
        action: z.enum(["create", "delete"]),
        name: z.string().min(1).max(150).describe("Nama tagihan rutin"),
        amount: z.number().positive().optional().describe("Nominal tagihan (wajib untuk create)"),
        dueDay: z.number().int().min(1).max(31).optional().describe("Tanggal jatuh tempo 1-31 (default 1)"),
        frequency: z.enum(["monthly", "semester", "yearly"]).optional(),
        confirmed: z.boolean().optional().describe("Wajib true untuk action=delete"),
      }),
      execute: async ({ action, name, amount, dueDay, frequency, confirmed }) => {
        if (action === "create") {
          if (!amount) return { ok: false, error: "Nominal tagihan rutin wajib diisi." };
          const ref = userRef.collection("recurring_bills").doc(`bill_${Date.now()}`);
          await ref.set({
            name: name.trim(),
            amount: Math.round(amount),
            categoryId: "cat_general",
            categoryName: "Tagihan Rutin",
            frequency: frequency || "monthly",
            dueDay: dueDay || 1,
            lastPaidDate: null,
            isActive: true,
            createdAt: new Date().toISOString(),
          });
          const msg = `Tagihan rutin **${name.trim()}** (${formatIDR(amount)}) berhasil ditambahkan.`;
          onMutation?.(msg);
          return { ok: true, id: ref.id, name: name.trim(), amount: Math.round(amount) };
        }

        const bills = await loadCollection("recurring_bills", "name");
        const resolved = resolveByNameOrId(bills, name);
        if (resolved.status !== "found") {
          return { ok: false, error: `Tagihan rutin "${name}" tidak ditemukan.` };
        }
        if (!confirmed) {
          return {
            ok: false,
            needsConfirmation: true,
            message: `Konfirmasi dulu dengan user sebelum menghapus tagihan rutin "${resolved.item.label}".`,
          };
        }
        await userRef.collection("recurring_bills").doc(resolved.item.id).delete();
        const msg = `Tagihan rutin **${resolved.item.label}** berhasil dihapus.`;
        onMutation?.(msg);
        return { ok: true, deletedId: resolved.item.id };
      },
    }),

    // =========================================================================
    // 4. AKADEMIK — TUGAS, MATA KULIAH, D-DAY
    // =========================================================================
    list_tasks: tool({
      description: "Membaca daftar tugas kuliah terbaru milik user dari Firestore.",
      parameters: z.object({
        includeDone: z.boolean().optional().describe("Sertakan tugas yang sudah selesai (default false)"),
      }),
      execute: async ({ includeDone }) => {
        const tasks = await loadCollection("tasks", "title");
        const filtered = includeDone ? tasks : tasks.filter((t) => t.data.status !== "done");
        return {
          ok: true,
          count: filtered.length,
          tasks: filtered.slice(0, 20).map((t) => ({
            id: t.id,
            title: t.label,
            courseName: String(t.data.courseName || "Umum"),
            deadline: String(t.data.deadline || ""),
            priority: String(t.data.priority || "medium"),
            status: String(t.data.status || "todo"),
            urgencyScore: Number(t.data.urgencyScore || 0),
          })),
        };
      },
    }),

    create_task: tool({
      description: "Membuat tugas kuliah baru lengkap dengan deadline, prioritas, estimasi jam, dan skor urgensi otomatis.",
      parameters: z.object({
        title: z.string().min(1).max(200).describe("Judul tugas kuliah"),
        courseName: z.string().max(120).optional().describe("Nama mata kuliah (opsional)"),
        deadlineIso: z.string().describe("Tanggal & waktu deadline dalam format ISO-8601 (misal 2026-12-10T23:59:00+07:00)"),
        priority: z.enum(["low", "medium", "high"]).optional().describe("Prioritas tugas (default medium)"),
        estimatedHours: z.number().min(0.5).max(100).optional().describe("Estimasi durasi pengerjaan dalam jam (default 2)"),
        description: z.string().max(500).optional().describe("Catatan tambahan opsional"),
      }),
      execute: async ({ title, courseName, deadlineIso, priority, estimatedHours, description }) => {
        const courses = await loadCollection("courses", "name");
        const matchedCourse = courseName ? resolveByNameOrId(courses, courseName) : { status: "not_found" as const };
        const courseId = matchedCourse.status === "found" ? matchedCourse.item.id : "general";
        const resolvedCourseName = matchedCourse.status === "found" ? matchedCourse.item.label : courseName?.trim() || "Kuliah Umum";
        const resolvedCourseColor = matchedCourse.status === "found" ? String(matchedCourse.item.data.color || "#B69CFF") : "#B69CFF";

        const parsedDate = new Date(deadlineIso);
        const safeDeadline = Number.isNaN(parsedDate.getTime())
          ? new Date(Date.now() + 48 * 3600 * 1000).toISOString()
          : parsedDate.toISOString();
        const prio = priority || "medium";
        const hours = estimatedHours || 2;
        const urgencyScore = UrgencyService.calculateScore({
          deadline: safeDeadline,
          priority: prio,
          estimatedHours: hours,
        });

        const nowIso = new Date().toISOString();
        const ref = userRef.collection("tasks").doc(`task_${Date.now()}`);
        await ref.set({
          title: title.trim(),
          courseId,
          courseName: resolvedCourseName,
          courseColor: resolvedCourseColor,
          description: description?.trim() || null,
          deadline: safeDeadline,
          priority: prio,
          estimatedHours: hours,
          status: "todo",
          urgencyScore,
          subtasks: [],
          completedSubtasksCount: 0,
          totalSubtasksCount: 0,
          createdAt: nowIso,
          updatedAt: nowIso,
        });

        const msg = `Tugas **${title.trim()}** (${resolvedCourseName}) berhasil ditambahkan (urgensi ${Math.round(urgencyScore)}/100).`;
        onMutation?.(msg);
        return { ok: true, id: ref.id, title: title.trim(), deadline: safeDeadline, urgencyScore };
      },
    }),

    update_task: tool({
      description: "Memperbarui tugas kuliah (tandai selesai/todo/in_progress, ubah judul, deadline, prioritas, atau tambah subtask).",
      parameters: z.object({
        taskQuery: z.string().min(1).describe("Judul atau ID tugas yang akan diubah"),
        title: z.string().min(1).max(200).optional(),
        status: z.enum(["todo", "in_progress", "done"]).optional().describe("Ubah status tugas"),
        priority: z.enum(["low", "medium", "high"]).optional(),
        deadlineIso: z.string().optional(),
        addSubtaskTitle: z.string().max(200).optional().describe("Tambah 1 langkah subtask baru ke tugas ini"),
      }),
      execute: async ({ taskQuery, title, status, priority, deadlineIso, addSubtaskTitle }) => {
        const tasks = await loadCollection("tasks", "title");
        const resolved = resolveByNameOrId(tasks, taskQuery);
        if (resolved.status === "not_found") {
          return { ok: false, error: `Tugas "${taskQuery}" tidak ditemukan.`, availableTasks: tasks.slice(0, 10).map((t) => t.label) };
        }
        if (resolved.status === "ambiguous") {
          return { ok: false, ambiguous: true, error: `Ada beberapa tugas mirip "${taskQuery}".`, candidates: resolved.candidates };
        }

        const existing = resolved.item.data;
        const nextDeadline = deadlineIso && !Number.isNaN(new Date(deadlineIso).getTime())
          ? new Date(deadlineIso).toISOString()
          : String(existing.deadline || new Date().toISOString());
        const nextPriority = (priority || existing.priority || "medium") as "low" | "medium" | "high";
        const nextHours = Number(existing.estimatedHours || 2);
        const urgencyScore = UrgencyService.calculateScore({
          deadline: nextDeadline,
          priority: nextPriority,
          estimatedHours: nextHours,
        });

        const updates: Record<string, unknown> = {
          updatedAt: new Date().toISOString(),
          urgencyScore,
        };
        if (title) updates.title = title.trim();
        if (status) updates.status = status;
        if (priority) updates.priority = priority;
        if (deadlineIso) updates.deadline = nextDeadline;

        if (addSubtaskTitle?.trim()) {
          const prevSubs = Array.isArray(existing.subtasks) ? existing.subtasks : [];
          const nextSubs = [
            ...prevSubs,
            {
              id: `sub_${Date.now()}`,
              taskId: resolved.item.id,
              title: addSubtaskTitle.trim(),
              isDone: false,
              order: prevSubs.length,
            },
          ];
          updates.subtasks = nextSubs;
          updates.totalSubtasksCount = nextSubs.length;
        }

        await userRef.collection("tasks").doc(resolved.item.id).set(updates, { merge: true });
        const msg = `Tugas **${title?.trim() || resolved.item.label}** berhasil diperbarui${status ? ` (status: ${status})` : ""}.`;
        onMutation?.(msg);
        return { ok: true, id: resolved.item.id, title: title?.trim() || resolved.item.label, status: status || existing.status };
      },
    }),

    delete_task: tool({
      description: "Menghapus tugas kuliah. WAJIB meminta konfirmasi user terlebih dahulu sebelum mengirim confirmed=true.",
      parameters: z.object({
        taskQuery: z.string().min(1).describe("Judul atau ID tugas"),
        confirmed: z.boolean().describe("Harus true HANYA setelah user mengonfirmasi penghapusan"),
      }),
      execute: async ({ taskQuery, confirmed }) => {
        const tasks = await loadCollection("tasks", "title");
        const resolved = resolveByNameOrId(tasks, taskQuery);
        if (resolved.status !== "found") {
          return { ok: false, error: `Tugas "${taskQuery}" tidak ditemukan atau ambigu.` };
        }
        if (!confirmed) {
          return {
            ok: false,
            needsConfirmation: true,
            message: `Tanyakan konfirmasi dulu ke user sebelum menghapus tugas "${resolved.item.label}".`,
          };
        }
        await userRef.collection("tasks").doc(resolved.item.id).delete();
        const msg = `Tugas **${resolved.item.label}** berhasil dihapus.`;
        onMutation?.(msg);
        return { ok: true, deletedId: resolved.item.id, title: resolved.item.label };
      },
    }),

    manage_course: tool({
      description: "Menambah, mengubah SKS/nama, atau menghapus mata kuliah.",
      parameters: z.object({
        action: z.enum(["create", "update", "delete"]),
        courseQuery: z.string().min(1).max(150).describe("Nama mata kuliah (atau ID untuk update/delete)"),
        newName: z.string().min(1).max(150).optional(),
        sks: z.number().int().min(1).max(12).optional(),
        confirmed: z.boolean().optional().describe("Wajib true untuk action=delete"),
      }),
      execute: async ({ action, courseQuery, newName, sks, confirmed }) => {
        const nowIso = new Date().toISOString();
        if (action === "create") {
          const ref = userRef.collection("courses").doc(`course_${Date.now()}`);
          await ref.set({
            name: courseQuery.trim(),
            sks: sks || 3,
            color: "#B69CFF",
            schedules: [],
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          const msg = `Mata kuliah **${courseQuery.trim()}** (${sks || 3} SKS) berhasil ditambahkan.`;
          onMutation?.(msg);
          return { ok: true, id: ref.id, name: courseQuery.trim(), sks: sks || 3 };
        }

        const courses = await loadCollection("courses", "name");
        const resolved = resolveByNameOrId(courses, courseQuery);
        if (resolved.status !== "found") {
          return { ok: false, error: `Mata kuliah "${courseQuery}" tidak ditemukan.` };
        }

        if (action === "update") {
          const patch: Record<string, unknown> = { updatedAt: nowIso };
          if (newName) patch.name = newName.trim();
          if (sks) patch.sks = sks;
          await userRef.collection("courses").doc(resolved.item.id).set(patch, { merge: true });
          const msg = `Mata kuliah **${newName?.trim() || resolved.item.label}** berhasil diperbarui.`;
          onMutation?.(msg);
          return { ok: true, id: resolved.item.id, name: newName?.trim() || resolved.item.label };
        }

        if (!confirmed) {
          return {
            ok: false,
            needsConfirmation: true,
            message: `Tanyakan konfirmasi dulu ke user sebelum menghapus mata kuliah "${resolved.item.label}".`,
          };
        }
        await userRef.collection("courses").doc(resolved.item.id).delete();
        const msg = `Mata kuliah **${resolved.item.label}** berhasil dihapus.`;
        onMutation?.(msg);
        return { ok: true, deletedId: resolved.item.id };
      },
    }),

    set_dday_event: tool({
      description: "Mengatur atau mengubah target countdown D-Day (misal UTS, UAS, Sidang Skripsi).",
      parameters: z.object({
        title: z.string().min(1).max(120).describe("Judul target, misal 'UAS Semester 5'"),
        targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format harus YYYY-MM-DD").describe("Tanggal target YYYY-MM-DD"),
      }),
      execute: async ({ title, targetDate }) => {
        const ddayEvent = {
          title: title.trim(),
          targetDate,
          updatedAt: new Date().toISOString(),
        };
        await userRef.set({ ddayEvent, updatedAt: new Date().toISOString() }, { merge: true });
        const msg = `Target D-Day diatur ke **${title.trim()}** (${targetDate}).`;
        onMutation?.(msg);
        return { ok: true, ddayEvent };
      },
    }),

    // =========================================================================
    // 5. CAREER & PORTOFOLIO (PIPELINE, JADWAL ANTI-BENTROK KELAS, PORTOFOLIO & SKILL)
    // =========================================================================
    list_career_opportunities: tool({
      description:
        "Membaca daftar peluang karier (magang, beasiswa, lomba, part-time) milik user beserta cek bentrok jadwal interview terhadap jadwal kuliah.",
      parameters: z.object({
        stage: z
          .enum(["all", "wishlist", "applied", "test_interview", "offer", "accepted", "rejected"])
          .optional()
          .describe("Filter tahap pipeline (default: all)"),
      }),
      execute: async ({ stage }) => {
        const [oppsSnap, coursesSnap] = await Promise.all([
          userRef.collection("career_opportunities").get(),
          userRef.collection("courses").get(),
        ]);
        const courses: Course[] = coursesSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Course, "id">),
        }));
        const allOpps: Record<string, unknown>[] = oppsSnap.docs.map((d) => ({
          ...(d.data() as Record<string, unknown>),
          id: d.id,
        }));
        const filtered =
          stage && stage !== "all"
            ? allOpps.filter((o) => o.stage === stage)
            : allOpps;

        const items = filtered.slice(0, 25).map((o) => {
          const interviewDate = typeof o.interviewDate === "string" ? o.interviewDate : null;
          const duration = Number(o.interviewDurationMinutes || 60);
          const conflicts = interviewDate
            ? detectClassScheduleConflicts(interviewDate, courses, duration)
            : [];
          return {
            id: o.id,
            company: o.company,
            role: o.role,
            type: o.type,
            stage: o.stage,
            deadline: o.deadline || null,
            interviewDate,
            estimatedStipend: o.estimatedStipend || null,
            scheduleConflicts: conflicts,
          };
        });

        return { ok: true, count: items.length, opportunities: items };
      },
    }),

    create_career_opportunity: tool({
      description:
        "Menambahkan peluang karier baru (magang, beasiswa, lomba, freelance, part-time). Jika interviewDate diisi, otomatis mengecek bentrok terhadap jadwal kuliah user.",
      parameters: z.object({
        company: z.string().min(1).max(120).describe("Nama perusahaan / penyelenggara, misal 'GoTo', 'Shopee', 'LPDP'"),
        role: z.string().min(1).max(150).describe("Posisi atau judul program, misal 'Frontend Engineer Intern'"),
        type: z
          .enum(["internship", "scholarship", "competition", "part_time", "freelance", "full_time"])
          .optional()
          .describe("Jenis peluang (default: internship)"),
        stage: z
          .enum(["wishlist", "applied", "test_interview", "offer", "accepted", "rejected"])
          .optional()
          .describe("Tahap pipeline (default: wishlist)"),
        workMode: z.enum(["remote", "hybrid", "onsite"]).optional(),
        location: z.string().max(120).optional(),
        deadlineIso: z.string().optional().describe("Batas daftar ISO / YYYY-MM-DD"),
        interviewDateIso: z
          .string()
          .optional()
          .describe("Jadwal tes/interview format ISO lokal YYYY-MM-DDTHH:mm (WIB)"),
        interviewDurationMinutes: z.number().int().min(15).max(480).optional(),
        estimatedStipend: z.number().min(0).max(500_000_000).optional().describe("Estimasi uang saku / hadiah dalam Rupiah"),
        sourceUrl: z.string().max(400).optional(),
        notes: z.string().max(500).optional(),
      }),
      execute: async ({
        company,
        role,
        type,
        stage,
        workMode,
        location,
        deadlineIso,
        interviewDateIso,
        interviewDurationMinutes,
        estimatedStipend,
        sourceUrl,
        notes,
      }) => {
        const nowIso = new Date().toISOString();
        const duration = interviewDurationMinutes || 60;
        const resolvedStage = stage || (interviewDateIso ? "test_interview" : "wishlist");

        let scheduleConflicts: ReturnType<typeof detectClassScheduleConflicts> = [];
        let suggestedFreeSlots: string[] = [];

        if (interviewDateIso) {
          const coursesSnap = await userRef.collection("courses").get();
          const courses: Course[] = coursesSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Course, "id">),
          }));
          scheduleConflicts = detectClassScheduleConflicts(interviewDateIso, courses, duration);
          if (scheduleConflicts.length > 0) {
            suggestedFreeSlots = suggestFreeSlotsForDay(interviewDateIso, courses, duration);
          }
        }

        const ref = userRef.collection("career_opportunities").doc(`opp_${Date.now()}`);
        await ref.set({
          company: company.trim(),
          role: role.trim(),
          type: type || "internship",
          stage: resolvedStage,
          workMode: workMode || "hybrid",
          location: location?.trim() || null,
          deadline: deadlineIso || null,
          interviewDate: interviewDateIso || null,
          interviewDurationMinutes: duration,
          estimatedStipend: estimatedStipend ? Math.round(estimatedStipend) : null,
          sourceUrl: sourceUrl?.trim() || null,
          notes: notes?.trim() || null,
          checklist: [
            { id: "chk_cv", label: "CV / Resume terbaru", isDone: false },
            { id: "chk_port", label: "Portofolio / GitHub relevan", isDone: false },
          ],
          createdAt: nowIso,
          updatedAt: nowIso,
        });

        const conflictSummary =
          scheduleConflicts.length > 0
            ? ` ⚠️ PERINGATAN BENTROK KULIAH: ${scheduleConflicts
                .map((c) => `${c.courseName} (${c.startTime}-${c.endTime})`)
                .join(", ")}.`
            : "";

        const msg = `Peluang **${role.trim()} — ${company.trim()}** (tahap: ${resolvedStage}) berhasil disimpan.${conflictSummary}`;
        onMutation?.(msg);

        return {
          ok: true,
          id: ref.id,
          company: company.trim(),
          role: role.trim(),
          stage: resolvedStage,
          hasClassConflict: scheduleConflicts.length > 0,
          scheduleConflicts,
          suggestedFreeSlots,
        };
      },
    }),

    update_career_opportunity: tool({
      description:
        "Memperbarui tahap, jadwal interview/tes, deadline, atau uang saku pada peluang karier yang sudah ada. Otomatis cek bentrok kelas kuliah jika jadwal interview diubah.",
      parameters: z.object({
        opportunityQuery: z.string().min(1).describe("Nama perusahaan, role, atau ID peluang karier"),
        stage: z
          .enum(["wishlist", "applied", "test_interview", "offer", "accepted", "rejected"])
          .optional(),
        deadlineIso: z.string().optional(),
        interviewDateIso: z
          .string()
          .optional()
          .describe("Jadwal tes/interview baru format YYYY-MM-DDTHH:mm (WIB)"),
        interviewDurationMinutes: z.number().int().min(15).max(480).optional(),
        estimatedStipend: z.number().min(0).max(500_000_000).optional(),
        notes: z.string().max(500).optional(),
      }),
      execute: async ({
        opportunityQuery,
        stage,
        deadlineIso,
        interviewDateIso,
        interviewDurationMinutes,
        estimatedStipend,
        notes,
      }) => {
        const snap = await userRef.collection("career_opportunities").get();
        const docs: NamedDoc[] = snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            label: `${String(data.company || "")} ${String(data.role || "")}`.trim() || d.id,
            data,
          };
        });
        const resolved = resolveByNameOrId(docs, opportunityQuery);
        if (resolved.status !== "found") {
          return {
            ok: false,
            error:
              resolved.status === "ambiguous"
                ? `Ditemukan beberapa peluang cocok untuk "${opportunityQuery}".`
                : `Peluang karier "${opportunityQuery}" tidak ditemukan.`,
            candidates: resolved.status === "ambiguous" ? resolved.candidates : undefined,
          };
        }

        const updates: Record<string, unknown> = { updatedAt: new Date().toISOString() };
        if (stage) updates.stage = stage;
        if (deadlineIso !== undefined) updates.deadline = deadlineIso;
        if (interviewDateIso !== undefined) updates.interviewDate = interviewDateIso;
        if (interviewDurationMinutes !== undefined)
          updates.interviewDurationMinutes = interviewDurationMinutes;
        if (estimatedStipend !== undefined)
          updates.estimatedStipend = Math.round(estimatedStipend);
        if (notes !== undefined) updates.notes = notes.trim();

        const effectiveInterview =
          interviewDateIso !== undefined
            ? interviewDateIso
            : typeof resolved.item.data.interviewDate === "string"
              ? resolved.item.data.interviewDate
              : null;
        const effectiveDuration =
          interviewDurationMinutes || Number(resolved.item.data.interviewDurationMinutes || 60);

        let scheduleConflicts: ReturnType<typeof detectClassScheduleConflicts> = [];
        let suggestedFreeSlots: string[] = [];
        if (effectiveInterview) {
          const coursesSnap = await userRef.collection("courses").get();
          const courses: Course[] = coursesSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Course, "id">),
          }));
          scheduleConflicts = detectClassScheduleConflicts(
            effectiveInterview,
            courses,
            effectiveDuration
          );
          if (scheduleConflicts.length > 0) {
            suggestedFreeSlots = suggestFreeSlotsForDay(
              effectiveInterview,
              courses,
              effectiveDuration
            );
          }
        }

        await userRef
          .collection("career_opportunities")
          .doc(resolved.item.id)
          .set(updates, { merge: true });

        const msg = `Peluang **${resolved.item.label}** berhasil diperbarui${stage ? ` (tahap: ${stage})` : ""}.`;
        onMutation?.(msg);

        return {
          ok: true,
          id: resolved.item.id,
          label: resolved.item.label,
          stage: stage || resolved.item.data.stage,
          hasClassConflict: scheduleConflicts.length > 0,
          scheduleConflicts,
          suggestedFreeSlots,
        };
      },
    }),

    delete_career_opportunity: tool({
      description:
        "Menghapus peluang karier dari pipeline. WAJIB meminta konfirmasi user terlebih dahulu sebelum mengirim confirmed=true.",
      parameters: z.object({
        opportunityQuery: z.string().min(1).describe("Nama perusahaan, role, atau ID peluang karier"),
        confirmed: z.boolean().describe("Harus true HANYA setelah user mengonfirmasi penghapusan"),
      }),
      execute: async ({ opportunityQuery, confirmed }) => {
        const snap = await userRef.collection("career_opportunities").get();
        const docs: NamedDoc[] = snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            label: `${String(data.company || "")} ${String(data.role || "")}`.trim() || d.id,
            data,
          };
        });
        const resolved = resolveByNameOrId(docs, opportunityQuery);
        if (resolved.status !== "found") {
          return {
            ok: false,
            error: `Peluang karier "${opportunityQuery}" tidak ditemukan atau ambigu.`,
            candidates: resolved.status === "ambiguous" ? resolved.candidates : undefined,
          };
        }
        if (!confirmed) {
          return {
            ok: false,
            needsConfirmation: true,
            message: `Tanyakan konfirmasi dulu ke user sebelum menghapus peluang "${resolved.item.label}".`,
          };
        }
        await userRef.collection("career_opportunities").doc(resolved.item.id).delete();
        const msg = `Peluang karier **${resolved.item.label}** berhasil dihapus.`;
        onMutation?.(msg);
        return { ok: true, deletedId: resolved.item.id, label: resolved.item.label };
      },
    }),

    manage_career_portfolio_and_skill: tool({
      description:
        "Menambah, memperbarui, atau menghapus item Portofolio (proyek/sertifikat/organisasi/prestasi) maupun target Skill karier.",
      parameters: z.object({
        target: z.enum(["portfolio", "skill"]),
        action: z.enum(["create", "update", "delete"]),
        name: z.string().min(1).max(150).describe("Judul portofolio atau nama skill"),
        category: z.string().max(60).optional().describe("Kategori (portfolio: project/certificate/organization/achievement; skill: Frontend/Backend/Data/UI-UX/Umum)"),
        description: z.string().max(500).optional().describe("Ringkasan / dampak proyek (khusus portfolio)"),
        impactMetric: z.string().max(160).optional().describe("Dampak terukur (khusus portfolio)"),
        linkUrl: z.string().max(300).optional().describe("Tautan GitHub/Demo/Sertifikat (khusus portfolio)"),
        level: z.enum(["learning", "practicing", "job_ready"]).optional().describe("Level skill"),
        targetHours: z.number().int().min(1).max(500).optional().describe("Target jam latihan skill"),
        addLoggedHours: z.number().min(0).max(200).optional().describe("Tambah jam latihan skill"),
        confirmed: z.boolean().optional().describe("Wajib true untuk action=delete setelah konfirmasi user"),
      }),
      execute: async ({
        target,
        action,
        name,
        category,
        description,
        impactMetric,
        linkUrl,
        level,
        targetHours,
        addLoggedHours,
        confirmed,
      }) => {
        const nowIso = new Date().toISOString();

        if (target === "portfolio") {
          if (action === "create") {
            const validCat = ["project", "certificate", "organization", "achievement"].includes(
              category || ""
            )
              ? category
              : "project";
            const ref = userRef.collection("career_portfolio").doc(`port_${Date.now()}`);
            await ref.set({
              title: name.trim(),
              category: validCat,
              description: description?.trim() || "Proyek portofolio mahasiswa",
              impactMetric: impactMetric?.trim() || null,
              linkUrl: linkUrl?.trim() || null,
              skills: [],
              createdAt: nowIso,
              updatedAt: nowIso,
            });
            const msg = `Portofolio **${name.trim()}** berhasil ditambahkan.`;
            onMutation?.(msg);
            return { ok: true, id: ref.id, title: name.trim(), category: validCat };
          }

          const items = await loadCollection("career_portfolio", "title");
          const resolved = resolveByNameOrId(items, name);
          if (resolved.status !== "found") {
            return { ok: false, error: `Item portofolio "${name}" tidak ditemukan.` };
          }

          if (action === "update") {
            const patch: Record<string, unknown> = { updatedAt: nowIso };
            if (description !== undefined) patch.description = description.trim();
            if (impactMetric !== undefined) patch.impactMetric = impactMetric.trim();
            if (linkUrl !== undefined) patch.linkUrl = linkUrl.trim();
            await userRef.collection("career_portfolio").doc(resolved.item.id).set(patch, { merge: true });
            const msg = `Portofolio **${resolved.item.label}** berhasil diperbarui.`;
            onMutation?.(msg);
            return { ok: true, id: resolved.item.id, title: resolved.item.label };
          }

          if (!confirmed) {
            return {
              ok: false,
              needsConfirmation: true,
              message: `Tanyakan konfirmasi dulu ke user sebelum menghapus portofolio "${resolved.item.label}".`,
            };
          }
          await userRef.collection("career_portfolio").doc(resolved.item.id).delete();
          const msg = `Portofolio **${resolved.item.label}** berhasil dihapus.`;
          onMutation?.(msg);
          return { ok: true, deletedId: resolved.item.id };
        }

        // target === "skill"
        if (action === "create") {
          const ref = userRef.collection("career_skills").doc(`skill_${Date.now()}`);
          await ref.set({
            name: name.trim(),
            category: category?.trim() || "Teknis",
            level: level || "learning",
            targetHours: targetHours || 20,
            loggedHours: addLoggedHours || 0,
            updatedAt: nowIso,
          });
          const msg = `Skill **${name.trim()}** ditambahkan ke roadmap karier.`;
          onMutation?.(msg);
          return { ok: true, id: ref.id, name: name.trim(), level: level || "learning" };
        }

        const skills = await loadCollection("career_skills", "name");
        const resolved = resolveByNameOrId(skills, name);
        if (resolved.status !== "found") {
          return { ok: false, error: `Skill "${name}" tidak ditemukan.` };
        }

        if (action === "update") {
          const prevHours = Number(resolved.item.data.loggedHours || 0);
          const nextHours = addLoggedHours ? prevHours + addLoggedHours : prevHours;
          const patch: Record<string, unknown> = { updatedAt: nowIso, loggedHours: nextHours };
          if (level) patch.level = level;
          if (targetHours) patch.targetHours = targetHours;
          await userRef.collection("career_skills").doc(resolved.item.id).set(patch, { merge: true });
          const msg = `Skill **${resolved.item.label}** diperbarui (${nextHours} jam latihan${level ? `, level: ${level}` : ""}).`;
          onMutation?.(msg);
          return { ok: true, id: resolved.item.id, name: resolved.item.label, loggedHours: nextHours };
        }

        if (!confirmed) {
          return {
            ok: false,
            needsConfirmation: true,
            message: `Tanyakan konfirmasi dulu ke user sebelum menghapus skill "${resolved.item.label}".`,
          };
        }
        await userRef.collection("career_skills").doc(resolved.item.id).delete();
        const msg = `Skill **${resolved.item.label}** berhasil dihapus.`;
        onMutation?.(msg);
        return { ok: true, deletedId: resolved.item.id };
      },
    }),
  };
}
