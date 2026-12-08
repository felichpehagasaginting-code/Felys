"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "academic" | "finance" | "career";
  size?: "sm" | "md" | "lg" | "icon";
  isLoading?: boolean;
  loadingText?: string;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      loadingText,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98] select-none";

    const variantStyles = {
      primary: "bg-accent-deep text-white hover:opacity-90 focus:ring-accent-deep",
      academic: "bg-[#6D4AFF] text-white hover:bg-[#5B38EE] focus:ring-[#6D4AFF]",
      finance: "bg-[#157A57] text-white hover:bg-[#116648] focus:ring-[#157A57]",
      career: "bg-[#2563EB] text-white hover:bg-[#1D4ED8] focus:ring-[#2563EB]",
      secondary: "bg-surface border border-border text-foreground hover:bg-subtle focus:ring-accent-deep",
      ghost: "bg-transparent text-muted hover:text-foreground hover:bg-subtle focus:ring-transparent",
      danger: "bg-[#C82838] text-white hover:bg-[#B02030] focus:ring-[#C82838]",
    };

    const sizeStyles = {
      sm: "h-9 px-3.5 text-xs rounded-xl gap-1.5",
      md: "h-11 px-5 text-sm rounded-xl gap-2",
      lg: "h-13 px-6 text-base rounded-2xl gap-2.5",
      icon: "h-10 w-10 p-0 rounded-xl",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        className={cn(baseStyles, variantStyles[variant], sizeStyles[size], className)}
        {...props}
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
            {loadingText ? <span>{loadingText}</span> : children}
          </>
        ) : (
          children
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
