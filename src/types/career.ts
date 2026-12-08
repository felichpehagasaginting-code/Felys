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
