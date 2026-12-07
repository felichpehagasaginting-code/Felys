"use client";

/**
 * Pelaporan error client tanpa dependency eksternal.
 * Dikirim ke /api/system/client-error lalu disimpan di Firestore oleh server.
 * Deduplikasi 30 detik mencegah satu error loop membanjiri database.
 */

let lastSignature = "";
let lastSentAt = 0;

export interface ClientErrorContext {
  boundary?: string;
  [key: string]: unknown;
}

export function reportClientError(error: unknown, context: ClientErrorContext = {}): void {
  if (typeof window === "undefined") return;

  try {
    const message = error instanceof Error ? error.message : String(error);
    const stack = error instanceof Error ? error.stack : undefined;
    const signature = `${context.boundary || "unknown"}|${message}`;
    const now = Date.now();

    if (signature === lastSignature && now - lastSentAt < 30_000) return;
    lastSignature = signature;
    lastSentAt = now;

    const payload = JSON.stringify({
      message: message.slice(0, 500),
      stack: stack?.slice(0, 4000),
      url: window.location.href.slice(0, 500),
      userAgent: navigator.userAgent.slice(0, 300),
      context,
    });

    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon("/api/system/client-error", blob);
      return;
    }

    fetch("/api/system/client-error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Pelaporan error tidak boleh menyebabkan error baru.
  }
}
