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
  const [itemToDelete, setItemToDelete] = useState<PortfolioItem | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<PortfolioCategory>("project");
  const [organization, setOrganization] = useState("");
  const [period, setPeriod] = useState("");
  const [description, setDescription] = useState("");
  const [impact, setImpact] = useState("");
  const [skillsInput, setSkillsInput] = useState("");
  const [link, setLink] = useState("");

  const completedTasks = tasks.filter(
    (t) =>
      t.status === "done" &&
      !portfolio.some((p) => p.sourceTaskId === t.id)
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    await addPortfolioItem({
      title: title.trim(),
      category,
      organization: organization.trim() || null,
      period: period.trim() || null,
      description: description.trim(),
      impact: impact.trim() || null,
      skills: skillsInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      link: link.trim() || null,
    });
    setTitle("");
    setOrganization("");
    setPeriod("");
    setDescription("");
    setImpact("");
    setSkillsInput("");
