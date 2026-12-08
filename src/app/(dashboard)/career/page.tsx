"use client";

import React, { useState, useEffect } from "react";
import {
  Briefcase,
  Plus,
  Search,
  X,
  Globe,
  ExternalLink,
  BookmarkPlus,
  Loader2,
} from "lucide-react";
import { useCareerStore } from "@/stores/use-career-store";
import { CareerNavTabs } from "@/components/career/CareerNavTabs";
import { OpportunityCard } from "@/components/career/OpportunityCard";
import { OpportunityFormModal } from "@/components/career/OpportunityFormModal";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import type { CareerOpportunity, OpportunityStage } from "@/types/career";
import type { ExploreOpportunityItem } from "@/app/api/career/explore/route";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function CareerPipelinePage() {
  const { opportunities, addOpportunity } = useCareerStore();

  const [viewTab, setViewTab] = useState<"pipeline" | "explore">("pipeline");
  const [stageFilter, setStageFilter] = useState<"all" | OpportunityStage>("all");
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [oppToEdit, setOppToEdit] = useState<CareerOpportunity | null>(null);

