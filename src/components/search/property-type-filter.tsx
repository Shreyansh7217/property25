"use client";

import * as React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import type { PublicPropertyTypeDto } from "@/modules/taxonomy/service";

export interface PropertyTypeFilterProps {
  propertyTypes: readonly PublicPropertyTypeDto[];
  selectedType?: string;
  selectedTypes: readonly string[];
  onChange: (next: { type: string | undefined; types: string[] }) => void;
}

const INITIAL_VISIBLE_TYPES = 5;

/**
 * Multi-select Property Subtype Filter (Phase 12 — Level 1 Essential Filter).
 * Uses only actual category subtypes from Property25's taxonomy database/seed
 * and maps cleanly onto the backend's `type` / `types` query compiler contract.
 */
export function PropertyTypeFilter({
  propertyTypes,
  selectedType,
  selectedTypes,
  onChange,
}: PropertyTypeFilterProps) {
  const [showAll, setShowAll] = React.useState(false);

  if (propertyTypes.length === 0) return null;

  const activeSet = new Set<string>([
    ...(selectedType ? [selectedType] : []),
    ...selectedTypes,
  ]);

  const displayedTypes = showAll
    ? propertyTypes
    : propertyTypes.slice(0, INITIAL_VISIBLE_TYPES);
  const hiddenCount = Math.max(0, propertyTypes.length - displayedTypes.length);

  const handleToggle = (slug: string) => {
    const next = new Set(activeSet);
    if (next.has(slug)) {
      next.delete(slug);
    } else {
      next.add(slug);
    }
    const list = Array.from(next);
    if (list.length === 0) {
      onChange({ type: undefined, types: [] });
    } else if (list.length === 1) {
      onChange({ type: undefined, types: list });
    } else {
      onChange({ type: undefined, types: list });
    }
  };

  return (
    <div className="space-y-2" role="group" aria-label="Property types">
      {displayedTypes.map((pt) => {
        const checked = activeSet.has(pt.slug);
        return (
          <label
            key={pt.slug}
            className="flex min-h-8 cursor-pointer items-center gap-2.5 rounded-md px-1 py-0.5 text-[13px] font-medium text-foreground transition-colors hover:bg-surface-muted/50"
          >
            <Checkbox
              checked={checked}
              aria-label={pt.name}
              onCheckedChange={() => handleToggle(pt.slug)}
            />
            <span className="truncate">{pt.name}</span>
          </label>
        );
      })}

      {propertyTypes.length > INITIAL_VISIBLE_TYPES ? (
        <button
          type="button"
          onClick={() => setShowAll((prev) => !prev)}
          className="inline-flex min-h-8 items-center text-xs font-semibold text-slate-blue-700 hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
        >
          {showAll
            ? "Show Fewer Property Types"
            : `Show More Types (+${hiddenCount})`}
        </button>
      ) : null}
    </div>
  );
}
