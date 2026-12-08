"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { Modal, ModalContent } from "@/components/ui/Modal";
import {
  Search,
  LayoutDashboard,
  CheckSquare,
  Calendar,
  BookOpen,
  Receipt,
  PieChart,
  BarChart3,
  Settings,
  Plus,
  Sparkles,
  Repeat,
  Sun,
  Moon,
  HelpCircle,
  ArrowRight,
  Briefcase,
  FolderKanban,
  Award,
} from "lucide-react";
import { useModeStore, AppMode } from "@/stores/use-mode-store";
import { useThemeStore } from "@/stores/use-theme-store";
import { cn } from "@/lib/utils";

interface CommandItem {
  id: string;
  label: string;
  hint?: string;
  group: "Navigasi" | "Aksi Cepat";
  icon: React.ComponentType<{ className?: string }>;
  keywords?: string;
  run: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onQuickAdd: () => void;
  onToggleFio: () => void;
  onOpenHelp: () => void;
}

/**
 * Command Palette (Ctrl/Cmd+K) untuk navigasi instan dan aksi cepat
 * (Nielsen #7: Flexibility and Efficiency of Use).
 */
export function CommandPalette({
  isOpen,
  onClose,
  onQuickAdd,
  onToggleFio,
  onOpenHelp,
}: CommandPaletteProps) {
  const router = useRouter();
  const { activeMode, setActiveMode, toggleMode } = useModeStore();
  const { resolvedTheme, toggleTheme } = useThemeStore();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const items: CommandItem[] = useMemo(() => {
    const go = (href: string, mode?: AppMode) => {
      if (mode) setActiveMode(mode);
      router.push(href);
      onClose();
    };

    return [
      {
        id: "quick-add",
        label:
          activeMode === "academic"
            ? "Tambah Tugas Baru"
            : activeMode === "finance"
              ? "Catat Transaksi Baru"
              : "Tambah Peluang Karier Baru",
        hint: "N",
        group: "Aksi Cepat",
        icon: Plus,
        keywords: "baru tambah tugas transaksi catat peluang magang",
        run: () => {
          onClose();
          onQuickAdd();
        },
      },
      {
        id: "fio-ai",
        label: "Buka Asisten AI Fio",
        hint: "F",
        group: "Aksi Cepat",
        icon: Sparkles,
        keywords: "ai fio chat asisten tanya",
        run: () => {
          onClose();
          onToggleFio();
        },
      },
      {
        id: "switch-mode",
        label:
          activeMode === "academic"
            ? "Beralih ke Mode Keuangan"
            : activeMode === "finance"
              ? "Beralih ke Mode Career"
              : "Beralih ke Mode Akademik",
        hint: "M",
        group: "Aksi Cepat",
        icon: Repeat,
        keywords: "mode academic finance career kuliah uang magang",
        run: () => {
          toggleMode();
          onClose();
        },
      },
      {
        id: "toggle-theme",
        label:
          resolvedTheme === "dark" ? "Ganti ke Tema Terang" : "Ganti ke Tema Gelap",
        group: "Aksi Cepat",
        icon: resolvedTheme === "dark" ? Sun : Moon,
        keywords: "tema theme dark light gelap terang",
        run: () => {
          toggleTheme();
          onClose();
        },
      },
      {
        id: "help",
        label: "Buka Bantuan & Daftar Pintasan",
        hint: "?",
        group: "Aksi Cepat",
        icon: HelpCircle,
        keywords: "bantuan help shortcut panduan",
        run: () => {
          onClose();
          onOpenHelp();
        },
      },
      {
        id: "nav-home",
        label: "Dashboard Utama",
        group: "Navigasi",
        icon: LayoutDashboard,
        keywords: "home beranda ringkasan",
        run: () => go("/"),
      },
      {
        id: "nav-tasks",
        label: "Daftar Tugas Kuliah",
        group: "Navigasi",
        icon: CheckSquare,
        keywords: "tugas academic deadline",
        run: () => go("/academic", "academic"),
      },
      {
        id: "nav-calendar",
        label: "Kalender Deadline",
        group: "Navigasi",
        icon: Calendar,
        keywords: "kalender jadwal deadline",
        run: () => go("/academic/calendar", "academic"),
      },
      {
        id: "nav-courses",
        label: "Mata Kuliah & Jadwal",
        group: "Navigasi",
        icon: BookOpen,
        keywords: "matkul kuliah sks",
        run: () => go("/academic/courses", "academic"),
      },
      {
        id: "nav-finance",
        label: "Transaksi & Akun Keuangan",
        group: "Navigasi",
        icon: Receipt,
        keywords: "transaksi pengeluaran pemasukan saldo",
        run: () => go("/finance", "finance"),
      },
      {
        id: "nav-budget",
        label: "Budget Bulanan",
        group: "Navigasi",
        icon: PieChart,
        keywords: "budget anggaran limit",
        run: () => go("/finance/budget", "finance"),
      },
      {
        id: "nav-reports",
        label: "Laporan & Grafik Keuangan",
        group: "Navigasi",
        icon: BarChart3,
        keywords: "laporan pdf grafik",
        run: () => go("/finance/reports", "finance"),
      },
      {
        id: "nav-career",
        label: "Career: Pipeline Peluang & Magang",
        group: "Navigasi",
        icon: Briefcase,
        keywords: "career magang internship beasiswa lomba kerja",
        run: () => go("/career", "career"),
      },
      {
        id: "nav-portfolio",
        label: "Career: Portofolio & Export CV PDF",
        group: "Navigasi",
        icon: FolderKanban,
        keywords: "portofolio cv proyek sertifikat resume",
        run: () => go("/career/portfolio", "career"),
      },
      {
        id: "nav-skills",
        label: "Career: Skill Roadmap & Readiness",
        group: "Navigasi",
        icon: Award,
        keywords: "skill roadmap readiness belajar karier",
        run: () => go("/career/skills", "career"),
      },
      {
        id: "nav-settings",
        label: "Pengaturan, Export Data & Status Sistem",
        group: "Navigasi",
        icon: Settings,
        keywords: "pengaturan settings export telegram push",
        run: () => go("/settings"),
      },
    ];
  }, [activeMode, resolvedTheme, router, onClose, onQuickAdd, onToggleFio, onOpenHelp, setActiveMode, toggleMode, toggleTheme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.keywords && item.keywords.toLowerCase().includes(q))
    );
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === "Enter" && filtered[activeIndex]) {
      e.preventDefault();
      filtered[activeIndex].run();
    }
  };

  return (
    <Modal open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <ModalContent showCloseButton={false} className="max-w-lg p-0 overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border">
          <Search className="w-4 h-4 text-muted shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ketik halaman atau aksi cepat... (mis. Budget, Tugas, Fio)"
            aria-label="Cari halaman atau aksi cepat"
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
          />
          <kbd className="px-1.5 py-0.5 rounded bg-background border border-border text-[10px] font-mono text-muted">
            Esc
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted">
              Tidak ada perintah yang cocok dengan &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.run}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={cn(
                    "w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left text-xs transition-colors",
                    isSelected
                      ? "bg-accent/15 text-foreground font-bold"
                      : "text-foreground/85 hover:bg-black/5 dark:hover:bg-white/5"
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={cn(
                        "w-4 h-4 shrink-0",
                        isSelected ? "text-accent-deep" : "text-muted"
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] text-muted">{item.group}</span>
                    {item.hint ? (
                      <kbd className="px-1.5 py-0.5 rounded bg-background border border-border text-[10px] font-mono text-muted">
                        {item.hint}
                      </kbd>
                    ) : (
                      isSelected && <ArrowRight className="w-3.5 h-3.5 text-accent-deep" />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </ModalContent>
    </Modal>
  );
}
