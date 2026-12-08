import { describe, it, expect, beforeEach, vi } from "vitest";
import type { User } from "firebase/auth";
import { handleAuthStateChange, useAuthStore } from "./use-auth-store";
import { useDataStore } from "./use-data-store";
import { useCareerStore } from "./use-career-store";
import { FirestoreService } from "@/lib/firebase/firestore-service";

const mem = new Map<string, string>();

beforeEach(() => {
  mem.clear();
  vi.restoreAllMocks();
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => mem.set(k, v),
    removeItem: (k: string) => mem.delete(k),
  });
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
  useAuthStore.setState({ user: null, isLoading: false, cachedDisplayName: null });
  useDataStore.setState({ accounts: [], tasks: [], transactions: [] });
  useCareerStore.setState({ opportunities: [], portfolio: [], skills: [], targetRole: "" });
});

describe("useAuthStore — strict data isolation & no stale leak on sign-out", () => {
  it("wipes stale authenticated accounts & cached name when page loads signed out", async () => {
    mem.set("felys_display_name", "Felich");
    mem.set("felys_local_owner_uid", "uid_felich");
    useDataStore.setState({
      accounts: [
        {
          id: "acc_sb",
          name: "Superbank",
          provider: "superbank",
          color: "#121212",
          currentBalance: 15558000,
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
        },
      ],
    });
    useCareerStore.setState({
      opportunities: [
        {
          id: "opp_1",
          company: "GoTo",
          role: "Frontend Intern",
          type: "internship",
          stage: "applied",
          checklist: [],
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
        },
      ],
    });

    await handleAuthStateChange(null);

    expect(useDataStore.getState().accounts).toEqual([]);
    expect(useCareerStore.getState().opportunities).toEqual([]);
    expect(useAuthStore.getState().cachedDisplayName).toBeNull();
    expect(mem.get("felys_display_name")).toBeUndefined();
    expect(mem.get("felys_local_owner_uid")).toBeUndefined();
  });

  it("preserves pure anonymous guest data when no previous account owned localStorage", async () => {
    useDataStore.setState({
      accounts: [
        {
          id: "acc_guest",
          name: "Dompet Tamu",
          provider: "cash",
          color: "#10B981",
          currentBalance: 50000,
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
        },
      ],
    });

    await handleAuthStateChange(null);

    expect(useDataStore.getState().accounts).toHaveLength(1);
    expect(useDataStore.getState().accounts[0].name).toBe("Dompet Tamu");
  });

  it("wipes Account A cache and never migrates it when Account B logs in", async () => {
    mem.set("felys_local_owner_uid", "uid_A");
    useDataStore.setState({
      accounts: [
        {
          id: "acc_a",
          name: "SeaBank A",
          provider: "seabank",
          color: "#FF5722",
          currentBalance: 8904000,
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
        },
      ],
    });

    const migrateSpy = vi
      .spyOn(FirestoreService, "migrateLocalGuestData")
      .mockResolvedValue(undefined);
    vi.spyOn(FirestoreService, "syncUserProfile").mockResolvedValue(undefined);
    vi.spyOn(useDataStore.getState(), "initFirestoreSync").mockReturnValue(() => {});
    vi.spyOn(useCareerStore.getState(), "initFirestoreSync").mockReturnValue(() => {});

    await handleAuthStateChange({
      uid: "uid_B",
      displayName: "User B",
      email: "b@example.com",
      photoURL: null,
    } as User);

    expect(migrateSpy).not.toHaveBeenCalled();
    expect(useDataStore.getState().accounts).toEqual([]);
    expect(mem.get("felys_local_owner_uid")).toBe("uid_B");
  });
});
