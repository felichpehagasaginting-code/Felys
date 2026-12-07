"use client";

import { useEffect } from "react";
import { reportClientError } from "@/lib/error-reporter";

/**
 * global-error menggantikan root layout, jadi wajib merender html/body sendiri.
 * Styling inline agar tidak bergantung pada stylesheet yang mungkin gagal dimuat.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportClientError(error, { boundary: "global-error", digest: error.digest });
  }, [error]);

  return (
    <html lang="id">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#F7F5FB",
          color: "#1F1B2D",
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
          padding: "24px",
        }}
      >
        <main style={{ maxWidth: "420px", textAlign: "center" }}>
          <h1 style={{ fontSize: "20px", margin: "0 0 8px" }}>Felys gagal dimuat</h1>
          <p style={{ fontSize: "14px", lineHeight: 1.6, color: "#5B5568", margin: "0 0 20px" }}>
            Terjadi kesalahan fatal saat memuat aplikasi. Data kamu tidak hilang.
            Coba muat ulang halaman ini.
          </p>
          {error.digest && (
            <p style={{ fontSize: "12px", fontFamily: "monospace", color: "#7A7388" }}>
              Kode: {error.digest}
            </p>
          )}
          <button
            type="button"
            onClick={reset}
            style={{
              border: 0,
              borderRadius: "12px",
              background: "#7C5CFA",
              color: "#fff",
              padding: "10px 18px",
              fontSize: "14px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Muat ulang
          </button>
        </main>
      </body>
    </html>
  );
}
