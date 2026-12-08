"use client";

import React, { useState, useEffect, useRef } from "react";
import { StickyNote, X, Trash2, Check, Sparkles, Copy, Plus, BookOpen, Wallet } from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";

import { useDataStore } from "@/stores/use-data-store";
import { useUIStore } from "@/stores/use-ui-store";

export function ScratchpadPanel() {
  const { scratchpadText, updateScratchpadText } = useDataStore();
  const { isScratchpadOpen: isOpen, setScratchpadOpen: setIsOpen } = useUIStore();
  const [content, setContent] = useState("");
  const [isSaved, setIsSaved] = useState(true);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setContent(scratchpadText || "");
  }, [scratchpadText]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setContent(val);
    setIsSaved(false);

    // Debounced Auto-save to Firestore (500ms delay for battery/CPU efficiency)
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      updateScratchpadText(val);
      setIsSaved(true);
    }, 500);
  };

  const handleClear = () => {
    triggerHaptic("light");
    setContent("");
    updateScratchpadText("");
    setIsSaved(true);
    toast.success("Catatan coretan dibersihkan.");
  };

  const handleCopy = () => {
    triggerHaptic("light");
    if (!content.trim()) return;
    navigator.clipboard.writeText(content);
    toast.success("Catatan disalin ke clipboard!");
  };

  if (!isOpen) return null;

  return (
    <aside
      aria-label="Papan Catatan Cepat"
      className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 right-4 sm:right-6 z-40 w-[92vw] sm:w-88 max-h-[70vh] bg-surface border border-border rounded-2xl shadow-float flex flex-col overflow-hidden"
    >
          {/* Header */}
          <div className="p-3.5 px-4 bg-subtle border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <StickyNote className="w-4 h-4 text-[#F59E0B]" />
              <h4 className="text-xs font-bold text-foreground">
                Papan Coret-Coret Kuliah
              </h4>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-muted font-medium inline-flex items-center gap-1">
                {isSaved ? (
                  <>
                    <Check className="w-3 h-3 text-[#1F8766]" />
                    <span>Tersimpan</span>
                  </>
                ) : (
                  "Menyimpan..."
                )}
              </span>
              <button
                onClick={handleCopy}
                className="p-1 rounded-lg text-muted hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5 transition-all"
                title="Salin Catatan"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleClear}
                className="p-1 rounded-lg text-muted hover:text-[#FF7A85] hover:bg-[#FFE8EA] transition-all"
                title="Hapus Semua"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-muted hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5 transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Body Note Area */}
          <div className="p-3 flex-1 flex flex-col">
            <textarea
              value={content}
              onChange={handleChange}
              placeholder="Tulis cepat catatan dosen, link Google Drive kelompok, rumus dadakan, atau no rek bendahara..."
              className="w-full flex-1 min-h-[160px] bg-transparent text-xs text-foreground placeholder:text-muted focus:outline-none resize-none leading-relaxed font-sans"
            />
          </div>

          {/* Quick Footer Info */}
          <div className="p-2.5 px-4 bg-subtle border-t border-border flex items-center justify-between text-[11px] text-muted tabular-nums">
            <span>Auto-save otomatis</span>
            <span>{content.length} karakter</span>
          </div>
    </aside>
  );
}
