"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Plus,
  Moon,
  Sun,
  Settings,
  LogOut,
  ChevronRight,
  Timer,
  FileText,
  StickyNote,
  Volume2,
  VolumeX,
  HelpCircle,
  Search,
  PanelRightOpen,
  PanelRightClose,
  Menu,
} from "lucide-react";
import { ModeSwitcher } from "./ModeSwitcher";
import { Button } from "@/components/ui/Button";
import { IOSSlider } from "@/components/ui/IOSSlider";
import { FelysLogo } from "./FelysLogo";
import { useModeStore } from "@/stores/use-mode-store";
import { useAIStore } from "@/stores/use-ai-store";
import { useUIStore } from "@/stores/use-ui-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { usePomodoroStore } from "@/stores/use-pomodoro-store";
import { useThemeStore } from "@/stores/use-theme-store";
import { useSoundStore } from "@/stores/use-sound-store";
import { triggerHaptic } from "@/lib/haptics";
import { playPop } from "@/lib/sounds";
import { cn } from "@/lib/utils";

interface NavbarProps {
  onOpenQuickAdd?: () => void;
  onOpenCommandPalette?: () => void;
  onOpenHelp?: () => void;
}

function getPageBreadcrumb(pathname: string, activeMode: string): { section: string; page: string } {
  if (pathname === "/") {
    const label =
      activeMode === "academic"
        ? "Akademik"
        : activeMode === "finance"
          ? "Keuangan"
          : "Career";
    return { section: label, page: "Ringkasan" };
  }
  if (pathname === "/academic") return { section: "Akademik", page: "Daftar Tugas" };
  if (pathname === "/academic/calendar") return { section: "Akademik", page: "Kalender" };
  if (pathname === "/academic/courses") return { section: "Akademik", page: "Mata Kuliah" };
  if (pathname === "/finance") return { section: "Keuangan", page: "Transaksi" };
  if (pathname === "/finance/budget") return { section: "Keuangan", page: "Budget Bulanan" };
  if (pathname === "/finance/reports") return { section: "Keuangan", page: "Laporan & Grafik" };
  if (pathname === "/career") return { section: "Career", page: "Pipeline Peluang" };
  if (pathname === "/career/portfolio") return { section: "Career", page: "Portofolio & CV" };
  if (pathname === "/career/skills") return { section: "Career", page: "Skill Roadmap" };
  if (pathname === "/settings") return { section: "Sistem", page: "Pengaturan" };
  return { section: "Felys", page: "Ruang Kerja" };
}

export function Navbar({ onOpenQuickAdd, onOpenCommandPalette, onOpenHelp }: NavbarProps) {
  const pathname = usePathname();
  const { activeMode } = useModeStore();
  const { isDrawerOpen, toggleDrawer } = useAIStore();
  const { toggleScratchpad, setPDFReaderOpen } = useUIStore();
  const { user, signOut, cachedDisplayName } = useAuthStore();
  const { toggleWidget, isRunning } = usePomodoroStore();
  const { resolvedTheme, toggleTheme } = useThemeStore();
  const { isSoundEnabled, toggleSound, volume, setVolume } = useSoundStore();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMobileMenuOpen(false);
    };
    if (isMobileMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileMenuOpen]);

  const crumb = getPageBreadcrumb(pathname, activeMode);

  const quickAddLabel =
    activeMode === "academic"
      ? "Tugas Baru"
      : activeMode === "finance"
        ? "Catat Transaksi"
        : "Peluang Baru";

  return (
    <header className="sticky top-0 z-30 w-full glass border-b border-border pt-[env(safe-area-inset-top,0px)] safe-top select-none">
      <div className="h-14 px-3 sm:px-5 lg:px-6 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Desktop Breadcrumb | Mobile Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/"
            className="lg:hidden flex items-center gap-2 shrink-0 min-h-[44px] min-w-[44px] justify-center"
            aria-label="Felys Beranda"
          >
            <FelysLogo className="w-7 h-7" />
          </Link>

          <nav aria-label="Breadcrumb" className="hidden lg:flex items-center gap-1.5 text-sm min-w-0">
            <span className="text-muted font-medium truncate">{crumb.section}</span>
            <ChevronRight className="w-3.5 h-3.5 text-muted/70 shrink-0" />
            <span className="font-bold text-foreground truncate">{crumb.page}</span>
          </nav>
        </div>

        {/* Center: Mobile-only Mode Switcher (Desktop lives in Sidebar) */}
        <div className="lg:hidden flex items-center justify-center shrink-0">
          <ModeSwitcher />
        </div>

        {/* Right: Minimalist Action Controls (Zero Duplication) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Command Palette Trigger */}
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] min-w-[40px] sm:min-h-[36px] sm:px-3 rounded-xl border border-border bg-surface text-xs text-muted hover:text-foreground hover:border-foreground/20 transition-colors"
              title="Pencarian & perintah cepat (Ctrl+K)"
              aria-label="Buka pencarian cepat"
            >
              <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="hidden md:inline text-xs font-medium">Cari...</span>
              <kbd className="hidden xl:inline px-1.5 py-0.5 rounded bg-subtle font-mono text-[10px] text-muted">
                Ctrl K
              </kbd>
            </button>
          )}

          {/* Single Primary Creation CTA (Desktop & Tablet) */}
          {onOpenQuickAdd && (
            <Button
              onClick={onOpenQuickAdd}
              size="sm"
              variant={
                activeMode === "academic"
                  ? "academic"
                  : activeMode === "finance"
                    ? "finance"
                    : "career"
              }
              className="hidden sm:inline-flex h-9 rounded-xl px-3.5"
              title={`${quickAddLabel} (N)`}
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{quickAddLabel}</span>
            </Button>
          )}

          {/* Help Shortcut (Desktop) */}
          {onOpenHelp && (
            <button
              type="button"
              onClick={onOpenHelp}
              className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-xl text-muted hover:text-foreground hover:bg-subtle transition-colors"
              title="Daftar pintasan keyboard (?)"
              aria-label="Bantuan dan pintasan keyboard"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          )}

          {/* Desktop Fio Core Split-View Toggle */}
          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              toggleDrawer();
            }}
            aria-label={isDrawerOpen ? "Tutup panel Fio AI" : "Buka panel Fio AI"}
            aria-pressed={isDrawerOpen}
            title={isDrawerOpen ? "Tutup Fio Workspace (F)" : "Buka Fio Workspace (F)"}
            className={cn(
              "hidden lg:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-bold transition-colors",
              isDrawerOpen
                ? "bg-accent-soft border-accent-deep/35 text-accent-deep"
                : "bg-surface border-border text-foreground hover:bg-subtle"
            )}
          >
            {isDrawerOpen ? (
              <PanelRightClose className="w-4 h-4 shrink-0" />
            ) : (
              <PanelRightOpen className="w-4 h-4 shrink-0" />
            )}
            <span>Fio</span>
          </button>

          {/* Mobile Utility & Profile Menu (replaces Sidebar tools on < lg) */}
          <div className="relative lg:hidden" ref={menuRef}>
            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                setIsMobileMenuOpen((prev) => !prev);
              }}
              aria-label="Buka menu alat dan pengaturan"
              aria-expanded={isMobileMenuOpen}
              className={cn(
                "inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl transition-colors",
                isMobileMenuOpen
                  ? "bg-accent-soft text-accent-deep"
                  : "text-muted hover:text-foreground hover:bg-subtle"
              )}
            >
              <Menu className="w-5 h-5" />
            </button>

            {isMobileMenuOpen && (
              <div className="absolute right-0 top-12 w-72 rounded-2xl bg-surface border border-border shadow-float p-3.5 space-y-3 z-50">
                {/* Account Header */}
                <div className="flex items-center gap-2.5 pb-2.5 border-b border-border">
                  <div className="w-9 h-9 rounded-full bg-accent-deep text-white flex items-center justify-center font-bold text-sm shrink-0">
                    {(user?.displayName || cachedDisplayName || "M").charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-foreground truncate">
                      {user?.displayName || cachedDisplayName || "Mahasiswa Felys"}
                    </p>
                    <p className="text-[11px] text-muted truncate">
                      {user?.email || "Mode lokal"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic("light");
                      toggleTheme();
                    }}
                    aria-label="Ganti tema"
                    className="p-2 rounded-xl bg-background border border-border text-foreground"
                  >
                    {resolvedTheme === "dark" ? (
                      <Sun className="w-4 h-4" />
                    ) : (
                      <Moon className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Companion Tools */}
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted px-2">
                    Alat Fokus
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      toggleWidget();
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2.5 rounded-xl text-xs font-semibold text-foreground hover:bg-subtle transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Timer className="w-4 h-4 text-accent-deep" />
                      <span>{isRunning ? "Timer Pomodoro (Aktif)" : "Timer Pomodoro"}</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-muted" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      toggleScratchpad();
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2.5 rounded-xl text-xs font-semibold text-foreground hover:bg-subtle transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <StickyNote className="w-4 h-4 text-accent-deep" />
                      <span>Catatan Cepat</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-muted" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      setPDFReaderOpen(true);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2.5 rounded-xl text-xs font-semibold text-foreground hover:bg-subtle transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <FileText className="w-4 h-4 text-accent-deep" />
                      <span>PDF Lecture Reader</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-muted" />
                  </button>
                </div>

                {/* Sound Control */}
                <div className="pt-2 border-t border-border space-y-2">
                  <div className="flex items-center justify-between px-2">
                    <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                      {isSoundEnabled ? (
                        <Volume2 className="w-4 h-4 text-accent-deep" />
                      ) : (
                        <VolumeX className="w-4 h-4 text-muted" />
                      )}
                      <span>Efek Suara</span>
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isSoundEnabled}
                      onClick={() => {
                        toggleSound();
                        if (!isSoundEnabled) setTimeout(playPop, 50);
                      }}
                      className={cn(
                        "w-10 h-6 flex items-center rounded-full p-1 transition-colors",
                        isSoundEnabled ? "bg-accent-deep" : "bg-border"
                      )}
                    >
                      <span
                        className={cn(
                          "bg-white w-4 h-4 rounded-full transition-transform",
                          isSoundEnabled ? "translate-x-4" : "translate-x-0"
                        )}
                      />
                    </button>
                  </div>
                  {isSoundEnabled && (
                    <div className="px-2">
                      <IOSSlider
                        value={Math.round(volume * 100)}
                        min={10}
                        max={100}
                        step={5}
                        label="Volume"
                        formatValue={(val) => `${val}%`}
                        onChange={(val) => setVolume(val / 100)}
                      />
                    </div>
                  )}
                </div>

                {/* Settings & Auth */}
                <div className="pt-2 border-t border-border space-y-1">
                  <Link
                    href="/settings"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center justify-between px-2.5 py-2.5 rounded-xl text-xs font-semibold text-foreground hover:bg-subtle transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Settings className="w-4 h-4 text-muted" />
                      <span>Pengaturan Akun</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-muted" />
                  </Link>
                  {user ? (
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        signOut();
                      }}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold text-[#C82838] hover:bg-[#FFE8EA] dark:hover:bg-[#382024] transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Keluar Akun</span>
                    </button>
                  ) : (
                    <Link
                      href="/login"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="w-full flex items-center justify-center py-2.5 rounded-xl text-xs font-bold text-accent-deep hover:bg-accent-soft transition-colors"
                    >
                      Masuk / Daftar Akun
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
