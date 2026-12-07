"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { reportClientError } from "@/lib/error-reporter";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportClientError(error, { boundary: "dashboard-error", digest: error.digest });
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="w-full max-w-md space-y-4 rounded-3xl border border-border bg-surface p-6 text-center sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-finance-soft text-finance-deep">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-foreground">Halaman gagal dimuat</h2>
          <p className="text-sm leading-relaxed text-muted">
            Coba muat ulang halaman ini. Kalau masalahnya berulang, buka
            Pengaturan lalu kirim laporan lewat menu bantuan.
          </p>
          {error.digest && (
            <p className="font-mono text-[11px] text-muted">Kode: {error.digest}</p>
          )}
        </div>
        <div className="flex flex-col justify-center gap-2 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-finance-deep px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-finance-deep"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Muat ulang
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-black/5"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
