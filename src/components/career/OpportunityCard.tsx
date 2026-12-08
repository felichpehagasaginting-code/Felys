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
