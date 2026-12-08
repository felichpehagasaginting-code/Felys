"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { Modal, ModalContent } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useCareerStore } from "@/stores/use-career-store";
import { useDataStore } from "@/stores/use-data-store";
import { parseCareerOpportunityText } from "@/lib/career-parser";
import {
  detectClassScheduleConflicts,
  suggestFreeSlotsForDay,
} from "@/server/services/career-readiness.service";
import { useUnsavedChanges } from "@/lib/use-unsaved-changes";
import { getUserFriendlyError } from "@/lib/error-messages";
import { triggerHaptic } from "@/lib/haptics";
import type {
  CareerOpportunity,
  OpportunityChecklistItem,
  OpportunityStage,
  OpportunityType,
  WorkMode,
} from "@/types/career";
import {
  Sparkles,
  Check,
  AlertTriangle,
  Camera,
  Loader2,
  Plus,
  Trash2,
  ClipboardPaste,
} from "lucide-react";
import { toast } from "sonner";

interface OpportunityFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  opportunityToEdit?: CareerOpportunity | null;
}

const DEFAULT_CHECKLIST: OpportunityChecklistItem[] = [
  { id: "chk_cv", label: "CV / Resume terbaru", isDone: false },
  { id: "chk_port", label: "Portofolio / GitHub relevan", isDone: false },
];

function toLocalDatetimeInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

export function OpportunityFormModal({
  isOpen,
  onClose,
  opportunityToEdit,
}: OpportunityFormModalProps) {
  const { addOpportunity, updateOpportunity } = useCareerStore();
  const { courses } = useDataStore();

  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [type, setType] = useState<OpportunityType>("internship");
  const [stage, setStage] = useState<OpportunityStage>("wishlist");
  const [workMode, setWorkMode] = useState<WorkMode>("hybrid");
  const [location, setLocation] = useState("");
  const [deadline, setDeadline] = useState("");
  const [interviewDate, setInterviewDate] = useState("");
  const [interviewDuration, setInterviewDuration] = useState("60");
  const [stipend, setStipend] = useState("");
  const [applyUrl, setApplyUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [checklist, setChecklist] = useState<OpportunityChecklistItem[]>(DEFAULT_CHECKLIST);
  const [newCheckLabel, setNewCheckLabel] = useState("");

  const [showSmartCapture, setShowSmartCapture] = useState(false);
  const [captureText, setCaptureText] = useState("");
  const [isOcrRunning, setIsOcrRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const ocrInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (opportunityToEdit) {
      setCompany(opportunityToEdit.company);
      setRole(opportunityToEdit.role);
      setType(opportunityToEdit.type);
      setStage(opportunityToEdit.stage);
      setWorkMode(opportunityToEdit.workMode || "hybrid");
      setLocation(opportunityToEdit.location || "");
      setDeadline(toLocalDatetimeInput(opportunityToEdit.deadline));
      setInterviewDate(toLocalDatetimeInput(opportunityToEdit.interviewDate));
      setInterviewDuration(String(opportunityToEdit.interviewDurationMinutes || 60));
      setStipend(opportunityToEdit.estimatedStipend ? String(opportunityToEdit.estimatedStipend) : "");
      setApplyUrl(opportunityToEdit.applyUrl || "");
      setNotes(opportunityToEdit.notes || "");
      setChecklist(
        opportunityToEdit.checklist?.length ? opportunityToEdit.checklist : DEFAULT_CHECKLIST
      );
    } else {
      setCompany("");
      setRole("");
      setType("internship");
      setStage("wishlist");
      setWorkMode("hybrid");
      setLocation("");
      setDeadline("");
      setInterviewDate("");
      setInterviewDuration("60");
      setStipend("");
      setApplyUrl("");
      setNotes("");
      setChecklist(DEFAULT_CHECKLIST);
    }
    setShowSmartCapture(false);
    setCaptureText("");
  }, [isOpen, opportunityToEdit]);

  // LIVE deteksi bentrok jadwal tes/interview terhadap jadwal kuliah user!
  const classConflicts = useMemo(() => {
    if (!interviewDate) return [];
    const iso = new Date(interviewDate).toISOString();
    return detectClassScheduleConflicts(iso, courses, Number(interviewDuration) || 60);
  }, [interviewDate, interviewDuration, courses]);

  const suggestedFreeSlots = useMemo(() => {
    if (classConflicts.length === 0 || !interviewDate) return [];
    return suggestFreeSlotsForDay(
      new Date(interviewDate).toISOString(),
      courses,
      Number(interviewDuration) || 60
    );
  }, [classConflicts.length, interviewDate, interviewDuration, courses]);

  const isDirty = opportunityToEdit
    ? company !== opportunityToEdit.company || role !== opportunityToEdit.role
    : Boolean(company.trim() || role.trim() || captureText.trim());

  const { showDiscardConfirm, requestClose, confirmDiscard, cancelDiscard } =
    useUnsavedChanges(isDirty && !isSubmitting, onClose);

  if (!isOpen) return null;

  const applySmartParsedText = (raw: string) => {
    const parsed = parseCareerOpportunityText(raw);
    setCompany(parsed.company);
    setRole(parsed.role);
    setType(parsed.type);
    setWorkMode(parsed.workMode);
    if (parsed.deadline) setDeadline(toLocalDatetimeInput(parsed.deadline));
    if (parsed.estimatedStipend) setStipend(String(parsed.estimatedStipend));
    if (parsed.applyUrl) setApplyUrl(parsed.applyUrl);
    if (parsed.checklist.length > 0) setChecklist(parsed.checklist);
    setShowSmartCapture(false);
    triggerHaptic("success");
    toast.success("Detail lowongan berhasil diekstrak! Periksa lalu simpan.");
  };

  const handlePosterOcr = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setIsOcrRunning(true);
    try {
      const Tesseract = await import("tesseract.js");
      const { data } = await Tesseract.recognize(file, "ind+eng");
      if (!data.text?.trim()) {
        toast.error("Teks poster tidak terbaca jelas. Coba paste manual teksnya.");
        return;
      }
      setCaptureText(data.text.trim());
      applySmartParsedText(data.text.trim());
    } catch (err) {
      const friendly = getUserFriendlyError(err, "membaca teks poster");
      toast.error(friendly.title, { description: friendly.description });
    } finally {
      setIsOcrRunning(false);
    }
  };

  const handleAddChecklist = () => {
    if (!newCheckLabel.trim()) return;
    setChecklist((prev) => [
      ...prev,
      { id: `chk_${Date.now()}`, label: newCheckLabel.trim(), isDone: false },
    ]);
    setNewCheckLabel("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim() || isSubmitting) return;
    setIsSubmitting(true);
    triggerHaptic("medium");
    try {
      const payload = {
        company: company.trim(),
        role: role.trim(),
        type,
        stage,
        workMode,
        location: location.trim() || null,
        deadline: deadline ? new Date(deadline).toISOString() : null,
        interviewDate: interviewDate ? new Date(interviewDate).toISOString() : null,
        interviewDurationMinutes: Number(interviewDuration) || 60,
        estimatedStipend: stipend ? Math.max(0, Number(stipend)) : null,
        applyUrl: applyUrl.trim() || null,
        notes: notes.trim() || null,
        checklist,
      };

      if (opportunityToEdit) {
        await updateOpportunity(opportunityToEdit.id, payload);
        toast.success(`Peluang "${role.trim()}" diperbarui!`);
      } else {
        await addOpportunity(payload);
        toast.success(`Peluang "${role.trim()}" ditambahkan ke Pipeline!`);
      }
      onClose();
    } catch (err) {
      const friendly = getUserFriendlyError(err, "menyimpan peluang karier");
      toast.error(friendly.title, { description: friendly.description });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Modal open={isOpen} onOpenChange={(open) => !open && requestClose()}>
        <ModalContent
          title={opportunityToEdit ? "Edit Peluang Karier" : "Tambah Peluang Karier Baru"}
          description="Catat magang, beasiswa, atau lomba — otomatis cek bentrok terhadap jadwal kuliahmu."
          className="max-w-lg"
        >
          <div className="space-y-3 pt-1 max-h-[75vh] overflow-y-auto px-0.5">
            {/* Smart Capture Toggle */}
            {!opportunityToEdit && (
              <div className="rounded-2xl border border-[#3B82F6]/30 bg-[#E8F1FF]/50 dark:bg-[#1C283B]/70 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSmartCapture((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] dark:text-[#60A5FA]"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Smart Capture (Paste Info WA/IG atau Scan Poster)</span>
                  </button>
                  <button
                    type="button"
                    disabled={isOcrRunning}
                    onClick={() => ocrInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-surface border border-border text-[11px] font-bold text-foreground hover:bg-black/5 disabled:opacity-50"
                  >
                    {isOcrRunning ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Camera className="w-3 h-3 text-[#3B82F6]" />
                    )}
                    <span>{isOcrRunning ? "Membaca..." : "OCR Poster"}</span>
                  </button>
                  <input
                    ref={ocrInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePosterOcr}
                    className="hidden"
                  />
                </div>

                {showSmartCapture && (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={captureText}
                      onChange={(e) => setCaptureText(e.target.value)}
                      placeholder="Tempel teks broadcast WA / caption IG / detail lowongan di sini..."
                      className="w-full rounded-xl bg-surface border border-border p-2.5 text-xs text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="career"
                      disabled={!captureText.trim()}
                      onClick={() => applySmartParsedText(captureText)}
                      className="w-full rounded-xl"
                    >
                      <ClipboardPaste className="w-3.5 h-3.5" />
                      <span>Ekstrak Otomatis ke Form</span>
                    </Button>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    Perusahaan / Instansi <span className="text-[#FF7A85]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Contoh: GoTo / Tokopedia / Djarum"
                    className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    Posisi / Nama Program <span className="text-[#FF7A85]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Contoh: Frontend Engineer Intern"
                    className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-foreground mb-1">Tipe</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as OpportunityType)}
                    className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-2.5 py-2 text-xs text-foreground"
                  >
                    <option value="internship">Magang</option>
                    <option value="scholarship">Beasiswa</option>
                    <option value="competition">Lomba</option>
                    <option value="part_time">Part-Time</option>
                    <option value="full_time">Full-Time</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-foreground mb-1">Tahap</label>
                  <select
                    value={stage}
                    onChange={(e) => setStage(e.target.value as OpportunityStage)}
                    className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-2.5 py-2 text-xs text-foreground"
                  >
                    <option value="wishlist">Wishlist</option>
                    <option value="applied">Applied</option>
                    <option value="test_interview">Tes / Interview</option>
                    <option value="offer">Offer</option>
                    <option value="accepted">Diterima</option>
                    <option value="rejected">Ditolak</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-foreground mb-1">Sistem</label>
                  <select
                    value={workMode}
                    onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                    className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-2.5 py-2 text-xs text-foreground"
                  >
                    <option value="hybrid">Hybrid</option>
                    <option value="remote">Remote</option>
                    <option value="onsite">Onsite</option>
                  </select>
                </div>
              </div>

              {/* Deadline & Interview Schedule with Class Conflict Detection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    Deadline Daftar (Opsional)
                  </label>
                  <input
                    type="datetime-local"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs text-foreground"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    Jadwal Tes / Interview
                  </label>
                  <input
                    type="datetime-local"
                    value={interviewDate}
                    onChange={(e) => setInterviewDate(e.target.value)}
                    className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs text-foreground"
                  />
                </div>
              </div>

              {/* LIVE Class Schedule Conflict Guard */}
              {classConflicts.length > 0 && (
                <div
                  role="alert"
                  className="p-3 rounded-2xl bg-[#FFF1F2] dark:bg-[#3A1E24] border border-[#FF7A85]/60 text-xs space-y-1"
                >
                  <p className="font-bold text-[#D93D4A] dark:text-[#FF9AA2] flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Jadwal ini nabrak jadwal kuliahmu!</span>
                  </p>
                  {classConflicts.map((c, idx) => (
                    <p key={idx} className="text-[11px] text-foreground/90">
                      • <b>{c.courseName}</b> jam {c.startTime}–{c.endTime}
                      {c.room ? ` @ ${c.room}` : ""}
                    </p>
                  ))}
                  {suggestedFreeSlots.length > 0 && (
                    <p className="text-[11px] font-semibold text-[#1F8766] dark:text-[#7FE3C0] pt-0.5">
                      Slot bebas kuliah hari itu: {suggestedFreeSlots.join(" • ")}
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    Estimasi Uang Saku / Gaji (Rp/bln)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={stipend}
                    onChange={(e) => setStipend(e.target.value)}
                    placeholder="Contoh: 3500000"
                    className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs text-foreground font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">
                    Link Lowongan / Portal
                  </label>
                  <input
                    type="url"
                    value={applyUrl}
                    onChange={(e) => setApplyUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full bg-[#FAF9FC] dark:bg-[#2F2B3A] border border-border rounded-xl px-3 py-2 text-xs text-foreground"
                  />
                </div>
              </div>

              {/* Checklist Berkas */}
              <div className="p-3 rounded-2xl bg-[#F8F7FA] dark:bg-[#2A2634] border border-border space-y-2">
                <span className="text-xs font-bold text-foreground block">
                  Checklist Berkas ({checklist.filter((c) => c.isDone).length}/{checklist.length})
                </span>
                <div className="space-y-1.5">
                  {checklist.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-surface border border-border text-xs"
                    >
                      <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={item.isDone}
                          onChange={() =>
                            setChecklist((prev) =>
                              prev.map((c) =>
                                c.id === item.id ? { ...c, isDone: !c.isDone } : c
                              )
                            )
                          }
                          className="rounded accent-[#3B82F6]"
                        />
                        <span className={item.isDone ? "line-through text-muted truncate" : "truncate"}>
                          {item.label}
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setChecklist((prev) => prev.filter((c) => c.id !== item.id))
                        }
                        className="text-muted hover:text-[#FF7A85]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newCheckLabel}
                    onChange={(e) => setNewCheckLabel(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddChecklist();
                      }
                    }}
                    placeholder="Tambah syarat berkas..."
                    className="flex-1 bg-surface border border-border rounded-xl px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddChecklist}
                    className="px-2.5 py-1.5 rounded-xl bg-[#E8F1FF] dark:bg-[#1E2B42] text-[#3B82F6] text-xs font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button type="button" variant="ghost" size="sm" onClick={requestClose}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="career"
                  size="sm"
                  isLoading={isSubmitting}
                  loadingText="Menyimpan..."
                  className="rounded-xl font-bold"
                >
                  <Check className="w-4 h-4" />
                  <span>{opportunityToEdit ? "Perbarui" : "Simpan Peluang"}</span>
                </Button>
              </div>
            </form>
          </div>
        </ModalContent>
      </Modal>

      <ConfirmDialog
        isOpen={showDiscardConfirm}
        onClose={cancelDiscard}
        onConfirm={confirmDiscard}
        variant="warning"
        title="Buang perubahan peluang?"
        description="Data peluang yang sedang kamu isi belum disimpan."
        confirmText="Ya, Buang"
        cancelText="Lanjut Mengisi"
      />
    </>
  );
}
