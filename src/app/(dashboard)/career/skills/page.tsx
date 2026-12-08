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
  const [level, setLevel] = useState<SkillLevel>("beginner");
  const [targetHours, setTargetHours] = useState("20");

  const readiness = calculateCareerReadiness(opportunities, portfolio, skills);

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleDraft.trim()) return;
    await setTargetRole(roleDraft.trim());
    toast.success(`Target peran karier diperbarui ke "${roleDraft.trim()}"!`);
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await addSkill({
      name: name.trim(),
      category: category.trim() || "Teknis",
      level,
      targetHours: Math.max(1, Number(targetHours) || 20),
      loggedHours: 0,
    });
    setName("");
    setIsAddOpen(false);
    toast.success(`Skill "${name.trim()}" ditambahkan ke roadmap!`);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <CareerNavTabs />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-3xl font-extrabold text-foreground tracking-tight flex items-center gap-2">
            <Award className="w-6 h-6 sm:w-7 sm:h-7 text-[#3B82F6]" />
            <span>Skill Roadmap &amp; Readiness</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            Pantau jam latihan dan kesiapanmu menuju target magang atau pekerjaan pertama.
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          variant="career"
          onClick={() => setIsAddOpen(true)}
          className="rounded-2xl text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Skill</span>
        </Button>
      </div>

      {/* Target Role + Readiness Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form
          onSubmit={handleSaveRole}
          className="lg:col-span-5 p-5 rounded-3xl bg-surface border border-border shadow-soft space-y-3"
        >
          <label className="text-xs font-extrabold uppercase tracking-wider text-muted flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-[#3B82F6]" />
            <span>Target Peran Karier</span>
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={roleDraft}
              onChange={(e) => setRoleDraft(e.target.value)}
              placeholder="Contoh: Frontend Engineer / Data Analyst"
              className="flex-1 bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs font-semibold text-foreground"
            />
            <Button type="submit" size="sm" variant="career" className="rounded-xl">
              <Check className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-[11px] text-muted leading-relaxed">
            Target ini juga dibaca oleh Fio AI saat membantu review CV dan simulasi interview.
          </p>
        </form>

        <div className="lg:col-span-7 p-5 rounded-3xl bg-surface border border-border shadow-soft space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-muted block">
                Career Readiness Score
              </span>
              <span className="text-2xl font-extrabold text-[#3B82F6]">
                {readiness.score}/100 • {readiness.label}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            {[
              { label: "Skill", val: `${readiness.skillScore}/35` },
              { label: "Portofolio", val: `${readiness.portfolioScore}/30` },
              { label: "Berkas", val: `${readiness.checklistScore}/20` },
              { label: "Pipeline", val: `${readiness.pipelineScore}/15` },
            ].map((b) => (
              <div key={b.label} className="p-2.5 rounded-2xl bg-background border border-border">
                <span className="text-[10px] font-bold text-muted uppercase block">{b.label}</span>
                <span className="text-sm font-extrabold text-foreground">{b.val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Skills List */}
      {skills.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {skills.map((sk) => {
            const pct = sk.targetHours > 0 ? Math.min(100, Math.round((sk.loggedHours / sk.targetHours) * 100)) : 0;
            const lvl = LEVEL_LABELS[sk.level];
            return (
              <div
                key={sk.id}
                className="p-4 sm:p-5 rounded-3xl bg-surface border border-border shadow-soft space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-extrabold text-foreground">{sk.name}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${lvl.badge}`}>
                        {lvl.label}
                      </span>
                    </div>
                    <span className="text-[11px] text-muted">{sk.category}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteSkill(sk.id)}
                    className="p-1.5 rounded-lg text-muted hover:text-[#FF7A85]"
                    aria-label="Hapus skill"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-semibold text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#3B82F6]" />
                      {sk.loggedHours} / {sk.targetHours} jam
                    </span>
                    <span className="font-bold text-foreground">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#3B82F6] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      logSkillHours(sk.id, 1);
                      toast.success(`+1 jam latihan dicatat untuk ${sk.name}!`);
                    }}
                    className="rounded-xl text-xs"
                  >
                    +1 Jam Latihan
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Award className="w-6 h-6 text-[#3B82F6]" />}
          title="Belum Ada Skill di Roadmap"
          description="Tambahkan 3–5 skill kunci untuk target peranmu (misal TypeScript, SQL, Figma, Public Speaking) dan catat progres jam belajarmu."
          primaryAction={{
            label: "Tambah Skill Pertama",
            onClick: () => setIsAddOpen(true),
            variant: "primary",
            icon: <Plus className="w-3.5 h-3.5" />,
          }}
        />
      )}

      <Modal open={isAddOpen} onOpenChange={(open) => !open && setIsAddOpen(false)}>
        <ModalContent title="Tambah Skill Roadmap" className="max-w-md">
          <form onSubmit={handleAddSkill} className="space-y-3 pt-1">
            <div>
              <label className="block text-xs font-bold mb-1">Nama Skill *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: TypeScript / SQL / UI Design"
                className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Kategori</label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Teknis / Soft Skill"
                  className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Target Jam</label>
                <input
                  type="number"
                  min="1"
                  max="500"
                  value={targetHours}
                  onChange={(e) => setTargetHours(e.target.value)}
                  className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Level Saat Ini</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as SkillLevel)}
                className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs"
              >
                <option value="beginner">Pemula</option>
                <option value="intermediate">Menengah</option>
                <option value="job_ready">Siap Kerja</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" size="sm" variant="ghost" onClick={() => setIsAddOpen(false)}>
                Batal
              </Button>
              <Button type="submit" size="sm" variant="career" className="rounded-xl font-bold">
                Tambah Skill
              </Button>
            </div>
          </form>
        </ModalContent>
      </Modal>
    </div>
  );
}
