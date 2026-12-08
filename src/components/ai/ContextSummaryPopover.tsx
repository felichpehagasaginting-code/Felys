"use client";

import React from "react";
import {
  Trophy,
  Wallet,
  CheckSquare,
  Briefcase,
  ShieldCheck,
  X,
} from "lucide-react";
import { formatCurrencyIDR } from "@/lib/utils";

interface ContextSummaryPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  activeTasksCount: number;
  totalNetWorth: number;
  remainingBudget: number;
  isDeficit: boolean;
  ddayTitle?: string;
  ddayDaysLeft?: number | null;
  coursesCount: number;
  activeCareerCount: number;
  targetRole?: string;
}

export function ContextSummaryPopover({
  isOpen,
  onClose,
  activeTasksCount,
  totalNetWorth,
  remainingBudget,
  isDeficit,
  ddayTitle,
  ddayDaysLeft,
  coursesCount,
  activeCareerCount,
  targetRole,
}: ContextSummaryPopoverProps) {
  if (!isOpen) return null;

  return (
    <div className="absolute top-14 left-3 right-3 z-40">
      <div className="p-4 rounded-2xl bg-surface border border-border shadow-float space-y-3 text-xs">
        <div className="flex items-center justify-between border-b border-border pb-2.5">
          <span className="font-bold text-foreground">
            Konteks Tri-Mode Real-Time
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup ringkasan konteks"
            className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-subtle transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {/* Akademik */}
          <div className="p-2.5 rounded-xl bg-background border border-border space-y-1">
            <div className="flex items-center gap-1.5 text-muted text-[11px] font-semibold">
              <CheckSquare className="w-3.5 h-3.5 text-accent-deep shrink-0" />
              <span>Akademik</span>
            </div>
            <div className="font-bold text-foreground tabular-nums">
              {activeTasksCount} tugas aktif
            </div>
            <div className="text-[11px] text-muted tabular-nums">
              {coursesCount} mata kuliah terdaftar
            </div>
          </div>

          {/* Keuangan */}
          <div className="p-2.5 rounded-xl bg-background border border-border space-y-1">
            <div className="flex items-center gap-1.5 text-muted text-[11px] font-semibold">
              <Wallet className="w-3.5 h-3.5 text-[#157A57] dark:text-[#34D399] shrink-0" />
              <span>Keuangan</span>
            </div>
            <div className="font-bold text-foreground truncate tabular-nums">
              {formatCurrencyIDR(totalNetWorth)}
            </div>
            <div
              className={`text-[11px] font-semibold tabular-nums ${
                isDeficit ? "text-[#C82838] dark:text-[#FFA4AD]" : "text-[#157A57] dark:text-[#34D399]"
              }`}
            >
              {isDeficit
                ? `Defisit ${formatCurrencyIDR(Math.abs(remainingBudget))}`
                : `Sisa ${formatCurrencyIDR(remainingBudget)}`}
            </div>
          </div>

          {/* Career */}
          <div className="p-2.5 rounded-xl bg-background border border-border space-y-1">
            <div className="flex items-center gap-1.5 text-muted text-[11px] font-semibold">
              <Briefcase className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA] shrink-0" />
              <span>Career</span>
            </div>
            <div className="font-bold text-foreground tabular-nums">
              {activeCareerCount} peluang aktif
            </div>
            <div className="text-[11px] text-muted truncate">
              {targetRole || "Target role belum diatur"}
            </div>
          </div>

          {/* D-Day */}
          <div className="p-2.5 rounded-xl bg-background border border-border space-y-1">
            <div className="flex items-center gap-1.5 text-muted text-[11px] font-semibold">
              <Trophy className="w-3.5 h-3.5 text-accent-deep shrink-0" />
              <span>Target D-Day</span>
            </div>
            <div className="font-bold text-foreground truncate">
              {ddayTitle || "Belum diatur"}
            </div>
            <div className="text-[11px] text-accent-deep font-bold tabular-nums">
              {typeof ddayDaysLeft === "number"
                ? ddayDaysLeft > 0
                  ? `H-${ddayDaysLeft}`
                  : ddayDaysLeft === 0
                    ? "Hari H"
                    : "Selesai"
                : "-"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-muted pt-1">
          <ShieldCheck className="w-3.5 h-3.5 text-[#157A57] dark:text-[#34D399] shrink-0" />
          <span>Data dibaca langsung dari akun aktifmu dengan isolasi penuh.</span>
        </div>
      </div>
    </div>
  );
}
