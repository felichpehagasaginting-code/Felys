import { describe, it, expect } from "vitest";
import { backupImportSchema, parseCsvTransactions } from "./backup-import";

describe("backupImportSchema", () => {
  it("accepts a valid Felys export v1 payload", () => {
    const parsed = backupImportSchema.safeParse({
      app: "Felys",
      exportVersion: 1,
      data: {
        accounts: [{ id: "acc_1", name: "Superbank", currentBalance: 15558000 }],
      },
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects payloads from unknown apps", () => {
    const parsed = backupImportSchema.safeParse({
      app: "OtherApp",
      exportVersion: 1,
      data: {},
    });
    expect(parsed.success).toBe(false);
  });
});

describe("parseCsvTransactions", () => {
  it("parses Indonesian semicolon CSV with debit/kredit columns", () => {
    const csv = [
      "Tanggal;Keterangan;Debit;Kredit;Kategori",
      "2026-12-01;Ayam Geprek;22.000;;Makan & Minum",
      "2026-12-02;Uang Saku;;1.500.000;Uang Saku",
    ].join("\n");

    const rows = parseCsvTransactions(csv);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      note: "Ayam Geprek",
      amount: 22000,
      type: "expense",
      categoryName: "Makan & Minum",
    });
    expect(rows[1]).toMatchObject({
      note: "Uang Saku",
      amount: 1500000,
      type: "income",
      categoryName: "Uang Saku",
    });
  });

  it("parses comma CSV with signed amount column", () => {
    const csv = [
      "Date,Note,Amount,Type",
      "2026-12-03,Kopi Susu,-25000,expense",
      "2026-12-04,Freelance,500000,income",
    ].join("\n");

    const rows = parseCsvTransactions(csv);
    expect(rows).toHaveLength(2);
    expect(rows[0].amount).toBe(25000);
    expect(rows[0].type).toBe("expense");
    expect(rows[1].amount).toBe(500000);
    expect(rows[1].type).toBe("income");
  });
});
