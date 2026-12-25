"use client";

import * as React from "react";
import { ChevronDown, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface FilterGroupSectionProps {
  title: string;
  description?: string | null;
  isOpen: boolean;
  onToggle: () => void;
  activeCount?: number;
  onReset?: () => void;
  collapsedSummary?: string | null;
  children: React.ReactNode;
  className?: string;
}

/**
 * Reusable calm collapsible filter group section used identically in the
 * desktop 272px sidebar and the mobile bottom filter drawer.
 */
export function FilterGroupSection({
  title,
  description,
  isOpen,
  onToggle,
  activeCount = 0,
  onReset,
  collapsedSummary,
  children,
  className,
}: FilterGroupSectionProps) {
  const panelId = React.useId();

  return (
    <section className={cn("bg-surface", className)}>
      <div className="flex items-center justify-between gap-1 pr-2">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          aria-controls={panelId}
          className="flex min-h-10 min-w-0 flex-1 items-center justify-between gap-1.5 px-3.5 py-2 text-left transition-colors duration-fast hover:bg-surface-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="truncate font-display text-[13.5px] font-bold text-foreground">
                {title}
              </span>
              {activeCount > 0 ? (
                <span
                  aria-label={`${activeCount} active`}
                  className="inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground tabular-nums"
                >
                  {activeCount}
                </span>
              ) : null}
            </div>
            {!isOpen && collapsedSummary ? (
              <p className="mt-0.5 truncate text-[11px] font-medium text-slate-blue-700">
                {collapsedSummary}
              </p>
            ) : null}
          </div>

          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-slate-blue-700 transition-transform duration-fast motion-reduce:transition-none",
              isOpen && "rotate-180"
            )}
            aria-hidden="true"
          />
        </button>

        {activeCount > 0 && onReset ? (
          <button
            type="button"
            onClick={onReset}
            aria-label={`Reset ${title}`}
            title={`Reset ${title}`}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-blue-700 transition-colors hover:bg-surface-muted hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {isOpen ? (
        <div id={panelId} className="px-3.5 pb-3 pt-0.5">
          {description ? (
            <p className="mb-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}
          {children}
        </div>
      ) : null}
    </section>
  );
}
