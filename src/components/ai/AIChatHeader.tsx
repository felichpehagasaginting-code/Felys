"use client";

import React from "react";
import { Sparkles, ChevronDown, Maximize2, Minimize2, Trash2, X } from "lucide-react";
import { formatCurrencyIDR } from "@/lib/utils";
import { triggerHaptic } from "@/lib/haptics";

interface AIChatHeaderProps {
  activeTasksCount: number;
  remainingBudget: number;
  isDeficit: boolean;
  isPopoverOpen: boolean;
  onTogglePopover: () => void;
  isWideMode: boolean;
  onToggleWideMode: () => void;
  isFresh: boolean;
  onClearMessages: () => void;
  onClose: () => void;
}

export function AIChatHeader({
  activeTasksCount,
  remainingBudget,
  isDeficit,
  isPopoverOpen,
  onTogglePopover,
  isWideMode,
  onToggleWideMode,
  isFresh,
  onClearMessages,
  onClose,
}: AIChatHeaderProps) {
  return (
    <div className="relative p-3.5 sm:p-4 border-b border-border flex items-center justify-between bg-surface z-20">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-accent-deep text-white flex items-center justify-center shadow-xs shrink-0">
          <Sparkles className="w-4 h-4" />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h3 className="text-xs sm:text-sm font-extrabold text-foreground tracking-tight truncate">
              Fio Assistant
            </h3>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block shrink-0" />
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              onTogglePopover();
            }}
            className="flex items-center gap-1.5 mt-0.5 text-[10px] text-muted hover:text-foreground transition-colors group cursor-pointer"
            title="Klik untuk melihat ringkasan data aktif"
          >
            <span className="font-semibold text-foreground/85 truncate max-w-[150px] sm:max-w-[220px]">
              {activeTasksCount} tugas • {isDeficit ? "Defisit" : "Sisa"}{" "}
              {formatCurrencyIDR(Math.abs(remainingBudget))}
            </span>
            <ChevronDown
              className={`w-3 h-3 text-muted group-hover:text-foreground transition-transform duration-200 shrink-0 ${
                isPopoverOpen ? "rotate-180 text-accent-deep" : ""
              }`}
            />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onToggleWideMode}
          className="hidden sm:flex p-1.5 rounded-xl text-muted hover:text-foreground hover:bg-background border border-transparent hover:border-border transition-colors"
          title={isWideMode ? "Kecilkan ke mode standar (440px)" : "Perlebar ke mode wide (640px)"}
          aria-label="Toggle lebar drawer"
        >
          {isWideMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        {!isFresh && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic("warning");
              onClearMessages();
            }}
            aria-label="Bersihkan percakapan"
            className="p-1.5 rounded-xl text-muted hover:text-[#D93D4A] hover:bg-red-50 dark:hover:bg-red-950/30 border border-transparent hover:border-red-200 dark:hover:border-red-900/50 transition-colors"
            title="Bersihkan percakapan"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup asisten Fio"
          className="p-1.5 rounded-xl text-muted hover:text-foreground hover:bg-background border border-transparent hover:border-border transition-colors"
          title="Tutup (Esc)"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
