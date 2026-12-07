import { describe, it, expect } from "vitest";
import { detectSkillIntent } from "./fio-skills-client";

describe("detectSkillIntent CRUD bypass", () => {
  it("returns null for CRUD commands so they reach Fio AI tool calling", () => {
    expect(detectSkillIntent("Ubah saldo Superbank jadi 15.558.000")).toBeNull();
    expect(detectSkillIntent("Catat beli kopi 25rb pakai GoPay")).toBeNull();
    expect(detectSkillIntent("Hapus transaksi kopi 25rb")).toBeNull();
    expect(detectSkillIntent("Transfer 200rb dari BCA ke GoPay")).toBeNull();
    expect(detectSkillIntent("Tambah tugas Makalah AI deadline jumat")).toBeNull();
    expect(detectSkillIntent("Tandai tugas Grafika selesai")).toBeNull();
  });

  it("still detects read-only skill intents for advice queries", () => {
    expect(detectSkillIntent("Boleh jajan kopi 35rb gak?")?.skill).toBe("can-i-spend");
    expect(detectSkillIntent("Fio, buatkan rencana cicil tugas")?.skill).toBe("plan-tasks");
    expect(detectSkillIntent("Fio, simulasi hemat 50% jajan")?.skill).toBe("simulate-saving");
  });
});
