import { describe, it, expect } from "vitest";
import {
  detectClassScheduleConflicts,
  suggestFreeSlotsForDay,
  calculateCareerReadiness,
  buildTriModeCareerInsights,
} from "./career-readiness.service";
import type { Course } from "@/types/academic";
import type { CareerOpportunity } from "@/types/career";

const sampleCourses: Course[] = [
  {
    id: "c_sec",
    name: "Security Networking",
    color: "#7C5CFA",
    sks: 3,
    schedules: [
      // Selasa (2) jam 12:30 - 15:00
      { id: "s1", dayOfWeek: 2, startTime: "12:30", endTime: "15:00", room: "Lab B" },
    ],
  },
];

describe("detectClassScheduleConflicts", () => {
  it("detects overlap when interview clashes with Tuesday class schedule", () => {
    // 2026-12-08 adalah hari Selasa (dayOfWeek = 2)
