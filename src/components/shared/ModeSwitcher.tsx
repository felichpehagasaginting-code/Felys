"use client";

import React from "react";
import { GraduationCap, Wallet, Briefcase } from "lucide-react";
import { useModeStore, AppMode } from "@/stores/use-mode-store";
import { triggerHaptic } from "@/lib/haptics";
import { playWhoosh } from "@/lib/sounds";
import { IOSSegmentedControl, SegmentOption } from "@/components/ui/IOSSegmentedControl";

export function ModeSwitcher() {
  const { activeMode, setActiveMode } = useModeStore();

  const handleSwitch = (mode: AppMode) => {
    if (activeMode !== mode) {
      triggerHaptic("medium");
      playWhoosh();
      setActiveMode(mode);
    }
  };

  const options: SegmentOption<AppMode>[] = [
    {
      id: "academic",
      label: "Akademik",
      icon: <GraduationCap className="w-3.5 h-3.5" />,
      activeColor: "bg-[#7C5CFA]",
      activeTextColor: "text-white",
    },
    {
      id: "finance",
      label: "Finance",
      icon: <Wallet className="w-3.5 h-3.5" />,
      activeColor: "bg-[#7FE3C0]",
      activeTextColor: "text-[#0F3E30] dark:text-[#0F3E30]",
    },
    {
      id: "career",
      label: "Career",
      icon: <Briefcase className="w-3.5 h-3.5" />,
      activeColor: "bg-[#3B82F6]",
      activeTextColor: "text-white",
    },
  ];

  return (
    <IOSSegmentedControl<AppMode>
      options={options}
      value={activeMode}
      onChange={handleSwitch}
      size="sm"
      className="w-60 sm:w-72 shadow-xs"
    />
  );
}
