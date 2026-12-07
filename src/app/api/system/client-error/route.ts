import { adminDb } from "@/lib/firebase/admin";
import { getVerifiedUid } from "@/lib/firebase/auth-helpers";
import { RateLimiterService } from "@/server/services/rate-limiter.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_MESSAGE = 500;
const MAX_STACK = 4000;
const MAX_CONTEXT = 2000;

function truncate(value: unknown, max: number): string | null {
  if (typeof value !== "string" || value.length === 0) return null;
  return value.slice(0, max);
}

/**
 * POST /api/system/client-error — terima laporan error dari browser.
 *
 * Endpoint ini sengaja tidak mewajibkan login karena error bisa terjadi
 * sebelum sesi terbentuk. Perlindungan: rate limit per IP + pembatasan ukuran
 * payload. Data disimpan dengan `expiresAt` untuk TTL 30 hari.
 */
export async function POST(req: Request) {
  try {
    const clientId = RateLimiterService.getClientIdentifier(req);
    const limit = await RateLimiterService.checkRateLimit(clientId, "client_error", {
      windowMs: 60_000,
      maxRequests: 20,
    });
    if (!limit.allowed) {
      return new Response(null, { status: 204 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return new Response(null, { status: 204 });
    }

    const uid = await getVerifiedUid(req).catch(() => null);

    if (adminDb) {
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      await adminDb.collection("system_client_errors").add({
        uid,
        message: truncate(body.message, MAX_MESSAGE) || "Unknown client error",
        stack: truncate(body.stack, MAX_STACK),
        url: truncate(body.url, 500),
        userAgent: truncate(body.userAgent, 300),
        context: truncate(
          typeof body.context === "object" ? JSON.stringify(body.context) : body.context,
          MAX_CONTEXT
        ),
        createdAt: new Date(),
        expiresAt,
      });
    } else {
      console.error("[client-error]", body.message);
    }
  } catch (err) {
    console.error("[client-error] failed to persist:", err);
  }

  return new Response(null, { status: 204 });
}
