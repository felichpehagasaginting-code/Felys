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
import { Plus, LogIn, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SyncStatusBanner } from "@/components/shared/SyncStatusBanner";
import { useKeyboardShortcuts } from "@/lib/use-keyboard-shortcuts";
import { useAIStore } from "@/stores/use-ai-store";
import { OfflineStatusBanner } from "@/components/shared/OfflineStatusBanner";
import { isFirebaseConfigured } from "@/lib/firebase/client";

// Lazy-load modal & widget berat agar First Load JS halaman utama jauh lebih ringan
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
  const { toggleDrawer } = useAIStore();
  const { hasOnboarded, isLoaded: dataLoaded, courses, transactions } = useDataStore();

  // P3: wizard hanya untuk user login yang benar-benar baru
  // (belum onboard + belum punya data apa pun) — user lama tidak diganggu.
  const showOnboarding =
    !!user && !hasOnboarded && dataLoaded && courses.length === 0 && transactions.length === 0;

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isFinanceModalOpen, setIsFinanceModalOpen] = useState(false);
  const [isCareerModalOpen, setIsCareerModalOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  // P6-B: FAB sembunyi saat scroll ke bawah, muncul saat scroll ke atas
  const [isFabVisible, setIsFabVisible] = useState(true);

  // Listen to in-chat action dispatches from Fio (e.g. [Tambah Tugas], [Catat Transaksi], [Peluang Baru])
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

  // Synchronize with real Firestore handled globally by useAuthStore with automatic unsubscription on logout

  // P6-B: auto-hide FAB (pakai event Lenis bila ada, fallback scroll native)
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
    const lenis = (window as unknown as { __lenis?: {
      on: (e: string, cb: (ev: { scroll?: number }) => void) => void;
      off: (e: string, cb: (ev: { scroll?: number }) => void) => void;
    } }).__lenis;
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
    <div className="min-h-screen min-h-dvh flex flex-col bg-background text-foreground transition-colors duration-300">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-accent-deep focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
      >
        Lompat ke konten utama
      </a>
      <ScrollProgress />
      <OfflineStatusBanner />
      <SyncStatusBanner />
      {/* Top Navbar */}
      <Navbar
        onOpenQuickAdd={handleQuickAdd}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onOpenHelp={() => setIsHelpOpen(true)}
      />

      {/* Auth Banner if not signed in */}
      {!isLoading && !user && (
        <div className="bg-gradient-to-r from-[#EDE5FF] to-[#E0FBF2] dark:from-[#2B2338] dark:to-[#1E2E28] border-b border-[#B69CFF]/30 px-3 sm:px-4 py-2 text-xs text-foreground flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[#7C5CFA] shrink-0" />
            <span className="leading-snug text-[11px] sm:text-xs">
              {isFirebaseConfigured ? (
                <>
                  Kamu sedang dalam mode pratinjau. <b>Masuk atau daftar</b> untuk menyimpan data tugas &amp; keuangan kamu secara permanen di Cloud Firestore.
                </>
              ) : (
                <>
                  <b>Konfigurasi Firebase Cloud belum aktif di server ini.</b> Tambahkan <code>NEXT_PUBLIC_FIREBASE_*</code> di Environment Variables deployment agar login &amp; sinkronisasi cloud aktif.
                </>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
            <Link href="/login">
              <Button size="sm" variant="academic" className="h-7 text-xs px-3 font-bold rounded-xl shadow-xs">
                <LogIn className="w-3.5 h-3.5" />
                <span>Masuk</span>
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Main Content Area with Sidebar */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Desktop Sidebar */}
        <Sidebar />

        {/* Page Content */}
        <main id="main-content" className="flex-1 p-3.5 sm:p-6 lg:p-8 pb-28 sm:pb-32 lg:pb-8 min-w-0">
          {children}
        </main>
      </div>

      {/* Floating Action Button (FAB) on Mobile — auto-hide saat scroll ke bawah */}
      <button
        onClick={handleQuickAdd}
        aria-label={
          activeMode === "academic"
            ? "Tambah tugas baru"
            : activeMode === "career"
              ? "Tambah peluang karier baru"
              : "Catat transaksi baru"
        }
        className={`lg:hidden fixed right-5 bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] z-30 w-12 h-12 rounded-full bg-accent text-white flex items-center justify-center shadow-float hover:scale-105 active:scale-95 transition-all select-none ${
          isFabVisible ? "translate-y-0 opacity-100" : "translate-y-20 opacity-0 pointer-events-none"
        }`}
        title={
          activeMode === "academic"
            ? "Tambah Tugas"
            : activeMode === "career"
              ? "Peluang Baru"
              : "Catat Transaksi"
        }
      >
        <Plus className="w-6 h-6 stroke-[2.5]" />
      </button>

      {/* Mobile Bottom Navigation */}
      <BottomNav />

      {/* Dynamic Island Apple Simulation */}
      <DynamicIsland />

      {/* Always-Open Companion Tools */}
      <PomodoroWidget />
      <ScratchpadPanel />

      {/* Global AI Chat Drawer */}
      <AIDrawer />

      {/* P3: Onboarding wizard untuk user baru */}
      {showOnboarding && <OnboardingWizard />}

      {/* Global Quick Add Modals — hanya dimount saat terbuka agar bundle ringan */}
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

      {/* Command Palette (Ctrl/Cmd+K) & Help Modal (?) */}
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
