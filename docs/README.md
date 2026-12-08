# Dokumentasi Felys

Indeks dokumen. Kalau ada perbedaan antara dokumen lama dan kode, **kode + `SPEC-V2.md` menang**.

| Dokumen | Status | Isi |
| :--- | :--- | :--- |
| [SPEC-V2.md](SPEC-V2.md) | **Sumber kebenaran** | Kontrak data & daftar fitur yang benar-benar live (v3.0 Tri-Mode). |
| [DESIGN.md](../DESIGN.md) | **Arah Desain** | Design direction, token warna WCAG AA, dan guardrail antislop. |
| [OPERATIONS.md](OPERATIONS.md) | Aktif | Env vars, TTL Firestore, deployment, checklist keamanan. |
| [PRD.md](PRD.md) | Referensi produk | Persona, problem statement, KPI. |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Referensi teknis | Layer, service, alur data. |
| [API-SPEC.md](API-SPEC.md) | Referensi API | Endpoint, auth, format respons. |
| [DATABASE-SCHEMA.md](DATABASE-SCHEMA.md) | ⚠️ Sebagian usang | Skema awal; digantikan SPEC-V2 untuk kontrak final. |
| [AI-LOGIC.md](AI-LOGIC.md) | Referensi | Formula urgency & aturan insight. |
| [FEATURES.md](FEATURES.md) | Referensi produk | Spesifikasi fitur per mode. |
| [ROADMAP.md](ROADMAP.md) | Historis | Rencana sprint MVP. |
| [UI.md](UI.md) / [UX.md](UX.md) | Referensi desain | Token warna, tipografi, flow. |
| [BRANDING.md](BRANDING.md) | Referensi brand | Identitas & tone of voice Fio. |
| [CHANGELOG.md](CHANGELOG.md) | Aktif | Riwayat rilis. |
| [IOS_SETUP_GUIDE.md](IOS_SETUP_GUIDE.md) | Referensi | Setup Capacitor/iOS. |
| [FELYS_NOTEBOOKLM_INFOGRAPHIC_SOURCE.md](FELYS_NOTEBOOKLM_INFOGRAPHIC_SOURCE.md) | Materi | Bahan infografis. |

## Konvensi

- Dokumen berbahasa Indonesia, istilah teknis tetap Inggris.
- Setiap perubahan kontrak data wajib memperbarui `SPEC-V2.md` di PR yang sama.
- Jangan menaruh kredensial, service account, atau token di dokumen mana pun.
