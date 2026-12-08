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
