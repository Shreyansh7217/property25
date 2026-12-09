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
}

/**
 * Removable Active Filter Chips Strip (UI-02)
 * - Displays applied search filters cleanly above results with individual removal and Clear All.
 */
export function ActiveFilterChips({
  chips,
  validationWarnings = [],
  onRemoveChip,
  onClearAll,
}: ActiveFilterChipsProps) {
  if (chips.length === 0 && validationWarnings.length === 0) return null;

  return (
    <div className="space-y-2.5">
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
          aria-label="Active property filters"
          className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2.5 shadow-subtle sm:px-4"
        >
          <span className="mr-0.5 shrink-0 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Active ({chips.length})
          </span>

          {chips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => onRemoveChip(chip)}
              aria-label={`Remove ${chip.label} filter`}
              className="group inline-flex h-7 max-w-full items-center gap-1.5 rounded-full border border-accent/25 bg-accent-subtle/90 px-3 text-xs font-semibold text-accent transition-all hover:border-accent hover:bg-accent hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="max-w-[180px] truncate sm:max-w-[220px]">
                {chip.label}
              </span>
              <X
                className="h-3 w-3 shrink-0 opacity-75 transition-opacity group-hover:opacity-100"
                aria-hidden="true"
              />
            </button>
          ))}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClearAll}
            className="ml-auto h-7 shrink-0 gap-1.5 px-2.5 text-xs font-semibold text-muted-foreground hover:bg-section hover:text-primary"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Clear all</span>
          </Button>
        </div>
      ) : null}
    </div>
  );
}
