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
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <CareerNavTabs />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-3xl font-extrabold text-foreground tracking-tight flex items-center gap-2">
            <FolderKanban className="w-6 h-6 sm:w-7 sm:h-7 text-[#3B82F6]" />
            <span>Portofolio &amp; Ringkasan CV</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            Kumpulkan proyek kuliah, organisasi, dan sertifikat — siap cetak ke CV ATS PDF 1 klik.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            isLoading={isExportingPdf}
            loadingText="Menyiapkan CV..."
            onClick={handleDownloadCv}
            className="rounded-2xl text-xs"
          >
            <FileText className="w-3.5 h-3.5 text-[#3B82F6]" />
            <span>Unduh CV PDF (ATS)</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="career"
            onClick={() => setIsAddOpen(true)}
            className="rounded-2xl text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Item</span>
          </Button>
        </div>
      </div>

      {/* Tri-Mode Synergy Banner: Promosikan Tugas Kuliah yang Selesai */}
      {completedTasks.length > 0 && (
        <div className="p-4 rounded-3xl bg-[#EDE5FF]/50 dark:bg-[#2E2838] border border-[#B69CFF]/40 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <GraduationCap className="w-4 h-4 text-[#7C5CFA]" />
            <span>Tarik dari Tugas Kuliah yang Sudah Selesai ({completedTasks.length})</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {completedTasks.slice(0, 5).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handlePromoteTask(t.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface border border-border text-xs font-semibold text-foreground hover:border-[#3B82F6] transition-all"
              >
                <Sparkles className="w-3 h-3 text-[#3B82F6]" />
                <span className="truncate max-w-[200px]">{t.title}</span>
                <span className="text-[10px] font-bold text-[#3B82F6]">+ Jadikan Portofolio</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Portfolio Grid */}
      {portfolio.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {portfolio.map((item) => (
            <div
              key={item.id}
              className="p-5 rounded-3xl bg-surface border border-border shadow-soft flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E8F1FF] dark:bg-[#1E2B42] text-[#2563EB] dark:text-[#60A5FA] text-[10px] font-bold">
                    {CATEGORY_LABELS[item.category]}
                  </span>
                  <div className="flex items-center gap-1">
                    {item.link && (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg text-muted hover:text-[#3B82F6]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setItemToDelete(item)}
                      className="p-1.5 rounded-lg text-muted hover:text-[#FF7A85]"
                      aria-label="Hapus item portofolio"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-foreground">
                    {item.title}
                  </h3>
                  {(item.organization || item.period) && (
                    <p className="text-[11px] font-semibold text-muted mt-0.5">
                      {[item.organization, item.period].filter(Boolean).join(" • ")}
                    </p>
                  )}
                </div>

                <p className="text-xs text-muted leading-relaxed">{item.description}</p>
                {item.impact && (
                  <p className="text-xs font-semibold text-[#1F8766] dark:text-[#7FE3C0]">
                    Impact: {item.impact}
                  </p>
                )}
              </div>

              {item.skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border/60">
                  {item.skills.map((s) => (
                    <span
                      key={s}
                      className="px-2 py-0.5 rounded-lg bg-background border border-border text-[10px] font-semibold text-foreground"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<FolderKanban className="w-6 h-6 text-[#3B82F6]" />}
          title="Portofolio Masih Kosong"
          description="Simpan proyek kuliah, pengalaman panitia/UKM, atau sertifikat agar siap ekspor ke CV PDF kapan saja."
          primaryAction={{
            label: "Tambah Item Portofolio",
            onClick: () => setIsAddOpen(true),
            variant: "primary",
            icon: <Plus className="w-3.5 h-3.5" />,
          }}
        />
      )}

      {/* Add Portfolio Modal */}
      <Modal open={isAddOpen} onOpenChange={(open) => !open && setIsAddOpen(false)}>
        <ModalContent title="Tambah Item Portofolio" className="max-w-lg">
          <form onSubmit={handleCreate} className="space-y-3 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Judul *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Aplikasi Felys AI"
                  className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Kategori</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PortfolioCategory)}
                  className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs"
                >
                  <option value="project">Proyek</option>
                  <option value="organization">Organisasi / Panitia</option>
                  <option value="certificate">Sertifikat</option>
                  <option value="award">Penghargaan / Lomba</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Instansi / Matkul</label>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Contoh: HMTI / Proyek Mandiri"
                  className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Periode</label>
                <input
                  type="text"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  placeholder="Contoh: Sep–Des 2026"
                  className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Deskripsi Singkat *</label>
              <textarea
                rows={2}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Apa yang kamu bangun/kerjakan?"
                className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Hasil / Impact (Opsional)</label>
              <input
                type="text"
                value={impact}
                onChange={(e) => setImpact(e.target.value)}
                placeholder="Contoh: Dipakai 120 mahasiswa & mempercepat pencatatan 3x"
                className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Skill / Tech (pisah koma)</label>
                <input
                  type="text"
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                  placeholder="Next.js, TypeScript, Figma"
                  className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Link GitHub / Demo</label>
                <input
                  type="url"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="https://..."
                  className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" size="sm" variant="ghost" onClick={() => setIsAddOpen(false)}>
                Batal
              </Button>
              <Button type="submit" size="sm" variant="career" className="rounded-xl font-bold">
                Simpan
              </Button>
            </div>
          </form>
        </ModalContent>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(itemToDelete)}
        onClose={() => setItemToDelete(null)}
        onConfirm={async () => {
          if (itemToDelete) {
            await deletePortfolioItem(itemToDelete.id);
            toast.info(`"${itemToDelete.title}" dihapus dari portofolio.`);
          }
        }}
        title="Hapus Item Portofolio?"
        description={`"${itemToDelete?.title || ""}" akan dihapus dari daftar portofolio kamu.`}
      />
    </div>
  );
}
