"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, FolderKanban, Award } from "lucide-react";
import { useCareerStore } from "@/stores/use-career-store";
import { cn } from "@/lib/utils";

/**
 * Sub-navigasi konsisten untuk Mode Career (sejajar dengan AcademicNavTabs & FinanceNavTabs).
 */
export function CareerNavTabs() {
  const pathname = usePathname();
  const { opportunities, portfolio, skills } = useCareerStore();

  const interviewCount = opportunities.filter(
    (o) => o.stage === "test_interview" || o.stage === "offer"
  ).length;

  const tabs = [
    {
      label: "Pipeline Peluang",
      href: "/career",
      icon: Briefcase,
      badge: interviewCount > 0 ? interviewCount : undefined,
    },
