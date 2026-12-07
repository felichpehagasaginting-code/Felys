"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CloudUpload, RotateCcw, X } from "lucide-react";
import { useDataStore } from "@/stores/use-data-store";
import { formatSyncContextLabel } from "@/lib/error-messages";
import {
  flushOfflineQueue,
  subscribeOfflineQueue,
} from "@/lib/offline-sync-queue";
import { auth } from "@/lib/firebase/client";
import { toast } from "sonner";

/**
 * Banner jujur (Nielsen #1, #2 & #9 + Offline Sync Queue #8):
 * Menampilkan status error sinkronisasi maupun jumlah mutasi offline tertunda,
 * lengkap dengan aksi cepat untuk sinkronisasi ulang.
 */
export function SyncStatusBanner() {
  const syncError = useDataStore((s) => s.syncError);
  const clearSyncError = useDataStore((s) => s.clearSyncError);
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncingNow, setIsSyncingNow] = useState(false);

  useEffect(() => {
    return subscribeOfflineQueue(setPendingCount);
  }, []);

  if (!syncError && pendingCount === 0) return null;

  const actionLabel = syncError ? formatSyncContextLabel(syncError.context) : "";

  const handleRetrySync = async () => {
    if (isSyncingNow) return;
    setIsSyncingNow(true);
    try {
      const res = await flushOfflineQueue(async () => (await auth.currentUser?.getIdToken()) || "");
      if (res.synced > 0 && res.remaining === 0) {
        clearSyncError();
        toast.success(`${res.synced} perubahan tertunda berhasil disinkronkan ke cloud!`);
      } else if (res.remaining > 0) {
        toast.error(`Masih ada ${res.remaining} perubahan tertunda. Periksa koneksi internet kamu.`);
      } else {
        window.location.reload();
      }
    } finally {
      setIsSyncingNow(false);
    }
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 bottom-[calc(6rem+env(safe-area-inset-bottom,0px))] lg:bottom-6"
    >
      <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-900 shadow-lg">
        {pendingCount > 0 ? (
          <CloudUpload className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold">
            {pendingCount > 0
              ? `${pendingCount} perubahan menunggu sinkronisasi cloud`
              : "Perubahan belum tersimpan ke cloud"}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed">
            {pendingCount > 0
              ? "Data aman di perangkat ini dan akan dikirim otomatis saat koneksi kembali normal."
              : (
                  <>
                    Data masih aman di perangkat ini. Proses terakhir gagal saat{" "}
                    <span className="font-semibold">{actionLabel}</span>. Periksa koneksi lalu coba lagi.
                  </>
                )}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              disabled={isSyncingNow}
              onClick={handleRetrySync}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-900/10 px-2.5 py-1 text-[11px] font-bold text-amber-950 hover:bg-amber-900/20 disabled:opacity-50 transition-colors"
            >
              <RotateCcw className={`h-3 w-3 ${isSyncingNow ? "animate-spin" : ""}`} aria-hidden="true" />
              {isSyncingNow ? "Menyinkronkan..." : pendingCount > 0 ? "Sinkronkan sekarang" : "Muat ulang"}
            </button>
          </div>
        </div>
        {syncError && (
          <button
            type="button"
            onClick={clearSyncError}
            aria-label="Tutup peringatan sinkronisasi"
            className="rounded-lg p-1 hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
