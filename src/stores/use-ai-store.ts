"use client";

import { create } from "zustand";
import { AIChatMessage } from "@/types/ai";
import { FirestoreService } from "@/lib/firebase/firestore-service";
import { auth } from "@/lib/firebase/client";

function getCurrentUserId(): string | null {
  return auth.currentUser?.uid || null;
}

interface AIState {
  isDrawerOpen: boolean;
  messages: AIChatMessage[];
  isLoading: boolean;
  pendingPrompt: string | null;
  openDrawer: () => void;
  openDrawerWithPrompt: (prompt: string) => void;
  clearPendingPrompt: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  addMessage: (message: Omit<AIChatMessage, "id" | "createdAt">, persist?: boolean) => string;
  updateMessage: (id: string, content: string, persist?: boolean) => void;
  setLoading: (loading: boolean) => void;
  clearMessages: () => Promise<void>;
  initFirestoreSync: (userId: string) => () => void;
  resetAIStore: () => void;
}

const initialMessages: AIChatMessage[] = [
  {
    id: "msg_init_1",
    role: "assistant",
    content:
      "Halo, saya **Fio**. Kamu bisa tanya atau langsung perintahkan saya untuk mengatur tugas kuliah, mengubah saldo rekening, mencatat transaksi, atau menjadwalkan interview tanpa bentrok jadwal kelas.",
    createdAt: new Date().toISOString(),
  },
];

let activeAiUnsubscribe: (() => void) | null = null;

export const useAIStore = create<AIState>((set, get) => ({
  isDrawerOpen: false,
  messages: initialMessages,
  isLoading: false,
  pendingPrompt: null,

  openDrawer: () => set({ isDrawerOpen: true }),
  openDrawerWithPrompt: (prompt: string) => set({ isDrawerOpen: true, pendingPrompt: prompt }),
  clearPendingPrompt: () => set({ pendingPrompt: null }),
  closeDrawer: () => set({ isDrawerOpen: false }),
  toggleDrawer: () => set((state) => ({ isDrawerOpen: !state.isDrawerOpen })),

  addMessage: (msg, persist) => {
    const newMessage: AIChatMessage = {
      ...msg,
      id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };

    set((state) => ({
      messages: [...state.messages, newMessage],
    }));

    const userId = getCurrentUserId();
    if (userId && persist !== false) {
      FirestoreService.saveAiMessage(userId, newMessage).catch((err) =>
        console.warn("Firestore saveAiMessage warning:", err)
      );
    }

    return newMessage.id;
  },

  updateMessage: (id, content, persist) => {
    set((state) => ({
      messages: state.messages.map((m) => (m.id === id ? { ...m, content } : m)),
    }));

    if (persist === false) return;

    const userId = getCurrentUserId();
    if (userId) {
      const message = get().messages.find((m) => m.id === id);
      if (message) {
        FirestoreService.saveAiMessage(userId, message).catch((err) =>
          console.warn("Firestore updateAiMessage warning:", err)
        );
      }
    }
  },

  setLoading: (loading) => set({ isLoading: loading }),

  clearMessages: async () => {
    set({ messages: initialMessages });
    const userId = getCurrentUserId();
    if (userId) {
      try {
        await FirestoreService.clearAiMessages(userId);
      } catch (err) {
        console.warn("Firestore clearAiMessages warning:", err);
      }
    }
  },

  initFirestoreSync: (userId: string) => {
    if (activeAiUnsubscribe) {
      activeAiUnsubscribe();
      activeAiUnsubscribe = null;
    }

    const unsub = FirestoreService.subscribeAiMessages(userId, (dbMsgs) => {
      if (dbMsgs && dbMsgs.length > 0) {
        set({ messages: dbMsgs });
      }
    });

    activeAiUnsubscribe = unsub;
    return unsub;
  },

  resetAIStore: () => {
    if (activeAiUnsubscribe) {
      activeAiUnsubscribe();
      activeAiUnsubscribe = null;
    }
    set({
      isDrawerOpen: false,
      messages: initialMessages,
      isLoading: false,
      pendingPrompt: null,
    });
  },
}));
