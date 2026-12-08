"use client";

import React from "react";
import Link from "next/link";
import {
  Briefcase,
  FolderKanban,
  Award,
  ArrowRight,
  AlertTriangle,
  Sparkles,
  Plus,
} from "lucide-react";
import { useCareerStore } from "@/stores/use-career-store";
import { useDataStore } from "@/stores/use-data-store";
import {
  calculateCareerReadiness,
  buildTriModeCareerInsights,
} from "@/server/services/career-readiness.service";
import { Button } from "@/components/ui/Button";
import { OpportunityCard } from "./OpportunityCard";
import type { CareerOpportunity } from "@/types/career";

interface CareerDashboardSectionProps {
  onOpenNewOpportunity: () => void;
  onEditOpportunity: (opp: CareerOpportunity) => void;
}

export function CareerDashboardSection({
  onOpenNewOpportunity,
  onEditOpportunity,
}: CareerDashboardSectionProps) {
  const { opportunities, portfolio, skills, targetRole } = useCareerStore();
  const { tasks, courses, savingsGoals } = useDataStore();

  const readiness = calculateCareerReadiness(opportunities, portfolio, skills);
  const triInsights = buildTriModeCareerInsights(opportunities, tasks, courses, savingsGoals);

  const activeOpps = opportunities.filter((o) => o.stage !== "rejected");
  const interviewOpps = activeOpps.filter(
    (o) => o.stage === "test_interview" || o.stage === "offer"
  );

  return (
    <div className="space-y-6">
      {/* 1. Readiness & Quick Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl bg-surface border border-border shadow-soft space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted uppercase tracking-wider">
              Career Readiness
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#E8F1FF] dark:bg-[#1E2B42] text-[#2563EB] dark:text-[#60A5FA] text-[10px] font-extrabold">
              {readiness.label}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-[#3B82F6]">{readiness.score}%</span>
            <span className="text-xs text-muted truncate">{targetRole}</span>
          </div>
