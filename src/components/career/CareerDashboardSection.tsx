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
          <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#3B82F6] transition-all duration-500"
              style={{ width: `${readiness.score}%` }}
            />
          </div>
        </div>

        <Link
          href="/career"
          className="p-5 rounded-3xl bg-surface border border-border shadow-soft hover:border-[#3B82F6]/50 transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted uppercase tracking-wider">
              Pipeline Aktif
            </span>
            <Briefcase className="w-4 h-4 text-[#3B82F6]" />
          </div>
          <div className="mt-2">
            <span className="text-3xl font-extrabold text-foreground">{activeOpps.length}</span>
            <p className="text-xs text-muted mt-0.5">
              {interviewOpps.length} tahap Tes/Interview atau Offer
            </p>
          </div>
        </Link>

        <Link
          href="/career/portfolio"
          className="p-5 rounded-3xl bg-surface border border-border shadow-soft hover:border-[#3B82F6]/50 transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted uppercase tracking-wider">
              Portofolio &amp; Skill
            </span>
            <FolderKanban className="w-4 h-4 text-[#3B82F6]" />
          </div>
          <div className="mt-2">
            <span className="text-3xl font-extrabold text-foreground">
              {portfolio.length} <span className="text-sm font-semibold text-muted">item</span>
            </span>
            <p className="text-xs text-muted mt-0.5">{skills.length} skill di roadmap</p>
          </div>
        </Link>
      </div>

      {/* 2. Tri-Mode Insights (Bentrok Kuliah, Deadline & Proyeksi Uang Saku) */}
      {triInsights.length > 0 && (
        <div className="space-y-2.5">
          {triInsights.map((ins) => (
            <div
              key={ins.id}
              className={`p-4 rounded-2xl border flex items-start gap-3 ${
                ins.severity === "urgent"
                  ? "bg-[#FFF1F2] dark:bg-[#3A1E24] border-[#FF7A85]/60"
                  : ins.severity === "warning"
                    ? "bg-[#FFF7E6] dark:bg-[#382C19] border-[#FFC978]/60"
                    : "bg-[#E8F1FF]/60 dark:bg-[#1C283B] border-[#3B82F6]/30"
              }`}
            >
              {ins.severity === "urgent" ? (
                <AlertTriangle className="w-4 h-4 text-[#D93D4A] shrink-0 mt-0.5" />
              ) : (
                <Sparkles className="w-4 h-4 text-[#3B82F6] shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-foreground">{ins.title}</p>
                <p className="text-xs text-muted mt-0.5 leading-relaxed">{ins.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3. Recent Opportunities */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-extrabold text-foreground flex items-center gap-2">
            <Award className="w-5 h-5 text-[#3B82F6]" />
            <span>Peluang &amp; Lamaran Terbaru</span>
          </h2>
          <Link
            href="/career"
            className="text-xs font-bold text-[#3B82F6] hover:underline inline-flex items-center gap-1"
          >
            <span>Lihat Semua</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {activeOpps.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeOpps.slice(0, 4).map((opp) => (
              <OpportunityCard key={opp.id} opportunity={opp} onEdit={onEditOpportunity} />
            ))}
          </div>
        ) : (
          <div className="p-8 text-center rounded-3xl bg-surface border border-border border-dashed space-y-3">
            <p className="text-sm font-bold text-foreground">
              Belum ada peluang magang, beasiswa, atau lomba tercatat
            </p>
            <p className="text-xs text-muted max-w-md mx-auto">
              Mulai catat lowongan lewat Smart Capture (paste teks WA/IG / OCR poster), jelajahi tab Explore, atau langsung suruh Fio AI!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button size="sm" variant="career" onClick={onOpenNewOpportunity} className="rounded-xl">
                <Plus className="w-4 h-4" />
                <span>Tambah Peluang Pertama</span>
              </Button>
              <Link href="/career">
                <Button size="sm" variant="secondary" className="rounded-xl">
                  Explore Peluang Publik
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
