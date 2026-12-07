import { describe, it, expect, beforeEach } from "vitest";
import { TelegramBotService } from "./telegram-bot.service";

describe("TelegramBotService", () => {
  beforeEach(() => {
    TelegramBotService._resetMemoryStore();
  });

  it("generates a valid 6-digit pairing code and verifies it", async () => {
    const code = await TelegramBotService.generatePairingCode("user-123");
    expect(code).toMatch(/^[0-9]{6}$/);

    const result = await TelegramBotService.verifyPairing(code, "chat-888");
    expect(result.success).toBe(true);
    expect(result.uid).toBe("user-123");

    // Once used, the code cannot be reused
    const reuse = await TelegramBotService.verifyPairing(code, "chat-888");
    expect(reuse.success).toBe(false);

    // Verify lookup & unpair
    expect(await TelegramBotService.isUserPaired("user-123")).toBe(true);
    expect(await TelegramBotService.getChatIdByUid("user-123")).toBe("chat-888");
    expect(await TelegramBotService.getUidByChatId("chat-888")).toBe("user-123");

    const unpairRes = await TelegramBotService.unpairUser("user-123");
    expect(unpairRes).toBe(true);
    expect(await TelegramBotService.isUserPaired("user-123")).toBe(false);
    expect(await TelegramBotService.getChatIdByUid("user-123")).toBeNull();
  });

  it("rejects expired pairing codes", async () => {
    const code = await TelegramBotService.generatePairingCode("user-expired");
    // Majukan waktu 11 menit
    const realNow = Date.now;
    Date.now = () => realNow() + 11 * 60 * 1000;
    try {
      const result = await TelegramBotService.verifyPairing(code, "chat-expired");
      expect(result.success).toBe(false);
      expect(result.message).toContain("kedaluwarsa");
    } finally {
      Date.now = realNow;
    }
  });

  it("limits pairing attempts per chat to prevent brute force", async () => {
    let lastMessage = "";
    for (let i = 0; i < 11; i++) {
      const res = await TelegramBotService.verifyPairing("000000", "chat-bruteforce");
      lastMessage = res.message;
    }
    expect(lastMessage).toContain("Terlalu banyak percobaan");
  });

  it("processes natural language expense message", async () => {
    const res = await TelegramBotService.processIncomingText("Makan siang geprek 18rb", "chat-888");
    expect(res.action).toBe("transaction_added");
    expect(res.replyText).toContain("Pengeluaran Berhasil Dicatat");
    expect(res.data?.amount).toBe(18000);
  });

  it("processes natural language task message", async () => {
    const res = await TelegramBotService.processIncomingText("Tugas kalkulus jumat jam 23:59", "chat-888");
    expect(res.action).toBe("task_added");
    expect(res.replyText).toContain("Tugas Berhasil Dijadwalkan");
    expect(res.data?.title).toContain("kalkulus");
  });

  it("processes bank mutation text", async () => {
    const text = "m-Transfer: BERHASIL 16/09 ke BCA 1234567890 AN BUDI Rp. 50.000,00";
    const res = await TelegramBotService.processIncomingText(text, "chat-888");
    expect(res.action).toBe("transaction_added");
    expect(res.replyText).toContain("Transaksi Mutasi Dicatat");
  });

  it("pairs through the /start deep-link payload and can /unlink", async () => {
    const code = await TelegramBotService.generatePairingCode("user-deeplink");

    const start = await TelegramBotService.processIncomingText(`/start ${code}`, "chat-deeplink");
    expect(start.action).toBe("paired");
    expect(await TelegramBotService.getUidByChatId("chat-deeplink")).toBe("user-deeplink");

    const unlink = await TelegramBotService.processIncomingText("/unlink", "chat-deeplink");
    expect(unlink.action).toBe("unpaired");
    expect(await TelegramBotService.getUidByChatId("chat-deeplink")).toBeNull();
  });
});
