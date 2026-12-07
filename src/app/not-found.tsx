import Link from "next/link";
import { Compass, Home, Wallet, GraduationCap } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-border bg-surface p-6 text-center sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-academic-soft text-academic-deep">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-widest text-muted">404</p>
          <h1 className="text-lg font-bold text-foreground">Halaman tidak ditemukan</h1>
          <p className="text-sm leading-relaxed text-muted">
            Alamat yang kamu buka tidak ada atau sudah dipindahkan.
          </p>
        </div>
        <nav className="flex flex-col justify-center gap-2 sm:flex-row" aria-label="Navigasi alternatif">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-academic-deep px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Beranda
          </Link>
          <Link
            href="/academic"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-black/5"
          >
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            Akademik
          </Link>
          <Link
            href="/finance"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-black/5"
          >
            <Wallet className="h-4 w-4" aria-hidden="true" />
            Keuangan
          </Link>
        </nav>
      </div>
    </div>
  );
}
