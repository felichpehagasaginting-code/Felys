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
