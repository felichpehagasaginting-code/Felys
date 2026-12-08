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

  // Explore public API state
  const [exploreItems, setExploreItems] = useState<ExploreOpportunityItem[]>([]);
  const [exploreQuery, setExploreQuery] = useState("");
  const [isLoadingExplore, setIsLoadingExplore] = useState(false);

  useEffect(() => {
    if (viewTab !== "explore") return;
    let cancelled = false;
    const load = async () => {
      setIsLoadingExplore(true);
      try {
        const res = await fetch(
          `/api/career/explore${exploreQuery.trim() ? `?q=${encodeURIComponent(exploreQuery.trim())}` : ""}`
        );
        const json = await res.json();
        if (!cancelled && json?.success && Array.isArray(json.data)) {
          setExploreItems(json.data);
        }
      } catch {
        // Fallback graceful
      } finally {
        if (!cancelled) setIsLoadingExplore(false);
      }
    };
    const timer = setTimeout(load, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [viewTab, exploreQuery]);

  const filtered = opportunities.filter((o) => {
    if (stageFilter !== "all" && o.stage !== stageFilter) return false;
    if (
      search.trim() &&
      !o.role.toLowerCase().includes(search.toLowerCase()) &&
      !o.company.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const handleSaveFromExplore = async (item: ExploreOpportunityItem) => {
    await addOpportunity({
      company: item.company,
      role: item.role,
      type: item.category.toLowerCase().includes("beasiswa") ? "scholarship" : "internship",
      stage: "wishlist",
      workMode: item.location.toLowerCase().includes("remote") ? "remote" : "hybrid",
      location: item.location,
      applyUrl: item.applyUrl,
      checklist: [
        { id: "chk_cv", label: "CV / Resume terbaru", isDone: false },
        { id: "chk_port", label: "Portofolio relevan", isDone: false },
      ],
    });
    toast.success(`"${item.role}" disimpan ke Wishlist Pipeline!`);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <CareerNavTabs />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
