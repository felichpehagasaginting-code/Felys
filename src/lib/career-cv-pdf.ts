"use client";

import type { PortfolioItem, CareerSkill } from "@/types/career";
import type { Course } from "@/types/academic";

export interface CvPdfInput {
  fullName: string;
  email?: string;
  targetRole: string;
  portfolio: PortfolioItem[];
  skills: CareerSkill[];
  courses: Course[];
}

/**
 * Generator Ringkasan CV ATS-Friendly (1 halaman A4) dengan lazy-loaded jsPDF.
 */
export async function exportCareerCvPdf(input: CvPdfInput): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  let y = 18;
  const left = 18;
  const maxWidth = 174;

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(28, 27, 26);
  doc.text(input.fullName || "Mahasiswa Felys", left, y);
  y += 6.5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(75, 85, 99);
  doc.text(
    [input.targetRole, input.email].filter(Boolean).join("  |  "),
    left,
    y
  );
  y += 5;

  doc.setDrawColor(59, 130, 246);
  doc.setLineWidth(0.6);
  doc.line(left, y, left + maxWidth, y);
  y += 8;

  const sectionHeader = (title: string) => {
    if (y > 265) {
      doc.addPage();
      y = 18;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(59, 130, 246);
    doc.text(title.toUpperCase(), left, y);
    y += 5.5;
    doc.setTextColor(28, 27, 26);
  };

  // 1. Skills
  if (input.skills.length > 0) {
    sectionHeader("Skills & Kompetensi");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    const grouped = input.skills
      .map((s) => `${s.name} (${s.level === "job_ready" ? "Mahir" : s.level === "intermediate" ? "Menengah" : "Dasar"})`)
      .join(" • ");
    const lines = doc.splitTextToSize(grouped, maxWidth);
    doc.text(lines, left, y);
    y += lines.length * 4.8 + 5;
  }

  // 2. Projects & Experience
  if (input.portfolio.length > 0) {
    sectionHeader("Proyek, Pengalaman & Sertifikat");
    for (const item of input.portfolio.slice(0, 8)) {
      if (y > 265) {
        doc.addPage();
        y = 18;
      }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      const headerLine = `${item.title}${item.organization ? ` — ${item.organization}` : ""}`;
      doc.text(headerLine, left, y);
      if (item.period) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(107, 114, 128);
        doc.text(item.period, left + maxWidth, y, { align: "right" });
        doc.setTextColor(28, 27, 26);
      }
      y += 4.5;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.3);
      const desc = doc.splitTextToSize(
        `${item.description}${item.impact ? ` Hasil: ${item.impact}` : ""}`,
        maxWidth
      );
      doc.text(desc, left, y);
      y += desc.length * 4.4;

      if (item.skills.length > 0) {
        doc.setFontSize(8.5);
        doc.setTextColor(75, 85, 99);
        doc.text(`Tech/Skill: ${item.skills.join(", ")}`, left, y);
        doc.setTextColor(28, 27, 26);
        y += 4.2;
      }
      y += 3;
    }
  }

  // 3. Relevant Coursework
  if (input.courses.length > 0) {
    sectionHeader("Mata Kuliah Relevan");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    const courseStr = input.courses
      .map((c) => `${c.name}${c.sks ? ` (${c.sks} SKS)` : ""}`)
      .join(" • ");
    const lines = doc.splitTextToSize(courseStr, maxWidth);
    doc.text(lines, left, y);
  }

  const safeName = (input.fullName || "felys").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  doc.save(`cv-${safeName}.pdf`);
}
