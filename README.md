<div align="center">

# ✨ Felys (Core AI: "Fio")

**"Atur waktu, atur uang, bangun karier — dalam satu ruang kerja."**

*Platform produktivitas Tri-Mode (Akademik, Keuangan, Career & Portofolio) untuk mahasiswa berbasis Fio AI Core Split-Workspace, Multi-Account Ledger, & Offline-First Persistence.*

[![Next.js](https://img.shields.io/badge/Next.js-15.5_(App_Router)-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore_%26_Auth-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-AI_SDK-8E75FF?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)

[Fitur Utama](#-fitur-unggulan) • [Upgrade Terbaru](#-fitur-dan-upgrade-terbaru) • [Multi-Account & E-Wallet](#-alokasi-penyimpanan-multi-rekening--e-wallet) • [Always-Open Web Companion](#-always-open-web-companion) • [Arsitektur](#-arsitektur--tech-stack) • [Formula AI](#-ai-engine--urgency-scoring) • [Panduan Instalasi](#-cara-menjalankan-proyek) • [Dokumentasi](#-arsip-dokumentasi)

<br />

<img src="docs/felys-promo-infographic.png" alt="Infografis Promosi Felys v3.0 — Tri-Mode Student Workspace & Fio AI" width="560" />

</div>

---

## 🌟 Sekilas Tentang Felys

Sebagai mahasiswa, dua beban terbesar dalam keseharian adalah **deadline tugas kuliah yang menumpuk** dan **keuangan/uang saku yang cepat habis**. Seringkali aplikasi pencatat tugas dan aplikasi keuangan terpisah, sehingga mahasiswa tidak menyadari korelasi bahwa saat deadline menumpuk, pengeluaran impulsif untuk kopi, jajan, dan nongkrong ikut melonjak.

**Felys** hadir sebagai solusi all-in-one dengan **Tri-Mode System** (*Mode Akademik*, *Mode Keuangan*, dan *Mode Career & Portfolio*) yang disatukan oleh **Fio AI Core Workspace**, serta dirancang dengan antarmuka editorial yang tenang, minimalis, dan ramah mata untuk dipakai belajar sepanjang hari.

---

## 🚀 Fitur Unggulan

### 🎓 1. Mode Akademik (Lavender Pop `#B69CFF`)
- **Urgency Scoring Engine Otomatis:** Menghitung skor urgensi setiap tugas secara matematis (0 - 100) berdasarkan sisa waktu deadline, tingkat prioritas, dan estimasi jam pengerjaan.
- **Target D-Day Countdown (UTS / UAS / Sidang Skripsi):** Hitung mundur target akademik penting yang tersinkronisasi *real-time* dan permanen di Cloud Firestore.
- **Daftar Tugas & Checklist Sub-tasks:** Cicil tugas besar menjadi langkah-langkah kecil dengan indikator progres visual dan selebrasi konfeti saat tugas tuntas.
- **Kalender Deadline Interaktif:** Visualisasi titik warna tugas berdasarkan mata kuliah untuk memetakan beban belajar bulanan.
- **Manajemen Mata Kuliah & Jadwal Kelas:** Kelola SKS, dosen, ruang kelas, tag warna kustom, dan monitoring tugas aktif per mata kuliah.

### 💸 2. Mode Keuangan (Mint Pop `#7FE3C0`)
- **Numpad Quick Entry (Zero-Friction):** Catat transaksi dalam hitungan detik dengan tombol instan `+000`, backspace, pemilih sumber dompet/rekening, dan grid kategori 1-tap.
- **18 Kategori Mahasiswa Lengkap:** 
  - *Pengeluaran:* Makan & Minum, Transportasi, Kebutuhan Kuliah, Tagihan & Kos, Hiburan, Kopi & Jajan, Belanja, Kesehatan, Pulsa/Langganan, dan Lainnya.
  - *Pemasukan:* Uang Saku & Ortu, Gaji/Part-time, Beasiswa, Freelance/Projek, Jualan/Usaha, Hadiah/Bonus, Investasi/Cashback, dan Lainnya.
- **Batas Anggaran Progresif:** Indikator visual real-time dengan 4 level status:
  - 🟢 **Aman** ($< 70\%$)
  - 🟡 **Perhatian** ($70\% - 89\%$)
  - 🟠 **Warning** ($90\% - 99\%$)
  - 🔴 **Overbudget** ($\ge 100\%$)
- **Kantong Dana Darurat & Celengan Impian (*Savings Goals*):** Sisihkan tabungan khusus laptop baru, liburan semester, atau dana darurat kosan secara otomatis.

### 🤖 3. Fio AI Core Workspace (21 Server-Side Tools & Docked Split-View)
- **Full CRUD via Tool Calling (21 Server-Side Tools):** User yang sudah login bisa langsung memerintahkan Fio untuk mengubah saldo rekening (*"Ubah saldo Superbank jadi 15.558.000"*), mencatat/edit/hapus transaksi atomik, transfer antar akun, mengatur budget, menambah/menyelesaikan tugas kuliah, mengelola tabungan/utang/tagihan rutin, mengatur D-Day, hingga mencatat peluang magang/beasiswa, portofolio, dan skill roadmap lintas perangkat (dengan konfirmasi 1x untuk aksi hapus).
- **Docked Split-View & Command Hub:** Di desktop lebar (`xl+`), Fio tampil berdampingan (*side-by-side*) tanpa memblokir layar utama sehingga mutasi data terlihat *live*, dilengkapi composer multi-baris (`Enter` / `Shift+Enter`), status akses (`CRUD Aktif` / `Mode Lokal`), dan tombol Salin 1-klik.
- **Insight Lintas Mode (Tri-Mode Heuristics):** Mendeteksi otomatis saat pengguna memiliki $\ge 2$ deadline mendesak ($\le 7$ hari), pengeluaran non-esensial $\ge 70\%$, atau jadwal interview yang berbenturan dengan jam kuliah.

### 💼 4. Mode Career & Portfolio (Sky Blue `#2563EB`)
- **Pipeline Peluang & Explore Legal:** Lacak lamaran magang, beasiswa, lomba, dan part-time dari `wishlist` hingga `accepted`, plus tab **Explore Peluang Publik** via `GET /api/career/explore` (Remotive Public API + fallback peluang mahasiswa Indonesia).
- **Engine Anti-Bentrok Jadwal Kuliah:** Memeriksa otomatis setiap jadwal tes/interview terhadap `courses[].schedules` (WIB/UTC-safe) dan menyarankan slot jam kosong bebas kelas secara *live*.
- **Smart Capture (Teks + OCR Poster):** Tempel teks lowongan WA/IG/LinkedIn atau unggah gambar poster (`tesseract.js`) untuk mengisi form peluang otomatis.
- **Portofolio, Tarik Tugas Kuliah & CV PDF ATS:** Impor tugas kuliah yang sudah selesai menjadi proyek portofolio, pantau Skill Roadmap (`+1 Jam Latihan`), dan unduh **CV PDF ramah ATS** 1 halaman (`jsPDF`), plus tombol 1-klik *"Catat Uang Saku ke Keuangan"* saat `accepted`.

---

## 💳 Alokasi Penyimpanan Multi-Rekening & E-Wallet

Mahasiswa dapat membagi dan mengelola alokasi saldo uang mereka ke berbagai rekening dan dompet digital dengan **Logo Asli Platform**:

| Platform | Logo Resmi | Fitur & Integrasi |
| :--- | :---: | :--- |
| **GoPay** | 🟢 Official GoTo Blue/Green | Sumber dana transaksi & saldo jajan |
| **Superbank** | 🟡 Official Dark & Neon Lime | Tabungan bunga tinggi & alokasi belanja |
| **SeaBank** | 🟠 Official SeaBank Coral/Orange | Rekening tabungan utama & transfer gratis |
| **DANA** | 🔵 Official DANA Blue | Pembayaran QRIS & tagihan kos |
| **OVO** | 🟣 Official OVO Royal Purple | Transportasi & jajan online |
| **ShopeePay** | 🔴 Official ShopeePay Orange | Belanja kebutuhan kuliah online |
| **BCA, Mandiri, BRI, BNI** | 🏛️ Official Banking Emblems | Transfer uang saku orang tua & beasiswa |
| **Uang Tunai (Cash)** | 💵 Mint Green Cash Badge | Uang fisik di dompet untuk warung/kantin |

### ⚡ Keunggulan Fitur Akun:
- ✏️ **Ubah Saldo Langsung (*Direct Balance Reconciliation*):** Sesuaikan nominal saldo riil kapan saja tanpa dicatat sebagai transaksi pengeluaran/pemasukan, menjaga grafik arus kas tetap bersih.
- 🔄 **Pindah Saldo Antar-Akun (*Inter-Account Transfer*):** Pindahkan saldo (misal: top-up GoPay dari SeaBank) dengan *net cashflow* tetap 0.
- 💰 **Total Net Worth Real-Time:** Monitoring total kekayaan aktif di semua platform dalam 1 layar.

---

## 🖥️ Always-Open Web Companion

Dirancang khusus agar tab Felys dapat dibuka sepanjang hari di latar belakang tanpa memboroskan baterai laptop:

1. 🍅 **Pomodoro Focus Timer dengan Dynamic Tab Title:** 
   - Judul tab browser otomatis menampilkan countdown aktif (contoh: `[🍅 24:50] Tugas | Felys`).
   - Melodic Web Audio Synth Chime ($C_5 \rightarrow E_5 \rightarrow G_5$) dengan *zero MP3 memory draw*.
   - Dukungan Web Notification API untuk notifikasi desktop saat sesi selesai.
2. 🪟 **Floating Picture-in-Picture (PiP) Mini Companion:**
   - Mini window Felys mengambang di atas Microsoft Word, VS Code, Canva, atau PPT saat nugas.
3. 📝 **Lecture Scratchpad & Sticky Notes:**
   - Catatan coret-coret cepat dengan debounced 500ms auto-save tersinkronisasi 100% ke Cloud Firestore (`/users/{userId}`) dan aman lintas perangkat.
4. ⏳ **Live Class Agenda:**
   - Status realtime kelas yang sedang berlangsung vs kelas berikutnya dengan countdown menit.
5. 📖 **Split-Screen PDF Lecture Reader + Contextual AI:**
   - Unggah slide PDF materi kuliah, teks diekstrak otomatis di sisi klien (`unpdf`), dan langsung ditanyakan ke Fio AI tanpa perlu copas manual.

---

## 🔥 Fitur dan Upgrade Tambahan

| Fitur / Modul | Deskripsi & Manfaat Bagi Mahasiswa |
| :--- | :--- |
| 👆 **Apple-Grade Swipe Gestures** | Swipe kanan pada kartu tugas untuk **Selesai** (+ pop sound & confetti), swipe kiri untuk **Hapus** (+ thud sound & undo toast) dengan elastisitas pegas iOS asli. |
| 🎛️ **Drag-to-Scrub Controls** | Komponen `IOSSegmentedControl` dengan interaksi **Tahan ➔ Geser Bebas ➔ Lepas untuk Memilih** dilengkapi getaran haptic tick di seluruh aplikasi. |
| 🔊 **Zero-Latency Sound Engine** | Synthesizer prosedural *Web Audio API* untuk micro-SFX (pop, thud, whoosh, tick, chime) 100% offline tanpa delay dan tanpa beban file MP3 besar. |
| 🎚️ **Fluid iOS Sliders** | Slider interaktif dengan thumb membesar dinamis saat di-drag, floating tooltip badge, dan audio feedback real-time. |
| ⚡ **NLP Quick Input Bar** | Parser kalimat natural bahasa Indonesia (*contoh: "Makan siang geprek 18rb"* atau *"Makalah AI jumat jam 23:59"*) dengan *live preview chip*. |
| 🧠 **Web Worker Real OCR Engine** | Pemindaian struk nyata dengan `tesseract.js` + Canvas contrast boost 100% di browser tanpa kirim foto ke server luar (*privacy-first*). |
| 🔔 **Background Web Push Notifications** | Notifikasi proaktif sistem operasi (desktop & HP) via Service Worker `sw.js` & VAPID untuk pengingat deadline H-1/H-3, tagihan kos, dan alert budget bahkan saat tab browser ditutup. |
| 📅 **Bi-directional Google Calendar Sync** | Sinkronisasi 2 arah otomatis dengan kalender sekunder *"Felys Academic"*. Perubahan jadwal di Google Calendar app (HP) otomatis memperbarui deadline di Felys & menghitung ulang Urgency Score. |
| ☁️ **100% Cloud Firestore Sync** | Seluruh data (tugas, catatan Scratchpad, riwayat chat Fio AI, sesi fokus Pomodoro, rekening, transaksi, budget, celengan) 100% tersimpan aman di Cloud Firestore. |
| 🛡️ **Zero-Leakage Privacy & Hard Purge** | Isolasi data mutlak per-user (`request.auth.uid == userId`) di seluruh subkoleksi dan pembersihan total memori + cache browser saat logout sehingga akun lain di perangkat sama tidak melihat sisa data. |
| 📊 **Firebase Console Owner Monitoring** | Dokumen utama `/users/{userId}` otomatis memuat metrik agregat (`netWorth`, `activeTasksCount`, `totalTransactionsCount`, `totalFocusMinutes`, `lastActiveAt`) untuk monitoring instan di konsol database. |
| 🔄 **Migrasi Otomatis Data Tamu (Offline to Cloud)** | Data tugas atau transaksi yang sempat dicoba pengguna saat mode tamu (belum login) otomatis diunggah ke akun Google pengguna saat pertama kali masuk tanpa hilang. |
| 👥 **Split Bill & IOU Tracker** | Kalkulator patungan makan/kelompok dengan generator pesan pengingat WhatsApp sopan dan pelunasan otomatis ke saldo kas. |
| 📶 **Offline-First Persistence** | Firestore IndexedDB Cache dengan multi-tab sync. Mahasiswa tetap bisa mencatat pengeluaran di kantin atau mencentang tugas di lab saat tanpa internet (*zero data loss*). |
| 📅 **Tagihan & Biaya Rutin Mahasiswa** | Kelola pengingat pembayaran uang kos bulanan, UKT/SPP semesteran, WiFi, dan langganan dengan tombol *1-Click Pay & Record*. |
| 🛡️ **Proteksi AI & Rate Limiting** | Keamanan token Firebase Auth + sliding-window rate limiter (maksimal 50 request/24 jam per akun) untuk mencegah lonjakan kuota API. |
| 📳 **Haptic Tactile & Undo Toast** | Getaran tactile pada perangkat mobile PWA, konfirmasi hapus data, serta **Tombol Undo (Batalkan)** 5 detik untuk memulihkan catatan yang tidak sengaja terhapus. |
| 📱 **Progressive Web App (PWA)** | Install ke layar utama iPhone/Android dengan service worker `felys-cache-v3` (batas 60 entri), manifest tunggal `/manifest.webmanifest`, dan ikon kustom dual-mode. |
| 🧭 **Unified Workspace & Collapsible Sidebar** | Sidebar full-height (`252px ↔ 72px`) menyatukan Tri-Mode Switcher, Fio Launcher (`F`), navigasi + live counter, dan Utility Dock (Pomodoro, Catatan Cepat, PDF Reader) tanpa *floating clutter* saat idle. |
| 🔁 **Offline Sync Queue & Cross-Device Atomic Sync** | Mutasi saldo & transfer berkomitmen lewat server API atomik dengan `idempotencyKey`, `experimentalAutoDetectLongPolling` untuk iOS Safari/PWA, serta antrean offline persisten yang otomatis *flush* saat `window.online`. |
| 📦 **Backup Export/Restore JSON & Import CSV** | Portabilitas data dua arah di Pengaturan: unduh backup JSON lengkap (`/api/user/export`), pulihkan backup JSON (`/api/user/import`), dan impor massal mutasi bank/spreadsheet CSV. |

---

## 🧠 AI Engine & Urgency Scoring

Skor urgensi tugas ($U$) dihitung secara otomatis menggunakan formula linear berbobot:

$$U = (0.5 \times D) + (0.3 \times P) + (0.2 \times E)$$

| Faktor | Bobot | Parameter & Nilai |
| :--- | :---: | :--- |
| **Deadline Factor ($D$)** | **50%** | $\le 24$ jam (100) • $\le 3$ hari (80) • $\le 7$ hari (50) • $> 7$ hari (20) • Overdue (100) |
| **Priority Factor ($P$)** | **30%** | High (100) • Medium (60) • Low (30) |
| **Effort Factor ($E$)** | **20%** | $\ge 8$ jam (100) • 4–7 jam (70) • 1–3 jam (40) |

---

## 🛠️ Arsitektur & Tech Stack

```
Felys/
├── public/
│   ├── sw.js                   # Service Worker (PWA Background Push & Notification Click)
│   ├── logos/                  # Official Bank & E-Wallet SVG Vectors (GoPay, SeaBank, BCA, dll.)
│   ├── icon.png                # High-resolution PWA App Badges
│   └── manifest.json           # Progressive Web App Manifest
├── src/
│   ├── app/                    # Next.js 15 App Router (Pages, API Routes, Layouts)
│   │   ├── (auth)/             # Authentication Routes (/login, /register dengan guest migration)
│   │   ├── (dashboard)/        # Unified Dashboard, Academic, Finance, & Settings
│   │   └── api/                # Route Handlers:
│   │       ├── academic/calendar-sync/ # Bi-directional Google Calendar Sync (Push & Pull)
│   │       ├── ai/             # Streaming Chat & Breakdown API (Gemini Multi-Model Fallback)
│   │       ├── notifications/  # Web Push Notification Dispatch & Test Push
│   │       ├── user/sync-stats/# Background Aggregated Metrics for Firebase Console
│   │       └── cron/reminders/ # Proactive Reminders with Push Dispatcher
│   ├── components/             # Reusable UI Components & Modals
│   │   ├── academic/           # TaskCard, CourseModal, PomodoroWidget, DDayCountdownBanner, PDFLectureReaderModal
│   │   ├── finance/            # AccountOverviewGrid, AccountProviderLogo, AdjustBalanceModal, NumpadQuickEntry, ReceiptScanModal
│   │   ├── ai/                 # AIDrawer, InsightCard
│   │   ├── shared/             # NLPQuickBar, Navbar, PiPCompanionModal, ScratchpadPanel, ModeSwitcher
│   │   └── ui/                 # SwipeableCard, IOSSegmentedControl, IOSSlider, Modals, ConfirmDialog, Skeletons
│   ├── lib/                    # Client Services:
│   │   ├── push-notification-client.ts # PushManager registration & subscription
│   │   ├── google-calendar-client.ts   # Google Calendar OAuth & 2-way sync client
│   │   ├── firebase/firestore-service.ts# 100% Cloud Firestore CRUD & Real-time Listeners
│   │   └── sounds.ts (Web Audio Synth), unpdf, Haptics, calendar-sync (.ics export)
│   ├── server/services/        # Domain Engine & Server Logic:
│   │   ├── urgency.service.ts          # Formula Urgency Score (AI-LOGIC.md)
│   │   ├── budget.service.ts           # Perhitungan konsumsi budget & threshold
│   │   ├── google-calendar.service.ts  # Google Calendar REST v3 Engine (Event Formatting & Sync)
│   │   ├── push-dispatcher.service.ts  # Web Push RFC 8291/8292 Dispatcher (VAPID)
│   │   ├── user-metrics.service.ts     # Aggregated User Metrics for Firebase Console
│   │   └── insight.service.ts          # Cross-Mode Heuristic Insight Generator
│   ├── stores/                 # Zustand State Stores (Data, Sound, Pomodoro, AI, Auth, Mode, Theme)
│   └── types/                  # TypeScript Data Models & Contracts
```

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Framer Motion, Radix UI Primitives, Lucide React, Recharts, Sonner.
- **Push & Service Worker:** Web Push (VAPID / RFC 8291), Service Worker API, Web Notification API.
- **Integrasi Kalender:** Google Calendar REST API v3 (OAuth2 Incremental Auth + Two-Way Sync), RFC 5545 `.ics`.
- **Audio & Haptics:** Web Audio API Procedural Synthesizer, Web Vibration API.
- **Database & Auth:** Google Cloud Firestore (IndexedDB Offline Cache + 100% Cloud Persistence di `/users/{userId}/...`), Firebase Authentication.
- **PDF & OCR:** `unpdf` client parser, `tesseract.js` Web Worker OCR.
- **AI Engine:** Google Gemini API (`@ai-sdk/google` + Vercel AI SDK).
- **Client State:** Zustand (dengan real-time Firestore `onSnapshot` listeners dan per-user cache isolation).

---

## 💻 Cara Menjalankan Proyek

### 1. Prasyarat Sistem
- Node.js versi `18.18+` atau `20+`
- Akun Google Firebase (dengan **Authentication** & **Cloud Firestore** aktif)
- Google AI Studio API Key (Gemini)

### 2. Kloning & Instalasi Dependensi
```bash
# Clone repository
git clone https://github.com/felichpehagasaginting-code/Felys.git
cd Felys

# Install paket dependensi
npm install
```

### 3. Konfigurasi Environment Variables
Buat file `.env.local` di root direktori dan sesuaikan kredensial:

```env
# Gemini API Key
GEMINI_API_KEY=your_gemini_api_key_here

# Firebase Client Web Config (di Vercel simpan sebagai tipe Config / plain)
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=your_measurement_id

# Firebase Admin SDK (Server-Side — simpan sebagai Sensitive di Vercel)
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxx@your_project_id.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# Optional: Web Push Notification VAPID Keys
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your_vapid_public_key
VAPID_PRIVATE_KEY=your_vapid_private_key
VAPID_SUBJECT=mailto:developer@felys.app

# Optional: Cron Endpoint Security Secret
CRON_SECRET=your_cron_secret_token
```

### 4. Menjalankan Server Development
```bash
npm run dev
```
Akses aplikasi melalui browser di **`http://localhost:3000`**.

### 5. Verifikasi & Build Produksi
```bash
npm run typecheck   # Validasi TypeScript (tsc --noEmit)
npm run lint        # Validasi ESLint flat config
npm test            # Jalankan 29 suite / 114 unit tests (Vitest)
npm run test:e2e    # Jalankan E2E smoke tests (Playwright)
npm run build       # Build produksi (strict TypeScript + ESLint aktif)
npm run start
```

---

## 📚 Dokumentasi Proyek

Semua dokumen tinggal di folder [`docs/`](docs/), dengan indeks lengkap di **[docs/README.md](docs/README.md)**.

| Dokumen | Deskripsi Ringkas |
| :--- | :--- |
| **[docs/PRD.md](docs/PRD.md)** | *Product Requirements Document*, persona pengguna, KPI, dan batasan scope. |
| **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** | Arsitektur teknis, domain service layer, dan diagram alur data Firebase. |
| **[docs/SPEC-V2.md](docs/SPEC-V2.md)** | **Sumber kebenaran** kontrak data & fitur yang benar-benar live di kode. |
| **[docs/DATABASE-SCHEMA.md](docs/DATABASE-SCHEMA.md)** | Desain subkoleksi Firestore (sebagian sudah digantikan SPEC-V2). |
| **[docs/AI-LOGIC.md](docs/AI-LOGIC.md)** | Logika formula skor urgensi dan aturan trigger insight lintas mode. |
| **[docs/API-SPEC.md](docs/API-SPEC.md)** | Spesifikasi endpoint dan kontrak streaming AI chat. |
| **[docs/ROADMAP.md](docs/ROADMAP.md)** | Roadmap implementasi sprint dan tonggak pencapaian fitur. |
| **[docs/UI.md](docs/UI.md)** & **[docs/UX.md](docs/UX.md)** | Sistem desain warna pastel-pop, token antarmuka, dan user experience flow. |
| **[docs/BRANDING.md](docs/BRANDING.md)** | Panduan identitas brand, tone of voice, dan persona AI "Fio". |
| **[docs/OPERATIONS.md](docs/OPERATIONS.md)** | Env vars, TTL Firestore, deployment, dan checklist keamanan. |

---

<div align="center">

Dibuat dengan ❤️ untuk membantu mahasiswa menguasai waktu kuliah dan keuangan dengan tenang.

**Felys © 2026. All rights reserved.**

</div>
