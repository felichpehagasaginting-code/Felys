# SPEC-V2.md — Felys Realita Implementasi (Sinkronisasi Dokumen)

Dokumen lama (`PRD/FEATURES/ARCHITECTURE/ROADMAP`) bicara MVP. Realita `src/` sudah jauh lebih maju.
File ini jadi acuan tunggal yang sinkron dengan kode per Des 2026.

## 1. Fitur yang SUDAH live di kode (di luar dokumen MVP)
- Akademik: Pomodoro, Weekly Timetable, D-Day Countdown, Share Task, Live Class Status, PDF Lecture Reader (unpdf), subtasks + progress.
- Finance: 19 kategori default (11 expense + 8 income), Multi-Account (GoPay/Superbank/SeaBank/dll), Transfer antar akun, Adjust Balance + **ledger_entries audit**, Savings Goal, Recurring Bills, Emergency Fund, Split Bill + Debts, Receipt Scan OCR (tesseract.js), Daily Allowance + Burn-rate projection, Export PDF (jspdf).
- AI: Chat Fio (Gemini 2.5/2.0/1.5 fallback), Task Breakdown, InsightCard, **Skills deterministik** (`/api/ai/skills`: can-i-spend, plan-tasks, simulate-saving).
- Platform: PWA manifest, Capacitor config (PWA-first direkomendasikan), Dynamic Island iOS safe-area, BottomNav mobile, sound+haptic design.

## 2. Kontrak data final (menggantikan bagian usang DATABASE-SCHEMA.md)
- `budgets/{year}_{month}_{categoryId}` (bukan `{categoryId}` saja). Lihat `src/app/api/finance/budgets/route.ts`.
- Baru: `ledger_entries/{id}` immutable `{accountId, delta, balanceBefore/After, reason, transactionId?}`.
- Baru: `ai_usage/{yyyy-mm-dd}` counter `{chatUsed, pdfUsed}` (server-only write).
- Transaksi & transfer uang WAJIB lewat API atomik:
  - `POST /api/finance/transactions`, `DELETE /api/finance/transactions/:id`
  - `POST /api/finance/accounts/adjust` (wajib `reason`), `POST /api/finance/accounts/transfer`
  - `PUT/GET /api/finance/budgets`, `GET/POST /api/academic/tasks`
  - `POST /api/ai/skills`, `GET /api/cron/*` (diamankan `CRON_SECRET`)

## 3. Threshold AI final (menggantikan angka menyimpang di kode lama)
- Cross-mode: **>=2 task urgency>=80 deadline<=7 hari** + **>=1 non-esensial >=70%** (`insight.service.ts`).
- Budget: safe <70, attention 70-89, warning 90-99, overbudget >=100.
- Urgency: W1=0.5 deadline, W2=0.3 prioritas, W3=0.2 effort; recalc harian via `/api/cron/recalculate-urgency`.

## 4. Keputusan arsitektur P1–P10 (ringkas)
P1 atomik + ledger | P2 no-hardcode keys + session verify + rules ketat | P3 budget bulanan + clone tanggal 1 |
P4 kuota Firestore + truncate PDF 8k | P5 urgency server-side | P6 query limit 100 + index baru |
P7 vitest 11 tests + CI | P8 Fio skills | P9 cron reminders + vercel.json + PWA-first |
P10 dynamic import berat + Firestore source-of-truth (push lokal hanya bila remote kosong).

## 5. Yang masih harus dilakukan manual (di luar kode)
1. Rotasi Firebase web API key lama yang sempat ter-hardcode (sudah dihapus dari `client.ts`; key lama tetap harus dirotasi di Google Cloud Console).
2. Isi env: `CRON_SECRET`, `GEMINI_API_KEY`, `FIREBASE_*`, `VAPID_*`, `TELEGRAM_*`. Lihat [OPERATIONS.md](OPERATIONS.md).
3. Deploy `firestore.rules` + `firestore.indexes.json`, lalu aktifkan TTL policy (lihat OPERATIONS.md).
4. Jalankan `npx tsx scripts/migrate-budgets.ts` sekali untuk budget lama.
5. Aktifkan Vercel Cron (`vercel.json` sudah siap).
6. Keputusan store: PWA-first (disarankan) atau lanjutkan Capacitor export (`output: export`).

## 6. Hardening Desember 2026
- **Serverless-safe state**: rate limiter + pairing Telegram sekarang Firestore-backed (`system_rate_limits`, `telegram_pairing_codes`, `telegram_links`); memory hanya fallback dev/test.
- **Satu jalur tulis uang**: `createTransactionAtomic()` dipakai API, webhook Telegram, dan store client. Store tidak lagi menulis `transactions`/`adjustAccountBalance` langsung.
- **Tanpa secret hardcoded**: Firebase config & VAPID hanya dari env; build gagal jelas kalau env kurang.
- **AI streaming** nyata (`streamText`, `text/plain` chunked) dengan fallback model.
- **Observability & UX**: `error.tsx`, `global-error.tsx`, `not-found.tsx`, banner `syncError`, endpoint `/api/system/client-error`.
- **Data ownership**: `GET /api/user/export` + tombol backup JSON di Pengaturan.
- **Guest migration idempoten**: flag per-UID + `createIfMissing`, tidak ada duplikasi saat login berulang.
- **Proyeksi finansial jujur**: rate <= 0 ditolak (`RangeError`), tidak lagi di-clamp ke Rp1.000/hari.
- **Recurring bill**: `lastPaidDate` diperbarui setelah pembayaran (tidak bisa dibayar dobel tanpa sadar).

## 7. Upgrade Desember 2026 (v2.2.0 — Fio AI CRUD, 10 Heuristik Nielsen & Sync Hardening)
- **Fio AI Full CRUD**: 16 server-side tool di `src/server/services/fio-tools.service.ts` (`streamText` + `maxSteps: 5`) mencakup akun/saldo, transfer, transaksi atomik, budget, tabungan, utang, tagihan rutin, tugas, mata kuliah, dan D-Day; pencocokan nama fuzzy, konfirmasi 1x untuk delete, serta jam 24-jam WIB akurat.
- **Sinkronisasi Saldo Lintas Perangkat & Offline Queue**: `adjustAccountBalance` & `transferBetweenAccounts` wajib melalui server API HTTP (`/api/finance/accounts/adjust` & `/transfer`) dengan `idempotencyKey` dan upsert `accountSnapshot`, `experimentalAutoDetectLongPolling: true` untuk iOS Safari/PWA, serta antrean offline persisten (`src/lib/offline-sync-queue.ts`) dengan auto-replay saat online.
- **10 Prinsip Heuristik Nielsen UI/UX**: `CommandPalette` (`Ctrl+K` & mobile), `HelpShortcutsModal` (`?`), `FinanceNavTabs`, `EmptyState` + Reset Filter, `Button isLoading`, `ConfirmDialog` multi-varian, `useUnsavedChanges` dirty guard, `getUserFriendlyError`, swipe-to-delete berkonfirmasi, fix scroll mouse AI drawer (`data-lenis-prevent`), tombol Salin 1-klik di balasan Fio, dan Skip-to-content WCAG.
- **Isolasi Cache Akun Ketat**: `felys_local_owner_uid` di `use-auth-store.ts` membersihkan cache akun lama saat logout/sesi hilang/pindah akun (teruji di `use-auth-store.test.ts`).
- **Portabilitas Data Dua Arah**: `POST /api/user/import` (restore JSON backup merge) + import CSV mutasi bank di `DataPortabilityCard.tsx`.
- **Kualitas Build, Rules & PWA**: ESLint flat config (`eslint.config.mjs`), `ignoreDuringBuilds: false` & `ignoreBuildErrors: false`, Playwright E2E di CI, validasi skema `firestore.rules` di semua subkoleksi, PWA cache `felys-cache-v3` (maks 60 entri) + manifest tunggal `/manifest.webmanifest`, lazy-load modal layout, serta **27 file test / 105 unit tests**.

## 8. Ekspansi Tri-Mode & Perombakan Workspace (v3.0.0 — Des 2026)
- **Mode ke-3: Mode Career & Portfolio (`academic | finance | career`)**:
  - Store terisolasi `useCareerStore` (`src/stores/use-career-store.ts`) + `career.repo.ts` dengan sinkronisasi Firestore (`career_opportunities`, `career_portfolio`, `career_skills`, `users/{uid}.careerTargetRole`), pembersihan otomatis saat logout/ganti akun (`use-auth-store.ts`), validasi skema ketat di `firestore.rules`, dan dukungan penuh di Backup JSON Export/Import.
  - **Engine Anti-Bentrok Jadwal Kuliah (`career-readiness.service.ts`)**: `detectClassScheduleConflicts()` & `suggestFreeSlotsForDay()` (timezone-safe WIB/UTC) memvalidasi jadwal tes/interview terhadap `courses[].schedules`, menampilkan warning + saran slot kosong di `OpportunityFormModal`, `OpportunityCard`, `CareerDashboardSection`, serta tool Fio AI.
  - **Smart Capture, ATS CV PDF & Explore Legal**: Parser WA/IG/LinkedIn + OCR poster `tesseract.js` (`career-parser.ts`), generator CV ATS 1 halaman `jsPDF` (`career-cv-pdf.ts`), 3 halaman baru (`/career`, `/career/portfolio`, `/career/skills`), serta proxy legal Remotive Public API `GET /api/career/explore` (cache 30 menit + fallback Indonesia).
- **Fio AI Core Workspace (21 Tools + Split-View)**:
  - Penambahan 5 tool Career (`list_career_opportunities`, `create_career_opportunity`, `update_career_opportunity`, `delete_career_opportunity`, `manage_career_portfolio_and_skill`) di `fio-tools.service.ts` + konteks Tri-Mode di `ai-context.service.ts`.
  - Transformasi `AIDrawer` menjadi **Docked Right Split-View** di desktop lebar (`xl+`, tanpa backdrop gelap), status `CRUD Aktif` / `Mode Lokal`, popover konteks Tri-Mode, Mode-Aware Command Hub, serta composer multi-baris (`Enter` kirim / `Shift+Enter` baris baru).
- **Unified Minimalist Layout & Design System (`DESIGN.md`)**:
  - Sidebar collapsible full-height (`252px ↔ 72px`) yang menyatukan Fio Launcher (`F`), Tri-Mode Switcher desktop, menu + live badge, Utility Dock (Pomodoro, Catatan Cepat, PDF Reader), dan footer akun.
  - Slim Contextual Top Bar, penghapusan NavTabs ganda di desktop (`lg:hidden`), pembersihan floating widgets saat idle, kontras teks WCAG AA (`≥ 6.7:1`), dan `production` sebagai default branch resmi (`testing` untuk staging).
  - **Verifikasi**: `npm run typecheck`, `npx eslint src --quiet`, **29 file / 114 unit tests**, dan `npm run build` lulus penuh.
