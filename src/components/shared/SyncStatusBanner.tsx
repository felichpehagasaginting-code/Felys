"use client";

import { AlertCircle, RotateCcw, X } from "lucide-react";
import { useDataStore } from "@/stores/use-data-store";
import { formatSyncContextLabel } from "@/lib/error-messages";

/**
 * Banner jujur (Nielsen #1, #2 & #9):
 * Kalau penulisan ke cloud gagal, user tahu konteks dalam bahasa manusia
 * serta punya aksi cepat untuk memuat ulang/menyinkronkan ulang.
 */
export function SyncStatusBanner() {
  const syncError = useDataStore((s) => s.syncError);
  const clearSyncError = useDataStore((s) => s.clearSyncError);

  if (!syncError) return null;

  const actionLabel = formatSyncContextLabel(syncError.context);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 bottom-[calc(6rem+env(safe-area-inset-bottom,0px))] lg:bottom-6"
    >
      <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-900 shadow-lg">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold">Perubahan belum tersimpan ke cloud</p>
          <p className="mt-0.5 text-[11px] leading-relaxed">
            Data masih aman di perangkat ini. Proses terakhir gagal saat{" "}
            <span className="font-semibold">{actionLabel}</span>. Periksa koneksi lalu coba lagi.
          </p>
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-900/10 px-2.5 py-1 text-[11px] font-bold text-amber-950 hover:bg-amber-900/20 transition-colors"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Muat ulang
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={clearSyncError}
          aria-label="Tutup peringatan sinkronisasi"
          className="rounded-lg p-1 hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
