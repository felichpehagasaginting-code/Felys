# OPERATIONS.md — Menjalankan & Merawat Felys

Panduan operasional production. Untuk kontrak data lihat [SPEC-V2.md](SPEC-V2.md).

---

## 1. Environment Variables

| Variable | Wajib | Dipakai di | Catatan |
| :--- | :---: | :--- | :--- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | ✅ | client | Di Vercel wajib disimpan sebagai tipe **Config (`plain`)**, bukan *Sensitive*. Jika kosong saat prerender, build memakai placeholder aman + banner peringatan. |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | ✅ | client | |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | ✅ | client | |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | ✅ | client | |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | ✅ | client | |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | ✅ | client | |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | ➖ | client | Opsional (Analytics). |
| `FIREBASE_PROJECT_ID` | ✅ | server | Admin SDK. |
| `FIREBASE_CLIENT_EMAIL` | ✅ | server | Service account. |
| `FIREBASE_PRIVATE_KEY` | ✅ | server | Simpan sebagai **Sensitive** di Vercel; `admin.ts` otomatis membersihkan tanda kutip pembungkus & mengubah `\n` literal. Jangan commit. |
| `GEMINI_API_KEY` | ✅ | server | Bisa juga `GOOGLE_GENERATIVE_AI_API_KEY`. |
| `CRON_SECRET` | ✅ | server | Query `?secret=` untuk `/api/cron/*`. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | ✅* | client | *Wajib kalau push diaktifkan. |
| `VAPID_PUBLIC_KEY` | ✅* | server | Harus sama dengan public key di atas. |
| `VAPID_PRIVATE_KEY` | ✅* | server | **Jangan pernah** punya fallback di kode. |
| `VAPID_SUBJECT` | ➖ | server | Default `mailto:developer@felys.app`. |
| `TELEGRAM_BOT_TOKEN` | ➖ | server | Untuk bot Telegram. |
| `TELEGRAM_WEBHOOK_SECRET` | ➖ | server | Verifikasi header webhook. |
| `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` | ➖ | client | Deep link `t.me/<username>`. |
| `FELYS_REQUIRE_AUTH` | ➖ | edge | `1` = paksa login untuk halaman privat. Default guest mode aktif. |

Generate VAPID sekali:

```bash
npx web-push generate-vapid-keys
```

> Rotasi VAPID private key akan membatalkan semua subscription lama. Setelah rotasi,
> user perlu menekan "Aktifkan Notifikasi" lagi.

---

## 2. Firestore TTL Policies (WAJIB)

Buka **Firebase Console → Firestore → TTL**, lalu tambahkan:

| Collection | Timestamp field | Masa hidup |
| :--- | :--- | :--- |
| `system_rate_limits` | `expiresAt` | Sesuai window (otomatis diisi kode) |
| `telegram_pairing_codes` | `expiresAt` | 10 menit |
| `system_client_errors` | `expiresAt` | 30 hari |

Tanpa TTL, ketiga koleksi akan menumpuk dokumen kecil selamanya.

Rate limiter memakai fixed-window counter per `(aksi, identitas, window)`.
Dokumen ditulis dalam Firestore transaction sehingga aman antar instance
serverless. Kalau Admin SDK tidak tersedia (dev lokal), otomatis jatuh ke
in-memory — **jangan** andalkan mode itu di production.

---

## 3. Deploy & CI/CD

1. `npm ci`
2. `npm run typecheck`
3. `npm run lint`
4. `npm test` (27 file / 105 unit tests)
5. `npm run build`
6. Deploy `firestore.rules` + `firestore.indexes.json`:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes
   ```
7. Pastikan Vercel Cron aktif (`vercel.json`):
   - `0 17 * * *` recalculate urgency
   - `0 17 1 * *` clone budget bulanan
   - `0 0 * * *` reminders

`next.config.ts` mengaktifkan `ignoreDuringBuilds: false` dan `ignoreBuildErrors: false` (validasi ESLint + TypeScript ketat saat build). Pipeline CI di `.github/workflows/ci.yml` menjalankan `typecheck`, `lint`, `test`, `build`, dan `e2e` (Playwright Chromium).

---

## 4. Checklist Keamanan

- [x] Tidak ada service account / private key di repo (`.gitignore` menutup `*firebase-adminsdk*.json`, `*service-account*.json`, `.env*`).
- [x] VAPID private key tidak punya fallback hardcoded.
- [x] Firebase web config tidak punya fallback ke project production.
- [x] Semua koleksi user di `firestore.rules` memakai `isOwner()`.
- [x] `ledger_entries` immutable (create only) dan `ai_usage` server-only.
- [x] Endpoint uang memakai Firestore transaction (transaksi + budget + saldo + ledger).
- [x] Webhook Telegram diverifikasi `X-Telegram-Bot-Api-Secret-Token` (kalau secret diset).
- [x] Pairing code Telegram dibatasi 10 percobaan / 10 menit per chat.
- [x] Error client dibatasi 20 laporan / menit per IP.
- [ ] Rotasi Firebase web API key lama di Google Cloud Console (key lama pernah tertulis di source).
- [ ] Aktifkan Firebase App Check untuk production.
- [ ] Review berkala `system_client_errors` untuk pola bug.

---

## 5. Catatan Dependency

- `uuid@9` masih muncul sebagai **transitive dependency** `firebase-admin`
  (`google-gax`, `gaxios`, `teeny-request`). Tidak bisa di-upgrade dari repo ini;
  tunggu rilis upstream. Bukan risiko langsung karena hanya dipakai internal SDK.
- `recharts` sudah di v3.
- `vitest` sudah dipindah ke `devDependencies` (tidak ikut install production).
- Beberapa paket punya postinstall script yang diblokir sandbox lokal
  (`@firebase/util`, `core-js`, `protobufjs`, `tesseract.js`). Ini pengaturan
  environment, bukan kode. Di CI/Vercel script berjalan normal. Kalau perlu:
  ```bash
  npm install-scripts approve @firebase/util
  ```

---

## 6. Observability

- Error client otomatis dikirim ke `POST /api/system/client-error` dan disimpan
  di `system_client_errors` (message, stack, url, userAgent, uid bila login).
- Error boundary tersedia di root (`app/error.tsx`), dashboard
  (`app/(dashboard)/error.tsx`), dan fatal (`app/global-error.tsx`).
- Kegagalan sinkronisasi Firestore memunculkan banner `SyncStatusBanner`
  (state `syncError` di `use-data-store`), bukan hanya `console.warn`.
- `/api/system/health` dan `SystemHealthCard` untuk cek konfigurasi server.
