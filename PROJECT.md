# Project context (isi per project; AI wajib baca)
Tujuan: Felys v3.0 — Ruang kerja produktivitas Tri-Mode (Akademik, Keuangan, Career & Portofolio) dengan Fio AI Core Split-Workspace untuk mahasiswa.
Stack dan versi: Next.js 15.5 (App Router), React 19, TypeScript 5, Tailwind CSS 3.4, Zustand, Firebase (Firestore & Auth + Admin SDK), Google Gemini (`@ai-sdk/google` + Vercel AI SDK), Vitest 5.1, Playwright.
Command: install=npm install | dev=npm run dev | lint=npm run lint | test=npm test | build=npm run build
Struktur folder penting:
- `src/app/`: Halaman App Router (`(dashboard)`, `(auth)`) dan route handlers (`src/app/api/*`).
- `src/components/`: Komponen UI per domain (`academic/`, `finance/`, `career/`, `ai/`, `shared/`, `ui/`).
- `src/stores/`: Zustand stores (`use-data-store.ts`, `use-career-store.ts`, `use-ai-store.ts`, `use-auth-store.ts`, `use-mode-store.ts`, `use-ui-store.ts`).
- `src/server/services/`: Business logic & server services (`fio-tools.service.ts`, `career-readiness.service.ts`, `transaction-writer.service.ts`, `ai-context.service.ts`, `ai-usage.service.ts`).
- `docs/`: Dokumentasi lengkap (`SPEC-V2.md` sebagai sumber kebenaran, `API-SPEC.md`, `OPERATIONS.md`, `CHANGELOG.md`), serta `DESIGN.md` untuk arah visual.
Keputusan penting (dan alasannya):
- Branch utama bernama `production` (bukan `main`), dan staging di `testing`.
- Semua mutasi saldo/transfer uang wajib melalui server API atomik + `ledger_entries` dan antrean offline (`offline-sync-queue.ts`).
- `useCareerStore` diisolasi dari `useDataStore` dan dibersihkan otomatis di `useAuthStore` saat logout/ganti akun.
- `DESIGN.md` menetapkan dial `ENERGY 1 / RHYTHM 2 / MOTION 2` (Warm Editorial / Soft Structuralism) dengan kontras WCAG AA >= 4.5:1.
Jangan disentuh: `felys-673ef-firebase-adminsdk-*.json` (jangan commit kredensial), `.github/workflows/ci.yml` (sudah dikustomisasi untuk `production`/`testing` + E2E).
