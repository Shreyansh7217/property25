"use client";

import * as React from "react";
import {
  ChevronDown,
  ChevronRight,
  Info,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  AREA_METRICS,
  AREA_METRIC_LABELS,
  AREA_UNIT_LABELS,
  SEARCH_AREA_UNITS,
  formatBudgetLabel,
} from "@/components/search/filter-helpers";
import type {
  ResolvedSearchFilterItem,
  ResolvedSearchFilterSchema,
} from "@/modules/search/filter-resolver";
import type {
  AdvancedPropertySearchFilters,
  AreaMetricValue,
  SearchAreaUnitValue,
} from "@/validations/search-config";
import { cn } from "@/lib/utils/cn";

export interface AdvancedFilterPanelProps {
  filters: AdvancedPropertySearchFilters;
  schema: ResolvedSearchFilterSchema;
  onChange: (next: AdvancedPropertySearchFilters) => void;
  className?: string;
}

function toggleArrayValue<T extends string | number>(
  list: readonly T[],
  value: T
): T[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

function getFilterSelectionCount(
  filter: ResolvedSearchFilterItem,
  filters: AdvancedPropertySearchFilters
): number {
  switch (filter.filterKey) {
    case "budget":
      return filters.minPrice !== undefined || filters.maxPrice !== undefined ? 1 : 0;
    case "bhk":
      return filters.bhk.length;
    case "area":
      return filters.minArea !== undefined || filters.maxArea !== undefined ? 1 : 0;
    case "furnishing":
      return filters.furnishing.length;
    case "possession":
      return filters.possession.length;
    case "available_from":
      return filters.availableFrom ? 1 : 0;
    case "age":
      return filters.age.length;
    case "floor":
      return filters.floor.length;
    case "facing":
      return filters.facing.length;
    case "ownership_type":
      return filters.ownershipType ? 1 : 0;
    case "bathrooms":
      return filters.bathrooms !== undefined ? 1 : 0;
    case "parking_spaces":
      return filters.parkingSpaces !== undefined ? 1 : 0;
    case "deposit_max":
      return filters.depositMax !== undefined ? 1 : 0;
    case "road_width_ft":
      return filters.roadWidthMinFt !== undefined ? 1 : 0;
    case "pg_gender":
      return filters.pgGender ? 1 : 0;
    case "pg_sharing":
      return filters.pgSharing.length;
    case "pg_food":
      return filters.foodIncluded !== undefined ? 1 : 0;
    case "pg_ac":
      return filters.acAvailable !== undefined ? 1 : 0;
    case "pg_wifi":
      return filters.wifiAvailable !== undefined ? 1 : 0;
    case "workstations_min":
      return filters.workstationsMin !== undefined ? 1 : 0;
    case "cabins_min":
      return filters.cabinsMin !== undefined ? 1 : 0;
    case "amenities":
      return filters.amenities.length;
    case "posted_by":
      return filters.postedBy.length;
    case "listing_attributes":
      return (
        Number(filters.verifiedOnly) +
        Number(filters.featuredOnly) +
        Number(filters.hasPhotos) +
        Number(filters.hasVideos) +
        Number(filters.recentlyPostedDays !== undefined)
      );
    default:
      return filters.dynamic[filter.filterKey] !== undefined ? 1 : 0;
  }
}

function clearSingleFilterSection(
  filterKey: string,
  filters: AdvancedPropertySearchFilters
): Partial<AdvancedPropertySearchFilters> {
  switch (filterKey) {
    case "budget":
      return { minPrice: undefined, maxPrice: undefined };
    case "bhk":
      return { bhk: [] };
    case "area":
      return { minArea: undefined, maxArea: undefined };
    case "furnishing":
      return { furnishing: [] };
    case "possession":
      return { possession: [] };
    case "available_from":
      return { availableFrom: undefined };
    case "age":
      return { age: [] };
    case "floor":
      return { floor: [] };
    case "facing":
      return { facing: [] };
    case "ownership_type":
      return { ownershipType: undefined };
    case "bathrooms":
      return { bathrooms: undefined };
    case "parking_spaces":
      return { parkingSpaces: undefined };
    case "deposit_max":
      return { depositMax: undefined };
    case "road_width_ft":
      return { roadWidthMinFt: undefined };
    case "pg_gender":
      return { pgGender: undefined };
    case "pg_sharing":
      return { pgSharing: [] };
    case "pg_food":
      return { foodIncluded: undefined };
    case "pg_ac":
      return { acAvailable: undefined };
    case "pg_wifi":
      return { wifiAvailable: undefined };
    case "workstations_min":
      return { workstationsMin: undefined };
    case "cabins_min":
      return { cabinsMin: undefined };
    case "amenities":
      return { amenities: [] };
    case "posted_by":
      return { postedBy: [] };
    case "listing_attributes":
      return {
        verifiedOnly: false,
        featuredOnly: false,
        hasPhotos: false,
        hasVideos: false,
        recentlyPostedDays: undefined,
      };
    default: {
      const nextDyn = { ...filters.dynamic };
      delete nextDyn[filterKey];
      return { dynamic: nextDyn };
    }
  }
}

function parseOptionalPositiveNum(raw: string): number | undefined {
  const cleaned = raw.trim();
  if (!cleaned) return undefined;
  const num = Number(cleaned);
  return Number.isFinite(num) && num >= 0 ? num : undefined;
}

/**
 * property25 — UI-11 Contextual Search Filter Sidebar (`SearchFilterSidebar`)
 * - Preserves collapsed section states without dropping active selections.
 * - Debounces & validates numeric ranges (Budget, Area, Deposit) before emitting updates
 *   so mid-typing never triggers HTTP 400 validation errors or request storms.
 * - Displays per-section selection counts, quick reset actions, Indian INR formatting,
 *   explicit Area measurement basis rules, and expandable Amenities search.
 */
export function AdvancedFilterPanel({
  filters,
  schema,
  onChange,
  className,
}: AdvancedFilterPanelProps) {
  const [showAllAdvanced, setShowAllAdvanced] = React.useState(false);
  const [amenityQuery, setAmenityQuery] = React.useState("");
  const [showAllAmenities, setShowAllAmenities] = React.useState(false);

  // Buffered numeric text inputs to prevent mid-typing 400 errors & request storms
  const [minPriceDraft, setMinPriceDraft] = React.useState(
    filters.minPrice !== undefined ? String(filters.minPrice) : ""
  );
  const [maxPriceDraft, setMaxPriceDraft] = React.useState(
    filters.maxPrice !== undefined ? String(filters.maxPrice) : ""
  );
  const [minAreaDraft, setMinAreaDraft] = React.useState(
    filters.minArea !== undefined ? String(filters.minArea) : ""
  );
  const [maxAreaDraft, setMaxAreaDraft] = React.useState(
    filters.maxArea !== undefined ? String(filters.maxArea) : ""
  );
  const [depositDraft, setDepositDraft] = React.useState(
    filters.depositMax !== undefined ? String(filters.depositMax) : ""
  );

  // Keep buffered drafts aligned when external filters reset (e.g. preset click / Clear All / chip remove)
  React.useEffect(() => {
    setMinPriceDraft(filters.minPrice !== undefined ? String(filters.minPrice) : "");
  }, [filters.minPrice]);

  React.useEffect(() => {
    setMaxPriceDraft(filters.maxPrice !== undefined ? String(filters.maxPrice) : "");
  }, [filters.maxPrice]);

  React.useEffect(() => {
    setMinAreaDraft(filters.minArea !== undefined ? String(filters.minArea) : "");
  }, [filters.minArea]);

  React.useEffect(() => {
    setMaxAreaDraft(filters.maxArea !== undefined ? String(filters.maxArea) : "");
  }, [filters.maxArea]);

  React.useEffect(() => {
    setDepositDraft(filters.depositMax !== undefined ? String(filters.depositMax) : "");
  }, [filters.depositMax]);

  const [expandedSections, setExpandedSections] = React.useState<
    Record<string, boolean>
  >(() => {
    const initial: Record<string, boolean> = {};
    for (const f of schema.filters) {
      initial[f.filterKey] =
        f.isDefaultExpanded || getFilterSelectionCount(f, filters) > 0;
    }
    return initial;
  });

  // Only initialize newly introduced filter keys when category schema changes;
  // NEVER forcibly re-open a section the user intentionally collapsed (Phase 10).
  React.useEffect(() => {
    setExpandedSections((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const f of schema.filters) {
        if (next[f.filterKey] === undefined) {
          next[f.filterKey] =
            f.isDefaultExpanded || getFilterSelectionCount(f, filters) > 0;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [schema.filters, filters]);

  const toggleSection = (key: string) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const update = React.useCallback(
    (patch: Partial<AdvancedPropertySearchFilters>) => {
      onChange({ ...filters, ...patch, page: 1 });
    },
    [filters, onChange]
  );

  // Debounced commit for typed Budget range (only emits valid min <= max)
  const budgetTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleBudgetCommit = (nextMinStr: string, nextMaxStr: string) => {
    if (budgetTimerRef.current) clearTimeout(budgetTimerRef.current);
    budgetTimerRef.current = setTimeout(() => {
      const nextMin = parseOptionalPositiveNum(nextMinStr);
      const nextMax = parseOptionalPositiveNum(nextMaxStr);
      if (nextMin !== undefined && nextMax !== undefined && nextMax < nextMin) {
        return; // Wait until user finishes typing a valid max >= min
      }
      if (nextMin !== filters.minPrice || nextMax !== filters.maxPrice) {
        onChange({ ...filters, minPrice: nextMin, maxPrice: nextMax, page: 1 });
      }
    }, 360);
  };

  // Debounced commit for typed Area range (only emits valid min <= max)
  const areaTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleAreaCommit = (nextMinStr: string, nextMaxStr: string) => {
    if (areaTimerRef.current) clearTimeout(areaTimerRef.current);
    areaTimerRef.current = setTimeout(() => {
      const rawMin = parseOptionalPositiveNum(nextMinStr);
      const rawMax = parseOptionalPositiveNum(nextMaxStr);
      const nextMin = rawMin && rawMin > 0 ? rawMin : undefined;
      const nextMax = rawMax && rawMax > 0 ? rawMax : undefined;
      if (nextMin !== undefined && nextMax !== undefined && nextMax < nextMin) {
        return;
      }
      if (nextMin !== filters.minArea || nextMax !== filters.maxArea) {
        onChange({ ...filters, minArea: nextMin, maxArea: nextMax, page: 1 });
      }
    }, 360);
  };

  const depositTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleDepositCommit = (nextDepositStr: string) => {
    if (depositTimerRef.current) clearTimeout(depositTimerRef.current);
    depositTimerRef.current = setTimeout(() => {
      const nextVal = parseOptionalPositiveNum(nextDepositStr);
      if (nextVal !== filters.depositMax) {
        onChange({ ...filters, depositMax: nextVal, page: 1 });
      }
    }, 360);
  };

  React.useEffect(() => {
    return () => {
      if (budgetTimerRef.current) clearTimeout(budgetTimerRef.current);
      if (areaTimerRef.current) clearTimeout(areaTimerRef.current);
      if (depositTimerRef.current) clearTimeout(depositTimerRef.current);
    };
  }, []);

  const enabledFilters = schema.filters.filter((f) => f.isEnabled);
  const visibleFilters = enabledFilters.filter(
    (f) =>
      showAllAdvanced ||
      f.isVisibleInBasic ||
      getFilterSelectionCount(f, filters) > 0
  );
  const hiddenAdvancedCount = enabledFilters.length - visibleFilters.length;

  const renderFilterBody = (filter: ResolvedSearchFilterItem) => {
    switch (filter.filterKey) {
      case "budget": {
        const draftMin = parseOptionalPositiveNum(minPriceDraft);
        const draftMax = parseOptionalPositiveNum(maxPriceDraft);
        const rangeError =
          draftMin !== undefined &&
          draftMax !== undefined &&
          draftMax < draftMin;

        return (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="filter-min-budget"
                  className="mb-1 block text-[11px] font-semibold text-muted-foreground"
                >
                  Min Budget (₹)
                </label>
                <Input
                  id="filter-min-budget"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={5000}
                  placeholder="Min"
                  aria-label="Minimum budget in INR"
                  aria-invalid={rangeError}
                  value={minPriceDraft}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setMinPriceDraft(nextVal);
                    scheduleBudgetCommit(nextVal, maxPriceDraft);
                  }}
                  className="h-9 rounded-lg text-xs tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="filter-max-budget"
                  className="mb-1 block text-[11px] font-semibold text-muted-foreground"
                >
                  Max Budget (₹)
                </label>
                <Input
                  id="filter-max-budget"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={5000}
                  placeholder="Max"
                  aria-label="Maximum budget in INR"
                  aria-invalid={rangeError}
                  value={maxPriceDraft}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setMaxPriceDraft(nextVal);
                    scheduleBudgetCommit(minPriceDraft, nextVal);
                  }}
                  className="h-9 rounded-lg text-xs tabular-nums"
                />
              </div>
            </div>

            {rangeError ? (
              <p role="alert" className="text-[11px] font-semibold text-destructive">
                Maximum budget must be greater than or equal to minimum budget.
              </p>
            ) : draftMin !== undefined || draftMax !== undefined ? (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-section px-2.5 py-1.5 text-[11px] font-semibold text-primary tabular-nums">
                <span>
                  {draftMin !== undefined ? formatBudgetLabel(draftMin) : "Any"} –{" "}
                  {draftMax !== undefined ? formatBudgetLabel(draftMax) : "Any"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (budgetTimerRef.current) clearTimeout(budgetTimerRef.current);
                    setMinPriceDraft("");
                    setMaxPriceDraft("");
                    update({ minPrice: undefined, maxPrice: undefined });
                  }}
                  className="text-[10px] font-semibold text-accent hover:underline"
                >
                  Clear
                </button>
              </div>
            ) : null}

            {filter.quickSelectRanges.length > 0 ? (
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Preset budget ranges">
                {filter.quickSelectRanges.map((range) => {
                  const active =
                    filters.minPrice === range.min && filters.maxPrice === range.max;
                  return (
                    <button
                      key={range.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        if (budgetTimerRef.current) clearTimeout(budgetTimerRef.current);
                        const nextMin = active ? undefined : range.min;
                        const nextMax = active ? undefined : range.max;
                        setMinPriceDraft(nextMin !== undefined ? String(nextMin) : "");
                        setMaxPriceDraft(nextMax !== undefined ? String(nextMax) : "");
                        update({ minPrice: nextMin, maxPrice: nextMax });
                      }}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active
                          ? "border-accent bg-accent text-accent-foreground shadow-subtle"
                          : "border-border bg-section/60 text-primary hover:border-accent/50 hover:bg-accent-subtle/50"
                      )}
                    >
                      {range.label}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        );
      }

      case "bhk":
        return (
          <div
            className="grid grid-cols-3 gap-1.5"
            role="group"
            aria-label="BHK configuration"
          >
            {filter.options.map((opt) => {
              const num = Number(opt.value);
              const active = filters.bhk.includes(num);
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ bhk: toggleArrayValue(filters.bhk, num) })}
                  className={cn(
                    "h-9 rounded-lg border px-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                      : "border-border bg-surface text-primary hover:border-slate-300 hover:bg-section"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        );

      case "area": {
        const draftMin = parseOptionalPositiveNum(minAreaDraft);
        const draftMax = parseOptionalPositiveNum(maxAreaDraft);
        const areaError =
          draftMin !== undefined &&
          draftMax !== undefined &&
          draftMin > 0 &&
          draftMax > 0 &&
          draftMax < draftMin;

        const allowedUnits: SearchAreaUnitValue[] = schema.supportsPlot
          ? [...SEARCH_AREA_UNITS]
          : SEARCH_AREA_UNITS.filter((u) => u !== "HECTARE");

        return (
          <div className="space-y-3">
            {!schema.supportsPlot ? (
              <div className="space-y-1.5">
                <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  Measurement Basis
                </span>
                <div className="flex flex-wrap gap-1" role="group" aria-label="Area measurement basis">
                  {AREA_METRICS.filter((m) => m !== "plot").map((metric) => (
                    <button
                      key={metric}
                      type="button"
                      aria-pressed={filters.areaMetric === metric}
                      onClick={() =>
                        update({ areaMetric: metric as AreaMetricValue })
                      }
                      className={cn(
                        "rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        filters.areaMetric === metric
                          ? "border-accent bg-accent-subtle text-accent"
                          : "border-border bg-surface text-muted-foreground hover:text-primary"
                      )}
                    >
                      {AREA_METRIC_LABELS[metric]}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-md border border-border bg-section px-2.5 py-1 text-[11px] font-semibold text-primary">
                <span>Basis: Plot Area</span>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Area Unit
              </span>
              <div className="flex flex-wrap gap-1" role="group" aria-label="Area measurement unit">
                {allowedUnits.map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    aria-pressed={filters.areaUnit === unit}
                    onClick={() => update({ areaUnit: unit })}
                    className={cn(
                      "rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      filters.areaUnit === unit
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-surface text-muted-foreground hover:text-primary"
                    )}
                  >
                    {AREA_UNIT_LABELS[unit]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Input
                type="number"
                inputMode="decimal"
                min={0}
                placeholder={`Min (${AREA_UNIT_LABELS[filters.areaUnit]})`}
                aria-label={`Minimum ${AREA_METRIC_LABELS[filters.areaMetric]} in ${AREA_UNIT_LABELS[filters.areaUnit]}`}
                aria-invalid={areaError}
                value={minAreaDraft}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setMinAreaDraft(nextVal);
                  scheduleAreaCommit(nextVal, maxAreaDraft);
                }}
                className="h-9 rounded-lg text-xs tabular-nums"
              />
              <Input
                type="number"
                inputMode="decimal"
                min={0}
                placeholder={`Max (${AREA_UNIT_LABELS[filters.areaUnit]})`}
                aria-label={`Maximum ${AREA_METRIC_LABELS[filters.areaMetric]} in ${AREA_UNIT_LABELS[filters.areaUnit]}`}
                aria-invalid={areaError}
                value={maxAreaDraft}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setMaxAreaDraft(nextVal);
                  scheduleAreaCommit(minAreaDraft, nextVal);
                }}
                className="h-9 rounded-lg text-xs tabular-nums"
              />
            </div>

            {areaError ? (
              <p role="alert" className="text-[11px] font-semibold text-destructive">
                Maximum area must be greater than or equal to minimum area.
              </p>
            ) : null}

            {filter.quickSelectRanges.length > 0 && filters.areaUnit === "SQFT" ? (
              <div className="flex flex-wrap gap-1.5">
                {filter.quickSelectRanges.map((range) => {
                  const active =
                    filters.minArea === range.min && filters.maxArea === range.max;
                  return (
                    <button
                      key={range.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        if (areaTimerRef.current) clearTimeout(areaTimerRef.current);
                        const nextMin = active ? undefined : range.min;
                        const nextMax = active ? undefined : range.max;
                        setMinAreaDraft(nextMin !== undefined ? String(nextMin) : "");
                        setMaxAreaDraft(nextMax !== undefined ? String(nextMax) : "");
                        update({ minArea: nextMin, maxArea: nextMax });
                      }}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active
                          ? "border-accent bg-accent-subtle text-accent"
                          : "border-border bg-section/60 text-primary hover:border-accent/40"
                      )}
                    >
                      {range.label}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
              <span>
                Matches strictly against recorded{" "}
                <strong className="font-semibold text-primary">
                  {AREA_METRIC_LABELS[filters.areaMetric]}
                </strong>{" "}
                converted to Sq. Ft.
              </span>
            </p>
          </div>
        );
      }

      case "furnishing":
      case "possession":
      case "age":
      case "floor":
      case "facing":
      case "pg_sharing": {
        const currentArr: string[] =
          filter.filterKey === "furnishing"
            ? filters.furnishing
            : filter.filterKey === "possession"
              ? filters.possession
              : filter.filterKey === "age"
                ? filters.age
                : filter.filterKey === "floor"
                  ? filters.floor
                  : filter.filterKey === "facing"
                    ? filters.facing
                    : filters.pgSharing;

        const fieldProp =
          filter.filterKey === "pg_sharing" ? "pgSharing" : filter.filterKey;

        return (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={filter.displayLabel}>
            {filter.options.map((opt) => {
              const active = currentArr.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    update({
                      [fieldProp]: toggleArrayValue(currentArr, opt.value),
                    } as Partial<AdvancedPropertySearchFilters>)
                  }
                  className={cn(
                    "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "border-accent bg-accent-subtle font-semibold text-accent"
                      : "border-border bg-surface text-primary hover:border-slate-300 hover:bg-section"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        );
      }

      case "available_from":
        return (
          <Input
            type="date"
            aria-label="Available from date"
            value={filters.availableFrom ?? ""}
            onChange={(e) =>
              update({ availableFrom: e.target.value || undefined })
            }
            className="h-9 rounded-lg text-xs"
          />
        );

      case "pg_gender":
      case "ownership_type":
      case "bathrooms":
      case "parking_spaces":
      case "road_width_ft":
      case "workstations_min":
      case "cabins_min": {
        const currentVal =
          filter.filterKey === "pg_gender"
            ? filters.pgGender
            : filter.filterKey === "ownership_type"
              ? filters.ownershipType
              : filter.filterKey === "bathrooms"
                ? filters.bathrooms !== undefined
                  ? String(filters.bathrooms)
                  : undefined
                : filter.filterKey === "parking_spaces"
                  ? filters.parkingSpaces !== undefined
                    ? String(filters.parkingSpaces)
                    : undefined
                  : filter.filterKey === "road_width_ft"
                    ? filters.roadWidthMinFt !== undefined
                      ? String(filters.roadWidthMinFt)
                      : undefined
                    : filter.filterKey === "workstations_min"
                      ? filters.workstationsMin !== undefined
                        ? String(filters.workstationsMin)
                        : undefined
                      : filters.cabinsMin !== undefined
                        ? String(filters.cabinsMin)
                        : undefined;

        return (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={filter.displayLabel}>
            {filter.options.map((opt) => {
              const active = currentVal === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    const nextRaw = active ? undefined : opt.value;
                    if (filter.filterKey === "pg_gender") {
                      update({
                        pgGender: nextRaw as AdvancedPropertySearchFilters["pgGender"],
                      });
                    } else if (filter.filterKey === "ownership_type") {
                      update({
                        ownershipType:
                          nextRaw as AdvancedPropertySearchFilters["ownershipType"],
                      });
                    } else if (filter.filterKey === "bathrooms") {
                      update({ bathrooms: nextRaw ? Number(nextRaw) : undefined });
                    } else if (filter.filterKey === "parking_spaces") {
                      update({
                        parkingSpaces: nextRaw ? Number(nextRaw) : undefined,
                      });
                    } else if (filter.filterKey === "road_width_ft") {
                      update({
                        roadWidthMinFt: nextRaw ? Number(nextRaw) : undefined,
                      });
                    } else if (filter.filterKey === "workstations_min") {
                      update({
                        workstationsMin: nextRaw ? Number(nextRaw) : undefined,
                      });
                    } else if (filter.filterKey === "cabins_min") {
                      update({ cabinsMin: nextRaw ? Number(nextRaw) : undefined });
                    }
                  }}
                  className={cn(
                    "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "border-accent bg-accent-subtle font-semibold text-accent"
                      : "border-border bg-surface text-primary hover:border-slate-300 hover:bg-section"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        );
      }

      case "deposit_max":
        return (
          <div className="space-y-2">
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              step={5000}
              placeholder="Max security deposit (₹)"
              aria-label="Maximum security deposit in INR"
              value={depositDraft}
              onChange={(e) => {
                const nextVal = e.target.value;
                setDepositDraft(nextVal);
                scheduleDepositCommit(nextVal);
              }}
              className="h-9 rounded-lg text-xs tabular-nums"
            />
            {filter.options.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {filter.options.map((opt) => {
                  const val = Number(opt.value);
                  const active = filters.depositMax === val;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        if (depositTimerRef.current) clearTimeout(depositTimerRef.current);
                        const next = active ? undefined : val;
                        setDepositDraft(next !== undefined ? String(next) : "");
                        update({ depositMax: next });
                      }}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                        active
                          ? "border-accent bg-accent-subtle font-semibold text-accent"
                          : "border-border bg-section/60 text-primary hover:border-accent/40"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        );

      case "pg_food":
      case "pg_ac":
      case "pg_wifi": {
        const checked =
          filter.filterKey === "pg_food"
            ? filters.foodIncluded === true
            : filter.filterKey === "pg_ac"
              ? filters.acAvailable === true
              : filters.wifiAvailable === true;

        return (
          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-primary">
            <Checkbox
              checked={checked}
              onCheckedChange={(state) => {
                const next = state ? true : undefined;
                if (filter.filterKey === "pg_food") update({ foodIncluded: next });
                else if (filter.filterKey === "pg_ac") update({ acAvailable: next });
                else update({ wifiAvailable: next });
              }}
            />
            <span>Required / Included</span>
          </label>
        );
      }

      case "amenities": {
        const qNorm = amenityQuery.trim().toLowerCase();
        const filteredOptions = filter.options.filter(
          (opt) => !qNorm || opt.label.toLowerCase().includes(qNorm)
        );
        const INITIAL_AMENITY_COUNT = 8;
        const displayedOptions =
          qNorm || showAllAmenities
            ? filteredOptions
            : filteredOptions.slice(0, INITIAL_AMENITY_COUNT);
        const hiddenAmenityCount = Math.max(
          0,
          filteredOptions.length - displayedOptions.length
        );

        return (
          <div className="space-y-2.5">
            {filter.options.length > 6 ? (
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  value={amenityQuery}
                  onChange={(e) => setAmenityQuery(e.target.value)}
                  placeholder="Search amenities…"
                  aria-label="Filter amenities list"
                  className="h-8 rounded-lg pl-8 text-xs"
                />
              </div>
            ) : null}

            {filters.amenities.length > 0 ? (
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-accent">
                  {filters.amenities.length}{" "}
                  {filters.amenities.length === 1 ? "amenity" : "amenities"} selected
                </span>
                <button
                  type="button"
                  onClick={() => update({ amenities: [] })}
                  className="font-semibold text-muted-foreground hover:text-primary hover:underline"
                >
                  Clear
                </button>
              </div>
            ) : null}

            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {displayedOptions.map((opt) => {
                const checked = filters.amenities.includes(opt.value);
                return (
                  <label
                    key={opt.value}
                    className="flex cursor-pointer items-center gap-2.5 text-xs text-primary hover:text-accent"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() =>
                        update({
                          amenities: toggleArrayValue(filters.amenities, opt.value),
                        })
                      }
                    />
                    <span>{opt.label}</span>
                  </label>
                );
              })}
              {filteredOptions.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No amenities match &ldquo;{amenityQuery}&rdquo;.
                </p>
              ) : null}
            </div>

            {!qNorm && filteredOptions.length > INITIAL_AMENITY_COUNT ? (
              <button
                type="button"
                onClick={() => setShowAllAmenities((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
              >
                <span>
                  {showAllAmenities
                    ? "Show Fewer Amenities"
                    : `Show More Amenities (+${hiddenAmenityCount})`}
                </span>
              </button>
            ) : null}
          </div>
        );
      }

      case "posted_by":
        return (
          <div className="space-y-2">
            {filter.options.map((opt) => {
              const val = opt.value as "OWNER" | "BROKER" | "BUILDER";
              const checked = filters.postedBy.includes(val);
              return (
                <label
                  key={opt.value}
                  className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-primary"
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={() =>
                      update({ postedBy: toggleArrayValue(filters.postedBy, val) })
                    }
                  />
                  <span>{opt.label}</span>
                </label>
              );
            })}
          </div>
        );

      case "listing_attributes":
        return (
          <div className="space-y-3">
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-primary">
                <Checkbox
                  checked={filters.verifiedOnly}
                  onCheckedChange={(s) => update({ verifiedOnly: Boolean(s) })}
                />
                <span>Verified Listings Only</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-primary">
                <Checkbox
                  checked={filters.featuredOnly}
                  onCheckedChange={(s) => update({ featuredOnly: Boolean(s) })}
                />
                <span>Featured Highlights Only</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-primary">
                <Checkbox
                  checked={filters.hasPhotos}
                  onCheckedChange={(s) => update({ hasPhotos: Boolean(s) })}
                />
                <span>With Photos</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-primary">
                <Checkbox
                  checked={filters.hasVideos}
                  onCheckedChange={(s) => update({ hasVideos: Boolean(s) })}
                />
                <span>With Video Tour</span>
              </label>
            </div>
            <div className="pt-1">
              <p className="mb-1.5 text-[11px] font-semibold text-muted-foreground">
                Published Within
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[7, 30, 90].map((days) => (
                  <button
                    key={days}
                    type="button"
                    aria-pressed={filters.recentlyPostedDays === days}
                    onClick={() =>
                      update({
                        recentlyPostedDays:
                          filters.recentlyPostedDays === days ? undefined : days,
                      })
                    }
                    className={cn(
                      "rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                      filters.recentlyPostedDays === days
                        ? "border-accent bg-accent-subtle text-accent"
                        : "border-border bg-surface text-primary hover:bg-section"
                    )}
                  >
                    Last {days}d
                  </button>
                ))}
              </div>
            </div>
          </div>
        );

      default: {
        const currentDyn = filters.dynamic[filter.filterKey];
        if (filter.controlType === "BOOLEAN_TOGGLE") {
          const checked = currentDyn === true;
          return (
            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-primary">
              <Checkbox
                checked={checked}
                onCheckedChange={(s) => {
                  const nextDyn = { ...filters.dynamic };
                  if (s) nextDyn[filter.filterKey] = true;
                  else delete nextDyn[filter.filterKey];
                  update({ dynamic: nextDyn });
                }}
              />
              <span>Yes / Required</span>
            </label>
          );
        }

        if (filter.options.length > 0) {
          return (
            <div className="flex flex-wrap gap-1.5">
              {filter.options.map((opt) => {
                const active = currentDyn === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      const nextDyn = { ...filters.dynamic };
                      if (active) delete nextDyn[filter.filterKey];
                      else nextDyn[filter.filterKey] = opt.value;
                      update({ dynamic: nextDyn });
                    }}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                      active
                        ? "border-accent bg-accent-subtle font-semibold text-accent"
                        : "border-border bg-surface text-primary hover:bg-section"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          );
        }
        return null;
      }
    }
  };

  return (
    <div className={cn("space-y-2.5", className)}>
      {visibleFilters.map((filter) => {
        const isOpen =
          expandedSections[filter.filterKey] ?? filter.isDefaultExpanded;
        const activeCount = getFilterSelectionCount(filter, filters);

        return (
          <section
            key={filter.filterKey}
            className="overflow-hidden rounded-xl border border-border bg-surface shadow-subtle"
          >
            <div className="flex items-center justify-between gap-1 pr-2">
              <button
                type="button"
                onClick={() => toggleSection(filter.filterKey)}
                aria-expanded={isOpen}
                className="flex min-w-0 flex-1 items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-section/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate font-display text-[13px] font-bold text-primary">
                    {filter.displayLabel}
                  </span>
                  {activeCount > 0 ? (
                    <Badge
                      variant="accent"
                      className="h-4 shrink-0 px-1.5 text-[10px] font-semibold tabular-nums"
                    >
                      {activeCount > 1 ? activeCount : "Active"}
                    </Badge>
                  ) : null}
                </div>
                {isOpen ? (
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                ) : (
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
              </button>

              {activeCount > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    if (filter.filterKey === "budget") {
                      if (budgetTimerRef.current) clearTimeout(budgetTimerRef.current);
                      setMinPriceDraft("");
                      setMaxPriceDraft("");
                    } else if (filter.filterKey === "area") {
                      if (areaTimerRef.current) clearTimeout(areaTimerRef.current);
                      setMinAreaDraft("");
                      setMaxAreaDraft("");
                    } else if (filter.filterKey === "deposit_max") {
                      if (depositTimerRef.current) clearTimeout(depositTimerRef.current);
                      setDepositDraft("");
                    }
                    update(clearSingleFilterSection(filter.filterKey, filters));
                  }}
                  aria-label={`Reset ${filter.displayLabel}`}
                  title={`Reset ${filter.displayLabel}`}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-section hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {isOpen ? (
              <div className="border-t border-border/70 px-4 py-3.5">
                {filter.helpText ? (
                  <p className="mb-2.5 text-[11px] leading-relaxed text-muted-foreground">
                    {filter.helpText}
                  </p>
                ) : null}
                {renderFilterBody(filter)}
              </div>
            ) : null}
          </section>
        );
      })}

      {hiddenAdvancedCount > 0 || showAllAdvanced ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowAllAdvanced((prev) => !prev)}
          className="h-9 w-full justify-center gap-1.5 rounded-xl border-dashed border-border bg-surface text-xs font-semibold text-primary hover:border-accent/40 hover:bg-section"
        >
          <SlidersHorizontal
            className="h-3.5 w-3.5 text-accent"
            aria-hidden="true"
          />
          <span>
            {showAllAdvanced
              ? "Show Essential Filters"
              : `More Filters (+${hiddenAdvancedCount})`}
          </span>
        </Button>
      ) : null}
    </div>
  );
}

export { AdvancedFilterPanel as SearchFilterSidebar };
