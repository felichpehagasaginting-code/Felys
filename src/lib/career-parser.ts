import type {
  OpportunityType,
  WorkMode,
  OpportunityChecklistItem,
} from "@/types/career";
import { parseAmountIDR } from "@/lib/fio-skills-client";

export interface ParsedOpportunityDraft {
  company: string;
  role: string;
  type: OpportunityType;
  workMode: WorkMode;
  location?: string;
  deadline?: string;
  estimatedStipend?: number;
  applyUrl?: string;
  checklist: OpportunityChecklistItem[];
}

const MONTH_MAP: Record<string, number> = {
  januari: 0,
  jan: 0,
  februari: 1,
  feb: 1,
  maret: 2,
  mar: 2,
  april: 3,
  apr: 3,
  mei: 4,
  may: 4,
  juni: 5,
  jun: 5,
  juli: 6,
  jul: 6,
  agustus: 7,
  agu: 7,
  aug: 7,
  september: 8,
  sep: 8,
  oktober: 9,
  okt: 9,
  oct: 9,
  november: 10,
  nov: 10,
  desember: 11,
  des: 11,
  dec: 11,
};

function parseDeadlineFromText(text: string): string | undefined {
  // Format ISO YYYY-MM-DD
  const isoMatch = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (isoMatch) {
    const d = new Date(`${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}T23:59:00`);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }

  // Format Indonesia: "25 Desember 2026" atau "25 Des"
  const idMatch = text.match(
