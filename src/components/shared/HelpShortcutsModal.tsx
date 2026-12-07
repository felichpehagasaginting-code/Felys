"use client";

import React from "react";
import Link from "next/link";
import { Modal, ModalContent } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import {
  Keyboard,
  Sparkles,
  Zap,
  ShieldCheck,
  HelpCircle,
  Settings,
} from "lucide-react";

interface HelpShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCommandPalette?: () => void;
}

const SHORTCUTS = [
  { keys: ["Ctrl / ⌘", "K"], label: "Buka Command Palette (lompat halaman & aksi cepat)" },
  { keys: ["N"], label: "Tambah cepat (Tugas Baru / Catat Keuangan sesuai mode)" },
  { keys: ["F"], label: "Buka atau tutup asisten Fio AI" },
  { keys: ["M"], label: "Tukar mode Akademik ↔ Keuangan" },
  { keys: ["/"], label: "Fokus ke kolom pencarian di halaman aktif" },
  { keys: ["?"], label: "Buka panduan & daftar shortcut ini" },
  { keys: ["Esc"], label: "Tutup dialog, drawer, atau menu yang terbuka" },
];

const NLP_EXAMPLES = [
  "Makan siang geprek 18rb",
  "Kopi susu 25rb pakai GoPay",
  "Makalah AI jumat jam 23:59",
  "Tugas Basis Data besok prioritas tinggi",
];

/**
 * Pusat Bantuan & Cheat Sheet Shortcut (Nielsen #6 & #10).
 */
export function HelpShortcutsModal({
  isOpen,
  onClose,
  onOpenCommandPalette,
}: HelpShortcutsModalProps) {
  return (
    <Modal open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title="Bantuan & Pintasan Felys"
        description="Panduan cepat agar kamu makin lincah mengatur tugas kuliah dan keuangan."
        className="max-w-lg"
      >
        <div className="space-y-4 pt-1">
          {/* Keyboard Shortcuts */}
          <section className="space-y-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-muted flex items-center gap-1.5">
              <Keyboard className="w-3.5 h-3.5 text-[#7C5CFA]" />
              <span>Pintasan Keyboard</span>
            </h4>
            <div className="rounded-2xl border border-border bg-[#FAF9FC] dark:bg-[#2A2634] divide-y divide-border/70">
              {SHORTCUTS.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs"
                >
                  <span className="text-foreground font-medium">{item.label}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {item.keys.map((k) => (
                      <kbd
                        key={k}
                        className="px-2 py-0.5 rounded-lg bg-surface border border-border text-[10px] font-bold font-mono text-foreground shadow-2xs"
                      >
                        {k}
                      </kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* NLP Quick Bar Examples */}
          <section className="space-y-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-muted flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#37B98F]" />
              <span>Contoh Input Kilat (Quick Bar)</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {NLP_EXAMPLES.map((ex) => (
                <div
                  key={ex}
                  className="px-3 py-2 rounded-xl bg-surface border border-border text-[11px] font-medium text-foreground/90"
                >
                  &ldquo;{ex}&rdquo;
                </div>
              ))}
            </div>
          </section>

          {/* Core Concepts */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3 rounded-2xl bg-[#EDE5FF]/50 dark:bg-[#2E2838] border border-[#B69CFF]/30 space-y-1">
              <p className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#7C5CFA]" />
                Skor Urgensi Tugas
              </p>
              <p className="text-[11px] text-muted leading-relaxed">
                Tugas diurutkan otomatis (0–100) dari kedekatan deadline, prioritas, dan estimasi jam kerja.
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-[#E0FBF2]/50 dark:bg-[#1E2E28] border border-[#7FE3C0]/30 space-y-1">
              <p className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1F8766]" />
                Aman Saat Offline
              </p>
              <p className="text-[11px] text-muted leading-relaxed">
                Perubahan tetap tersimpan lokal di perangkatmu dan otomatis tersinkron saat internet kembali.
              </p>
            </div>
          </section>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
            <Link
              href="/settings"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-foreground transition-colors"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Buka Pengaturan & Status Sistem</span>
            </Link>
            <div className="flex items-center gap-2">
              {onOpenCommandPalette && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  className="rounded-xl"
                  onClick={() => {
                    onClose();
                    onOpenCommandPalette();
                  }}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Command Palette</span>
                </Button>
              )}
              <Button type="button" size="sm" variant="primary" className="rounded-xl" onClick={onClose}>
                Mengerti
              </Button>
            </div>
          </div>
        </div>
      </ModalContent>
    </Modal>
  );
}
