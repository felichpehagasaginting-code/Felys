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
