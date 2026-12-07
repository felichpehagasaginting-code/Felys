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
    <div className="w-full overflow-x-auto no-scrollbar pb-1">
      <div className="flex items-center gap-1.5 p-1 bg-[#E5F2EE] dark:bg-[#21322C] rounded-2xl w-full sm:w-fit min-w-max">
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
                  ? "bg-[#37B98F] text-white shadow-soft"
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
                      : "bg-[#FF7A85]/20 text-[#D93D4A]"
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
