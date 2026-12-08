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

