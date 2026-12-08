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
