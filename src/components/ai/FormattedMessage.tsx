"use client";

import React from "react";
import { Lightbulb, ArrowRight, Plus, Wallet, Clock } from "lucide-react";
import { FioActionDispatcher } from "@/lib/fio-action-dispatcher";

interface FormattedMessageProps {
  content: string;
  isUser?: boolean;
}

export function FormattedMessage({ content, isUser }: FormattedMessageProps) {
  if (isUser) {
    return <div className="whitespace-pre-wrap leading-relaxed">{content}</div>;
  }

  const actionButtons = FioActionDispatcher.detectActions(content);
  const paragraphs = content.split(/\n\n+/);

  return (
    <div className="space-y-3 text-[13px] leading-[1.65] text-foreground">
      {paragraphs.map((para, pIdx) => {
        const trimmedPara = para.trim();
        if (!trimmedPara) return null;

        const isCallout =
          trimmedPara.toLowerCase().startsWith("saran fio:") ||
          trimmedPara.toLowerCase().startsWith("tips:") ||
          trimmedPara.toLowerCase().startsWith("catatan:") ||
          trimmedPara.toLowerCase().startsWith("rekomendasi:");

        if (isCallout) {
          const colonIdx = trimmedPara.indexOf(":");
          const title = trimmedPara.substring(0, colonIdx);
          const body = trimmedPara.substring(colonIdx + 1).trim();

          return (
            <div
              key={pIdx}
              className="p-3 rounded-xl bg-subtle/80 border border-border space-y-1"
            >
              <div className="flex items-center gap-1.5 text-accent-deep font-bold text-[11px] uppercase tracking-wider">
                <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                <span>{title}</span>
              </div>
              <div className="text-[13px] text-foreground/95">
                {renderInlineMarkdown(body)}
              </div>
            </div>
          );
        }

        const lines = para.split("\n");

        return (
          <div key={pIdx} className="space-y-1.5">
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();

              if (trimmed.startsWith("* ") || trimmed.startsWith("- ") || trimmed.startsWith("• ")) {
                const bulletText = trimmed.replace(/^(\*|\-|•)\s+/, "");
                return (
                  <div key={lIdx} className="flex items-start gap-2.5 pl-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-accent-deep mt-2 shrink-0" />
                    <span className="flex-1">{renderInlineMarkdown(bulletText)}</span>
                  </div>
                );
              }

              const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
              if (numMatch) {
                return (
                  <div key={lIdx} className="flex items-start gap-2 pl-0.5">
                    <span className="font-bold text-accent-deep text-xs tabular-nums mt-0.5 shrink-0">
                      {numMatch[1]}.
                    </span>
                    <span className="flex-1">{renderInlineMarkdown(numMatch[2])}</span>
                  </div>
                );
              }

              return (
                <p key={lIdx} className={lIdx > 0 ? "pt-0.5" : ""}>
                  {renderInlineMarkdown(line)}
                </p>
              );
            })}
          </div>
        );
      })}

      {actionButtons.length > 0 && (
        <div className="pt-2.5 flex flex-wrap gap-2 border-t border-border">
          {actionButtons.map((btn, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => FioActionDispatcher.execute(btn.action, btn.param)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent-soft text-accent-deep border border-accent-deep/20 font-bold text-xs hover:bg-accent-deep hover:text-white active:scale-95 transition-colors"
            >
              {btn.icon === "timer" && <Clock className="w-3.5 h-3.5" />}
              {btn.icon === "wallet" && <Wallet className="w-3.5 h-3.5" />}
              {btn.icon === "plus" && <Plus className="w-3.5 h-3.5" />}
              <span>{btn.label}</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(
    /(\*\*[^*]+?\*\*|\*[^*]+?\*|`[^`]+?`|-?Rp\s?[\d.,]+|\b\d+%\b)/g
  );

  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
      return (
        <strong key={index} className="font-bold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith("*") && part.endsWith("*") && part.length >= 2) {
      return (
        <em key={index} className="italic text-foreground/90">
          {part.slice(1, -1)}
        </em>
      );
    }

    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return (
        <code
          key={index}
          className="px-1.5 py-0.5 rounded-md bg-subtle border border-border font-mono text-[12px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (/^-?Rp\s?[\d.,]+$/i.test(part)) {
      const isDeficit = part.startsWith("-");
      return (
        <span
          key={index}
          className={`inline-flex items-center px-1.5 py-0.5 rounded-md font-bold text-[12px] tabular-nums tracking-tight mx-0.5 ${
            isDeficit
              ? "bg-[#FFE8EA] dark:bg-[#3B1E22] text-[#C82838] dark:text-[#FFA4AD]"
              : "bg-[#E2F6EE] dark:bg-[#193529] text-[#116648] dark:text-[#34D399]"
          }`}
        >
          {part}
        </span>
      );
    }

    if (/^\b\d+%\b$/.test(part)) {
      return (
        <span
          key={index}
          className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-accent-soft text-accent-deep font-bold text-[12px] tabular-nums mx-0.5"
        >
          {part}
        </span>
      );
    }

    return part;
  });
}
