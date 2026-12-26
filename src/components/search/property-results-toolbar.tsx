"use client";

import * as React from "react";
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  LayoutGrid,
  List,
  Loader2,
  Map as MapIcon,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { SORT_OPTIONS_LIST } from "@/components/search/filter-helpers";
import type { AdvancedSortValue } from "@/validations/search-config";
import { cn } from "@/lib/utils/cn";

export interface PropertyViewSwitcherProps {
  viewMode: "list" | "grid";
  showMapView: boolean;
  onSelectView: (mode: "list" | "grid" | "map") => void;
  className?: string;
}

/**
 * Compact segmented view switcher (List / Grid / Map) using Burgundy Prime `#6B0F29`
 * for active state with accessible labels and tooltips.
 */
export function PropertyViewSwitcher({
  viewMode,
  showMapView,
  onSelectView,
  className,
}: PropertyViewSwitcherProps) {
  return (
    <div
      role="group"
      aria-label="Results view mode"
      className={cn(
        "inline-flex rounded-lg border border-border bg-surface-muted/80 p-0.5",
        className
      )}
    >
      <button
        type="button"
        aria-pressed={!showMapView && viewMode === "list"}
        aria-label="List view"
        title="List view"
        onClick={() => onSelectView("list")}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          !showMapView && viewMode === "list"
            ? "bg-primary text-primary-foreground shadow-subtle"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <List className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">List</span>
      </button>
      <button
        type="button"
        aria-pressed={!showMapView && viewMode === "grid"}
        aria-label="Grid view"
        title="Grid view"
        onClick={() => onSelectView("grid")}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          !showMapView && viewMode === "grid"
            ? "bg-primary text-primary-foreground shadow-subtle"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Grid</span>
      </button>
      <button
        type="button"
        aria-pressed={showMapView}
        aria-label="Map view"
        title="Map view"
        onClick={() => onSelectView(showMapView ? viewMode : "map")}
        className={cn(
          "hidden h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:inline-flex",
          showMapView
            ? "bg-primary text-primary-foreground shadow-subtle"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Map</span>
      </button>
    </div>
  );
}

export interface PropertySortControlProps {
  value: AdvancedSortValue;
  onChange: (nextSort: AdvancedSortValue) => void;
  className?: string;
}

/**
 * Desktop PropertySortControl with explicit `Sort by:` label prefix and all
 * 6 verified backend sort criteria.
 */
export function PropertySortControl({
  value,
  onChange,
  className,
}: PropertySortControlProps) {
  return (
    <div className={cn("inline-flex items-center gap-2", className)}>
      <span className="hidden text-xs font-semibold text-slate-blue-700 xl:inline">
        Sort by:
      </span>
      <Select
        value={value}
        onValueChange={(next) => onChange(next as AdvancedSortValue)}
      >
        <SelectTrigger
          className="h-10 w-[196px] rounded-lg border-border bg-surface text-xs font-semibold text-foreground hover:border-border-strong"
          aria-label="Sort property results"
        >
          <div className="flex min-w-0 items-center gap-1.5 truncate">
            <ArrowUpDown
              className="h-3.5 w-3.5 shrink-0 text-slate-blue-700 xl:hidden"
              aria-hidden="true"
            />
            <SelectValue />
          </div>
        </SelectTrigger>
        <SelectContent align="end">
          {SORT_OPTIONS_LIST.map((opt) => (
            <SelectItem key={opt.value} value={opt.value} className="min-h-10">
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export interface MobileSortSheetProps {
  value: AdvancedSortValue;
  onChange: (nextSort: AdvancedSortValue) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * Compact Mobile Bottom Sort Sheet (`< lg`) with comfortable 44px+ radio rows,
 * Burgundy Prime active state, and immediate single-tap selection.
 */
export function MobileSortSheet({
  value,
  onChange,
  open: controlledOpen,
  onOpenChange,
}: MobileSortSheetProps) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };

  const activeLabel =
    SORT_OPTIONS_LIST.find((opt) => opt.value === value)?.label ?? "Relevance";

  return (
    <Sheet open={isOpen} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label={`Sort results: ${activeLabel}`}
          className="inline-flex h-10 min-w-0 flex-1 items-center justify-between gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs font-semibold text-foreground transition-colors hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-2 sm:px-3"
        >
          <span className="flex min-w-0 items-center gap-1.5 truncate">
            <ArrowUpDown
              className="hidden h-3.5 w-3.5 shrink-0 text-slate-blue-700 min-[360px]:inline-block"
              aria-hidden="true"
            />
            <span className="truncate">{activeLabel}</span>
          </span>
          <ChevronDown
            className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        </button>
      </SheetTrigger>

      <SheetContent
        side="bottom"
        closeLabel="Close sort menu"
        className="flex max-h-[75dvh] flex-col gap-0 overflow-hidden rounded-t-2xl bg-surface p-0"
      >
        <SheetHeader className="shrink-0 border-b border-border bg-warm/75 px-4 py-3.5 pr-12 text-left">
          <SheetTitle className="font-display text-base font-bold text-foreground">
            Sort Properties
          </SheetTitle>
          <SheetDescription className="text-xs text-muted-foreground">
            Order matching listings while keeping your active filters intact.
          </SheetDescription>
        </SheetHeader>

        <div
          role="radiogroup"
          aria-label="Sort properties"
          className="divide-y divide-border/70 overflow-y-auto pb-[max(1rem,var(--safe-bottom))]"
        >
          {SORT_OPTIONS_LIST.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  selected
                    ? "bg-primary-subtle/75 text-primary"
                    : "bg-surface text-foreground hover:bg-surface-muted/60"
                )}
              >
                <span>{opt.label}</span>
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border-strong bg-surface"
                  )}
                >
                  {selected ? (
                    <Check className="h-3 w-3" aria-hidden="true" />
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export interface PropertyResultsToolbarProps {
  loading: boolean;
  hasError: boolean;
  totalCount: number;
  totalPages: number;
  rangeStart: number;
  rangeEnd: number;
  locationLabel: string;
  viewMode: "list" | "grid";
  showMapView: boolean;
  sortValue: AdvancedSortValue;
  onSelectView: (mode: "list" | "grid" | "map") => void;
  onSortChange: (nextSort: AdvancedSortValue) => void;
}

/**
 * Cohesive Property25 Results Toolbar (Phase 14 — Concept C):
 * Honest live count + range summary on left; segmented List/Grid/Map view switcher
 * and Sort By control on right.
 */
export function PropertyResultsToolbar({
  loading,
  hasError,
  totalCount,
  totalPages,
  rangeStart,
  rangeEnd,
  locationLabel,
  viewMode,
  showMapView,
  sortValue,
  onSelectView,
  onSortChange,
}: PropertyResultsToolbarProps) {
  return (
    <div
      data-testid="property-results-toolbar"
      className="flex flex-wrap items-center justify-between gap-2.5 px-0.5 py-0.5 lg:sticky lg:top-[calc(var(--public-header-offset,68px)+0.75rem)] lg:z-20 lg:rounded-xl lg:border lg:border-border lg:bg-surface lg:px-4 lg:py-2.5 lg:shadow-subtle"
    >
      <div
        className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5"
        role="status"
        aria-live="polite"
      >
        {loading ? (
          <Loader2
            className="h-3.5 w-3.5 animate-spin text-primary"
            aria-hidden="true"
          />
        ) : null}
        {hasError ? (
          <p className="font-display text-sm font-bold text-foreground">
            Results temporarily unavailable
          </p>
        ) : (
          <>
            <p className="font-display text-sm font-bold text-foreground tabular-nums">
              {totalCount} {totalCount === 1 ? "property" : "properties"} found
            </p>
            {totalPages > 1 && rangeStart > 0 && !showMapView ? (
              <span className="text-xs font-medium text-muted-foreground tabular-nums">
                · Showing {rangeStart}–{rangeEnd}
              </span>
            ) : null}
            {locationLabel !== "India" ? (
              <span className="text-xs text-muted-foreground">
                in{" "}
                <strong className="font-semibold text-foreground">
                  {locationLabel}
                </strong>
              </span>
            ) : null}
          </>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        <PropertyViewSwitcher
          viewMode={viewMode}
          showMapView={showMapView}
          onSelectView={onSelectView}
        />

        <div className="hidden lg:block">
          <PropertySortControl value={sortValue} onChange={onSortChange} />
        </div>
      </div>
    </div>
  );
}
