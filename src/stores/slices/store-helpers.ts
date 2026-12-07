"use client";

import { auth } from "@/lib/firebase/client";
import { useAuthStore } from "@/stores/use-auth-store";

export function getCurrentUserId(): string | null {
  return auth.currentUser?.uid || useAuthStore.getState().user?.uid || null;
}

export async function getAuthToken(): Promise<string> {
  try {
    return (await auth.currentUser?.getIdToken()) || "";
  } catch {
    return "";
  }
}

export function loadLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveLocal<T>(key: string, data: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Storage penuh / tidak tersedia
  }
}
