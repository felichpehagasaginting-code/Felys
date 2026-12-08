"use client";

import { create } from "zustand";

const SIDEBAR_STORAGE_KEY = "felys_sidebar_collapsed";

interface UIState {
  isSidebarCollapsed: boolean;
  isScratchpadOpen: boolean;
  isPDFReaderOpen: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setScratchpadOpen: (open: boolean) => void;
  toggleScratchpad: () => void;
  setPDFReaderOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  isSidebarCollapsed: false,
  isScratchpadOpen: false,
  isPDFReaderOpen: false,

  toggleSidebar: () =>
    set((state) => {
      const next = !state.isSidebarCollapsed;
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
        } catch {}
      }
      return { isSidebarCollapsed: next };
    }),

  setSidebarCollapsed: (collapsed) => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
      } catch {}
    }
    set({ isSidebarCollapsed: collapsed });
  },

  setScratchpadOpen: (open) => set({ isScratchpadOpen: open }),
  toggleScratchpad: () => set((state) => ({ isScratchpadOpen: !state.isScratchpadOpen })),
  setPDFReaderOpen: (open) => set({ isPDFReaderOpen: open }),
}));
