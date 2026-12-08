import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  Unsubscribe,
} from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type {
  CareerOpportunity,
  PortfolioItem,
  CareerSkill,
} from "@/types/career";

function cleanData<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out as Partial<T>;
}

export const CareerRepo = {
  // --- OPPORTUNITIES ---
  subscribeOpportunities(
    userId: string,
    cb: (items: CareerOpportunity[]) => void
  ): Unsubscribe {
    const ref = collection(db, "users", userId, "career_opportunities");
    return onSnapshot(
      ref,
      (snap) => {
        const list: CareerOpportunity[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<CareerOpportunity, "id">),
          id: d.id,
        }));
        cb(list);
      },
      (err) => console.warn("Career opportunities listener error:", err)
    );
  },

  async saveOpportunity(userId: string, item: CareerOpportunity): Promise<void> {
    const ref = doc(db, "users", userId, "career_opportunities", item.id);
    const { id: _id, ...rest } = item;
    await setDoc(ref, cleanData(rest as Record<string, unknown>), { merge: true });
  },

  async deleteOpportunity(userId: string, id: string): Promise<void> {
    await deleteDoc(doc(db, "users", userId, "career_opportunities", id));
  },

  // --- PORTFOLIO ---
  subscribePortfolio(userId: string, cb: (items: PortfolioItem[]) => void): Unsubscribe {
    const ref = collection(db, "users", userId, "career_portfolio");
    return onSnapshot(
      ref,
      (snap) => {
        const list: PortfolioItem[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<PortfolioItem, "id">),
          id: d.id,
        }));
        cb(list);
      },
      (err) => console.warn("Career portfolio listener error:", err)
    );
  },

  async savePortfolio(userId: string, item: PortfolioItem): Promise<void> {
    const ref = doc(db, "users", userId, "career_portfolio", item.id);
    const { id: _id, ...rest } = item;
    await setDoc(ref, cleanData(rest as Record<string, unknown>), { merge: true });
  },

  async deletePortfolio(userId: string, id: string): Promise<void> {
    await deleteDoc(doc(db, "users", userId, "career_portfolio", id));
  },

  // --- SKILLS ---
  subscribeSkills(userId: string, cb: (items: CareerSkill[]) => void): Unsubscribe {
    const ref = collection(db, "users", userId, "career_skills");
    return onSnapshot(
      ref,
      (snap) => {
        const list: CareerSkill[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<CareerSkill, "id">),
          id: d.id,
        }));
        cb(list);
      },
      (err) => console.warn("Career skills listener error:", err)
    );
  },

  async saveSkill(userId: string, item: CareerSkill): Promise<void> {
    const ref = doc(db, "users", userId, "career_skills", item.id);
    const { id: _id, ...rest } = item;
    await setDoc(ref, cleanData(rest as Record<string, unknown>), { merge: true });
  },

  async deleteSkill(userId: string, id: string): Promise<void> {
    await deleteDoc(doc(db, "users", userId, "career_skills", id));
  },

  // --- TARGET ROLE ---
  subscribeTargetRole(userId: string, cb: (role: string) => void): Unsubscribe {
    const ref = doc(db, "users", userId);
    return onSnapshot(
      ref,
      (snap) => {
        const data = snap.data();
        if (typeof data?.careerTargetRole === "string") {
          cb(data.careerTargetRole);
        }
      },
      (err) => console.warn("Career targetRole listener error:", err)
    );
  },

  async saveTargetRole(userId: string, role: string): Promise<void> {
    await setDoc(
      doc(db, "users", userId),
      { careerTargetRole: role.trim(), updatedAt: new Date().toISOString() },
      { merge: true }
    );
  },
};
