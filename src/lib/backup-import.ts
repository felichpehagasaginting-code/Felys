import { z } from "zod";
import { TransactionType } from "@/types/finance";

export const IMPORTABLE_COLLECTIONS = [
  "courses",
  "tasks",
  "categories",
  "transactions",
  "budgets",
  "accounts",
  "savings_goals",
  "recurring_bills",
  "debts",
  "notes",
  "career_opportunities",
  "career_portfolio",
  "career_skills",
] as const;

export type ImportableCollection = (typeof IMPORTABLE_COLLECTIONS)[number];

const recordWithIdSchema = z
  .object({
    id: z.string().min(1).max(160),
  })
  .passthrough();

export const backupImportSchema = z.object({
  app: z.literal("Felys"),
  exportVersion: z.literal(1),
  data: z.record(z.string(), z.array(recordWithIdSchema).max(2000)),
});

export interface ParsedCsvTransaction {
  date: string;
  note: string;
  amount: number;
  type: TransactionType;
  categoryName: string;
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === "," || ch === ";") && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseNumericAmount(raw: string): number {
  const cleaned = raw
    .replace(/rp\.?/gi, "")
    .replace(/\s+/g, "")
    .replace(/\.(?=\d{3}(\D|$))/g, "")
    .replace(/,(?=\d{2}$)/, ".");
  const num = Number(cleaned.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(num) ? Math.round(num) : 0;
}

/**
 * Mem-parse file CSV mutasi bank/e-wallet atau spreadsheet sederhana menjadi daftar transaksi.
 * Mendukung delimiter koma (,) atau titik koma (;) dan header Indonesia/Inggris.
 */
export function parseCsvTransactions(csvText: string): ParsedCsvTransaction[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const dateIdx = headers.findIndex((h) => /(tanggal|date|waktu)/.test(h));
  const noteIdx = headers.findIndex((h) => /(keterangan|deskripsi|note|memo|uraian)/.test(h));
  const amountIdx = headers.findIndex((h) => /(nominal|amount|jumlah|nilai)/.test(h));
  const debitIdx = headers.findIndex((h) => /(debit|keluar|pengeluaran)/.test(h));
  const creditIdx = headers.findIndex((h) => /(kredit|credit|masuk|pemasukan)/.test(h));
  const typeIdx = headers.findIndex((h) => /(tipe|type|jenis)/.test(h));
  const catIdx = headers.findIndex((h) => /(kategori|category)/.test(h));

  const out: ParsedCsvTransaction[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 2) continue;

    let amount = 0;
    let type: TransactionType = "expense";

    if (amountIdx >= 0 && cols[amountIdx]) {
      const rawNum = parseNumericAmount(cols[amountIdx]);
      if (rawNum < 0) {
        amount = Math.abs(rawNum);
        type = "expense";
      } else {
        amount = rawNum;
        if (typeIdx >= 0 && /(masuk|income|kredit|credit)/i.test(cols[typeIdx] || "")) {
          type = "income";
        }
      }
    } else {
      const debit = debitIdx >= 0 ? Math.abs(parseNumericAmount(cols[debitIdx] || "")) : 0;
      const credit = creditIdx >= 0 ? Math.abs(parseNumericAmount(cols[creditIdx] || "")) : 0;
      if (credit > 0) {
        amount = credit;
        type = "income";
      } else if (debit > 0) {
        amount = debit;
        type = "expense";
      }
    }

    if (amount <= 0) continue;

    const rawDate = dateIdx >= 0 ? cols[dateIdx] : "";
    const parsedDate = rawDate ? new Date(rawDate) : new Date();
    const isoDate = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const note = (noteIdx >= 0 ? cols[noteIdx] : cols[1]) || "Transaksi CSV";
    const categoryName = (catIdx >= 0 ? cols[catIdx] : "") || "Umum";

    out.push({
      date: isoDate,
      note: note.slice(0, 200),
      amount,
      type,
      categoryName: categoryName.slice(0, 80),
    });
  }

  return out;
}
