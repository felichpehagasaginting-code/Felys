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
        <div>
          <h1 className="text-xl sm:text-3xl font-extrabold text-foreground tracking-tight flex items-center gap-2">
            <Briefcase className="w-6 h-6 sm:w-7 sm:h-7 text-[#3B82F6]" />
            <span>Pipeline Peluang &amp; Karier</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            Kelola lamaran magang, beasiswa, &amp; lomba — otomatis cek bentrok jadwal kuliah.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={viewTab === "explore" ? "career" : "secondary"}
            onClick={() => setViewTab(viewTab === "pipeline" ? "explore" : "pipeline")}
            className="rounded-2xl text-xs"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{viewTab === "explore" ? "Kembali ke Pipeline" : "Explore Peluang"}</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="career"
            onClick={() => {
              setOppToEdit(null);
              setIsModalOpen(true);
            }}
            className="rounded-2xl text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>Peluang Baru</span>
          </Button>
        </div>
      </div>

      {viewTab === "pipeline" ? (
        <>
          {/* Filter Bar */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 p-1 bg-[#E5EEFA] dark:bg-[#1C283B] rounded-2xl w-full md:w-auto overflow-x-auto no-scrollbar">
              {[
                { id: "all", label: "Semua" },
                { id: "wishlist", label: "Wishlist" },
                { id: "applied", label: "Applied" },
                { id: "test_interview", label: "Interview" },
                { id: "offer", label: "Offer" },
                { id: "accepted", label: "Diterima" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStageFilter(t.id as "all" | OpportunityStage)}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all",
                    stageFilter === t.id
                      ? "bg-[#3B82F6] text-white shadow-sm"
                      : "text-muted hover:text-foreground"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                data-quick-search
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari perusahaan atau posisi... (/)"
                className="w-full bg-surface border border-border rounded-xl pl-9 pr-8 py-2 text-xs text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Bersihkan pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-muted hover:text-foreground"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {filtered.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((opp) => (
                <OpportunityCard
                  key={opp.id}
                  opportunity={opp}
                  onEdit={(o) => {
                    setOppToEdit(o);
                    setIsModalOpen(true);
                  }}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Briefcase className="w-6 h-6 text-[#3B82F6]" />}
              title="Belum Ada Peluang di Filter Ini"
              description={
                search.trim() || stageFilter !== "all"
                  ? "Coba reset filter atau gunakan kata kunci pencarian lain."
                  : "Catat lamaran magang, beasiswa, atau lomba lewat Smart Capture (paste WA/IG / OCR poster) atau tab Explore."
              }
              primaryAction={{
                label: "Tambah Peluang Baru",
                onClick: () => {
                  setOppToEdit(null);
                  setIsModalOpen(true);
                },
                variant: "primary",
                icon: <Plus className="w-3.5 h-3.5" />,
              }}
              secondaryAction={
                search.trim() || stageFilter !== "all"
                  ? {
                      label: "Reset Filter",
                      onClick: () => {
                        setSearch("");
                        setStageFilter("all");
                      },
                    }
                  : {
                      label: "Buka Explore Peluang",
                      onClick: () => setViewTab("explore"),
                    }
              }
            />
          )}
        </>
      ) : (
        /* Tab Explore Peluang Publik (Legal API) */
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#E8F1FF]/60 dark:bg-[#1C283B] border border-[#3B82F6]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs">
              <p className="font-bold text-foreground">Explore Peluang Legal (Remotive Public API &amp; Kurasi)</p>
              <p className="text-muted mt-0.5">
                Klik <b>Simpan ke Wishlist</b> untuk langsung memasukkannya ke Pipeline pribadimu.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={exploreQuery}
                onChange={(e) => setExploreQuery(e.target.value)}
                placeholder="Filter role (Frontend, Data, Design)..."
                className="w-full bg-surface border border-border rounded-xl pl-9 pr-3 py-2 text-xs text-foreground"
              />
            </div>
          </div>

          {isLoadingExplore ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-muted">
              <Loader2 className="w-4 h-4 animate-spin text-[#3B82F6]" />
              <span>Memuat daftar peluang publik...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {exploreItems.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-surface border border-border shadow-soft flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-[#E8F1FF] dark:bg-[#1E2B42] text-[#2563EB] dark:text-[#60A5FA] text-[10px] font-bold">
                        {item.category}
                      </span>
                      <span className="text-[10px] text-muted font-medium">{item.source}</span>
                    </div>
                    <h3 className="text-sm font-extrabold text-foreground leading-snug">{item.role}</h3>
                    <p className="text-xs text-muted mt-0.5">
                      {item.company} • {item.location}
                    </p>
                    {item.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {item.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded-md bg-background border border-border text-[10px] text-muted"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
                    <a
                      href={item.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-[#3B82F6]"
                    >
                      <span>Lihat Detail</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <Button
                      type="button"
                      size="sm"
                      variant="career"
                      onClick={() => handleSaveFromExplore(item)}
                      className="rounded-xl text-xs"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      <span>Simpan ke Wishlist</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <OpportunityFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        opportunityToEdit={oppToEdit}
      />
    </div>
  );
}
