# Felys Changelog

## [2.2.0] - 2026-12-07

### Fio AI Full CRUD (Tool / Function Calling)
- **16 Server-Side CRUD Tools (`fio-tools.service.ts`)**: Fio kini dapat langsung mengeksekusi operasi Create, Read, Update, dan Delete via Vercel AI SDK `streamText({ tools, maxSteps: 5 })` + Firebase Admin SDK mencakup akun & saldo (`adjust_account_balance`, `transfer_between_accounts`, `create_account`, `delete_account`), transaksi atomik (`create_transaction`, `update_transaction`, `delete_transaction`, `list_recent_transactions`), budget (`set_budget_limit`), tabungan (`manage_savings_goal`), utang (`manage_debt`), tagihan rutin (`manage_recurring_bill`), tugas kuliah (`create_task`, `update_task`, `delete_task`, `list_tasks`), mata kuliah (`manage_course`), dan target D-Day (`set_dday_event`).
- **Keamanan & Akurasi AI**: pencocokan nama fuzzy + deteksi ambiguitas, wajib konfirmasi 1x di chat untuk aksi hapus (`confirmed: true`), guard anti-eksekusi ganda saat fallback model, bypass perintah CRUD di `detectSkillIntent`, serta format waktu 24-jam WIB eksplisit.

### Sinkronisasi Lintas Perangkat, Offline Queue & Isolasi Sesi
- **Cross-device balance sync**: `adjustAccountBalance`, `transferBetweenAccounts`, dan `updateAccount` (perubahan saldo) kini menulis lewat server HTTP API atomik (`/api/finance/accounts/adjust` & `/transfer`) dengan `idempotencyKey` dan upsert `accountSnapshot`, ditambah `experimentalAutoDetectLongPolling: true` agar kebal WebChannel stall di iOS Safari/PWA.
- **Offline Sync Queue (`offline-sync-queue.ts`)**: antrean mutasi persisten di `localStorage` dengan deduplikasi `idempotencyKey`, auto-flush saat `window.online`, dan tombol *Sinkronkan sekarang* di `SyncStatusBanner`.
- **Zero-leakage Auth Cache Isolation (`use-auth-store.ts`)**: pelacakan `felys_local_owner_uid` memastikan cache akun lama langsung dihapus saat logout, sesi hilang, atau berpindah akun (terkunci oleh `use-auth-store.test.ts`).

### 10 Prinsip Heuristik Nielsen & Peningkatan UX
- **Command Palette (`Ctrl+K` / tombol mobile)**, **Pusat Bantuan & Pintasan (`?`)**, dan pintasan keyboard global (`N`, `F`, `M`, `/`, `?`, `Esc`).
- **Konsistensi Navigasi & Kontrol**: `FinanceNavTabs` sejajar dengan `AcademicNavTabs`, `EmptyState` terstandar + tombol *Reset Filter*, `useUnsavedChanges` dirty-form guard di `TaskFormModal`, preset cepat deadline, konfirmasi `ConfirmDialog` multi-varian untuk swipe-to-delete & hapus rekening, tombol clear (`X`) di kolom pencarian, tombol **Salin** 1-klik di setiap balasan Fio, serta tautan *Skip to main content* (WCAG).
- **Pesan Error Manusiawi (`error-messages.ts`)**: pemetaan konteks sync dan error jaringan/sesi menjadi sebab + langkah pemulihan.
- **Fix Scroll Mouse AI Drawer & Modal**: menambahkan `data-lenis-prevent`, `overscroll-contain`, dan pause Lenis saat `AIDrawer` terbuka.

### Portabilitas Data, Performa, Keamanan & CI/CD
- **Backup Restore & CSV Import**: endpoint `POST /api/user/import` (merge restore backup JSON Felys v1), parser CSV mutasi bank/spreadsheet (`backup-import.ts`), dan kartu modular `DataPortabilityCard` di Pengaturan.
- **ESLint, Strict Build & CI**: `eslint.config.mjs` (flat config), `ignoreDuringBuilds: false` & `ignoreBuildErrors: false` di `next.config.ts`, job `lint` + `e2e` (Playwright) di `.github/workflows/ci.yml`, dan **27 file test / 105 unit test lulus**.
- **Hardened `firestore.rules` & PWA v3**: validasi tipe & batas panjang di semua subkoleksi user, pembersihan duplikasi `public/manifest.json` (tunggal via `/manifest.webmanifest`), cache `felys-cache-v3` dengan batas 60 entri, lazy-load 9 modal/widget di `(dashboard)/layout.tsx`, serta modularisasi `AccountsRepo` & `AIChatHeader`.

## [2.1.0] - 2026-12-07

### Security & Serverless Correctness
- **No hardcoded secrets**: VAPID private/public key dan Firebase web config hanya dari environment; build gagal jelas kalau kurang. Fallback key di source dihapus.
- **Distributed rate limiter**: fixed-window counter di Firestore (`system_rate_limits`) dengan fallback in-memory hanya untuk dev/test. Limit AI kini berlaku lintas instance Vercel.
- **Telegram state persisted**: pairing code & link disimpan di Firestore (`telegram_pairing_codes`, `telegram_links`, `users/{uid}.telegramChatId`), tahan cold start. Ditambah anti brute-force 10 percobaan / 10 menit dan command `/unlink`.

### Data Integrity
- **Satu jalur tulis uang**: `createTransactionAtomic()` dipakai API, webhook Telegram, dan store client. Store tidak lagi menulis transaksi/saldo langsung, sehingga budget, saldo, dan `ledger_entries` selalu konsisten.
- **Edit transaksi tanpa fallback berbahaya**: kalau API gagal, perubahan ditolak (bukan ditulis langsung ke Firestore yang membuat saldo desync).
- **Delete transaksi** memanggil API reversal dan mengembalikan state lokal kalau gagal.
- **Guest migration idempoten**: flag per-UID + `createIfMissing`; tidak ada duplikasi saat login berulang, data lokal hanya dihapus kalau semua migrasi sukses.
- **Sync lokal lengkap**: tasks, savings goals, recurring bills, dan debts ikut disinkronkan.
- **Recurring bill**: `lastPaidDate` diperbarui setelah pembayaran.
- **Proyeksi tabungan jujur**: rate <= 0 ditolak (`RangeError`), clamp diam-diam ke Rp1.000/hari dihapus.

### AI
- **Streaming nyata** via `streamText` (`text/plain` chunked) dengan fallback Gemini 2.5 → 2.0 → 1.5; UI merender chunk saat datang dan menyimpan pesan sekali di akhir.

### Product Gaps Closed
- `middleware.ts` untuk security headers + gerbang auth opt-in (`FELYS_REQUIRE_AUTH=1`).
- Error boundaries: `app/error.tsx`, `app/(dashboard)/error.tsx`, `app/global-error.tsx`, `app/not-found.tsx`.
- Observability internal: `reportClientError()` + `POST /api/system/client-error` (rate-limited, TTL 30 hari).
- Backup data: `GET /api/user/export` + tombol "Unduh Backup Data (JSON)" di Pengaturan.
- Banner `SyncStatusBanner` menampilkan kegagalan sinkronisasi Firestore (state `syncError`).

### Docs & Tooling
- Semua dokumen dipindah ke `docs/` dengan indeks; link `file:///` diperbaiki; `DATABASE-SCHEMA.md` ditandai sebagian usang; klaim Tailwind v4 dikoreksi ke v3.4; spesifikasi AI streaming disinkronkan.
- `docs/OPERATIONS.md` baru: env vars, TTL Firestore, deploy, checklist keamanan.
- `recharts` v3, `vitest` pindah ke `devDependencies`, target TypeScript ES2022, wildcard `images.remotePatterns` dihapus.

## [2.0.0] - 2026-09-04

### Major Architecture & Upgrades
- **Atomic Multi-Account Ledger**: Full ACID double-entry audit logging for financial accounts.
- **Predictive Cash Runway**: Intelligent burn rate simulator and deadline-linked spending advice.
- **Deterministic Fio AI Skills**: Offline-first instant answers for *Can I Spend?*, task prioritization, and saving simulation.
- **High-Fidelity Visual Design**: Upgraded banking assets, glassmorphism UI, smooth momentum scroll, and full PWA onboarding.
- **Automated Verification**: Vitest unit testing suites, GitHub Actions CI workflow, and Vercel Cron handlers.
