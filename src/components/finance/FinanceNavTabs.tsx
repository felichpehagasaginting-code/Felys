"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Receipt, PieChart, BarChart3 } from "lucide-react";
import { useDataStore } from "@/stores/use-data-store";
import { cn } from "@/lib/utils";

/**
 * Sub-navigasi konsisten untuk Mode Keuangan (Nielsen #4: Consistency and Standards),
 * sejajar dengan AcademicNavTabs pada Mode Akademik.
 */
export function FinanceNavTabs() {
  const pathname = usePathname();
  const { getMonthlyBudgetSummary } = useDataStore();
  const summary = getMonthlyBudgetSummary();

  const alertBudgetsCount = summary.categories.filter(
    (c) => c.monthlyLimit > 0 && c.usedPercentage >= 80
  ).length;

  const tabs = [
    {
      label: "Transaksi",
      href: "/finance",
      icon: Receipt,
    },
    {
      label: "Budget Bulanan",
      href: "/finance/budget",
      icon: PieChart,
      badge: alertBudgetsCount > 0 ? alertBudgetsCount : undefined,
      badgeAlert: true,
    },
    {
      label: "Laporan & Grafik",
      href: "/finance/reports",
      icon: BarChart3,
    },
  ];

  return (
    <div className="lg:hidden w-full overflow-x-auto no-scrollbar pb-1">
      <div className="flex items-center gap-1 p-1 bg-subtle border border-border rounded-xl w-full sm:w-fit min-w-max">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = pathname === tab.href;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-bold transition-colors select-none whitespace-nowrap",
                isActive
                  ? "bg-accent-deep text-white"
                  : "text-muted hover:text-foreground hover:bg-surface/70"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={cn(
                    "text-[10px] px-1.5 py-0.5 rounded-md font-bold tabular-nums",
                    isActive
                      ? "bg-white/25 text-white"
                      : "bg-[#FFE8EA] dark:bg-[#3B1E22] text-[#C82838] dark:text-[#FFA4AD]"
                  )}
                  title="Kategori mendekati atau melewati batas budget"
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
