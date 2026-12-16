"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { prefersReducedMotion } from "@/lib/motion/gsap-setup";
import {
  ArrowUp,
  Wallet,
  ListTodo,
  PiggyBank,
  Briefcase,
  CalendarClock,
  Copy,
  Check,
  TerminalSquare,
  SlidersHorizontal,
  Award,
} from "lucide-react";
import { useAIStore } from "@/stores/use-ai-store";
import { useModeStore } from "@/stores/use-mode-store";
import { useDataStore } from "@/stores/use-data-store";
import { useCareerStore } from "@/stores/use-career-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { triggerHaptic } from "@/lib/haptics";
import { playPop, playWhoosh } from "@/lib/sounds";
import { formatCurrencyIDR, cn } from "@/lib/utils";
import { differenceInDays } from "date-fns";
import { FormattedMessage } from "./FormattedMessage";
import { ContextSummaryPopover } from "./ContextSummaryPopover";
import { AIChatHeader } from "./AIChatHeader";
import {
  detectSkillIntent,
  callFioSkill,
  formatSkillReply,
} from "@/lib/fio-skills-client";

const THINKING_STEPS = [
  "Membaca konteks Tri-Mode...",
  "Menjalankan perintah pada data...",
  "Menyusun ringkasan untukmu...",
];

export function AIDrawer() {
  const { user } = useAuthStore();
  const { activeMode } = useModeStore();
  const {
    isDrawerOpen,
    closeDrawer,
    messages,
    addMessage,
    updateMessage,
    isLoading,
    setLoading,
    clearMessages,
    pendingPrompt,
    clearPendingPrompt,
  } = useAIStore();
  const {
    courses,
    tasks,
    categories,
    ddayEvent,
    accounts,
    savingsGoals,
    debts,
    getTotalNetWorth,
    getMonthlyBudgetSummary,
  } = useDataStore();
  const { opportunities, portfolio, skills, targetRole } = useCareerStore();

  const [input, setInput] = useState("");
  const [isWideMode, setIsWideMode] = useState<boolean>(false);
  const [isDesktopDocked, setIsDesktopDocked] = useState<boolean>(false);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [thinkingStep, setThinkingStep] = useState(0);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      setIsWideMode(localStorage.getItem("felys_ai_wide_mode") === "true");
    } catch {}
    const mq = window.matchMedia("(min-width: 1280px)");
    const update = () => setIsDesktopDocked(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!isLoading) {
      setThinkingStep(0);
      return;
    }
    const interval = setInterval(() => {
      setThinkingStep((prev) => (prev + 1) % THINKING_STEPS.length);
    }, 1250);
    return () => clearInterval(interval);
  }, [isLoading]);

  // Auto-resize multi-line composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [input]);

  // Scroll & focus
  useEffect(() => {
    if (isDrawerOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      const t = setTimeout(() => textareaRef.current?.focus(), 140);
      return () => clearTimeout(t);
    }
  }, [messages, isDrawerOpen]);

  // Keyboard Escape close + lock body scroll ONLY when running as overlay (< xl)
  useEffect(() => {
    if (!isDrawerOpen) return;
    if (!isDesktopDocked) {
      window.__lenis?.stop();
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (!isDesktopDocked) {
        window.__lenis?.start();
      }
    };
  }, [isDrawerOpen, isDesktopDocked, closeDrawer]);

  useEffect(() => {
    if (isDrawerOpen && pendingPrompt) {
      const promptToSend = pendingPrompt;
      clearPendingPrompt();
      handleSendMessage(promptToSend);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDrawerOpen, pendingPrompt]);

  const activeTasks = tasks.filter((t) => t.status !== "done");
  const activeOpportunities = opportunities.filter((o) => o.stage !== "rejected");
  const liveSummary = getMonthlyBudgetSummary();
  const isFresh = messages.length <= 1;

  let ddayDaysLeft: number | null = null;
  if (ddayEvent?.targetDate) {
    try {
      const target = new Date(ddayEvent.targetDate);
      target.setHours(0, 0, 0, 0);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      ddayDaysLeft = differenceInDays(target, today);
    } catch {}
  }

  // Mode-Aware Core Command Starters
  const starterCommands =
    activeMode === "academic"
      ? [
          {
            icon: ListTodo,
            title: "Rencana cicil tugas",
            desc: "Susun jadwal harian berdasarkan urgensi",
            prompt: "Fio, buatkan rencana cicil tugas minggu ini",
          },
          {
            icon: CalendarClock,
            title: "Tambah tugas baru",
            desc: "Buat tugas langsung ke daftar kuliah",
            prompt: "Tambahkan tugas Ringkasan Jurnal besok jam 20:00 prioritas tinggi",
          },
          {
            icon: Wallet,
            title: "Cek jajan hari ini",
            desc: "Validasi pengeluaran terhadap sisa budget",
            prompt: "Fio, boleh aku jajan 25000 hari ini?",
          },
        ]
      : activeMode === "finance"
        ? [
            {
              icon: Wallet,
              title: "Cek boleh jajan",
              desc: "Hitung aman tidaknya beli 30rb hari ini",
              prompt: "Fio, boleh aku jajan 30000 hari ini?",
            },
            {
              icon: SlidersHorizontal,
              title: "Koreksi saldo rekening",
              desc: "Perbarui saldo dompet atau bank langsung",
              prompt: "Tampilkan daftar rekening dan saldo aktifku saat ini",
            },
            {
              icon: PiggyBank,
              title: "Simulasi hemat 40%",
              desc: "Proyeksi penghematan hingga akhir bulan",
              prompt: "Fio, simulasi hemat 40% jajan bulan ini",
            },
          ]
        : [
            {
              icon: Briefcase,
              title: "Cek jadwal bentrok kelas",
              desc: "Audit semua jadwal interview terhadap kuliah",
              prompt: "Cek seluruh peluang karier aktifku, apakah ada jadwal interview yang bentrok kelas kuliah?",
            },
            {
              icon: Award,
              title: "Evaluasi kesiapan karier",
              desc: "Rekomendasi langkah naikkan readiness score",
              prompt: "Evaluasi kesiapan karier, portofolio, dan skill roadmap saya saat ini",
            },
            {
              icon: CalendarClock,
              title: "Catat peluang baru",
              desc: "Simpan lowongan & cek bentrok otomatis",
              prompt: "Catat peluang magang Frontend Intern di GoTo tahap wishlist",
            },
          ];

  const quickChips =
    activeMode === "academic"
      ? ["Tugas paling mendesak?", "Rencana cicil minggu ini", "Boleh jajan 25rb?"]
      : activeMode === "finance"
        ? ["Cek sisa budget bulan ini", "Simulasi hemat 30%", "Daftar saldo rekening"]
        : ["Cek bentrok interview & kelas", "Status pipeline karierku", "Saran proyek portofolio"];

  const composerPlaceholder =
    activeMode === "academic"
      ? "Suruh Fio tambah tugas, atur D-Day, atau susun rencana belajar..."
      : activeMode === "finance"
        ? "Suruh Fio ubah saldo, catat pengeluaran, atau cek budget..."
        : "Suruh Fio catat magang, cek bentrok kelas, atau tambah skill...";

  const handleCopyMessage = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      triggerHaptic("light");
      setCopiedMsgId(id);
      setTimeout(() => setCopiedMsgId((prev) => (prev === id ? null : prev)), 1800);
    } catch {}
  };

  const formatClock = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
    } catch {
      return "";
    }
  };

  const generateLocalFioReply = (
    query: string,
    pendingTasks: typeof tasks,
    summary: ReturnType<typeof getMonthlyBudgetSummary>
  ) => {
    const lower = query.toLowerCase();
    if (lower.includes("tugas") || lower.includes("urgent") || lower.includes("mepet")) {
      const top = [...pendingTasks].sort((a, b) => b.urgencyScore - a.urgencyScore)[0];
      if (top) {
        return `Tugas paling mendesak saat ini adalah **${top.title}** (${top.courseName || "Kuliah"}) dengan skor urgensi **${Math.round(top.urgencyScore)}/100**.\n\nSaran Fio: Mulai cicil 25 menit memakai Timer Pomodoro di sidebar.`;
      }
      return "Semua tugas kuliah sudah tuntas dan belum ada tugas aktif.";
    }
    if (lower.includes("budget") || lower.includes("uang") || lower.includes("sisa") || lower.includes("saldo")) {
      return `Sisa budget bulan ini **${formatCurrencyIDR(summary.remaining)}** (terpakai **${summary.overallPercentage}%**).`;
    }
    return "Koneksi AI sedang offline. Kamu tetap bisa cek tugas prioritas, saldo, dan pipeline karier secara lokal di Felys.";
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = textToSend ?? input;
    if (!query.trim() || isLoading) return;

    triggerHaptic("medium");
    playPop();

    addMessage({ role: "user", content: query.trim() });
    setInput("");
    setLoading(true);

    // Skill-first deterministic path
    const intent = detectSkillIntent(query, categories);
    if (intent) {
      let skillDone = false;
      try {
        let token = "";
        if (user) {
          try {
            token = await user.getIdToken();
          } catch {}
        }
        const data = await callFioSkill(intent, token);
        addMessage({
          role: "assistant",
          content: formatSkillReply(intent.skill, data),
          skill: intent.skill,
          ...(intent.skill === "can-i-spend" && typeof data.allowed === "boolean"
            ? { skillAllowed: data.allowed }
            : {}),
        });
        triggerHaptic("success");
        skillDone = true;
      } catch (e) {
        console.warn("Fio skill fallback to chat:", e);
      } finally {
        if (skillDone) {
          setLoading(false);
          return;
        }
      }
    }

    try {
      const summary = getMonthlyBudgetSummary();
      let token = "";
      if (user) {
        try {
          token = await user.getIdToken();
        } catch {}
      }

      const jsDay = new Date().getDay();
      const currentDayOfWeek = jsDay === 0 ? 7 : jsDay;

      const userContext = {
        userProfile: {
          name: user?.displayName || user?.email?.split("@")[0] || "Mahasiswa",
          email: user?.email || undefined,
        },
        ddayEvent: ddayEvent?.targetDate
          ? {
              title: ddayEvent.title || "Target D-Day",
              targetDate: ddayEvent.targetDate,
              daysLeft: ddayDaysLeft,
            }
          : undefined,
        courses: (courses || []).map((c) => ({
          id: c.id,
          name: c.name,
          sks: c.sks,
          todaySchedules: (c.schedules || [])
            .filter((s) => s.dayOfWeek === currentDayOfWeek)
            .map((s) => ({
              dayOfWeek: s.dayOfWeek,
              startTime: s.startTime,
              endTime: s.endTime,
              room: s.room,
            })),
        })),
        tasks: activeTasks.map((t) => ({
          id: t.id,
          title: t.title,
          course: t.courseName,
          deadline: t.deadline,
          urgencyScore: t.urgencyScore,
          priority: t.priority,
          status: t.status,
          completedSubtasks:
            t.subtasks?.filter((st) => st.isDone).length ?? t.completedSubtasksCount ?? 0,
          totalSubtasks: t.subtasks?.length ?? t.totalSubtasksCount ?? 0,
        })),
        accounts: (accounts || []).map((a) => ({
          id: a.id,
          name: a.name,
          provider: a.provider,
          currentBalance: a.currentBalance,
        })),
        totalNetWorth: getTotalNetWorth ? getTotalNetWorth() : undefined,
        budgetSummary: {
          totalLimit: summary.totalLimit,
          totalSpent: summary.totalSpent,
          remaining: summary.remaining,
          percentage: summary.overallPercentage,
          categories: (summary.categories || []).map((c) => ({
            name: c.categoryName || c.categoryId,
            spent: c.spentAmount,
            limit: c.monthlyLimit,
            usedPercentage: c.usedPercentage,
            status: c.status,
          })),
        },
        savingsGoals: (savingsGoals || [])
          .filter((s) => !s.isCompleted)
          .map((s) => ({
            title: s.title,
            currentAmount: s.currentAmount,
            targetAmount: s.targetAmount,
            percentage: s.targetAmount > 0 ? Math.round((s.currentAmount / s.targetAmount) * 100) : 0,
          })),
        debts: (debts || [])
          .filter((d) => !d.isSettled)
          .map((d) => ({
            friendName: d.friendName,
            amount: d.amount,
            type: d.type,
            description: d.description,
          })),
        career: {
          targetRole: targetRole || undefined,
          portfolioCount: portfolio.length,
          opportunities: activeOpportunities.slice(0, 12).map((o) => ({
            company: o.company,
            role: o.role,
            stage: o.stage,
            deadline: o.deadline || null,
            interviewDate: o.interviewDate || null,
            estimatedStipend: o.estimatedStipend || null,
          })),
          skills: skills.slice(0, 12).map((s) => ({
            name: s.name,
            level: s.level,
            loggedHours: s.loggedHours,
            targetHours: s.targetHours,
          })),
        },
      };

      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          messages: [...messages, { role: "user", content: query.trim() }],
          context: userContext,
        }),
      });

      if (res.status === 429) {
        const rateLimitMsg = await res.text();
        addMessage({
          role: "assistant",
          content: rateLimitMsg || "Batas permintaan sementara tercapai. Coba lagi sebentar lagi.",
        });
        return;
      }

      if (!res.ok) throw new Error("Chat response failed");

      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const data = await res.json();
        const reply = data.reply || data.content || data.text || "";
        addMessage({
          role: "assistant",
          content: reply.trim() || "Fio siap membantu.",
        });
      } else {
        const assistantId = addMessage({ role: "assistant", content: "" }, false);
        let full = "";

        if (res.body) {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            full += decoder.decode(value, { stream: true });
            updateMessage(assistantId, full, false);
          }
          full += decoder.decode();
        } else {
          full = await res.text();
        }

        updateMessage(assistantId, full.trim() || "Fio siap membantu.", true);
      }

      triggerHaptic("success");
    } catch (error) {
      console.warn("AI Chat error, using local fallback:", error);
      const summary = getMonthlyBudgetSummary();
      addMessage({
        role: "assistant",
        content: generateLocalFioReply(query, activeTasks, summary),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    triggerHaptic("light");
    playWhoosh();
    closeDrawer();
  };

  const panelWidthClass = isWideMode ? "w-full sm:w-[540px]" : "w-full sm:w-[400px]";
  const reducedMotion = prefersReducedMotion();

  const panelBody = (
    <aside
      role={isDesktopDocked ? "complementary" : "dialog"}
      aria-modal={isDesktopDocked ? undefined : true}
      aria-label="Fio AI Workspace"
      data-lenis-prevent
      className={cn(
        "bg-surface border-l border-border flex flex-col overflow-hidden transition-[width] duration-300 ease-fluid",
        isDesktopDocked
          ? cn("sticky top-0 h-dvh shrink-0 z-20", isWideMode ? "w-[520px]" : "w-[400px]")
          : cn("h-full shadow-float", panelWidthClass)
      )}
    >
      {/* 1. Operational Header */}
      <AIChatHeader
        activeTasksCount={activeTasks.length}
        remainingBudget={liveSummary.remaining}
        isDeficit={liveSummary.isDeficit}
        activeCareerCount={activeOpportunities.length}
        isCloudCrudActive={Boolean(user)}
        isPopoverOpen={isPopoverOpen}
        onTogglePopover={() => setIsPopoverOpen((prev) => !prev)}
        isWideMode={isWideMode}
        onToggleWideMode={() => {
          triggerHaptic("light");
          const next = !isWideMode;
          setIsWideMode(next);
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem("felys_ai_wide_mode", String(next));
            } catch {}
          }
        }}
        isFresh={isFresh}
        onClearMessages={clearMessages}
        onClose={handleClose}
      />

      {/* 2. Tri-Mode Live Context Popover */}
      <ContextSummaryPopover
        isOpen={isPopoverOpen}
        onClose={() => setIsPopoverOpen(false)}
        activeTasksCount={activeTasks.length}
        totalNetWorth={getTotalNetWorth ? getTotalNetWorth() : 0}
        remainingBudget={liveSummary.remaining}
        isDeficit={liveSummary.isDeficit}
        ddayTitle={ddayEvent?.title}
        ddayDaysLeft={ddayDaysLeft}
        coursesCount={courses.length}
        activeCareerCount={activeOpportunities.length}
        targetRole={targetRole}
      />

      {/* 3. Conversation Stream (Editorial Layout) */}
      <div
        data-lenis-prevent
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 space-y-5 bg-background/60"
      >
        {isFresh && (
          <div className="space-y-3 pt-1">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                Perintah Cepat · Mode{" "}
                {activeMode === "academic"
                  ? "Akademik"
                  : activeMode === "finance"
                    ? "Keuangan"
                    : "Career"}
              </p>
              <p className="text-xs text-muted leading-relaxed">
                Fio membaca jadwal kuliah, saldo, dan pipeline karier secara langsung. Pilih perintah atau ketik instruksi di bawah.
              </p>
            </div>

            <div className="space-y-2">
              {starterCommands.map((cmd) => {
                const Icon = cmd.icon;
                return (
                  <button
                    key={cmd.title}
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleSendMessage(cmd.prompt)}
                    className="w-full p-3 rounded-xl bg-surface border border-border hover:border-accent-deep/45 hover:bg-subtle/40 text-left flex items-start gap-3 transition-colors disabled:opacity-50"
                  >
                    <span className="w-8 h-8 rounded-lg bg-accent-soft text-accent-deep flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold text-foreground">
                        {cmd.title}
                      </span>
                      <span className="block text-[11px] text-muted mt-0.5 leading-snug">
                        {cmd.desc}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {messages.map((msg) => {
          const isUser = msg.role === "user";
          const skillLabel =
            msg.skill === "can-i-spend"
              ? "Cek Jajan"
              : msg.skill === "plan-tasks"
                ? "Rencana Tugas"
                : msg.skill === "simulate-saving"
                  ? "Simulasi Hemat"
                  : null;

          if (isUser) {
            return (
              <div key={msg.id} className="flex flex-col items-end gap-1">
                <div className="max-w-[88%] rounded-2xl rounded-br-sm px-3.5 py-2.5 bg-subtle border border-border text-[13px] text-foreground font-medium">
                  <FormattedMessage content={msg.content} isUser />
                </div>
                <span className="text-[10px] text-muted tabular-nums px-1">
                  {formatClock(msg.createdAt)}
                </span>
              </div>
            );
          }

          return (
            <div key={msg.id} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-md bg-accent-soft text-accent-deep flex items-center justify-center shrink-0">
                    <TerminalSquare className="w-3 h-3" />
                  </span>
                  <span className="text-xs font-bold text-foreground">Fio</span>
                  {skillLabel && (
                    <span className="px-1.5 py-0.5 rounded-md bg-subtle border border-border text-[10px] font-semibold text-muted">
                      {skillLabel}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-[10px] text-muted tabular-nums">
                  <span>{formatClock(msg.createdAt)}</span>
                  {msg.content.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleCopyMessage(msg.id, msg.content)}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md hover:bg-subtle hover:text-foreground transition-colors"
                      title="Salin jawaban"
                      aria-label="Salin jawaban Fio"
                    >
                      {copiedMsgId === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-[#157A57] dark:text-[#34D399]" />
                          <span className="text-[#157A57] dark:text-[#34D399] font-semibold">
                            Disalin
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              <div className="pl-7">
                <FormattedMessage content={msg.content} />
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="pl-7">
            <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-surface border border-border text-xs text-muted font-medium">
              <span className="w-2 h-2 rounded-full bg-accent-deep shrink-0" />
              <span>{THINKING_STEPS[thinkingStep]}</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* 4. Contextual Quick Follow-up Chips */}
      <div className="px-3.5 py-2 border-t border-border bg-surface overflow-x-auto flex items-center gap-1.5 no-scrollbar shrink-0">
        {quickChips.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={isLoading}
            onClick={() => handleSendMessage(chip)}
            className="shrink-0 px-2.5 py-1.5 rounded-lg bg-background border border-border text-[11px] font-medium text-muted hover:text-foreground hover:border-accent-deep/40 transition-colors disabled:opacity-50"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* 5. Multi-Line Pro Composer (Double-Bezel focal input) */}
      <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-border bg-surface shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="surface-bezel"
        >
          <div className="surface-bezel-inner flex items-end gap-2 px-3 py-2 focus-within:border-accent-deep transition-colors">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              placeholder={composerPlaceholder}
              aria-label="Ketik perintah atau pertanyaan untuk Fio"
              className="flex-1 resize-none bg-transparent text-[13px] text-foreground placeholder:text-muted focus:outline-none max-h-32 py-1 leading-relaxed"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              aria-label="Kirim pesan ke Fio"
              className="w-9 h-9 rounded-lg bg-accent-deep text-white flex items-center justify-center shrink-0 hover:opacity-90 active:scale-95 disabled:opacity-35 transition-all"
            >
              <ArrowUp className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </form>
        <p className="hidden sm:block text-[10px] text-muted mt-1.5 px-1">
          Enter untuk kirim, Shift + Enter untuk baris baru.
        </p>
      </div>
    </aside>
  );

  if (isDesktopDocked) {
    if (!isDrawerOpen) return null;
    return panelBody;
  }

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <>
          <motion.div
            key="fio-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.18 }}
            onClick={handleClose}
            aria-hidden="true"
            className="fixed inset-0 z-40 bg-black/45 dark:bg-black/65"
          />
          <motion.div
            key="fio-sheet"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { duration: 0.26, ease: [0.32, 0.72, 0, 1] }
            }
            className="fixed inset-y-0 right-0 z-50 flex max-w-full"
          >
            {panelBody}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
