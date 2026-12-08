"use client";

import React from "react";
import {
  TerminalSquare,
  ChevronDown,
  Maximize2,
  Minimize2,
  Trash2,
  X,
} from "lucide-react";
import { formatCurrencyIDR, cn } from "@/lib/utils";
import { triggerHaptic } from "@/lib/haptics";

interface AIChatHeaderProps {
  activeTasksCount: number;
  remainingBudget: number;
  isDeficit: boolean;
  activeCareerCount: number;
  isCloudCrudActive: boolean;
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
  activeCareerCount,
  isCloudCrudActive,
  isPopoverOpen,
  onTogglePopover,
  isWideMode,
  onToggleWideMode,
  isFresh,
  onClearMessages,
  onClose,
}: AIChatHeaderProps) {
  return (
    <div className="relative px-4 h-14 border-b border-border flex items-center justify-between gap-2 bg-surface z-20 shrink-0 select-none">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-accent-deep text-white flex items-center justify-center shrink-0">
          <TerminalSquare className="w-4 h-4" />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-extrabold text-foreground tracking-tight truncate">
              Fio Workspace
            </h2>
            <span
              className={cn(
                "px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0",
                isCloudCrudActive
                  ? "bg-[#E2F6EE] dark:bg-[#193529] text-[#116648] dark:text-[#34D399]"
                  : "bg-subtle text-muted"
              )}
              title={
                isCloudCrudActive
                  ? "Fio dapat langsung membaca dan mengubah data cloud kamu"
                  : "Masuk akun untuk mengaktifkan eksekusi CRUD langsung"
              }
            >
              {isCloudCrudActive ? "CRUD Aktif" : "Mode Lokal"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              onTogglePopover();
            }}
            className="flex items-center gap-1 mt-0.5 text-[11px] text-muted hover:text-foreground transition-colors group"
            title="Lihat ringkasan konteks Tri-Mode yang dibaca Fio"
          >
            <span className="font-medium truncate tabular-nums max-w-[200px] sm:max-w-[260px]">
              {activeTasksCount} tugas · {isDeficit ? "Defisit" : "Sisa"}{" "}
              {formatCurrencyIDR(Math.abs(remainingBudget))} · {activeCareerCount} peluang
            </span>
            <ChevronDown
              className={cn(
                "w-3 h-3 text-muted group-hover:text-foreground transition-transform duration-200 shrink-0",
                isPopoverOpen && "rotate-180 text-accent-deep"
              )}
            />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onToggleWideMode}
          className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted hover:text-foreground hover:bg-subtle transition-colors"
          title={isWideMode ? "Ukuran standar (400px)" : "Perlebar panel (540px)"}
          aria-label="Ubah lebar panel Fio"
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
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted hover:text-[#C82838] hover:bg-[#FFE8EA] dark:hover:bg-[#382024] transition-colors"
            title="Mulai percakapan baru"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panel Fio"
          className="inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-lg text-muted hover:text-foreground hover:bg-subtle transition-colors"
          title="Tutup (Esc)"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
