"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { reportClientError } from "@/lib/error-reporter";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportClientError(error, { boundary: "app-error", digest: error.digest });
  }, [error]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-6 sm:p-8 text-center space-y-4">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-academic-soft text-academic-deep flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-lg font-bold text-foreground">Ada yang tidak beres</h1>
          <p className="text-sm text-muted leading-relaxed">
            Felys gagal memuat bagian ini. Data kamu tetap aman — coba muat ulang
            bagian ini, atau kembali ke beranda.
          </p>
          {error.digest && (
            <p className="text-[11px] text-muted font-mono">Kode: {error.digest}</p>
          )}
        </div>
        <div className="flex flex-col sm:flex-row gap-2 justify-center">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-academic-deep px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-academic-deep"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Coba lagi
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-black/5"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            Ke beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
