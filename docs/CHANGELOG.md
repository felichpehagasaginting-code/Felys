# Felys Changelog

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
