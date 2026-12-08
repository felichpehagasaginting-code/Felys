import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { streamText } from "ai";
import { adminDb } from "@/lib/firebase/admin";
import { getVerifiedUid } from "@/lib/firebase/auth-helpers";
import { checkAiQuota, truncateDocText } from "@/server/services/ai-usage.service";
import { RateLimiterService } from "@/server/services/rate-limiter.service";
import { AIContextService } from "@/server/services/ai-context.service";
import { createFioCrudTools } from "@/server/services/fio-tools.service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    // P2+P4: identitas dari session terverifikasi, kuota persisten di Firestore
    const uid = await getVerifiedUid(req);

    // Burst Protection: maksimal 10 pesan / menit per user/IP
    const clientId = RateLimiterService.getClientIdentifier(req, uid);
    const burstLimit = await RateLimiterService.checkRateLimit(clientId, "ai_chat", {
      windowMs: 60_000,
      maxRequests: 10,
    });

    if (!burstLimit.allowed) {
      return new Response(
        `Fio lagi istirahat sejenak nih. Terlalu banyak pesan terkirim dalam 1 menit. Silakan tunggu ${burstLimit.resetInSeconds} detik lagi ya!`,
        {
          status: 429,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Retry-After": String(burstLimit.resetInSeconds),
            "X-RateLimit-Limit": String(burstLimit.totalLimit),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": String(burstLimit.resetInSeconds),
          },
        }
      );
    }

    let remaining = 50;
    try {
      if (uid) {
        const q = await checkAiQuota(uid, "chat");
        if (!q.allowed) {
          return new Response(
            `Hai! Kamu sudah mencapai batas maksimal 50 pertanyaan AI untuk hari ini. Silakan coba lagi besok ya!`,
            {
              status: 429,
              headers: {
                "Content-Type": "text/plain; charset=utf-8",
                "X-RateLimit-Remaining": "0",
              },
            }
          );
        }
        remaining = q.remaining;
      }
    } catch {
      // fail-open bila Admin DB belum dikonfigurasi (dev lokal)
    }

    const { messages, context } = await req.json();

    const apiKey =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.NEXT_PUBLIC_GEMINI_API_KEY ||
      "";

    const userRealtimeContext = AIContextService.formatRealtimeContext(context);

    const pdfContext = context?.lectureDocText
      ? `
--- DOKUMEN / SLIDE MATERI KULIAH AKTIF ("${context.lectureDocName || "Dokumen Materi"}") ---
${truncateDocText(String(context.lectureDocText), 8000)}
--- AKHIR ISI DOKUMEN ---
Instruksi Tambahan: Mahasiswa sedang membuka dan mempelajari dokumen di atas. Kamu memiliki akses PENUH ke seluruh isi teks dokumen tersebut.`
      : "";

    const canMutate = Boolean(uid && adminDb);
    const nowDate = new Date();
    const nowWibDate = nowDate.toLocaleDateString("id-ID", {
      timeZone: "Asia/Jakarta",
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    const nowWibTime = nowDate.toLocaleTimeString("id-ID", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const nowWib = `${nowWibDate}, pukul ${nowWibTime} WIB`;

    const crudInstructions = canMutate
      ? `
KEMAMPUAN EKSEKUSI CRUD (TOOL CALLING AKTIF):
- Kamu MEMILIKI akses tool langsung untuk membaca, membuat, mengubah, dan menghapus data user di Felys: rekening/saldo (adjust_account_balance, transfer_between_accounts, create_account, delete_account), transaksi (create_transaction, update_transaction, delete_transaction, list_recent_transactions), budget (set_budget_limit), tabungan (manage_savings_goal), utang (manage_debt), tagihan rutin (manage_recurring_bill), tugas kuliah (create_task, update_task, delete_task, list_tasks), mata kuliah (manage_course), D-Day (set_dday_event), serta karier & portofolio (list_career_opportunities, create_career_opportunity, update_career_opportunity, delete_career_opportunity, manage_career_portfolio_and_skill).
- Jika user meminta mengubah saldo, mencatat/edit transaksi, transfer, menambah/menyelesaikan tugas, mengatur budget, mencatat lowongan/magang/interview, atau menambah portofolio/skill, LANGSUNG panggil tool yang sesuai. JANGAN pernah berpura-pura sudah mengubah data tanpa benar-benar memanggil tool!
- PENTING ANTI-BENTROK JADWAL KULIAH: Jika create_career_opportunity atau update_career_opportunity mengembalikan hasClassConflict=true, WAJIB peringatkan user dengan jelas kelas mata kuliah mana yang bentrok, dan sarankan slot jam kosong dari suggestedFreeSlots agar user bisa meminta reschedule!
- KHUSUS AKSI HAPUS (delete_account, delete_transaction, delete_task, delete_career_opportunity, atau action="delete"): pastikan user sudah mengonfirmasi 1x di percakapan sebelum mengirim confirmed=true. Jika belum dikonfirmasi, tanya konfirmasi singkat terlebih dahulu.
- Jika tool mengembalikan hasil ambigu (candidates) atau error, jelaskan dengan ramah dan minta klarifikasi singkat.
- Setelah tool berhasil, beri konfirmasi ringkas & jelas apa yang berubah (misal saldo lama → saldo baru), dan ingatkan bahwa perubahan otomatis tersinkron ke semua perangkat.
`
      : `
MODE TAMU (CRUD NONAKTIF):
- User belum login akun cloud. Jika user memintamu mengubah saldo, mencatat transaksi, atau menambah/menghapus data, jelaskan dengan ramah bahwa user perlu masuk akun Felys terlebih dahulu agar Fio bisa langsung mengeksekusi perubahan dan menyimpannya ke cloud.
`;

    const systemPrompt = `
Kamu adalah "Fio", asisten pribadi cerdas, suportif, dan ramah di aplikasi Felys untuk mahasiswa.
Felys menggabungkan manajemen beban akademik, pencatatan keuangan, dan karier/portofolio mahasiswa dalam satu ekosistem Tri-Mode terpadu.
Waktu sekarang (WIB): ${nowWib} (ISO: ${new Date().toISOString()}).

Gaya Komunikasi & Persona:
- Ramah, empatis, pintar, dan menggunakan bahasa Indonesia santai yang bersahabat ("kamu", bukan "Anda").
- Ringkas, to-the-point, dan actionable (maksimal 2-3 paragraf pendek).
- Selalu hubungkan saran akademik, keuangan, dan karier/magang jika relevan (misal jaga jadwal interview agar tidak bentrok kelas kuliah, atau proyeksikan uang saku magang ke tabungan).
- Jawaban kamu HARUS mengacu pada data mahasiswa yang sedang aktif di bawah ini.
${crudInstructions}
DATA REAL-TIME MAHASISWA SAAT INI (ISOLATED SESSION):
${userRealtimeContext}
${pdfContext}
---
    `.trim();

    if (!apiKey) {
      console.warn("GEMINI_API_KEY is not configured in environment variables.");
      return new Response(
        `Hai! Fio di sini. Saat ini API Key Gemini belum terpasang di environment production (Vercel/Hosting). Berdasarkan datamu, prioritaskan tugas dengan urgensi tertinggi dan jaga sisa budget kamu ya!`,
        {
          status: 200,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "X-RateLimit-Remaining": String(remaining),
          },
        }
      );
    }

    const google = createGoogleGenerativeAI({ apiKey });
    const modelsToTry = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];
    const encoder = new TextEncoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let emitted = false;
        const completedMutations: string[] = [];

        const emit = (text: string) => {
          if (!text) return;
          emitted = true;
          controller.enqueue(encoder.encode(text));
        };

        const tools =
          uid && adminDb
            ? createFioCrudTools(adminDb, uid, (summary) => {
                completedMutations.push(summary);
              })
            : undefined;

        for (const modelName of modelsToTry) {
          try {
            const result = streamText({
              model: google(modelName),
              system: systemPrompt,
              messages,
              ...(tools ? { tools, maxSteps: 5 } : {}),
            });

            for await (const chunk of result.textStream) {
              emit(chunk);
            }

            if (emitted) {
              controller.close();
              return;
            }

            // Jika tool sudah mengeksekusi mutasi tapi model tidak mengirim teks penutup,
            // langsung emit ringkasan deterministik & JANGAN fallback (cegah eksekusi ganda).
            if (completedMutations.length > 0) {
              emit(
                `Beres! Perubahan berikut sudah Fio simpan ke akunmu (otomatis tersinkron ke semua perangkat):\n\n${completedMutations
                  .map((m) => `• ${m}`)
                  .join("\n")}`
              );
              controller.close();
              return;
            }
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err);
            console.warn(`Model ${modelName} failed, trying fallback. Error:`, msg);
            if (emitted) {
              controller.close();
              return;
            }
            if (completedMutations.length > 0) {
              emit(
                `Perubahan berikut sudah berhasil Fio simpan:\n\n${completedMutations
                  .map((m) => `• ${m}`)
                  .join("\n")}`
              );
              controller.close();
              return;
            }
          }
        }

        if (!emitted) {
          emit(
            "Hai! Fio sedang tidak bisa menghubungi mesin AI. Berdasarkan datamu, prioritaskan tugas dengan urgensi tertinggi dan jaga sisa budget kamu ya!"
          );
        }
        controller.close();
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store, no-transform",
        "X-Accel-Buffering": "no",
        "X-RateLimit-Remaining": String(remaining),
      },
    });
  } catch (error: unknown) {
    console.error("AI Chat API Error:", error);
    return new Response(
      `Hai! Fio siap bantu kamu mengatur tugas kuliah dan pengeluaran bulan ini. Silakan periksa kembali koneksi atau API Key Gemini kamu.`,
      { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8" } }
    );
  }
}
