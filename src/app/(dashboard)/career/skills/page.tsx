"use client";

import React, { useState } from "react";
import { Award, Plus, Trash2, Clock, Target, Check } from "lucide-react";
import { useCareerStore } from "@/stores/use-career-store";
import { CareerNavTabs } from "@/components/career/CareerNavTabs";
import { calculateCareerReadiness } from "@/server/services/career-readiness.service";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal, ModalContent } from "@/components/ui/Modal";
import type { SkillLevel } from "@/types/career";
import { toast } from "sonner";

const LEVEL_LABELS: Record<SkillLevel, { label: string; badge: string }> = {
  beginner: { label: "Pemula", badge: "bg-black/5 dark:bg-white/10 text-muted" },
  intermediate: { label: "Menengah", badge: "bg-[#E8F1FF] dark:bg-[#1E2B42] text-[#2563EB] dark:text-[#60A5FA]" },
  job_ready: { label: "Siap Kerja", badge: "bg-[#E0FBF2] dark:bg-[#1C332B] text-[#1F8766] dark:text-[#7FE3C0]" },
};

export default function CareerSkillsPage() {
  const {
    opportunities,
    portfolio,
    skills,
    targetRole,
    setTargetRole,
    addSkill,
    logSkillHours,
    deleteSkill,
  } = useCareerStore();

  const [roleDraft, setRoleDraft] = useState(targetRole);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Teknis");
