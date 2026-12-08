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
