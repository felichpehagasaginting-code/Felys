"use client";

import React from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  primaryAction?: {
    label: string;
    onClick: () => void;
    variant?: "primary" | "secondary" | "academic" | "finance";
    icon?: React.ReactNode;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
  };
  className?: string;
}

/**
 * Komponen EmptyState minimalis dan konsisten (Nielsen #8 & #9):
 * memberikan kejelasan kondisi kosong dan langkah aksi berikutnya.
 */
export function EmptyState({
  icon,
  title,
  description,
  primaryAction,
  secondaryAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "p-10 sm:p-12 text-center rounded-3xl bg-surface border border-border border-dashed space-y-3",
        className
      )}
    >
      <div className="w-12 h-12 rounded-2xl bg-accent/10 text-accent mx-auto flex items-center justify-center">
        {icon}
      </div>
      <div className="space-y-1 max-w-sm mx-auto">
        <p className="text-sm font-bold text-foreground">{title}</p>
        <p className="text-xs text-muted leading-relaxed">{description}</p>
      </div>
      {(primaryAction || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          {primaryAction && (
            <Button
              type="button"
              size="sm"
              variant={primaryAction.variant ?? "primary"}
              onClick={primaryAction.onClick}
              className="rounded-xl"
            >
              {primaryAction.icon}
              <span>{primaryAction.label}</span>
            </Button>
          )}
          {secondaryAction && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={secondaryAction.onClick}
              className="rounded-xl"
            >
              {secondaryAction.icon}
              <span>{secondaryAction.label}</span>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
