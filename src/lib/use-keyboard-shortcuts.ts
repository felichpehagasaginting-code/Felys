"use client";

import { useEffect } from "react";

function isTypingTarget(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    (el as HTMLElement).isContentEditable
  );
}

/**
 * Shortcut keyboard global dashboard (Nielsen #7: Flexibility & Efficiency):
 * - Ctrl/Cmd + K: buka Command Palette
 * - N: tambah cepat (tugas/transaksi sesuai mode)
 * - F: buka/tutup asisten Fio
 * - M: tukar mode Akademik <-> Keuangan
 * - /: fokus ke kolom pencarian di halaman aktif
 * - ?: buka modal Bantuan & Daftar Pintasan
 */
export function useKeyboardShortcuts(opts: {
  onQuickAdd: () => void;
  onToggleFio: () => void;
  onOpenCommandPalette?: () => void;
  onSwitchMode?: () => void;
  onOpenHelp?: () => void;
}) {
  const {
    onQuickAdd,
    onToggleFio,
    onOpenCommandPalette,
    onSwitchMode,
    onOpenHelp,
  } = opts;

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        if (onOpenCommandPalette) {
          e.preventDefault();
          onOpenCommandPalette();
        }
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTypingTarget(document.activeElement)) return;
      if (document.querySelector('[role="dialog"]')) return;

      const key = e.key.toLowerCase();
      if (key === "n") {
        e.preventDefault();
        onQuickAdd();
      } else if (key === "f") {
        e.preventDefault();
        onToggleFio();
      } else if (key === "m" && onSwitchMode) {
        e.preventDefault();
        onSwitchMode();
      } else if (key === "/") {
        const searchInput = document.querySelector<HTMLInputElement>(
          "[data-quick-search]"
        );
        if (searchInput) {
          e.preventDefault();
          searchInput.focus();
        }
      } else if (e.key === "?" && onOpenHelp) {
        e.preventDefault();
        onOpenHelp();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onQuickAdd, onToggleFio, onOpenCommandPalette, onSwitchMode, onOpenHelp]);
}
