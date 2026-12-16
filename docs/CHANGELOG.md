# Felys Changelog

## [3.0.1] - 2026-12-16

### UI, UX, Motion & Transition Polish + Dev Kit
- **Skeleton & Scroll Progress**: Menyelaraskan `Skeleton` & `DashboardLayoutSkeleton` ke header editorial baru + token `bg-subtle`, menambah skeleton `mode === "career"`, serta mengubah `ScrollProgress` ke aksen tunggal mode aktif (`bg-accent-deep`).
- **Motion & Overlay Performance**: Menghapus `willChange` permanen dan `filter: blur(8px)` di `Reveal`, mengoptimalkan `Collapsible` (`[0.32, 0.72, 0, 1]` + `prefersReducedMotion()`), menghapus `backdrop-blur-sm` di `Modal`, menambah `AnimatePresence` slide-in/out di overlay mobile `AIDrawer`, dan menyelaraskan `DynamicIsland` ke surface solid `#1C1A18`.
- **Interactive Guard & Tri-Mode Transition**: `SwipeableCard` kini mengaktifkan drag horizontal khusus perangkat sentuh (`(pointer: coarse)`), hero `SplitText` hanya berjalan 1x saat boot selesai, dan perpindahan `activeMode` dibungkus `AnimatePresence`.
- **Integrasi `felich-dev-kit`**: Memasang `.agents/skills/kit-*`, `.claude/skills/kit-*`, `AGENTS.md`, `CLAUDE.md`, `PROJECT.md`, `HANDOFF.md`, `scripts/check.py`, dan `.githooks/pre-commit`.

## [3.0.0] - 2026-12-08

### Mode ke-3: Mode Career & Portfolio (Tri-Mode)
- **Ekspansi Tri-Mode (`academic | finance | career`)**: Tema Sky Blue (`#2563EB` / `#60A5FA`), switcher 3-segmen di Sidebar & Mobile Top Bar, shortcut siklik `M`, dan opsi mode default di Pengaturan.
- **3 Halaman Baru & Explore Peluang Legal**: `/career` (Pipeline Peluang + tab *Explore Peluang Publik* berbasis `GET /api/career/explore` Remotive Public API dengan cache 30 menit + fallback Indonesia), `/career/portfolio` (Tarik Tugas Selesai 1-klik + **Unduh CV PDF ATS** via `jsPDF`), dan `/career/skills` (Target Role, Career Readiness Score 0–100, & `+1 Jam Latihan`).
- **Anti-Bentrok Jadwal Kuliah Otomatis**: `career-readiness.service.ts` mendeteksi irisan jadwal interview/tes terhadap `courses[].schedules` (timezone-safe WIB/UTC) secara *live* di `OpportunityFormModal`, `OpportunityCard`, `CareerDashboardSection`, dan Fio AI, lengkap dengan saran slot jam kosong.
- **Smart Capture & Bridge Keuangan**: Auto-parse teks lowongan WA/IG/LinkedIn + OCR poster (`tesseract.js`), serta tombol 1-klik *"Catat Uang Saku ke Keuangan"* saat tahap peluang `accepted`.
- **Isolated Store, Rules & Portability**: `useCareerStore` + `career.repo.ts` terisolasi penuh (auto-wipe saat logout/ganti akun), aturan skema ketat di `firestore.rules` (ter-deploy ke `felys-673ef`), serta tercakup di Backup JSON Export/Import.

### Perombakan Menyeluruh Layout, Sidebar & Fio AI Core Workspace
- **Unified Workspace Shell & Collapsible Sidebar**: Sidebar full-height (`252px ↔ 72px`) menggabungkan Fio Command Launcher (`F`), Tri-Mode Switcher tunggal desktop, navigasi aktif + badge `tabular-nums`, Utility Dock (**Pomodoro**, **Catatan Cepat**, **PDF Reader**), dan footer akun + sinkronisasi.
- **Zero Redundancy & WCAG AA (`DESIGN.md`)**: Slim Top Bar (breadcrumb + `Ctrl+K` + 1 primary CTA + Fio toggle), `NavTabs` dibatasi `lg:hidden`, floating widgets tersembunyi saat idle, kontras teks ≥ 6.7:1, dan `NLPQuickBar` otomatis meneruskan perintah kompleks ke Fio AI.
- **Fio AI Core Split-View (21 Server-Side Tools)**: Panel kanan **Docked Split-View** di `xl+` tanpa backdrop gelap, status `CRUD Aktif` / `Mode Lokal`, popover konteks Tri-Mode, Mode-Aware Command Hub, composer multi-baris (`Enter` / `Shift+Enter`), dan 5 tool baru Career + peringatan bentrok kelas kuliah.
- **Branching & Deployment**: Default branch GitHub & Production Branch Vercel resmi dipindahkan ke `production` (dengan `testing` untuk staging), dan seluruh **29 file / 114 unit tests** lulus.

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
