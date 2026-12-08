import { describe, it, expect } from "vitest";
import { parseCareerOpportunityText } from "./career-parser";

describe("parseCareerOpportunityText", () => {
  it("extracts internship details, stipend, deadline, URL, and checklist from WA/IG text", () => {
    const sample = `
      Lowongan: Frontend Engineer Intern di Tokopedia
      Mode: Remote / WFH
      Uang saku: 3,5jt / bulan
      Deadline: 25 Desember 2026
      Syarat: CV, Portofolio GitHub, dan Transkrip Nilai
      Daftar di https://careers.tokopedia.com/intern
    `;

    const res = parseCareerOpportunityText(sample);
    expect(res.type).toBe("internship");
    expect(res.workMode).toBe("remote");
    expect(res.company).toContain("Tokopedia");
    expect(res.estimatedStipend).toBe(3_500_000);
    expect(res.applyUrl).toBe("https://careers.tokopedia.com/intern");
    expect(res.deadline).toBeTruthy();
    expect(res.checklist.length).toBeGreaterThanOrEqual(3);
  });

  it("detects scholarship type accurately", () => {
    const res = parseCareerOpportunityText(
      "Beasiswa Djarum Plus 2026 - wajib esai & surat rekomendasi. Deadline 2026-12-30."
    );
    expect(res.type).toBe("scholarship");
    expect(res.deadline).toContain("2026-12-30");
  });
});
