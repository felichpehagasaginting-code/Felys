"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CheckSquare,
  Calendar as CalendarIcon,
  BookOpen,
  Receipt,
  PieChart,
  BarChart3,
  Briefcase,
  FolderKanban,
  Award,
  GraduationCap,
  Wallet,
  Timer,
  StickyNote,
  FileText,
  Settings,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  TerminalSquare,
} from "lucide-react";
import { useModeStore, AppMode } from "@/stores/use-mode-store";
import { useAIStore } from "@/stores/use-ai-store";
import { useUIStore } from "@/stores/use-ui-store";
import { useDataStore } from "@/stores/use-data-store";
import { useCareerStore } from "@/stores/use-career-store";
import { usePomodoroStore } from "@/stores/use-pomodoro-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { useThemeStore } from "@/stores/use-theme-store";
import { FelysLogo } from "./FelysLogo";
import { triggerHaptic } from "@/lib/haptics";
import { playWhoosh } from "@/lib/sounds";
import { cn } from "@/lib/utils";

function formatShortTimer(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function Sidebar() {
  const pathname = usePathname();
  const { activeMode, setActiveMode } = useModeStore();
  const { isDrawerOpen, toggleDrawer } = useAIStore();
  const {
    isSidebarCollapsed,
    toggleSidebar,
    setSidebarCollapsed,
    isScratchpadOpen,
    toggleScratchpad,
    setPDFReaderOpen,
  } = useUIStore();
  const { tasks, isFirestoreReady, getMonthlyBudgetSummary } = useDataStore();
  const { opportunities } = useCareerStore();
  const { isRunning, timeLeft, toggleWidget, isWidgetOpen } = usePomodoroStore();
  const { user, cachedDisplayName } = useAuthStore();
  const { resolvedTheme, toggleTheme } = useThemeStore();

  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem("felys_sidebar_collapsed");
      if (saved === "true") setSidebarCollapsed(true);
    } catch {}
    setIsOnline(navigator.onLine);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [setSidebarCollapsed]);

  const activeTasksCount = tasks.filter((t) => t.status !== "done").length;
  const budgetSummary = getMonthlyBudgetSummary();
  const alertBudgetsCount = budgetSummary.categories.filter(
    (c) => c.monthlyLimit > 0 && c.usedPercentage >= 80
  ).length;
  const activeInterviewCount = opportunities.filter(
    (o) => o.stage === "test_interview" || o.stage === "offer"
  ).length;

  const modes: { id: AppMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "academic", label: "Akademik", icon: GraduationCap },
    { id: "finance", label: "Finance", icon: Wallet },
    { id: "career", label: "Career", icon: Briefcase },
  ];

  const academicLinks = [
    { label: "Dashboard", href: "/", icon: LayoutDashboard },
    { label: "Daftar Tugas", href: "/academic", icon: CheckSquare, badge: activeTasksCount || undefined },
    { label: "Kalender", href: "/academic/calendar", icon: CalendarIcon },
    { label: "Mata Kuliah", href: "/academic/courses", icon: BookOpen },
  ];

  const financeLinks = [
    { label: "Dashboard", href: "/", icon: LayoutDashboard },
    { label: "Transaksi", href: "/finance", icon: Receipt },
    { label: "Budget Bulanan", href: "/finance/budget", icon: PieChart, badge: alertBudgetsCount || undefined, alert: true },
    { label: "Laporan & Grafik", href: "/finance/reports", icon: BarChart3 },
  ];

  const careerLinks = [
    { label: "Dashboard", href: "/", icon: LayoutDashboard },
    { label: "Pipeline Peluang", href: "/career", icon: Briefcase, badge: activeInterviewCount || undefined },
    { label: "Portofolio & CV", href: "/career/portfolio", icon: FolderKanban },
    { label: "Skill Roadmap", href: "/career/skills", icon: Award },
  ];

  const currentLinks =
    activeMode === "academic"
      ? academicLinks
      : activeMode === "finance"
        ? financeLinks
        : careerLinks;

  const handleModeSwitch = (mode: AppMode) => {
    if (mode !== activeMode) {
      triggerHaptic("medium");
      playWhoosh();
      setActiveMode(mode);
    }
  };

  const displayName = user?.displayName || cachedDisplayName || "Mahasiswa";
  const initial = displayName.charAt(0).toUpperCase();

  const syncDotClass = !isOnline
    ? "bg-[#D93D4A]"
    : user
      ? isFirestoreReady
        ? "bg-[#157A57] dark:bg-[#34D399]"
        : "bg-[#D97706]"
      : "bg-muted/60";

  const syncLabel = !isOnline
    ? "Offline"
    : user
      ? isFirestoreReady
        ? "Cloud tersinkron"
        : "Menyambung..."
      : "Mode lokal";

  return (
    <aside
      aria-label="Navigasi ruang kerja"
      className={cn(
        "hidden lg:flex flex-col sticky top-0 h-dvh shrink-0 border-r border-border bg-surface transition-[width] duration-300 ease-fluid select-none z-30",
        isSidebarCollapsed ? "w-[72px]" : "w-[252px]"
      )}
    >
      {/* 1. Brand Header + Rail Collapse */}
      <div
        className={cn(
          "h-14 px-3.5 border-b border-border flex items-center shrink-0",
          isSidebarCollapsed ? "justify-center" : "justify-between"
        )}
      >
        {!isSidebarCollapsed && (
          <Link
            href="/"
            className="flex items-center gap-2.5 min-w-0 rounded-lg focus-visible:outline-none"
          >
            <FelysLogo className="w-7 h-7 shrink-0" />
            <span className="font-extrabold text-[15px] tracking-tight text-foreground truncate">
              Felys
            </span>
          </Link>
        )}

        <button
          type="button"
          onClick={() => {
            triggerHaptic("light");
            toggleSidebar();
          }}
          title={isSidebarCollapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
          aria-label={isSidebarCollapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
          className="p-2 rounded-lg text-muted hover:text-foreground hover:bg-subtle transition-colors"
        >
          {isSidebarCollapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* 2. Fio AI Core Command Entry */}
      <div className="px-3 pt-3 pb-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            triggerHaptic("light");
            toggleDrawer();
          }}
          title="Buka Fio AI Workspace (F)"
          aria-label="Buka Fio AI Workspace"
          aria-pressed={isDrawerOpen}
          className={cn(
            "w-full flex items-center rounded-xl border transition-all duration-200 ease-fluid",
            isSidebarCollapsed ? "justify-center p-2.5" : "justify-between px-3 py-2.5",
            isDrawerOpen
              ? "bg-accent-soft border-accent-deep/35 text-accent-deep"
              : "bg-background border-border text-foreground hover:border-accent-deep/40 hover:bg-subtle/70"
          )}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <span
              className={cn(
                "w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-extrabold shrink-0 transition-colors",
                isDrawerOpen
                  ? "bg-accent-deep text-white"
                  : "bg-foreground text-surface"
              )}
            >
              <TerminalSquare className="w-3.5 h-3.5" />
            </span>
            {!isSidebarCollapsed && (
              <span className="flex flex-col items-start min-w-0">
                <span className="text-xs font-bold leading-tight truncate">Fio AI</span>
                <span className="text-[10px] text-muted leading-tight truncate">
                  {isDrawerOpen ? "Workspace aktif" : "Tanya & eksekusi"}
                </span>
              </span>
            )}
          </span>
          {!isSidebarCollapsed && (
            <kbd className="px-1.5 py-0.5 rounded-md bg-surface border border-border font-mono text-[10px] text-muted shrink-0">
              F
            </kbd>
          )}
        </button>
      </div>

      {/* 3. Tri-Mode Switcher (Single source of truth on desktop) */}
      <div className="px-3 py-2 shrink-0">
        {!isSidebarCollapsed ? (
          <div
            role="tablist"
            aria-label="Pilih mode ruang kerja"
            className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-subtle border border-border/80"
          >
            {modes.map((m) => {
              const Icon = m.icon;
              const isActive = activeMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleModeSwitch(m.id)}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-lg text-[10px] font-bold transition-all duration-200 ease-fluid",
                    isActive
                      ? "bg-surface text-accent-deep shadow-soft border border-border/60"
                      : "text-muted hover:text-foreground"
                  )}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{m.label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1 p-1 rounded-xl bg-subtle border border-border/80">
            {modes.map((m) => {
              const Icon = m.icon;
              const isActive = activeMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleModeSwitch(m.id)}
                  title={`Mode ${m.label}`}
                  aria-label={`Beralih ke Mode ${m.label}`}
                  className={cn(
                    "w-9 h-9 rounded-lg flex items-center justify-center transition-colors",
                    isActive
                      ? "bg-surface text-accent-deep shadow-soft border border-border/60"
                      : "text-muted hover:text-foreground"
                  )}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Mode Navigation Links */}
      <nav aria-label="Menu halaman" className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
        {!isSidebarCollapsed && (
          <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted">
            Menu {activeMode === "academic" ? "Akademik" : activeMode === "finance" ? "Keuangan" : "Career"}
          </div>
        )}
        {currentLinks.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              title={isSidebarCollapsed ? item.label : undefined}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center rounded-xl text-[13px] font-semibold transition-colors duration-150",
                isSidebarCollapsed ? "justify-center p-2.5" : "justify-between px-3 py-2",
                isActive
                  ? "bg-accent-soft text-accent-deep"
                  : "text-muted hover:text-foreground hover:bg-subtle/70"
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                {!isSidebarCollapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!isSidebarCollapsed && item.badge !== undefined && (
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums shrink-0",
                    "alert" in item && item.alert
                      ? "bg-[#FFE8EA] dark:bg-[#3B1E22] text-[#C82838] dark:text-[#FFA4AD]"
                      : isActive
                        ? "bg-accent-deep text-white"
                        : "bg-subtle text-muted"
                  )}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}

        {/* 5. Utility Dock (Replaces idle corner floating buttons) */}
        <div className="pt-4 mt-3 border-t border-border/80 space-y-1">
          {!isSidebarCollapsed && (
            <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted">
              Alat Fokus
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              toggleWidget();
            }}
            title={isSidebarCollapsed ? "Timer Pomodoro" : undefined}
            className={cn(
              "w-full flex items-center rounded-xl text-[13px] font-medium transition-colors",
              isSidebarCollapsed ? "justify-center p-2.5" : "justify-between px-3 py-2",
              isRunning || isWidgetOpen
                ? "bg-subtle text-foreground font-semibold"
                : "text-muted hover:text-foreground hover:bg-subtle/70"
            )}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Timer className={cn("w-4 h-4 shrink-0", isRunning && "text-accent-deep")} />
              {!isSidebarCollapsed && <span className="truncate">Pomodoro</span>}
            </span>
            {!isSidebarCollapsed && isRunning && (
              <span className="text-[11px] font-bold tabular-nums text-accent-deep">
                {formatShortTimer(timeLeft)}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              toggleScratchpad();
            }}
            title={isSidebarCollapsed ? "Catatan Cepat" : undefined}
            className={cn(
              "w-full flex items-center rounded-xl text-[13px] font-medium transition-colors",
              isSidebarCollapsed ? "justify-center p-2.5" : "gap-2.5 px-3 py-2",
              isScratchpadOpen
                ? "bg-subtle text-foreground font-semibold"
                : "text-muted hover:text-foreground hover:bg-subtle/70"
            )}
          >
            <StickyNote className="w-4 h-4 shrink-0" />
            {!isSidebarCollapsed && <span className="truncate">Catatan Cepat</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              setPDFReaderOpen(true);
            }}
            title={isSidebarCollapsed ? "PDF Lecture Reader" : undefined}
            className={cn(
              "w-full flex items-center rounded-xl text-[13px] font-medium text-muted hover:text-foreground hover:bg-subtle/70 transition-colors",
              isSidebarCollapsed ? "justify-center p-2.5" : "gap-2.5 px-3 py-2"
            )}
          >
            <FileText className="w-4 h-4 shrink-0" />
            {!isSidebarCollapsed && <span className="truncate">PDF Reader</span>}
          </button>
        </div>
      </nav>

      {/* 6. Profile, Sync Status & Theme Footer */}
      <div className="p-3 border-t border-border shrink-0 space-y-2">
        {!isSidebarCollapsed ? (
          <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl bg-background border border-border/80">
            <Link
              href="/settings"
              className="flex items-center gap-2.5 min-w-0 flex-1 group"
              title="Buka Pengaturan & Akun"
            >
              <div className="w-7 h-7 rounded-full bg-accent-deep text-white flex items-center justify-center text-xs font-bold shrink-0">
                {initial}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-foreground truncate leading-tight">
                  {displayName}
                </p>
                <p className="text-[10px] text-muted flex items-center gap-1.5 mt-0.5 truncate">
                  <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", syncDotClass)} />
                  <span className="truncate">{syncLabel}</span>
                </p>
              </div>
            </Link>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("light");
                  toggleTheme();
                }}
                aria-label={resolvedTheme === "dark" ? "Beralih ke mode terang" : "Beralih ke mode gelap"}
                title={resolvedTheme === "dark" ? "Mode Terang" : "Mode Gelap"}
                className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-subtle transition-colors"
              >
                {resolvedTheme === "dark" ? (
                  <Sun className="w-3.5 h-3.5" />
                ) : (
                  <Moon className="w-3.5 h-3.5" />
                )}
              </button>
              <Link
                href="/settings"
                aria-label="Pengaturan"
                title="Pengaturan"
                className={cn(
                  "p-1.5 rounded-lg transition-colors",
                  pathname === "/settings"
                    ? "bg-accent-soft text-accent-deep"
                    : "text-muted hover:text-foreground hover:bg-subtle"
                )}
              >
                <Settings className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                toggleTheme();
              }}
              aria-label="Ganti tema"
              title="Ganti tema"
              className="p-2 rounded-lg text-muted hover:text-foreground hover:bg-subtle transition-colors"
            >
              {resolvedTheme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              href="/settings"
              aria-label="Pengaturan"
              title={`${displayName} (${syncLabel})`}
              className="relative w-8 h-8 rounded-full bg-accent-deep text-white flex items-center justify-center text-xs font-bold"
            >
              {initial}
              <span
                className={cn(
                  "w-2 h-2 rounded-full border border-surface absolute -bottom-0.5 -right-0.5",
                  syncDotClass
                )}
              />
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}
