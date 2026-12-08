"use client";

import { create } from "zustand";
import type {
  CareerOpportunity,
  OpportunityStage,
  PortfolioItem,
  CareerSkill,
} from "@/types/career";
import { CareerRepo } from "@/lib/firebase/repos/career.repo";
import {
  getCurrentUserId,
  loadLocal,
  saveLocal,
} from "@/stores/slices/store-helpers";

const KEYS = {
  opportunities: "felys_career_opportunities",
  portfolio: "felys_career_portfolio",
  skills: "felys_career_skills",
  targetRole: "felys_career_target_role",
};

interface CareerState {
  opportunities: CareerOpportunity[];
  portfolio: PortfolioItem[];
  skills: CareerSkill[];
  targetRole: string;
  isFirestoreReady: boolean;

  initFirestoreSync: (userId: string) => () => void;
  resetCareerStore: () => void;

  setTargetRole: (role: string) => Promise<void>;

  addOpportunity: (
    data: Omit<CareerOpportunity, "id" | "createdAt" | "updatedAt">
  ) => Promise<CareerOpportunity>;
  updateOpportunity: (
    id: string,
    updates: Partial<CareerOpportunity>
  ) => Promise<void>;
  updateOpportunityStage: (id: string, stage: OpportunityStage) => Promise<void>;
  toggleChecklistItem: (opportunityId: string, itemId: string) => Promise<void>;
  deleteOpportunity: (id: string) => Promise<void>;

  addPortfolioItem: (
    data: Omit<PortfolioItem, "id" | "createdAt" | "updatedAt">
  ) => Promise<PortfolioItem>;
  updatePortfolioItem: (
    id: string,
    updates: Partial<PortfolioItem>
  ) => Promise<void>;
  deletePortfolioItem: (id: string) => Promise<void>;

  addSkill: (data: Omit<CareerSkill, "id" | "updatedAt">) => Promise<CareerSkill>;
  updateSkill: (id: string, updates: Partial<CareerSkill>) => Promise<void>;
  logSkillHours: (id: string, deltaHours: number) => Promise<void>;
  deleteSkill: (id: string) => Promise<void>;
