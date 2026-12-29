"use client";

import * as React from "react";
import { ArrowUpDown, ChevronDown, LayoutGrid, List, Search } from "lucide-react";
import {
  classifyPropertyBucket,
  filterSavedProperties,
  NO_SAVED_FILTERS,
  sortSavedProperties,
  type PurposeFilter,
  type SavedFilters,
  type SavedSort,
} from "@/lib/properties/saved-filter";
import { formatIndianPrice } from "@/lib/utils/format";
import type { PropertySummary } from "@/types";
import { cn } from "@/lib/utils/cn";

const FURNISHING_LABELS: Record<string, string> = {
  UNFURNISHED: "Unfurnished",
  SEMI_FURNISHED: "Semi-furnished",
  FULLY_FURNISHED: "Fully furnished",
};
const POSSESSION_LABELS: Record<string, string> = {
  READY_TO_MOVE: "Ready to move",
  UNDER_CONSTRUCTION: "Under construction",
  NEW_LAUNCH: "New launch",
};

function distinct(values: Iterable<string | null | undefined>): string[] {
  return [...new Set([...values].flatMap((value) => value?.trim() || []))];
}

/** Filters, sort and layout for a saved list. The device list and the account list both use it. */
export function useSavedList(items: readonly PropertySummary[], initialPurpose: PurposeFilter = "all") {
  const [filters, setFilters] = React.useState<SavedFilters>({ ...NO_SAVED_FILTERS, purpose: initialPurpose });
  const [sortBy, setSortBy] = React.useState<SavedSort>("recent");
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");

  const setFilter = React.useCallback(
    <K extends keyof SavedFilters>(key: K, value: SavedFilters[K]) =>
      // A locality belongs to one city, so it goes when the city changes.
      setFilters((current) => ({ ...current, ...(key === "city" ? { locality: "all" } : {}), [key]: value })),
    []
  );

  const options = React.useMemo(() => {
    const inCity = filters.city === "all" ? items : items.filter((item) => item.location?.city?.trim() === filters.city);
    return {
      cities: distinct(items.map((item) => item.location?.city)).sort((x, y) => x.localeCompare(y)),
      localities: distinct(inCity.map((item) => item.location?.locality)).sort((x, y) => x.localeCompare(y)),
      bedrooms: distinct(items.map((item) => (item.bedrooms ? String(item.bedrooms) : null))).sort((x, y) => Number(x) - Number(y)),
      furnishing: distinct(items.map((item) => item.furnishingStatus)),
      possession: distinct(items.map((item) => item.possessionStatus)),
      prices: distinct(items.map((item) => (item.price > 0 ? String(item.price) : null))).sort((x, y) => Number(x) - Number(y)),
      categories: new Set(items.map(classifyPropertyBucket)),
    };
  }, [items, filters.city]);

  const visible = React.useMemo(() => sortSavedProperties(filterSavedProperties(items, filters), sortBy), [items, filters, sortBy]);

  const hasActiveFilters = (Object.keys(NO_SAVED_FILTERS) as Array<keyof SavedFilters>).some(
    (key) => filters[key].trim() !== NO_SAVED_FILTERS[key]
  );

  return {
    total: items.length,
    visible,
    options,
    filters,
    setFilter,
    purposeFilter: filters.purpose,
    setQuery: (query: string) => setFilter("query", query),
    sortBy,
    setSortBy,
    viewMode,
    setViewMode,
    hasActiveFilters,
    resetFilters: () => {
      setFilters(NO_SAVED_FILTERS);
      setSortBy("recent");
    },
  };
}

function FilterSelect({
  label,
  any,
  value,
  onChange,
  choices,
}: {
  label: string;
  any: string;
  value: string;
  onChange: (value: string) => void;
  choices: ReadonlyArray<{ value: string; label: string }>;
}) {
  // One choice filters nothing, unless it is already in use and must be possible to undo.
  if (choices.length < 2 && (value === "all" || value === "")) return null;
  return (
    <div className="relative">
      <select
        aria-label={`Filter saved properties by ${label}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 max-w-[200px] appearance-none truncate rounded-lg border border-border bg-surface pl-3 pr-8 text-sm font-medium text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
      >
        <option value={label === "budget" ? "" : "all"}>{any}</option>
        {choices.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {choice.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
    </div>
  );
}

export function SavedListToolbar({ list }: { list: ReturnType<typeof useSavedList> }) {
  const { total, visible, options, filters, setFilter, sortBy, setSortBy, viewMode, setViewMode, hasActiveFilters, resetFilters } = list;
  const same = (value: string) => ({ value, label: value });

  return (
    <div className="rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {total > 1 ? (
              <div className="relative w-full sm:w-56">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-blue-700"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search saved properties"
                  placeholder="Search your saved list"
                  value={filters.query}
                  onChange={(e) => setFilter("query", e.target.value)}
                  className="h-10 w-full rounded-lg border border-border bg-surface pl-8 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
            ) : null}
            <div
              role="group"
              aria-label="Filter saved properties by purpose"
              className="inline-flex rounded-lg border border-border bg-warm/60 p-1"
            >
              {(
                [
                  { value: "all", label: "All" },
                  { value: "buy", label: "Buy" },
                  { value: "rent", label: "Rent & PG" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={filters.purpose === tab.value}
                  onClick={() => setFilter("purpose", tab.value)}
                  className={cn(
                    "inline-flex h-8 items-center rounded-md px-3 text-xs font-semibold transition",
                    filters.purpose === tab.value
                      ? "bg-primary text-primary-foreground shadow-subtle"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {options.categories.size > 1 ? (
              <div
                role="group"
                aria-label="Filter saved properties by category"
                className="inline-flex flex-wrap gap-1.5"
              >
                {(
                  [
                    { value: "all", label: "All types" },
                    { value: "residential", label: "Residential" },
                    { value: "commercial", label: "Commercial" },
                    { value: "land", label: "Plots & Land" },
                  ] as const
                )
                  .filter(
                    (opt) =>
                      opt.value === "all" || options.categories.has(opt.value)
                  )
                  .map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={filters.category === opt.value}
                      onClick={() => setFilter("category", opt.value)}
                      className={cn(
                        "inline-flex h-8 items-center rounded-lg border px-2.5 text-xs font-semibold transition",
                        filters.category === opt.value
                          ? "border-primary/30 bg-primary-subtle text-primary"
                          : "border-border bg-surface text-muted-foreground hover:bg-warm/50 hover:text-foreground"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
              </div>
            ) : null}

            <FilterSelect label="city" any="All cities" value={filters.city} onChange={(v) => setFilter("city", v)} choices={options.cities.map(same)} />
            <FilterSelect label="locality" any="All localities" value={filters.locality} onChange={(v) => setFilter("locality", v)} choices={options.localities.map(same)} />
            <FilterSelect
              label="budget"
              any="Any budget"
              value={filters.maxPrice}
              onChange={(v) => setFilter("maxPrice", v)}
              choices={options.prices.map((price) => ({ value: price, label: `Up to ${formatIndianPrice(Number(price)).compactFormatted}` }))}
            />
            <FilterSelect label="bedrooms" any="Any BHK" value={filters.bedrooms} onChange={(v) => setFilter("bedrooms", v)} choices={options.bedrooms.map((n) => ({ value: n, label: `${n} BHK` }))} />
            <FilterSelect
              label="furnishing"
              any="Any furnishing"
              value={filters.furnishing}
              onChange={(v) => setFilter("furnishing", v)}
              choices={options.furnishing.map((v) => ({ value: v, label: FURNISHING_LABELS[v] ?? v }))}
            />
            <FilterSelect
              label="availability"
              any="Any availability"
              value={filters.possession}
              onChange={(v) => setFilter("possession", v)}
              choices={options.possession.map((v) => ({ value: v, label: POSSESSION_LABELS[v] ?? v }))}
            />

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-primary underline-offset-4 hover:underline"
              >
                Reset filters
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {total > 1 ? (
              <div className="relative">
                <ArrowUpDown
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-blue-700"
                  aria-hidden="true"
                />
                <select
                  aria-label="Sort saved properties"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SavedSort)}
                  className="h-9 appearance-none rounded-lg border border-border bg-surface pl-8 pr-8 text-xs font-semibold text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
                >
                  <option value="recent">Recently saved</option>
                  <option value="oldest">Oldest saved</option>
                  <option value="newest">Newest listings</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
            ) : null}

            {visible.length > 0 ? (
              <div
                role="group"
                aria-label="Saved properties view mode"
                className="inline-flex rounded-lg border border-border bg-warm/60 p-1"
              >
                <button
                  type="button"
                  aria-pressed={viewMode === "grid"}
                  aria-label="Grid view"
                  onClick={() => setViewMode("grid")}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition",
                    viewMode === "grid"
                      ? "bg-primary text-primary-foreground shadow-subtle"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Grid</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === "list"}
                  aria-label="List view"
                  onClick={() => setViewMode("list")}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition",
                    viewMode === "list"
                      ? "bg-primary text-primary-foreground shadow-subtle"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>List</span>
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
  );
}
