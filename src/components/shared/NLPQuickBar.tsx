"use client";

import React, { useState, useMemo } from "react";
import {
  TerminalSquare,
  ArrowRight,
  Calendar,
  Clock,
  Tag,
  BookOpen,
  TrendingDown,
  TrendingUp,
  CornerDownLeft,
} from "lucide-react";
import { useDataStore } from "@/stores/use-data-store";
import { useAIStore } from "@/stores/use-ai-store";
import { parseStudentNLP, ParsedNLPResult } from "@/lib/nlp-parser";
import { formatCurrencyIDR, formatDateRelative } from "@/lib/utils";
import { triggerHaptic } from "@/lib/haptics";
import { toast } from "sonner";

export function NLPQuickBar() {
  const { categories, courses, addTask, addTransaction } = useDataStore();
  const { openDrawerWithPrompt } = useAIStore();
  const [query, setQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const parsed = useMemo<ParsedNLPResult | null>(() => {
    if (!query.trim() || query.length < 3) return null;
    return parseStudentNLP(query, categories, courses);
  }, [query, categories, courses]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed || isSubmitting) return;

    // Jika bukan pola catat-cepat lokal, langsung kirim ke Fio AI Core Workspace
    if (!parsed) {
      triggerHaptic("light");
      openDrawerWithPrompt(trimmed);
      setQuery("");
      return;
    }

    try {
      setIsSubmitting(true);
      triggerHaptic("success");

      if (parsed.type === "task" && parsed.taskData) {
        const course = courses.find(
          (c) => c.name.toLowerCase() === parsed.taskData?.courseName?.toLowerCase()
        );
        await addTask({
          title: parsed.taskData.title,
          courseId: course?.id || "general",
          courseName: parsed.taskData.courseName || "Kuliah Umum",
          deadline: parsed.taskData.deadline,
          priority: parsed.taskData.priority,
          estimatedHours: parsed.taskData.estimatedHours,
          status: "todo",
        });

        toast.success(`Tugas "${parsed.taskData.title}" berhasil dijadwalkan.`, {
          description: `Deadline: ${formatDateRelative(parsed.taskData.deadline)} · Estimasi ${parsed.taskData.estimatedHours} jam`,
        });
      } else if (parsed.type === "transaction" && parsed.transactionData) {
        const cat = categories.find(
          (c) => c.name.toLowerCase() === parsed.transactionData?.categoryName?.toLowerCase()
        );
        await addTransaction({
          type: parsed.transactionData.type,
          amount: parsed.transactionData.amount,
          categoryId: cat?.id || "cat_general",
          categoryName: parsed.transactionData.categoryName || "Umum",
          note: parsed.transactionData.note,
          date: parsed.transactionData.date,
        });

        toast.success(`Transaksi ${formatCurrencyIDR(parsed.transactionData.amount)} dicatat.`, {
          description: `${parsed.transactionData.categoryName} · ${parsed.transactionData.type === "expense" ? "Pengeluaran" : "Pemasukan"}`,
        });
      }

      setQuery("");
    } catch {
      toast.error("Gagal menyimpan catatan kilat.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full relative">
      <div className="surface-bezel">
        <form
          onSubmit={handleSubmit}
          className="surface-bezel-inner flex items-center w-full focus-within:border-accent-deep transition-colors overflow-hidden"
        >
          <div className="pl-3.5 pr-2 text-accent-deep shrink-0">
            <TerminalSquare className="w-4 h-4" />
          </div>

          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Catat kilat ('Makan geprek 18rb') atau perintah Fio ('Ubah saldo Superbank 12jt')..."
            aria-label="Bar perintah cepat atau tanya Fio"
            className="flex-1 py-3 px-1 text-xs sm:text-sm bg-transparent text-foreground placeholder:text-muted focus:outline-none min-w-0"
          />

          {query.trim() && (
            <button
              type="submit"
              disabled={isSubmitting}
              className="mr-2 py-1.5 px-3 rounded-lg bg-accent-deep text-white hover:opacity-90 active:scale-95 disabled:opacity-40 transition-all shrink-0 inline-flex items-center gap-1.5 text-xs font-bold"
            >
              <span>
                {isSubmitting ? "Menyimpan..." : parsed ? "Simpan" : "Kirim ke Fio"}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </form>
      </div>

      {/* Live Preview Chip untuk deteksi lokal */}
      {parsed && query.trim().length >= 3 && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-20 p-2.5 rounded-xl bg-surface border border-border shadow-card flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            {parsed.type === "task" && parsed.taskData ? (
              <>
                <span className="px-2 py-0.5 rounded-md bg-accent-soft text-accent-deep font-bold text-[11px] inline-flex items-center gap-1">
                  <BookOpen className="w-3 h-3" />
                  <span>Tugas</span>
                </span>
                <span className="font-semibold text-foreground truncate">
                  {parsed.taskData.title}
                </span>
                <span className="text-muted inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {formatDateRelative(parsed.taskData.deadline)}
                </span>
                <span className="text-muted inline-flex items-center gap-1 tabular-nums">
                  <Clock className="w-3 h-3" />
                  {parsed.taskData.estimatedHours} jam
                </span>
              </>
            ) : parsed.type === "transaction" && parsed.transactionData ? (
              <>
                <span
                  className={`px-2 py-0.5 rounded-md font-bold text-[11px] inline-flex items-center gap-1 ${
                    parsed.transactionData.type === "expense"
                      ? "bg-[#FFE8EA] dark:bg-[#3B1E22] text-[#C82838] dark:text-[#FFA4AD]"
                      : "bg-[#E2F6EE] dark:bg-[#193529] text-[#116648] dark:text-[#34D399]"
                  }`}
                >
                  {parsed.transactionData.type === "expense" ? (
                    <>
                      <TrendingDown className="w-3 h-3" />
                      <span>Pengeluaran</span>
                    </>
                  ) : (
                    <>
                      <TrendingUp className="w-3 h-3" />
                      <span>Pemasukan</span>
                    </>
                  )}
                </span>
                <span className="font-extrabold text-foreground tabular-nums">
                  {formatCurrencyIDR(parsed.transactionData.amount)}
                </span>
                <span className="text-muted inline-flex items-center gap-1">
                  <Tag className="w-3 h-3" />
                  {parsed.transactionData.categoryName}
                </span>
              </>
            ) : null}
          </div>

          <span className="text-[11px] text-muted font-medium shrink-0 hidden sm:inline-flex items-center gap-1">
            <CornerDownLeft className="w-3 h-3" />
            <span>Enter</span>
          </span>
        </div>
      )}
    </div>
  );
}
