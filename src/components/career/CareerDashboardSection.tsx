"use client";

import React from "react";
import Link from "next/link";
import {
  Briefcase,
  FolderKanban,
  Award,
  ArrowRight,
  AlertTriangle,
  Sparkles,
  Plus,
} from "lucide-react";
import { useCareerStore } from "@/stores/use-career-store";
import { useDataStore } from "@/stores/use-data-store";
import {
  calculateCareerReadiness,
  buildTriModeCareerInsights,
} from "@/server/services/career-readiness.service";
import { Button } from "@/components/ui/Button";
import { OpportunityCard } from "./OpportunityCard";
import type { CareerOpportunity } from "@/types/career";

interface CareerDashboardSectionProps {
  onOpenNewOpportunity: () => void;
  onEditOpportunity: (opp: CareerOpportunity) => void;
}

export function CareerDashboardSection({
  onOpenNewOpportunity,
