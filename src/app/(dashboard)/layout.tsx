"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Navbar } from "@/components/shared/Navbar";
import { Sidebar } from "@/components/shared/Sidebar";
import { BottomNav } from "@/components/shared/BottomNav";
import { ScrollProgress } from "@/components/shared/ScrollProgress";
import { useModeStore } from "@/stores/use-mode-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { useDataStore } from "@/stores/use-data-store";
import { useUIStore } from "@/stores/use-ui-store";
import { Plus, LogIn, CloudOff } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SyncStatusBanner } from "@/components/shared/SyncStatusBanner";
import { useKeyboardShortcuts } from "@/lib/use-keyboard-shortcuts";
import { useAIStore } from "@/stores/use-ai-store";
import { OfflineStatusBanner } from "@/components/shared/OfflineStatusBanner";
import { isFirebaseConfigured } from "@/lib/firebase/client";
import { cn } from "@/lib/utils";

// Lazy-load modal & widget berat agar First Load JS halaman utama tetap ringan
const AIDrawer = dynamic(
  () => import("@/components/ai/AIDrawer").then((m) => m.AIDrawer),
  { ssr: false }
);
const DynamicIsland = dynamic(
  () => import("@/components/shared/DynamicIsland").then((m) => m.DynamicIsland),
  { ssr: false }
);
const PomodoroWidget = dynamic(
  () => import("@/components/academic/PomodoroWidget").then((m) => m.PomodoroWidget),
  { ssr: false }
);
const ScratchpadPanel = dynamic(
  () => import("@/components/shared/ScratchpadPanel").then((m) => m.ScratchpadPanel),
  { ssr: false }
);
const PDFLectureReaderModal = dynamic(
  () => import("@/components/academic/PDFLectureReaderModal").then((m) => m.PDFLectureReaderModal),
  { ssr: false }
);
const OnboardingWizard = dynamic(
  () => import("@/components/shared/OnboardingWizard").then((m) => m.OnboardingWizard),
  { ssr: false }
);
const TaskFormModal = dynamic(
  () => import("@/components/academic/TaskFormModal").then((m) => m.TaskFormModal),
  { ssr: false }
);
const NumpadQuickEntry = dynamic(
  () => import("@/components/finance/NumpadQuickEntry").then((m) => m.NumpadQuickEntry),
  { ssr: false }
);
const CommandPalette = dynamic(
  () => import("@/components/shared/CommandPalette").then((m) => m.CommandPalette),
  { ssr: false }
);
const HelpShortcutsModal = dynamic(
  () => import("@/components/shared/HelpShortcutsModal").then((m) => m.HelpShortcutsModal),
  { ssr: false }
);
const OpportunityFormModal = dynamic(
  () => import("@/components/career/OpportunityFormModal").then((m) => m.OpportunityFormModal),
  { ssr: false }
);

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { activeMode, toggleMode } = useModeStore();
  const { user, isLoading } = useAuthStore();
  const { isDrawerOpen, toggleDrawer } = useAIStore();
  const { isPDFReaderOpen, setPDFReaderOpen } = useUIStore();
  const { hasOnboarded, isLoaded: dataLoaded, courses, transactions } = useDataStore();

  const showOnboarding =
    !!user && !hasOnboarded && dataLoaded && courses.length === 0 && transactions.length === 0;

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isFinanceModalOpen, setIsFinanceModalOpen] = useState(false);
  const [isCareerModalOpen, setIsCareerModalOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isFabVisible, setIsFabVisible] = useState(true);

  useEffect(() => {
    const handleOpenTask = () => setIsTaskModalOpen(true);
    const handleOpenFinance = () => setIsFinanceModalOpen(true);
    const handleOpenCareer = () => setIsCareerModalOpen(true);
    window.addEventListener("felys-open-task-modal", handleOpenTask);
    window.addEventListener("felys-open-finance-modal", handleOpenFinance);
    window.addEventListener("felys-open-career-modal", handleOpenCareer);
    return () => {
      window.removeEventListener("felys-open-task-modal", handleOpenTask);
      window.removeEventListener("felys-open-finance-modal", handleOpenFinance);
      window.removeEventListener("felys-open-career-modal", handleOpenCareer);
    };
  }, []);

  useEffect(() => {
    let lastY = typeof window !== "undefined" ? window.scrollY : 0;
    let ticking = false;
    const onScrollPos = (y: number) => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(() => {
          const goingDown = y > lastY + 4;
          const goingUp = y < lastY - 4;
          if (goingDown && y > 140) setIsFabVisible(false);
          else if (goingUp || y <= 140) setIsFabVisible(true);
          lastY = y;
          ticking = false;
        });
      }
    };
    const lenis = (window as unknown as {
      __lenis?: {
        on: (e: string, cb: (ev: { scroll?: number }) => void) => void;
        off: (e: string, cb: (ev: { scroll?: number }) => void) => void;
      };
    }).__lenis;
    let detachLenis: (() => void) | null = null;
    if (lenis) {
      const cb = (e: { scroll?: number }) => onScrollPos(e.scroll ?? window.scrollY);
      lenis.on("scroll", cb);
      detachLenis = () => lenis.off("scroll", cb);
    }
    const native = () => onScrollPos(window.scrollY);
    window.addEventListener("scroll", native, { passive: true });
    return () => {
      window.removeEventListener("scroll", native);
      detachLenis?.();
    };
  }, []);

  const handleQuickAdd = () => {
    if (activeMode === "academic") {
      setIsTaskModalOpen(true);
    } else if (activeMode === "career") {
      setIsCareerModalOpen(true);
    } else {
      setIsFinanceModalOpen(true);
    }
  };

  useKeyboardShortcuts({
    onQuickAdd: handleQuickAdd,
    onToggleFio: toggleDrawer,
    onOpenCommandPalette: () => setIsCommandPaletteOpen((prev) => !prev),
    onSwitchMode: toggleMode,
    onOpenHelp: () => setIsHelpOpen(true),
  });

  return (
    <div className="min-h-dvh flex bg-background text-foreground transition-colors duration-200">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-accent-deep focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
      >
        Lompat ke konten utama
      </a>

      {/* Left: Full-Height Collapsible Workspace Sidebar (Desktop) */}
      <Sidebar />

      {/* Center: Slim Top Bar + Scrollable Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <ScrollProgress />
        <OfflineStatusBanner />
        <SyncStatusBanner />

        <Navbar
          onOpenQuickAdd={handleQuickAdd}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenHelp={() => setIsHelpOpen(true)}
        />

        {/* Calm Guest Notice Banner */}
        {!isLoading && !user && (
          <div className="bg-subtle border-b border-border px-4 sm:px-6 py-2 text-xs text-foreground flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <CloudOff className="w-3.5 h-3.5 text-muted shrink-0" />
              <span className="leading-snug text-[11px] sm:text-xs text-muted">
                {isFirebaseConfigured ? (
                  <>
                    Kamu sedang di <strong className="text-foreground">mode lokal</strong>. Masuk untuk sinkronisasi cloud lintas perangkat dan mengaktifkan eksekusi CRUD Fio AI.
                  </>
                ) : (
                  <>
                    <strong className="text-foreground">Firebase Cloud belum aktif.</strong> Tambahkan <code>NEXT_PUBLIC_FIREBASE_*</code> pada environment deployment.
                  </>
                )}
              </span>
            </div>
            <Link href="/login" className="shrink-0 self-end sm:self-auto">
              <Button size="sm" variant="academic" className="h-7 text-xs px-3 font-bold rounded-lg">
                <LogIn className="w-3.5 h-3.5" />
                <span>Masuk</span>
              </Button>
            </Link>
          </div>
        )}

        {/* Main Content Canvas */}
        <main
          id="main-content"
          className={cn(
            "flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 lg:py-7 pb-28 lg:pb-10 min-w-0 transition-[max-width] duration-300 ease-fluid",
            isDrawerOpen ? "max-w-5xl" : "max-w-6xl"
          )}
        >
          {children}
        </main>
      </div>

      {/* Right: Fio AI Core Workspace (Docked Split-View on xl+, Slide-Over on <xl) */}
      <AIDrawer />

      {/* Mobile Floating Action Button (Quick Add only, zero overlap with BottomNav) */}
      <button
        type="button"
        onClick={handleQuickAdd}
        aria-label={
          activeMode === "academic"
            ? "Tambah tugas baru"
            : activeMode === "career"
              ? "Tambah peluang karier baru"
              : "Catat transaksi baru"
        }
        className={cn(
          "sm:hidden fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] z-30 w-12 h-12 rounded-2xl bg-accent-deep text-white flex items-center justify-center shadow-float active:scale-95 transition-all duration-200 ease-fluid select-none",
          isFabVisible ? "translate-y-0 opacity-100" : "translate-y-20 opacity-0 pointer-events-none"
        )}
        title={
          activeMode === "academic"
            ? "Tambah Tugas"
            : activeMode === "career"
              ? "Peluang Baru"
              : "Catat Transaksi"
        }
      >
        <Plus className="w-5 h-5 stroke-[2.5]" />
      </button>

      {/* Mobile Bottom Navigation */}
      <BottomNav />

      {/* On-Demand Companion Tools (Hidden when idle to keep workspace clean) */}
      <DynamicIsland />
      <PomodoroWidget />
      <ScratchpadPanel />

      {isPDFReaderOpen && (
        <PDFLectureReaderModal
          isOpen={isPDFReaderOpen}
          onClose={() => setPDFReaderOpen(false)}
        />
      )}

      {showOnboarding && <OnboardingWizard />}

      {/* Global Quick Add Modals */}
      {isTaskModalOpen && (
        <TaskFormModal
          isOpen={isTaskModalOpen}
          onClose={() => setIsTaskModalOpen(false)}
        />
      )}
      {isFinanceModalOpen && (
        <NumpadQuickEntry
          isOpen={isFinanceModalOpen}
          onClose={() => setIsFinanceModalOpen(false)}
        />
      )}
      {isCareerModalOpen && (
        <OpportunityFormModal
          isOpen={isCareerModalOpen}
          onClose={() => setIsCareerModalOpen(false)}
        />
      )}

      {isCommandPaletteOpen && (
        <CommandPalette
          isOpen={isCommandPaletteOpen}
          onClose={() => setIsCommandPaletteOpen(false)}
          onQuickAdd={handleQuickAdd}
          onToggleFio={toggleDrawer}
          onOpenHelp={() => setIsHelpOpen(true)}
        />
      )}
      {isHelpOpen && (
        <HelpShortcutsModal
          isOpen={isHelpOpen}
          onClose={() => setIsHelpOpen(false)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        />
      )}
    </div>
  );
}
