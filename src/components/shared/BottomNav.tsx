"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CheckSquare,
  Receipt,
  PieChart,
  Calendar,
  BookOpen,
  BarChart3,
  Briefcase,
  FolderKanban,
  Award,
  TerminalSquare,
} from "lucide-react";
import { useModeStore } from "@/stores/use-mode-store";
import { useAIStore } from "@/stores/use-ai-store";
import { triggerHaptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const pathname = usePathname();
  const { activeMode } = useModeStore();
  const { isDrawerOpen, toggleDrawer } = useAIStore();

  const academicItems = [
    { label: "Home", href: "/", icon: LayoutDashboard },
    { label: "Tugas", href: "/academic", icon: CheckSquare },
    { label: "Kalender", href: "/academic/calendar", icon: Calendar },
    { label: "Matkul", href: "/academic/courses", icon: BookOpen },
  ];

  const financeItems = [
    { label: "Home", href: "/", icon: LayoutDashboard },
    { label: "Transaksi", href: "/finance", icon: Receipt },
    { label: "Budget", href: "/finance/budget", icon: PieChart },
    { label: "Laporan", href: "/finance/reports", icon: BarChart3 },
  ];

  const careerItems = [
    { label: "Home", href: "/", icon: LayoutDashboard },
    { label: "Peluang", href: "/career", icon: Briefcase },
    { label: "Portofolio", href: "/career/portfolio", icon: FolderKanban },
    { label: "Skill", href: "/career/skills", icon: Award },
  ];

  const currentItems =
    activeMode === "academic"
      ? academicItems
      : activeMode === "finance"
        ? financeItems
        : careerItems;

  return (
    <nav
      aria-label="Navigasi bawah mobile"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 glass border-t border-border px-2 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] safe-bottom select-none"
    >
      <div className="grid grid-cols-5 max-w-md mx-auto gap-1">
        {currentItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href && !isDrawerOpen;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-xl text-[11px] font-semibold transition-colors active:scale-95",
                isActive ? "text-accent-deep bg-accent-soft/70" : "text-muted hover:text-foreground"
              )}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              <span className="leading-none">{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => {
            triggerHaptic("light");
            toggleDrawer();
          }}
          aria-label="Buka Fio AI Workspace"
          aria-pressed={isDrawerOpen}
          className={cn(
            "flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-xl text-[11px] font-semibold transition-colors active:scale-95",
            isDrawerOpen
              ? "bg-accent-deep text-white"
              : "text-accent-deep bg-accent-soft/60 hover:bg-accent-soft"
          )}
        >
          <TerminalSquare className="w-[18px] h-[18px] shrink-0" />
          <span className="leading-none">Fio AI</span>
        </button>
      </div>
    </nav>
  );
}
