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
