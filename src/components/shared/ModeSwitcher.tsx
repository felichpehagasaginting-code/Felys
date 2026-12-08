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
      activeColor: "bg-[#6D4AFF]",
      activeTextColor: "text-white",
    },
    {
      id: "finance",
      label: "Finance",
      icon: <Wallet className="w-3.5 h-3.5" />,
      activeColor: "bg-[#157A57]",
      activeTextColor: "text-white",
    },
    {
      id: "career",
      label: "Career",
      icon: <Briefcase className="w-3.5 h-3.5" />,
      activeColor: "bg-[#2563EB]",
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
