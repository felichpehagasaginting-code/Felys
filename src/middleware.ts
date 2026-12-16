import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Middleware tipis untuk header keamanan + (opsional) gerbang auth.
 *
 * Catatan penting:
 * - Middleware berjalan di Edge Runtime dan TIDAK bisa memakai Firebase Admin
 *   SDK. Karena itu ia hanya memeriksa keberadaan cookie `__session`, bukan
 *   memverifikasinya. Verifikasi tanda tangan tetap dilakukan di setiap API
 *   route lewat `getVerifiedUid()`.
 * - Guest mode adalah fitur resmi Felys. Gerbang auth karena itu opt-in:
 *   set `FELYS_REQUIRE_AUTH=1` kalau ingin memaksa login untuk halaman privat.
 * - `__session` bisa tidak ada kalau Firebase Admin belum dikonfigurasi
 *   (pembuatan session bersifat best-effort). Karena itu cek juga hint cookie
 *   `felys_auth` yang selalu diset klien setelah login. Cookie ini hanya
 *   gerbang navigasi, bukan otorisasi — setiap API tetap memverifikasi token.
 */
const PRIVATE_PATHS = ["/", "/academic", "/finance", "/career", "/settings"];

function hasAuthHint(req: NextRequest): boolean {
  return req.cookies.has("__session") || req.cookies.get("felys_auth")?.value === "1";
}

function isPrivatePath(pathname: string): boolean {
  return PRIVATE_PATHS.some(
    (p) => pathname === p || (p !== "/" && pathname.startsWith(`${p}/`))
  );
}

export function middleware(req: NextRequest) {
  const res = NextResponse.next();

  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set(
    "Content-Security-Policy",
    "frame-ancestors 'self' https: http://localhost:* http://127.0.0.1:*"
  );
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(self), microphone=(), geolocation=()");
  // Firebase signInWithPopup butuh popup tetap bisa berkomunikasi dengan opener.
  res.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");

  const requireAuth = process.env.FELYS_REQUIRE_AUTH === "1";
  if (requireAuth && isPrivatePath(req.nextUrl.pathname) && !hasAuthHint(req)) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", req.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return res;
}

export const config = {
  matcher: [
    // Semua path kecuali aset statis, service worker, dan file PWA.
    "/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|icons/).*)",
  ],
};
