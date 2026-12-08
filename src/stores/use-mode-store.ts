"use client";

import { create } from "zustand";
import type { AppMode } from "@/types/career";

export type { AppMode };

const MODE_ORDER: AppMode[] = ["academic", "finance", "career"];

interface ModeState {
  activeMode: AppMode;
  setActiveMode: (mode: AppMode) => void;
  toggleMode: () => void;
  initMode: () => void;
}

const MODE_STORAGE_KEY = "felys_active_mode";

export const useModeStore = create<ModeState>((set, get) => ({
  activeMode: "academic",

  initMode: () => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem(MODE_STORAGE_KEY) as AppMode | null;
      if (saved === "academic" || saved === "finance" || saved === "career") {
        set({ activeMode: saved });
        document.documentElement.setAttribute("data-mode", saved);
      }
    } catch (e) {
      console.warn("Mode init warning:", e);
    }
  },

  setActiveMode: (mode) => {
    set({ activeMode: mode });
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(MODE_STORAGE_KEY, mode);
      } catch {
        // Ignore storage quota error
      }
      document.documentElement.setAttribute("data-mode", mode);
    }
  },

  toggleMode: () => {
    const idx = MODE_ORDER.indexOf(get().activeMode);
    const next = MODE_ORDER[(idx + 1) % MODE_ORDER.length];
    get().setActiveMode(next);
  },
}));
