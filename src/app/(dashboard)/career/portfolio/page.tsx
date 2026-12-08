"use client";

import React, { useState } from "react";
import {
  FolderKanban,
  Plus,
  FileText,
  GraduationCap,
  ExternalLink,
  Trash2,
  Sparkles,
} from "lucide-react";
import { useCareerStore } from "@/stores/use-career-store";
import { useDataStore } from "@/stores/use-data-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { CareerNavTabs } from "@/components/career/CareerNavTabs";
import { Modal, ModalContent } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { exportCareerCvPdf } from "@/lib/career-cv-pdf";
import type { PortfolioCategory, PortfolioItem } from "@/types/career";
import { toast } from "sonner";

const CATEGORY_LABELS: Record<PortfolioCategory, string> = {
  project: "Proyek",
  organization: "Organisasi",
  certificate: "Sertifikat",
  award: "Penghargaan",
};

export default function CareerPortfolioPage() {
  const { portfolio, skills, targetRole, addPortfolioItem, deletePortfolioItem } =
    useCareerStore();
  const { tasks, courses } = useDataStore();
  const { user, cachedDisplayName } = useAuthStore();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
