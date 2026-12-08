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
    const conflicts = detectClassScheduleConflicts("2026-12-08T13:00:00", sampleCourses, 60);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].courseName).toBe("Security Networking");
    expect(conflicts[0].startTime).toBe("12:30");
  });

  it("returns empty array when interview is outside class hours", () => {
    const conflicts = detectClassScheduleConflicts("2026-12-08T16:00:00", sampleCourses, 60);
    expect(conflicts).toHaveLength(0);
  });

  it("suggests free slots around class hours", () => {
    const slots = suggestFreeSlotsForDay("2026-12-08T13:00:00", sampleCourses, 60);
    expect(slots).toContain("08:00–12:30");
    expect(slots).toContain("15:00–20:00");
  });
});

describe("calculateCareerReadiness & Tri-Mode Insights", () => {
  it("computes bounded 0-100 readiness score", () => {
    const res = calculateCareerReadiness(
      [
        {
          id: "o1",
          company: "GoTo",
          role: "Frontend Intern",
          type: "internship",
          stage: "applied",
          checklist: [{ id: "1", label: "CV", isDone: true }],
          createdAt: "2026-12-01T00:00:00Z",
          updatedAt: "2026-12-01T00:00:00Z",
        },
      ],
      [
        {
          id: "p1",
          title: "Felys App",
          category: "project",
          description: "Fullstack Next.js",
          skills: ["Next.js"],
          createdAt: "2026-12-01T00:00:00Z",
          updatedAt: "2026-12-01T00:00:00Z",
        },
      ],
      [
        {
          id: "sk1",
          name: "TypeScript",
          category: "Frontend",
          level: "job_ready",
          targetHours: 20,
          loggedHours: 20,
          updatedAt: "2026-12-01T00:00:00Z",
        },
      ]
    );
    expect(res.score).toBeGreaterThan(50);
    expect(res.score).toBeLessThanOrEqual(100);
  });

  it("surfaces urgent insight when interview clashes with class", () => {
    const opps: CareerOpportunity[] = [
      {
        id: "o_clash",
        company: "Shopee",
        role: "Backend Intern",
        type: "internship",
        stage: "test_interview",
        interviewDate: "2026-12-08T13:30:00",
        interviewDurationMinutes: 60,
        checklist: [],
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z",
      },
    ];
    const insights = buildTriModeCareerInsights(opps, [], sampleCourses, []);
    expect(insights.some((i) => i.severity === "urgent" && i.message.includes("Security Networking"))).toBe(true);
  });
});
