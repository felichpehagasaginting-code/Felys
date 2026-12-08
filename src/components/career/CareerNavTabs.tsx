"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, FolderKanban, Award } from "lucide-react";
import { useCareerStore } from "@/stores/use-career-store";
import { cn } from "@/lib/utils";

/**
 * Sub-navigasi konsisten untuk Mode Career (sejajar dengan AcademicNavTabs & FinanceNavTabs).
 */
export function CareerNavTabs() {
  const pathname = usePathname();
  const { opportunities, portfolio, skills } = useCareerStore();

  const interviewCount = opportunities.filter(
    (o) => o.stage === "test_interview" || o.stage === "offer"
  ).length;

  const tabs = [
    {
      label: "Pipeline Peluang",
      href: "/career",
      icon: Briefcase,
      badge: interviewCount > 0 ? interviewCount : undefined,
    },
    {
      label: "Portofolio & CV",
      href: "/career/portfolio",
      icon: FolderKanban,
      badge: portfolio.length > 0 ? portfolio.length : undefined,
    },
    {
      label: "Skill Roadmap",
      href: "/career/skills",
      icon: Award,
      badge: skills.length > 0 ? skills.length : undefined,
    },
  ];

  return (
    <div className="w-full overflow-x-auto no-scrollbar pb-1">
      <div className="flex items-center gap-1.5 p-1 bg-[#E5EEFA] dark:bg-[#1C283B] rounded-2xl w-full sm:w-fit min-w-max">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = pathname === tab.href;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all select-none whitespace-nowrap",
                isActive
                  ? "bg-[#3B82F6] text-white shadow-soft"
                  : "text-muted hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={cn(
                    "text-[10px] px-1.5 py-0.5 rounded-full font-extrabold",
                    isActive
                      ? "bg-white/25 text-white"
                      : "bg-[#3B82F6]/15 text-[#3B82F6] dark:text-[#60A5FA]"
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
