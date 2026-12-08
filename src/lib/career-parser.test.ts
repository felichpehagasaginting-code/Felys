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
