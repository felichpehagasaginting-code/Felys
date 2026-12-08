"use client";

import React, { useState } from "react";
import {
  Briefcase,
  Calendar,
  ExternalLink,
  Pencil,
  Trash2,
  AlertTriangle,
  Wallet,
  CheckCircle2,
  Clock,
} from "lucide-react";
import type { CareerOpportunity, OpportunityStage } from "@/types/career";
import { useCareerStore } from "@/stores/use-career-store";
import { useDataStore } from "@/stores/use-data-store";
import { detectClassScheduleConflicts } from "@/server/services/career-readiness.service";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { formatCurrencyIDR, formatDateRelative, cn } from "@/lib/utils";
import { triggerHaptic } from "@/lib/haptics";
import { toast } from "sonner";

const TYPE_LABELS: Record<CareerOpportunity["type"], string> = {
  internship: "Magang",
  scholarship: "Beasiswa",
  competition: "Lomba",
  part_time: "Part-Time",
  full_time: "Full-Time",
};

const STAGE_CONFIG: Record<
  OpportunityStage,
  { label: string; pillClass: string }
> = {
  wishlist: { label: "Wishlist", pillClass: "bg-black/5 dark:bg-white/10 text-muted" },
  applied: { label: "Applied", pillClass: "bg-[#E8F1FF] dark:bg-[#1E2B42] text-[#2563EB] dark:text-[#60A5FA]" },
  test_interview: { label: "Tes / Interview", pillClass: "bg-[#FFF3DC] dark:bg-[#3A2E1A] text-[#C97A12] dark:text-[#FFC978]" },
  offer: { label: "Offer", pillClass: "bg-[#EDE5FF] dark:bg-[#35284A] text-[#7C5CFA]" },
  accepted: { label: "Diterima", pillClass: "bg-[#E0FBF2] dark:bg-[#1C332B] text-[#1F8766] dark:text-[#7FE3C0]" },
  rejected: { label: "Ditolak", pillClass: "bg-[#FFE8EA] dark:bg-[#3A1E24] text-[#D93D4A]" },
};

interface OpportunityCardProps {
  opportunity: CareerOpportunity;
  onEdit: (opp: CareerOpportunity) => void;
}

export function OpportunityCard({ opportunity, onEdit }: OpportunityCardProps) {
  const {
    updateOpportunityStage,
    toggleChecklistItem,
    deleteOpportunity,
    updateOpportunity,
  } = useCareerStore();
  const { courses, addTransaction, categories } = useDataStore();
  const [isConfirmDelete, setIsConfirmDelete] = useState(false);
  const [isSyncingFinance, setIsSyncingFinance] = useState(false);

  const stageInfo = STAGE_CONFIG[opportunity.stage];
  const classConflicts = detectClassScheduleConflicts(
    opportunity.interviewDate,
    courses,
    opportunity.interviewDurationMinutes || 60
  );

  const doneCount = opportunity.checklist.filter((c) => c.isDone).length;
  const totalCount = opportunity.checklist.length;

  const handleSyncStipendToFinance = async () => {
    if (!opportunity.estimatedStipend || opportunity.estimatedStipend <= 0 || isSyncingFinance) {
      return;
    }
    setIsSyncingFinance(true);
    try {
      const incomeCat =
        categories.find(
          (c) =>
            c.type === "income" &&
            (c.name.toLowerCase().includes("gaji") ||
              c.name.toLowerCase().includes("beasiswa"))
        ) || categories.find((c) => c.type === "income");

      await addTransaction({
        type: "income",
        amount: opportunity.estimatedStipend,
        categoryId: incomeCat?.id || "cat_income_salary",
        categoryName: incomeCat?.name || "Gaji / Magang",
        note: `Uang saku ${opportunity.role} — ${opportunity.company}`,
        date: new Date().toISOString(),
      });
      await updateOpportunity(opportunity.id, { stipendSyncedToFinance: true });
      triggerHaptic("success");
      toast.success(
        `Pemasukan ${formatCurrencyIDR(opportunity.estimatedStipend)} tercatat ke Mode Keuangan!`
      );
    } catch {
      toast.error("Gagal mencatat uang saku ke Keuangan.");
    } finally {
      setIsSyncingFinance(false);
    }
  };

  return (
    <>
      <div className="p-4 sm:p-5 rounded-3xl bg-surface border border-border shadow-soft hover:shadow-card transition-all space-y-3">
        {/* Top badges + actions */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full bg-[#E8F1FF] dark:bg-[#1E2B42] text-[#2563EB] dark:text-[#60A5FA] text-[10px] font-bold">
              {TYPE_LABELS[opportunity.type]}
            </span>
            <span className={cn("px-2.5 py-0.5 rounded-full text-[10px] font-bold", stageInfo.pillClass)}>
              {stageInfo.label}
            </span>
            {opportunity.workMode && (
              <span className="px-2 py-0.5 rounded-full bg-background border border-border text-[10px] font-semibold text-muted uppercase">
                {opportunity.workMode}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {opportunity.applyUrl && (
              <a
                href={opportunity.applyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded-lg text-muted hover:text-[#3B82F6] hover:bg-black/5"
                title="Buka portal lowongan"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={() => onEdit(opportunity)}
              className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-black/5"
              title="Edit peluang"
              aria-label="Edit peluang"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsConfirmDelete(true)}
              className="p-1.5 rounded-lg text-muted hover:text-[#FF7A85] hover:bg-red-50 dark:hover:bg-red-950/30"
              title="Hapus peluang"
              aria-label="Hapus peluang"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Role & Company */}
        <div>
          <h3 className="text-sm sm:text-base font-extrabold text-foreground leading-snug">
            {opportunity.role}
          </h3>
          <p className="text-xs font-semibold text-muted flex items-center gap-1.5 mt-0.5">
            <Briefcase className="w-3.5 h-3.5 text-[#3B82F6]" />
            <span>{opportunity.company}</span>
            {opportunity.estimatedStipend ? (
              <span className="text-[#1F8766] dark:text-[#7FE3C0] font-bold ml-1">
                • {formatCurrencyIDR(opportunity.estimatedStipend)}/bln
              </span>
            ) : null}
          </p>
        </div>

        {/* Dates & Class Clash Alert */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
          {opportunity.deadline && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-background border border-border">
              <Calendar className="w-3 h-3 text-[#3B82F6]" />
              Deadline: {formatDateRelative(opportunity.deadline)}
            </span>
          )}
          {opportunity.interviewDate && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FFF3DC] dark:bg-[#3A2E1A] text-[#B86B14] dark:text-[#FFC978] font-semibold">
              <Clock className="w-3 h-3" />
              Tes/Interview: {formatDateRelative(opportunity.interviewDate)}
            </span>
          )}
        </div>

        {classConflicts.length > 0 && (
          <div className="p-2.5 rounded-xl bg-[#FFF1F2] dark:bg-[#3A1E24] border border-[#FF7A85]/50 text-[11px] text-[#D93D4A] dark:text-[#FF9AA2] font-semibold flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>
              Bentrok kuliah: {classConflicts[0].courseName} ({classConflicts[0].startTime}–{classConflicts[0].endTime})
            </span>
          </div>
        )}

        {/* Interactive Checklist */}
        {totalCount > 0 && (
          <div className="space-y-1 pt-1 border-t border-border/60">
            <div className="flex items-center justify-between text-[10px] font-bold text-muted">
              <span>Berkas Lamaran</span>
              <span>
                {doneCount}/{totalCount} siap
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {opportunity.checklist.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic("light");
                    toggleChecklistItem(opportunity.id, c.id);
                  }}
                  className={cn(
                    "inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold border transition-all",
                    c.isDone
                      ? "bg-[#E0FBF2] dark:bg-[#1C332B] border-[#37B98F]/40 text-[#1F8766] dark:text-[#7FE3C0]"
                      : "bg-background border-border text-muted hover:text-foreground"
                  )}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Bottom: Quick stage selector + Tri-mode Finance sync button */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60">
          <select
            value={opportunity.stage}
            aria-label="Ubah tahap lamaran"
            onChange={(e) => {
              triggerHaptic("light");
              updateOpportunityStage(opportunity.id, e.target.value as OpportunityStage);
            }}
            className="bg-background border border-border rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          >
            <option value="wishlist">Tahap: Wishlist</option>
            <option value="applied">Tahap: Applied</option>
            <option value="test_interview">Tahap: Tes / Interview</option>
            <option value="offer">Tahap: Offer</option>
            <option value="accepted">Tahap: Diterima</option>
            <option value="rejected">Tahap: Ditolak</option>
          </select>

          {opportunity.stage === "accepted" &&
            opportunity.estimatedStipend &&
            opportunity.estimatedStipend > 0 &&
            !opportunity.stipendSyncedToFinance && (
              <button
                type="button"
                disabled={isSyncingFinance}
                onClick={handleSyncStipendToFinance}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#37B98F] text-white text-[11px] font-bold hover:opacity-90 disabled:opacity-50"
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>Catat Uang Saku ke Keuangan</span>
              </button>
            )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={isConfirmDelete}
        onClose={() => setIsConfirmDelete(false)}
        onConfirm={async () => {
          await deleteOpportunity(opportunity.id);
          toast.info(`Peluang "${opportunity.role}" dihapus.`);
        }}
        title="Hapus Peluang Karier?"
        description={`Lamaran "${opportunity.role}" di ${opportunity.company} akan dihapus dari pipeline.`}
      />
    </>
  );
}
