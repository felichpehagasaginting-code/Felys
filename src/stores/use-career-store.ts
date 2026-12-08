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
}

export const useCareerStore = create<CareerState>((set, get) => ({
  opportunities: loadLocal<CareerOpportunity[]>(KEYS.opportunities, []),
  portfolio: loadLocal<PortfolioItem[]>(KEYS.portfolio, []),
  skills: loadLocal<CareerSkill[]>(KEYS.skills, []),
  targetRole: loadLocal<string>(KEYS.targetRole, "Software Engineer / Tech Intern"),
  isFirestoreReady: false,

  initFirestoreSync: (userId: string) => {
    set({ isFirestoreReady: false });
    const ready = new Set<string>();
    const mark = (ch: string) => {
      ready.add(ch);
      if (ready.size >= 3 && !get().isFirestoreReady) {
        set({ isFirestoreReady: true });
      }
    };

    const timer = setTimeout(() => {
      if (!get().isFirestoreReady) set({ isFirestoreReady: true });
    }, 3000);

    const u1 = CareerRepo.subscribeOpportunities(userId, (opportunities) => {
      set({ opportunities });
      saveLocal(KEYS.opportunities, opportunities);
      mark("opps");
    });
    const u2 = CareerRepo.subscribePortfolio(userId, (portfolio) => {
      set({ portfolio });
      saveLocal(KEYS.portfolio, portfolio);
      mark("port");
    });
    const u3 = CareerRepo.subscribeSkills(userId, (skills) => {
      set({ skills });
      saveLocal(KEYS.skills, skills);
      mark("skills");
    });
    const u4 = CareerRepo.subscribeTargetRole(userId, (targetRole) => {
      if (targetRole) {
        set({ targetRole });
        saveLocal(KEYS.targetRole, targetRole);
      }
    });

    return () => {
      clearTimeout(timer);
      u1();
      u2();
      u3();
      u4();
    };
  },

  resetCareerStore: () => {
    set({
      opportunities: [],
      portfolio: [],
      skills: [],
      targetRole: "Software Engineer / Tech Intern",
      isFirestoreReady: false,
    });
    if (typeof window !== "undefined") {
      try {
        Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
      } catch {
        // ignore
      }
    }
  },

  setTargetRole: async (role) => {
    const clean = role.trim();
    if (!clean) return;
    set({ targetRole: clean });
    saveLocal(KEYS.targetRole, clean);
    const uid = getCurrentUserId();
    if (uid) {
      await CareerRepo.saveTargetRole(uid, clean).catch((e) =>
        console.warn("[Career sync] setTargetRole:", e)
      );
    }
  },

  addOpportunity: async (data) => {
    const nowIso = new Date().toISOString();
    const item: CareerOpportunity = {
      ...data,
      id: `opp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const next = [item, ...get().opportunities];
    set({ opportunities: next });
    saveLocal(KEYS.opportunities, next);
    const uid = getCurrentUserId();
    if (uid) {
      await CareerRepo.saveOpportunity(uid, item);
    }
    return item;
  },

  updateOpportunity: async (id, updates) => {
    const nowIso = new Date().toISOString();
    let target: CareerOpportunity | undefined;
    const next = get().opportunities.map((o) => {
      if (o.id !== id) return o;
      target = { ...o, ...updates, updatedAt: nowIso };
      return target;
    });
    set({ opportunities: next });
    saveLocal(KEYS.opportunities, next);
    const uid = getCurrentUserId();
    if (uid && target) {
      await CareerRepo.saveOpportunity(uid, target);
    }
  },

  updateOpportunityStage: async (id, stage) => {
    await get().updateOpportunity(id, { stage });
  },

  toggleChecklistItem: async (opportunityId, itemId) => {
    const opp = get().opportunities.find((o) => o.id === opportunityId);
    if (!opp) return;
    const checklist = opp.checklist.map((c) =>
      c.id === itemId ? { ...c, isDone: !c.isDone } : c
    );
    await get().updateOpportunity(opportunityId, { checklist });
  },

  deleteOpportunity: async (id) => {
    const next = get().opportunities.filter((o) => o.id !== id);
    set({ opportunities: next });
    saveLocal(KEYS.opportunities, next);
    const uid = getCurrentUserId();
    if (uid) {
      await CareerRepo.deleteOpportunity(uid, id);
    }
  },

  addPortfolioItem: async (data) => {
    const nowIso = new Date().toISOString();
    const item: PortfolioItem = {
      ...data,
      id: `port_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const next = [item, ...get().portfolio];
    set({ portfolio: next });
    saveLocal(KEYS.portfolio, next);
    const uid = getCurrentUserId();
    if (uid) {
      await CareerRepo.savePortfolio(uid, item);
    }
    return item;
  },

  updatePortfolioItem: async (id, updates) => {
    const nowIso = new Date().toISOString();
    let target: PortfolioItem | undefined;
    const next = get().portfolio.map((p) => {
      if (p.id !== id) return p;
      target = { ...p, ...updates, updatedAt: nowIso };
      return target;
    });
    set({ portfolio: next });
    saveLocal(KEYS.portfolio, next);
    const uid = getCurrentUserId();
    if (uid && target) {
      await CareerRepo.savePortfolio(uid, target);
    }
  },

  deletePortfolioItem: async (id) => {
    const next = get().portfolio.filter((p) => p.id !== id);
    set({ portfolio: next });
    saveLocal(KEYS.portfolio, next);
    const uid = getCurrentUserId();
    if (uid) {
      await CareerRepo.deletePortfolio(uid, id);
    }
  },

  addSkill: async (data) => {
    const item: CareerSkill = {
      ...data,
      id: `skill_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      updatedAt: new Date().toISOString(),
    };
    const next = [item, ...get().skills];
    set({ skills: next });
    saveLocal(KEYS.skills, next);
    const uid = getCurrentUserId();
    if (uid) {
      await CareerRepo.saveSkill(uid, item);
    }
    return item;
  },

  updateSkill: async (id, updates) => {
    const nowIso = new Date().toISOString();
    let target: CareerSkill | undefined;
    const next = get().skills.map((s) => {
      if (s.id !== id) return s;
      target = { ...s, ...updates, updatedAt: nowIso };
      return target;
    });
    set({ skills: next });
    saveLocal(KEYS.skills, next);
    const uid = getCurrentUserId();
    if (uid && target) {
      await CareerRepo.saveSkill(uid, target);
    }
  },

  logSkillHours: async (id, deltaHours) => {
    const skill = get().skills.find((s) => s.id === id);
    if (!skill) return;
    const nextHours = Math.max(0, Number(skill.loggedHours || 0) + deltaHours);
    const ratio = skill.targetHours > 0 ? nextHours / skill.targetHours : 0;
    const autoLevel =
      ratio >= 1 ? "job_ready" : ratio >= 0.45 ? "intermediate" : skill.level;
    await get().updateSkill(id, { loggedHours: nextHours, level: autoLevel });
  },

  deleteSkill: async (id) => {
    const next = get().skills.filter((s) => s.id !== id);
    set({ skills: next });
    saveLocal(KEYS.skills, next);
    const uid = getCurrentUserId();
    if (uid) {
      await CareerRepo.deleteSkill(uid, id);
    }
  },
}));
