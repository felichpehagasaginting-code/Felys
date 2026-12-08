"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { Modal, ModalContent } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useCareerStore } from "@/stores/use-career-store";
import { useDataStore } from "@/stores/use-data-store";
import { parseCareerOpportunityText } from "@/lib/career-parser";
import {
  detectClassScheduleConflicts,
  suggestFreeSlotsForDay,
} from "@/server/services/career-readiness.service";
import { useUnsavedChanges } from "@/lib/use-unsaved-changes";
import { getUserFriendlyError } from "@/lib/error-messages";
import { triggerHaptic } from "@/lib/haptics";
import type {
  CareerOpportunity,
  OpportunityChecklistItem,
  OpportunityStage,
  OpportunityType,
  WorkMode,
} from "@/types/career";
import {
  Sparkles,
  Check,
  AlertTriangle,
  Camera,
  Loader2,
  Plus,
  Trash2,
  ClipboardPaste,
} from "lucide-react";
import { toast } from "sonner";

interface OpportunityFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  opportunityToEdit?: CareerOpportunity | null;
}

const DEFAULT_CHECKLIST: OpportunityChecklistItem[] = [
  { id: "chk_cv", label: "CV / Resume terbaru", isDone: false },
  { id: "chk_port", label: "Portofolio / GitHub relevan", isDone: false },
];

function toLocalDatetimeInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

export function OpportunityFormModal({
  isOpen,
  onClose,
  opportunityToEdit,
}: OpportunityFormModalProps) {
  const { addOpportunity, updateOpportunity } = useCareerStore();
  const { courses } = useDataStore();

  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [type, setType] = useState<OpportunityType>("internship");
  const [stage, setStage] = useState<OpportunityStage>("wishlist");
  const [workMode, setWorkMode] = useState<WorkMode>("hybrid");
