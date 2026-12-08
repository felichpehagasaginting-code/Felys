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
