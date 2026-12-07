import { describe, it, expect } from "vitest";
import { formatSyncContextLabel, getUserFriendlyError } from "./error-messages";

describe("formatSyncContextLabel", () => {
  it("maps known sync actions to Indonesian user-friendly phrases", () => {
    expect(formatSyncContextLabel("addTransaction")).toBe("menyimpan transaksi");
    expect(formatSyncContextLabel("deleteTask")).toBe("menghapus tugas");
  });

  it("formats unknown camelCase contexts gracefully", () => {
    expect(formatSyncContextLabel("syncProfileSettings")).toBe("sync profile settings");
  });
});

describe("getUserFriendlyError", () => {
  it("explains network errors with retry advice", () => {
    const res = getUserFriendlyError(new Error("Failed to fetch"), "menyimpan tugas");
    expect(res.title).toContain("koneksi terputus");
    expect(res.isRetryable).toBe(true);
  });

  it("explains auth errors without suggesting retry", () => {
    const res = getUserFriendlyError(new Error("401 Unauthorized"), "mengunduh backup");
    expect(res.title).toContain("Sesi login");
    expect(res.isRetryable).toBe(false);
  });

  it("preserves concise user-facing error messages", () => {
    const res = getUserFriendlyError(new Error("Nominal harus lebih dari 0."), "mencatat transaksi");
    expect(res.description).toBe("Nominal harus lebih dari 0.");
    expect(res.isRetryable).toBe(true);
  });

  it("hides raw technical JS errors behind a safe fallback", () => {
    const res = getUserFriendlyError(new Error("TypeError: Cannot read properties of undefined"), "menyimpan");
    expect(res.description).not.toContain("TypeError");
  });
});
