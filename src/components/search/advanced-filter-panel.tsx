"use client";

import * as React from "react";
import { AlertCircle, Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { AreaRangeFilter } from "@/components/search/area-range-filter";
import { BudgetRangeFilter } from "@/components/search/budget-range-filter";
import { FilterGroupSection } from "@/components/search/filter-group-section";
import { PropertyTypeFilter } from "@/components/search/property-type-filter";
import {
  AREA_UNIT_LABELS,
  formatBudgetLabel,
} from "@/components/search/filter-helpers";
import type {
  ResolvedSearchFilterItem,
  ResolvedSearchFilterSchema,
} from "@/modules/search/filter-resolver";
import type { PublicPropertyTypeDto } from "@/modules/taxonomy/service";
import type { AdvancedPropertySearchFilters } from "@/validations/search-config";
import { cn } from "@/lib/utils/cn";

export interface AdvancedFilterPanelProps {
  filters: AdvancedPropertySearchFilters;
  schema: ResolvedSearchFilterSchema;
  onChange: (next: AdvancedPropertySearchFilters) => void;
  /** Available property subtypes for the currently active category */
  propertyTypes?: readonly PublicPropertyTypeDto[];
  /** Unique prefix so desktop sidebar & mobile drawer never collide on input IDs */
  idPrefix?: string;
  /** Non-blocking indicator while fetching category-specific filter schema */
  loadingSchema?: boolean;
  /** Recoverable error message if `/api/search/filters` failed */
  schemaError?: string | null;
  onRetrySchema?: () => void;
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

function getCollapsedSummary(
  filter: ResolvedSearchFilterItem,
  filters: AdvancedPropertySearchFilters
): string | null {
  switch (filter.filterKey) {
    case "budget": {
      if (filters.minPrice === undefined && filters.maxPrice === undefined) return null;
      const lo =
        filters.minPrice !== undefined ? formatBudgetLabel(filters.minPrice) : "Any";
      const hi =
        filters.maxPrice !== undefined ? formatBudgetLabel(filters.maxPrice) : "Any";
      return `${lo} – ${hi}`;
    }
    case "bhk":
      if (filters.bhk.length === 0) return null;
      return filters.bhk
        .map((n) => (n === 0 ? "1 RK" : n >= 5 ? "5+ BHK" : `${n} BHK`))
        .join(", ");
    case "area":
      if (filters.minArea === undefined && filters.maxArea === undefined) return null;
      return `${filters.minArea ?? "Any"}–${filters.maxArea ?? "Any"} ${AREA_UNIT_LABELS[filters.areaUnit]}`;
    case "furnishing":
      if (filters.furnishing.length === 0) return null;
      return filters.furnishing
        .map((v) => filter.options.find((o) => o.value === v)?.label ?? v)
        .join(", ");
    case "possession":
      if (filters.possession.length === 0) return null;
      return filters.possession
        .map((v) => filter.options.find((o) => o.value === v)?.label ?? v)
        .join(", ");
    case "posted_by":
      if (filters.postedBy.length === 0) return null;
      return filters.postedBy
        .map((v) => filter.options.find((o) => o.value === v)?.label ?? v)
        .join(", ");
    default:
      return null;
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

const EMPTY_PROPERTY_TYPES: readonly PublicPropertyTypeDto[] = [];

/**
 * Property25 — Phase 12 Production Advanced Filter Panel (`SearchFilterSidebar`)
 * - Calm single-surface architecture (`divide-y divide-border/75`) shared cleanly between
 *   the 272px sticky desktop sidebar and the staged mobile bottom filter drawer.
 * - Level 1 (Essential): Property Type multi-select, Non-linear Budget Range Filter, BHK.
 * - Level 2 (Refinement): Area Range Filter (basis + units + slider), Furnishing, Possession, Posted By.
 * - Level 3 (Progressive Advanced Disclosure): Age, Floor, Facing, Ownership, Bathrooms, Parking,
 *   Searchable Amenities, Listing Quality & Media, and dynamic category attributes (`dyn_*`).
 */
export function AdvancedFilterPanel({
  filters,
  schema,
  onChange,
  propertyTypes = EMPTY_PROPERTY_TYPES,
  idPrefix = "filter",
  loadingSchema = false,
  schemaError = null,
  onRetrySchema,
  className,
}: AdvancedFilterPanelProps) {
  const [showAllAdvanced, setShowAllAdvanced] = React.useState(false);
  const [amenityQuery, setAmenityQuery] = React.useState("");
  const [showAllAmenities, setShowAllAmenities] = React.useState(false);
  const [propertyTypesOpen, setPropertyTypesOpen] = React.useState(true);

  const [depositDraft, setDepositDraft] = React.useState(
    filters.depositMax !== undefined ? String(filters.depositMax) : ""
  );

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

  // Initialize newly introduced schema keys without forcibly re-opening collapsed groups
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

  const isRentalBudget =
    schema.purposeCode === "RENT" ||
    schema.purposeCode === "LEASE" ||
    schema.supportsPg;

  const activePropertyTypeSlugs = React.useMemo(() => {
    const set = new Set<string>([
      ...(filters.type ? [filters.type] : []),
      ...filters.types,
    ]);
    return Array.from(set);
  }, [filters.type, filters.types]);

  const propertyTypeCollapsedSummary = React.useMemo(() => {
    if (activePropertyTypeSlugs.length === 0) return null;
    return activePropertyTypeSlugs
      .map(
        (slug) => propertyTypes.find((pt) => pt.slug === slug)?.name ?? slug
      )
      .join(", ");
  }, [activePropertyTypeSlugs, propertyTypes]);

  const renderFilterBody = (filter: ResolvedSearchFilterItem) => {
    switch (filter.filterKey) {
      case "budget":
        return (
          <BudgetRangeFilter
            isRental={isRentalBudget}
            minPrice={filters.minPrice}
            maxPrice={filters.maxPrice}
            quickSelectRanges={filter.quickSelectRanges}
            idPrefix={idPrefix}
            onChange={(patch) => update(patch)}
          />
        );

      case "bhk":
        return (
          <div
            className={cn(
              "grid gap-1.5",
              idPrefix === "desktop-filter" ? "grid-cols-2" : "grid-cols-3"
            )}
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
                    "min-h-10 whitespace-nowrap rounded-lg border px-2 py-1.5 text-xs font-semibold leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                      : "border-border bg-surface text-foreground hover:border-slate-blue-300 hover:bg-surface-muted/60"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        );

      case "area":
        return (
          <AreaRangeFilter
            supportsPlot={schema.supportsPlot}
            areaMetric={filters.areaMetric}
            areaUnit={filters.areaUnit}
            minArea={filters.minArea}
            maxArea={filters.maxArea}
            quickSelectRanges={filter.quickSelectRanges}
            onChange={(patch) => update(patch)}
          />
        );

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
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label={filter.displayLabel}
          >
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
                    "min-h-9 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "border-primary/35 bg-primary-subtle font-semibold text-primary"
                      : "border-border bg-surface text-foreground hover:border-slate-blue-300 hover:bg-surface-muted/60"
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
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label={filter.displayLabel}
          >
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
                    "min-h-9 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "border-primary/35 bg-primary-subtle font-semibold text-primary"
                      : "border-border bg-surface text-foreground hover:border-slate-blue-300 hover:bg-surface-muted/60"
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
          <div className="space-y-2.5">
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
                        "min-h-8 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors",
                        active
                          ? "border-primary/35 bg-primary-subtle font-semibold text-primary"
                          : "border-border bg-surface text-foreground hover:border-slate-blue-300 hover:bg-surface-muted/60"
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
          <label className="flex min-h-8 cursor-pointer items-center gap-2.5 text-xs font-medium text-foreground">
            <Checkbox
              checked={checked}
              aria-label={`${filter.displayLabel} — Required / Included`}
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
                  className="h-9 rounded-lg pl-8 text-xs"
                />
              </div>
            ) : null}

            {filters.amenities.length > 0 ? (
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-primary">
                  {filters.amenities.length}{" "}
                  {filters.amenities.length === 1 ? "amenity" : "amenities"} selected
                </span>
                <button
                  type="button"
                  onClick={() => update({ amenities: [] })}
                  className="font-semibold text-slate-blue-700 hover:text-primary hover:underline"
                >
                  Clear
                </button>
              </div>
            ) : null}

            <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
              {displayedOptions.map((opt) => {
                const checked = filters.amenities.includes(opt.value);
                return (
                  <label
                    key={opt.value}
                    className="flex min-h-8 cursor-pointer items-center gap-2.5 rounded-md px-1 text-[13px] text-foreground transition-colors hover:bg-surface-muted/50"
                  >
                    <Checkbox
                      checked={checked}
                      aria-label={opt.label}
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
                className="inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-slate-blue-700 hover:text-primary hover:underline"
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
          <div className="space-y-1.5" role="group" aria-label="Posted By">
            {filter.options.map((opt) => {
              const val = opt.value as "OWNER" | "BROKER" | "BUILDER";
              const checked = filters.postedBy.includes(val);
              return (
                <label
                  key={opt.value}
                  className="flex min-h-8 cursor-pointer items-center gap-2.5 rounded-md px-1 text-[13px] font-medium text-foreground transition-colors hover:bg-surface-muted/50"
                >
                  <Checkbox
                    checked={checked}
                    aria-label={opt.label}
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
            <div className="space-y-1.5">
              <label className="flex min-h-8 cursor-pointer items-center gap-2.5 rounded-md px-1 text-[13px] font-medium text-foreground hover:bg-surface-muted/50">
                <Checkbox
                  checked={filters.verifiedOnly}
                  aria-label="Verified Listings Only"
                  onCheckedChange={(s) => update({ verifiedOnly: Boolean(s) })}
                />
                <span>Verified Listings Only</span>
              </label>
              <label className="flex min-h-8 cursor-pointer items-center gap-2.5 rounded-md px-1 text-[13px] font-medium text-foreground hover:bg-surface-muted/50">
                <Checkbox
                  checked={filters.featuredOnly}
                  aria-label="Featured Highlights Only"
                  onCheckedChange={(s) => update({ featuredOnly: Boolean(s) })}
                />
                <span>Featured Highlights Only</span>
              </label>
              <label className="flex min-h-8 cursor-pointer items-center gap-2.5 rounded-md px-1 text-[13px] font-medium text-foreground hover:bg-surface-muted/50">
                <Checkbox
                  checked={filters.hasPhotos}
                  aria-label="With Photos"
                  onCheckedChange={(s) => update({ hasPhotos: Boolean(s) })}
                />
                <span>With Photos</span>
              </label>
              <label className="flex min-h-8 cursor-pointer items-center gap-2.5 rounded-md px-1 text-[13px] font-medium text-foreground hover:bg-surface-muted/50">
                <Checkbox
                  checked={filters.hasVideos}
                  aria-label="With Video Tour"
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
                      "min-h-8 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                      filters.recentlyPostedDays === days
                        ? "border-primary/35 bg-primary-subtle text-primary"
                        : "border-border bg-surface text-foreground hover:bg-surface-muted/60"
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
            <label className="flex min-h-8 cursor-pointer items-center gap-2.5 text-[13px] font-medium text-foreground">
              <Checkbox
                checked={checked}
                aria-label={`${filter.displayLabel} — Yes / Required`}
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
                      "min-h-8 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                      active
                        ? "border-primary/35 bg-primary-subtle font-semibold text-primary"
                        : "border-border bg-surface text-foreground hover:bg-surface-muted/60"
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
    <div className={cn("divide-y divide-border/75", className)}>
      {schemaError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="font-semibold">{schemaError}</p>
            {onRetrySchema ? (
              <button
                type="button"
                onClick={onRetrySchema}
                className="font-semibold underline underline-offset-2 hover:opacity-80"
              >
                Retry loading category filters
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {loadingSchema ? (
        <div
          role="status"
          aria-live="polite"
          aria-label="Updating category filters..."
          className="space-y-3 bg-surface px-4 py-4"
        >
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-4 w-32" />
          <div className="grid grid-cols-3 gap-1.5">
            <Skeleton className="h-9 rounded-lg" />
            <Skeleton className="h-9 rounded-lg" />
            <Skeleton className="h-9 rounded-lg" />
          </div>
        </div>
      ) : null}

      {/* Level 1 Essential Filter: Multi-Select Property Subtype (from active category) */}
      {!loadingSchema && propertyTypes.length > 0 ? (
        <FilterGroupSection
          title="Property Type"
          isOpen={propertyTypesOpen}
          onToggle={() => setPropertyTypesOpen((prev) => !prev)}
          activeCount={activePropertyTypeSlugs.length}
          collapsedSummary={propertyTypeCollapsedSummary}
          onReset={() => update({ type: undefined, types: [] })}
        >
          <PropertyTypeFilter
            propertyTypes={propertyTypes}
            selectedType={filters.type}
            selectedTypes={filters.types}
            onChange={(patch) => update(patch)}
          />
        </FilterGroupSection>
      ) : null}

      {/* Schema-Driven Dynamic Filter Groups (Levels 1, 2 & Progressive Level 3) */}
      {!loadingSchema &&
        visibleFilters.map((filter) => {
          const isOpen =
            expandedSections[filter.filterKey] ?? filter.isDefaultExpanded;
          const activeCount = getFilterSelectionCount(filter, filters);

          const suppressDescription =
            filter.filterKey === "budget" ||
            filter.filterKey === "bhk" ||
            filter.filterKey === "area";

          return (
            <FilterGroupSection
              key={filter.filterKey}
              title={filter.displayLabel}
              description={suppressDescription ? null : filter.helpText}
              isOpen={isOpen}
              onToggle={() => toggleSection(filter.filterKey)}
              activeCount={activeCount}
              collapsedSummary={getCollapsedSummary(filter, filters)}
              onReset={() => {
                if (filter.filterKey === "deposit_max") {
                  if (depositTimerRef.current) clearTimeout(depositTimerRef.current);
                  setDepositDraft("");
                }
                update(clearSingleFilterSection(filter.filterKey, filters));
              }}
            >
              {renderFilterBody(filter)}
            </FilterGroupSection>
          );
        })}

      {!loadingSchema && (hiddenAdvancedCount > 0 || showAllAdvanced) ? (
        <div className="bg-surface p-3.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowAllAdvanced((prev) => !prev)}
            className="h-9 w-full justify-center gap-1.5 rounded-lg border-border bg-surface text-xs font-semibold text-foreground hover:border-slate-blue-400 hover:bg-surface-muted/60"
          >
            <SlidersHorizontal
              className="h-3.5 w-3.5 text-slate-blue-700"
              aria-hidden="true"
            />
            <span>
              {showAllAdvanced
                ? "Show Essential Filters"
                : `More Filters (+${hiddenAdvancedCount})`}
            </span>
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export { AdvancedFilterPanel as SearchFilterSidebar };
