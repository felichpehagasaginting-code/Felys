"use client";

import React, { useRef, useState } from "react";
import { Download, Upload, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuthStore } from "@/stores/use-auth-store";
import { useDataStore } from "@/stores/use-data-store";
import { parseCsvTransactions } from "@/lib/backup-import";
import { getUserFriendlyError } from "@/lib/error-messages";
import { toast } from "sonner";

/**
 * Kartu Portabilitas Data di Pengaturan (Upgrade #9 & #10):
 * - Export Backup JSON
 * - Restore Backup JSON (/api/user/import)
 * - Import Mutasi CSV massal
 */
export function DataPortabilityCard() {
  const { user } = useAuthStore();
  const { addTransaction, categories } = useDataStore();
  const [isExporting, setIsExporting] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isImportingCsv, setIsImportingCsv] = useState(false);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  const handleExportBackup = async () => {
    if (!user || isExporting) return;
    setIsExporting(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/user/export", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        throw new Error(json?.error?.message || "Gagal mengunduh backup data.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `felys-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("Backup JSON berhasil diunduh.");
    } catch (err) {
      const friendly = getUserFriendlyError(err, "mengunduh backup");
      toast.error(friendly.title, { description: friendly.description });
    } finally {
      setIsExporting(false);
    }
  };

  const handleRestoreJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;

    setIsRestoring(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const token = await user.getIdToken();
      const res = await fetch("/api/user/import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(parsed),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.error?.message || "Gagal memulihkan backup.");
      }
      toast.success(json.message || "Backup berhasil dipulihkan!");
    } catch (err) {
      const friendly = getUserFriendlyError(err, "memulihkan backup JSON");
      toast.error(friendly.title, { description: friendly.description });
    } finally {
      setIsRestoring(false);
    }
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setIsImportingCsv(true);
    try {
      const text = await file.text();
      const rows = parseCsvTransactions(text);
      if (rows.length === 0) {
        toast.error("Tidak ada baris transaksi valid ditemukan di file CSV.");
        return;
      }

      const limited = rows.slice(0, 100);
      for (const row of limited) {
        const matchedCat = categories.find(
          (c) => c.name.toLowerCase() === row.categoryName.toLowerCase()
        );
        await addTransaction({
          type: row.type,
          amount: row.amount,
          categoryId: matchedCat?.id || "cat_general",
          categoryName: matchedCat?.name || row.categoryName,
          note: row.note,
          date: row.date,
        });
      }

      toast.success(`${limited.length} transaksi dari CSV berhasil diimpor!`);
    } catch (err) {
      const friendly = getUserFriendlyError(err, "mengimpor CSV mutasi");
      toast.error(friendly.title, { description: friendly.description });
    } finally {
      setIsImportingCsv(false);
    }
  };

  return (
    <div className="p-5 sm:p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
      <div>
        <h3 className="text-base font-extrabold text-foreground">
          Portabilitas & Backup Data
        </h3>
        <p className="text-xs text-muted mt-1 leading-relaxed">
          Unduh salinan lengkap data akunmu (JSON), pulihkan dari backup lama, atau impor mutasi bank/e-wallet dalam format CSV.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          isLoading={isExporting}
          loadingText="Menyiapkan..."
          disabled={!user}
          onClick={handleExportBackup}
          className="rounded-xl"
        >
          <Download className="w-4 h-4" />
          <span>Export Backup (JSON)</span>
        </Button>

        <Button
          type="button"
          size="sm"
          variant="secondary"
          isLoading={isRestoring}
          loadingText="Memulihkan..."
          disabled={!user}
          onClick={() => jsonInputRef.current?.click()}
          className="rounded-xl"
        >
          <Upload className="w-4 h-4" />
          <span>Restore Backup (JSON)</span>
        </Button>

        <Button
          type="button"
          size="sm"
          variant="finance"
          isLoading={isImportingCsv}
          loadingText="Mengimpor CSV..."
          onClick={() => csvInputRef.current?.click()}
          className="rounded-xl"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Import Mutasi (CSV)</span>
        </Button>

        <input
          ref={jsonInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleRestoreJson}
          className="hidden"
        />
        <input
          ref={csvInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleImportCsv}
          className="hidden"
        />
      </div>
    </div>
  );
}
