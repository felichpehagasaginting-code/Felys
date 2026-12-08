import type { Course, Task } from "@/types/academic";
import type {
  CareerOpportunity,
  CareerReadinessSummary,
  CareerSkill,
  ClassScheduleConflict,
  PortfolioItem,
} from "@/types/career";
import type { SavingsGoal } from "@/types/finance";

function parseTimeToMinutes(hhmm: string): number | null {
  const m = hhmm.trim().match(/^(\d{1,2})[:.](\d{2})$/);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

function formatMinutesToHHMM(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Mengubah JS Date.getDay() (0=Minggu..6=Sabtu) ke konvensi Felys CourseSchedule (1=Senin..7=Minggu).
 */
export function getFelysDayOfWeek(date: Date): 1 | 2 | 3 | 4 | 5 | 6 | 7 {
  const d = date.getDay();
  return (d === 0 ? 7 : d) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
}

const WEEKDAY_MAP: Record<string, 1 | 2 | 3 | 4 | 5 | 6 | 7> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

/**
 * Mengekstrak hari (1=Senin..7=Minggu) dan menit dari tengah malam secara konsisten
 * baik di browser (WIB) maupun server Vercel (UTC).
 */
function extractEventDayAndMinutes(
  eventDateIso: string
): { dayOfWeek: 1 | 2 | 3 | 4 | 5 | 6 | 7; minutes: number } | null {
  const trimmed = eventDateIso.trim();
  const hasExplicitTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);

  // Local datetime tanpa offset (misal dari <input type="datetime-local"> "2026-12-08T13:00")
  if (!hasExplicitTz) {
    const m = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if (m) {
      const y = parseInt(m[1], 10);
      const mo = parseInt(m[2], 10) - 1;
      const d = parseInt(m[3], 10);
      const h = parseInt(m[4], 10);
      const min = parseInt(m[5], 10);
      const utcDay = new Date(Date.UTC(y, mo, d)).getUTCDay();
      const dayOfWeek = (utcDay === 0 ? 7 : utcDay) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
      return { dayOfWeek, minutes: h * 60 + min };
    }
  }

  const dt = new Date(trimmed);
  if (Number.isNaN(dt.getTime())) return null;

  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Jakarta",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(dt);
    const wd = parts.find((p) => p.type === "weekday")?.value || "";
    const hh = parseInt(parts.find((p) => p.type === "hour")?.value || "0", 10) % 24;
    const mm = parseInt(parts.find((p) => p.type === "minute")?.value || "0", 10);
    const dayOfWeek = WEEKDAY_MAP[wd] || getFelysDayOfWeek(dt);
    return { dayOfWeek, minutes: hh * 60 + mm };
  } catch {
    return {
      dayOfWeek: getFelysDayOfWeek(dt),
      minutes: dt.getHours() * 60 + dt.getMinutes(),
    };
  }
}

/**
 * Deteksi bentrok jadwal Career (interview / tes online / acara) terhadap jadwal kuliah user.
 * Memeriksa semua `course.schedules` pada hari yang sama dengan overlap rentang menit.
 */
export function detectClassScheduleConflicts(
  eventDateIso: string | null | undefined,
  courses: Course[],
  durationMinutes = 60
): ClassScheduleConflict[] {
  if (!eventDateIso || courses.length === 0) return [];
  const parsed = extractEventDayAndMinutes(eventDateIso);
  if (!parsed) return [];

  const targetDay = parsed.dayOfWeek;
  const eventStart = parsed.minutes;
  const eventEnd = eventStart + Math.max(15, durationMinutes);

  const conflicts: ClassScheduleConflict[] = [];

  for (const course of courses) {
    for (const sched of course.schedules || []) {
      if (sched.dayOfWeek !== targetDay) continue;
      const classStart = parseTimeToMinutes(sched.startTime);
      const classEnd = parseTimeToMinutes(sched.endTime);
      if (classStart === null || classEnd === null) continue;

      // Overlap: [eventStart, eventEnd) beririsan dengan [classStart, classEnd)
      if (eventStart < classEnd && eventEnd > classStart) {
        conflicts.push({
          courseId: course.id,
          courseName: course.name,
          dayOfWeek: sched.dayOfWeek,
          startTime: sched.startTime,
          endTime: sched.endTime,
          room: sched.room,
        });
      }
    }
  }

  return conflicts;
}

/**
 * Menyarankan slot waktu bebas kuliah (antara 08:00–20:00) pada hari yang sama
 * agar mahasiswa bisa memilih jadwal interview/tes yang tidak nabrak kelas.
 */
export function suggestFreeSlotsForDay(
  eventDateIso: string | null | undefined,
  courses: Course[],
  durationMinutes = 60
): string[] {
  if (!eventDateIso) return [];
  const parsed = extractEventDayAndMinutes(eventDateIso);
  if (!parsed) return [];

  const targetDay = parsed.dayOfWeek;
  const busy: { start: number; end: number }[] = [];

  for (const course of courses) {
    for (const sched of course.schedules || []) {
      if (sched.dayOfWeek !== targetDay) continue;
      const s = parseTimeToMinutes(sched.startTime);
      const e = parseTimeToMinutes(sched.endTime);
      if (s !== null && e !== null) busy.push({ start: s, end: e });
    }
  }

  busy.sort((a, b) => a.start - b.start);

  const dayStart = 8 * 60;
  const dayEnd = 20 * 60;
  const slots: string[] = [];
  let cursor = dayStart;

  for (const block of busy) {
    if (block.start - cursor >= durationMinutes) {
      slots.push(`${formatMinutesToHHMM(cursor)}–${formatMinutesToHHMM(block.start)}`);
    }
    cursor = Math.max(cursor, block.end);
  }
  if (dayEnd - cursor >= durationMinutes) {
    slots.push(`${formatMinutesToHHMM(cursor)}–${formatMinutesToHHMM(dayEnd)}`);
  }

  return slots.slice(0, 3);
}

/**
 * Menghitung Career Readiness Score (0–100) secara deterministik:
 * 35% skill progression + 30% portofolio + 20% kelengkapan berkas lamaran + 15% aktivitas pipeline.
 */
export function calculateCareerReadiness(
  opportunities: CareerOpportunity[],
  portfolio: PortfolioItem[],
  skills: CareerSkill[]
): CareerReadinessSummary {
  // 1. Skill Score (max 35)
  const skillAvg =
    skills.length > 0
      ? skills.reduce((sum, s) => {
          const base = s.level === "job_ready" ? 1 : s.level === "intermediate" ? 0.65 : 0.3;
          const hourRatio = s.targetHours > 0 ? Math.min(1, s.loggedHours / s.targetHours) : base;
          return sum + Math.max(base, hourRatio);
        }, 0) / skills.length
      : 0;
  const skillScore = Math.round(skillAvg * 35);

  // 2. Portfolio Score (max 30 — ideal >= 3 item)
  const portfolioScore = Math.round(Math.min(1, portfolio.length / 3) * 30);

  // 3. Checklist Readiness Score (max 20)
  const activeOpps = opportunities.filter((o) => o.stage !== "rejected");
  const allChecks = activeOpps.flatMap((o) => o.checklist || []);
  const checkRatio =
    allChecks.length > 0
      ? allChecks.filter((c) => c.isDone).length / allChecks.length
      : activeOpps.length > 0
        ? 0.5
        : 0;
  const checklistScore = Math.round(checkRatio * 20);

  // 4. Pipeline Activity Score (max 15)
  const progressed = opportunities.filter((o) =>
    ["applied", "test_interview", "offer", "accepted"].includes(o.stage)
  ).length;
  const pipelineScore = Math.round(Math.min(1, progressed / 3) * 15);

  const score = Math.min(100, skillScore + portfolioScore + checklistScore + pipelineScore);
  const label: CareerReadinessSummary["label"] =
    score >= 80
      ? "Sangat Siap"
      : score >= 60
        ? "Siap Magang"
        : score >= 30
          ? "Berkembang"
          : "Baru Mulai";

  return {
    score,
    skillScore,
    portfolioScore,
    checklistScore,
    pipelineScore,
    label,
  };
}

export interface TriModeCareerInsight {
  id: string;
  severity: "urgent" | "warning" | "info";
  title: string;
  message: string;
}

/**
 * Menghasilkan Tri-Mode Insights (Career <-> Akademik <-> Keuangan).
 */
export function buildTriModeCareerInsights(
  opportunities: CareerOpportunity[],
  tasks: Task[],
  courses: Course[],
  savingsGoals: SavingsGoal[]
): TriModeCareerInsight[] {
  const insights: TriModeCareerInsight[] = [];
  const now = Date.now();

  // 1. Cek bentrok jadwal interview/tes dengan jadwal kuliah
  for (const opp of opportunities) {
    if (!opp.interviewDate || opp.stage === "rejected") continue;
    const conflicts = detectClassScheduleConflicts(
      opp.interviewDate,
      courses,
      opp.interviewDurationMinutes || 60
    );
    if (conflicts.length > 0) {
      const c = conflicts[0];
      const freeSlots = suggestFreeSlotsForDay(opp.interviewDate, courses, opp.interviewDurationMinutes || 60);
      insights.push({
        id: `conflict_${opp.id}`,
        severity: "urgent",
        title: `Bentrok Jadwal Kuliah: ${opp.company}`,
        message: `Jadwal tes/interview ${opp.role} nabrak kelas ${c.courseName} (${c.startTime}–${c.endTime}).${
          freeSlots.length > 0 ? ` Slot bebas kuliah hari itu: ${freeSlots.join(", ")}.` : ""
        }`,
      });
    }
  }

  // 2. Cek bentrok interview dekat (<48 jam) dengan tugas urgent
  const urgentTasks = tasks.filter((t) => t.status !== "done" && t.urgencyScore >= 75);
  const soonInterview = opportunities.find((o) => {
    if (!o.interviewDate || o.stage === "rejected") return false;
    const diffH = (new Date(o.interviewDate).getTime() - now) / (1000 * 3600);
    return diffH >= 0 && diffH <= 48;
  });
  if (soonInterview && urgentTasks.length > 0) {
    insights.push({
      id: `task_interview_${soonInterview.id}`,
      severity: "warning",
      title: "Padat: Interview & Deadline Tugas",
      message: `Interview ${soonInterview.company} kurang dari 48 jam lagi bersamaan dengan ${urgentTasks.length} tugas kuliah mendesak (${urgentTasks[0].title}). Selesaikan tugas dulu malam ini!`,
    });
  }

  // 3. Proyeksi uang saku magang/offer terhadap celengan impian
  const paidOpp = opportunities.find(
    (o) =>
      (o.stage === "offer" || o.stage === "accepted") &&
      typeof o.estimatedStipend === "number" &&
      o.estimatedStipend > 0
  );
  const activeGoal = savingsGoals.find((g) => !g.isCompleted && g.targetAmount > g.currentAmount);
  if (paidOpp && paidOpp.estimatedStipend && activeGoal) {
    const remaining = activeGoal.targetAmount - activeGoal.currentAmount;
    const monthlySave = Math.round(paidOpp.estimatedStipend * 0.35);
    const months = Math.max(1, Math.ceil(remaining / Math.max(1, monthlySave)));
    insights.push({
      id: `stipend_goal_${paidOpp.id}`,
      severity: "info",
      title: "Dampak Uang Saku ke Celengan Impian",
      message: `Jika menyisihkan 35% uang saku ${paidOpp.company} (~Rp ${monthlySave.toLocaleString("id-ID")}/bln), target "${activeGoal.title}" bisa tercapai dalam ±${months} bulan!`,
    });
  }

  return insights.slice(0, 3);
}
