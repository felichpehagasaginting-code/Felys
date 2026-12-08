export type AppMode = "academic" | "finance" | "career";

export type OpportunityType =
  | "internship"
  | "scholarship"
  | "competition"
  | "part_time"
  | "full_time";

export type OpportunityStage =
  | "wishlist"
  | "applied"
  | "test_interview"
  | "offer"
  | "accepted"
  | "rejected";

export type WorkMode = "onsite" | "hybrid" | "remote";

export interface OpportunityChecklistItem {
  id: string;
  label: string;
  isDone: boolean;
}

export interface CareerOpportunity {
  id: string;
  company: string;
  role: string;
  type: OpportunityType;
  stage: OpportunityStage;
  location?: string | null;
  workMode?: WorkMode;
  deadline?: string | null; // ISO string
  interviewDate?: string | null; // ISO string (checked against class schedule!)
  interviewDurationMinutes?: number; // default 60
  estimatedStipend?: number | null; // IDR per bulan
  applyUrl?: string | null;
  notes?: string | null;
  checklist: OpportunityChecklistItem[];
  stipendSyncedToFinance?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PortfolioCategory = "project" | "organization" | "certificate" | "award";

export interface PortfolioItem {
  id: string;
  title: string;
  category: PortfolioCategory;
  organization?: string | null;
  role?: string | null;
  period?: string | null;
  description: string;
  impact?: string | null;
  skills: string[];
  link?: string | null;
  sourceTaskId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SkillLevel = "beginner" | "intermediate" | "job_ready";

export interface CareerSkill {
  id: string;
  name: string;
  category: string;
  level: SkillLevel;
  targetHours: number;
  loggedHours: number;
  notes?: string | null;
  updatedAt: string;
}

export interface ClassScheduleConflict {
  courseId: string;
  courseName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room?: string;
}

export interface CareerReadinessSummary {
  score: number; // 0 - 100
  skillScore: number;
  portfolioScore: number;
  checklistScore: number;
  pipelineScore: number;
  label: "Baru Mulai" | "Berkembang" | "Siap Magang" | "Sangat Siap";
}
