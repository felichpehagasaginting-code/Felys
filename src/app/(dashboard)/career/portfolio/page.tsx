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
    setLink("");
    setIsAddOpen(false);
    toast.success("Item portofolio berhasil disimpan!");
  };

  const handlePromoteTask = async (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    await addPortfolioItem({
      title: task.title,
      category: "project",
      organization: task.courseName || "Proyek Kuliah",
      period: new Date(task.updatedAt || task.deadline).toLocaleDateString("id-ID", {
        month: "short",
        year: "numeric",
      }),
      description:
        task.description ||
        `Menyelesaikan proyek mata kuliah ${task.courseName || "Kuliah"} dengan estimasi ${task.estimatedHours || 2} jam kerja.`,
      skills: task.courseName ? [task.courseName] : [],
      sourceTaskId: task.id,
    });
    toast.success(`Tugas "${task.title}" dipromosikan ke Portofolio!`);
  };

  const handleDownloadCv = async () => {
    setIsExportingPdf(true);
    try {
      await exportCareerCvPdf({
        fullName: user?.displayName || cachedDisplayName || "Mahasiswa Felys",
        email: user?.email || undefined,
        targetRole,
        portfolio,
        skills,
        courses,
      });
      toast.success("Ringkasan CV ATS (PDF) berhasil diunduh!");
    } catch {
      toast.error("Gagal membuat PDF CV.");
