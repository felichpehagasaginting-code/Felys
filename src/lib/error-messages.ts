/**
 * Utilitas pemetaan error teknis ke bahasa manusia yang jelas & actionable
 * (Nielsen Heuristic #2: Match Between System and Real World & #9: Error Recovery).
 */

export interface FriendlyError {
  title: string;
  description: string;
  isRetryable: boolean;
}

const SYNC_CONTEXT_LABELS: Record<string, string> = {
  addTask: "menyimpan tugas",
  updateTask: "memperbarui tugas",
  deleteTask: "menghapus tugas",
  toggleTaskStatus: "mengubah status tugas",
  addCourse: "menambahkan mata kuliah",
  updateCourse: "memperbarui mata kuliah",
  deleteCourse: "menghapus mata kuliah",
  addTransaction: "menyimpan transaksi",
  updateTransaction: "memperbarui transaksi",
  deleteTransaction: "menghapus transaksi",
  setBudgetLimit: "menyimpan batas anggaran",
  deleteBudget: "menghapus anggaran",
  addAccount: "menambahkan akun keuangan",
  updateAccount: "memperbarui akun keuangan",
  deleteAccount: "menghapus akun keuangan",
  transferAccount: "mentransfer saldo",
  adjustAccount: "menyesuaikan saldo",
  addSavingsGoal: "menyimpan target tabungan",
  updateSavingsGoal: "memperbarui target tabungan",
  deleteSavingsGoal: "menghapus target tabungan",
  addRecurringBill: "menyimpan tagihan rutin",
  deleteRecurringBill: "menghapus tagihan rutin",
  addDebt: "menyimpan catatan utang",
  deleteDebt: "menghapus catatan utang",
  setDdayEvent: "menyimpan target D-Day",
  completeOnboarding: "menyimpan pengaturan awal",
};

/**
 * Mengubah identifier konteks sync teknis menjadi frasa Bahasa Indonesia yang natural.
 */
export function formatSyncContextLabel(context: string): string {
  if (!context) return "menyinkronkan data";
  if (SYNC_CONTEXT_LABELS[context]) return SYNC_CONTEXT_LABELS[context];
  // Fallback ramah jika ada konteks baru yang belum terdaftar
  const cleaned = context.replace(/([A-Z])/g, " $1").toLowerCase().trim();
  return cleaned || "menyinkronkan data";
}

/**
 * Menerjemahkan error teknis (jaringan, HTTP status, Firebase, validasi)
 * menjadi pesan sebab + langkah pemulihan yang jelas untuk pengguna.
 */
export function getUserFriendlyError(
  error: unknown,
  actionLabel = "memproses permintaan"
): FriendlyError {
  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  const lower = rawMessage.toLowerCase();

  // 1. Offline / Gangguan Jaringan
  if (
    (typeof navigator !== "undefined" && navigator.onLine === false) ||
    lower.includes("failed to fetch") ||
    lower.includes("networkerror") ||
    lower.includes("network request failed") ||
    lower.includes("network down")
  ) {
    return {
      title: `Gagal ${actionLabel} karena koneksi terputus`,
      description: "Periksa koneksi internet kamu lalu tekan Coba Lagi.",
      isRetryable: true,
    };
  }

  // 2. Sesi habis / tidak terautentikasi
  if (
    lower.includes("401") ||
    lower.includes("unauthorized") ||
    lower.includes("unauthenticated") ||
    lower.includes("sesi") ||
    lower.includes("auth")
  ) {
    return {
      title: "Sesi login kamu sudah berakhir",
      description: "Silakan masuk kembali agar perubahan bisa disimpan ke cloud.",
      isRetryable: false,
    };
  }

  // 3. Terlalu banyak permintaan / rate limit
  if (lower.includes("429") || lower.includes("rate limit") || lower.includes("terlalu banyak")) {
    return {
      title: "Permintaan terlalu cepat",
      description: "Tunggu beberapa detik sebelum mencoba lagi ya.",
      isRetryable: true,
    };
  }

  // 4. Timeout
  if (lower.includes("timeout") || lower.includes("timed out") || lower.includes("aborted")) {
    return {
      title: `Waktu tunggu habis saat ${actionLabel}`,
      description: "Server sedang sibuk. Coba kirim ulang sebentar lagi.",
      isRetryable: true,
    };
  }

  // 5. Pesan sudah berbahasa Indonesia & cukup jelas (bukan stack/kode mentah)
  const looksTechnical =
    !rawMessage ||
    rawMessage.length > 160 ||
    /^(typeerror|referenceerror|syntaxerror|error:|firebase:)/i.test(rawMessage);

  if (!looksTechnical) {
    return {
      title: `Gagal ${actionLabel}`,
      description: rawMessage,
      isRetryable: true,
    };
  }

  return {
    title: `Gagal ${actionLabel}`,
    description: "Terjadi kendala sementara. Periksa data yang dimasukkan lalu coba lagi.",
    isRetryable: true,
  };
}
