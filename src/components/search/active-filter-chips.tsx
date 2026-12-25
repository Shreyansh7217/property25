"use client";

import * as React from "react";
import { AlertTriangle, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ActiveFilterChip } from "@/components/search/filter-helpers";

interface ActiveFilterChipsProps {
  chips: ActiveFilterChip[];
  validationWarnings?: string[];
  onRemoveChip: (chip: ActiveFilterChip) => void;
  onClearAll: () => void;
  /** Maximum chips shown before "+N more" disclosure prevents viewport flooding */
  maxVisibleChips?: number;
}

/**
 * Removable Active Filter Chips Summary (Phase 12)
 * - Displays applied search filters cleanly above results with individual removal,
 *   progressive "+N more" expansion when many filters are active, and Clear All.
 */
export function ActiveFilterChips({
  chips,
  validationWarnings = [],
  onRemoveChip,
  onClearAll,
  maxVisibleChips = 6,
}: ActiveFilterChipsProps) {
  const [expanded, setExpanded] = React.useState(false);

  React.useEffect(() => {
    if (chips.length <= maxVisibleChips && expanded) {
      setExpanded(false);
    }
  }, [chips.length, maxVisibleChips, expanded]);

  if (chips.length === 0 && validationWarnings.length === 0) return null;

  const shouldTruncate = !expanded && chips.length > maxVisibleChips;
  const visibleChips = shouldTruncate ? chips.slice(0, maxVisibleChips) : chips;
  const hiddenCount = chips.length - visibleChips.length;

  return (
    <div className="space-y-2">
      {validationWarnings.length > 0 ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-950"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-warning"
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <p className="font-semibold">
              Some invalid URL filter criteria were adjusted
            </p>
            {validationWarnings.map((warning, i) => (
              <p key={i} className="text-amber-900/80">
                {warning}
              </p>
            ))}
          </div>
        </div>
      ) : null}

      {chips.length > 0 ? (
        <div
          role="region"
          aria-label="Active property filters"
          className="flex flex-wrap items-center gap-2 py-0.5"
        >
          <span className="mr-0.5 shrink-0 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-blue-700 tabular-nums">
            Active ({chips.length})
          </span>

          {visibleChips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => onRemoveChip(chip)}
              aria-label={`Remove ${chip.label} filter`}
              className="group inline-flex min-h-7 max-w-full items-center gap-1.5 rounded-md border border-primary/25 bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="max-w-[180px] truncate sm:max-w-[220px]">
                {chip.label}
              </span>
              <X
                className="h-3 w-3 shrink-0 opacity-80 transition-opacity group-hover:opacity-100"
                aria-hidden="true"
              />
            </button>
          ))}

          {hiddenCount > 0 ? (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="inline-flex min-h-7 items-center rounded-md border border-border bg-surface px-2.5 text-xs font-semibold text-slate-blue-700 transition-colors hover:border-slate-blue-400 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              +{hiddenCount} more
            </button>
          ) : expanded && chips.length > maxVisibleChips ? (
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="inline-flex min-h-7 items-center rounded-md px-2 text-xs font-semibold text-slate-blue-700 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Show less
            </button>
          ) : null}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClearAll}
            className="ml-auto h-7 shrink-0 gap-1.5 px-2 text-xs font-semibold text-slate-blue-700 hover:bg-surface hover:text-primary"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Clear all</span>
          </Button>
        </div>
      ) : null}
    </div>
  );
}
