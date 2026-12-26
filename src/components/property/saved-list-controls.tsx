"use client";

import * as React from "react";
import { ArrowUpDown, ChevronDown, LayoutGrid, List, Search } from "lucide-react";
import type { PropertySummary } from "@/types";
import { cn } from "@/lib/utils/cn";

type PurposeFilter = "all" | "buy" | "rent";
type SortOption = "recent" | "newest" | "price_asc" | "price_desc";
type CategoryFilter = "all" | "residential" | "commercial" | "land";

function isRentalListing(property: PropertySummary): boolean {
  return (
    property.transactionType === "RENT" ||
    property.transactionType === "PG" ||
    property.listingPurposeCode === "RENT" ||
    property.listingPurposeCode === "LEASE"
  );
}

function classifyPropertyBucket(property: PropertySummary): Exclude<CategoryFilter, "all"> {
  const raw = `${property.category ?? ""} ${property.categoryName ?? ""} ${property.propertyType ?? ""}`.toLowerCase();
  if (/plot|land|farm|agricultural/.test(raw)) return "land";
  if (/commercial|office|retail|shop|showroom|warehouse|industrial/.test(raw)) {
    return "commercial";
  }
  return "residential";
}

function searchableText(item: PropertySummary): string {
  return [
    item.title,
    item.referenceCode,
    item.location?.locality,
    item.location?.city,
    item.propertyTypeName ?? item.propertyType,
    item.bedrooms ? `${item.bedrooms} bhk` : "",
  ]
    .join(" ")
    .toLowerCase();
}

/** Filters, sort and layout for a saved list. The device list and the account list both use it. */
export function useSavedList(items: readonly PropertySummary[], initialPurpose: PurposeFilter = "all") {
  const [purposeFilter, setPurposeFilter] = React.useState<PurposeFilter>(initialPurpose);
  const [categoryFilter, setCategoryFilter] = React.useState<CategoryFilter>("all");
  const [cityFilter, setCityFilter] = React.useState<string>("all");
  const [query, setQuery] = React.useState("");
  const [sortBy, setSortBy] = React.useState<SortOption>("recent");
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");

  const availableCities = React.useMemo(() => {
    const unique = new Set<string>();
    for (const item of items) {
      if (item.location?.city?.trim()) unique.add(item.location.city.trim());
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const availableCategories = React.useMemo(() => {
    const unique = new Set<Exclude<CategoryFilter, "all">>();
    for (const item of items) {
      unique.add(classifyPropertyBucket(item));
    }
    return unique;
  }, [items]);

  const filteredAndSortedItems = React.useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const base = items.filter((item) => {
      if (purposeFilter === "rent" && !isRentalListing(item)) return false;
      if (purposeFilter === "buy" && isRentalListing(item)) return false;
      if (categoryFilter !== "all" && classifyPropertyBucket(item) !== categoryFilter) {
        return false;
      }
      if (cityFilter !== "all" && (item.location?.city ?? "").trim() !== cityFilter) {
        return false;
      }
      return words.every((word) => searchableText(item).includes(word));
    });

    if (sortBy === "recent") return base;
    if (sortBy === "newest") {
      return [...base].sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
    }
    return [...base].sort((a, b) => {
      const pa = typeof a.price === "number" && a.price > 0 ? a.price : null;
      const pb = typeof b.price === "number" && b.price > 0 ? b.price : null;
      if (pa === null && pb === null) return 0;
      if (pa === null) return 1;
      if (pb === null) return -1;
      return sortBy === "price_asc" ? pa - pb : pb - pa;
    });
  }, [items, purposeFilter, categoryFilter, cityFilter, sortBy, query]);

  const hasActiveFilters =
    purposeFilter !== "all" || categoryFilter !== "all" || cityFilter !== "all" || query.trim() !== "";

  function resetFilters() {
    setPurposeFilter("all");
    setCategoryFilter("all");
    setCityFilter("all");
    setQuery("");
    setSortBy("recent");
  }

  return {
    total: items.length,
    visible: filteredAndSortedItems,
    availableCities,
    availableCategories,
    purposeFilter,
    setPurposeFilter,
    categoryFilter,
    setCategoryFilter,
    cityFilter,
    setCityFilter,
    query,
    setQuery,
    sortBy,
    setSortBy,
    viewMode,
    setViewMode,
    hasActiveFilters,
    resetFilters,
  };
}

export function SavedListToolbar({ list }: { list: ReturnType<typeof useSavedList> }) {
  const {
    total,
    visible,
    availableCities,
    availableCategories,
    purposeFilter,
    setPurposeFilter,
    categoryFilter,
    setCategoryFilter,
    cityFilter,
    setCityFilter,
    query,
    setQuery,
    sortBy,
    setSortBy,
    viewMode,
    setViewMode,
    hasActiveFilters,
    resetFilters,
  } = list;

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
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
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
                  aria-pressed={purposeFilter === tab.value}
                  onClick={() => setPurposeFilter(tab.value)}
                  className={cn(
                    "inline-flex h-8 items-center rounded-md px-3 text-xs font-semibold transition",
                    purposeFilter === tab.value
                      ? "bg-primary text-primary-foreground shadow-subtle"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {availableCategories.size > 1 ? (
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
                      opt.value === "all" || availableCategories.has(opt.value)
                  )
                  .map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={categoryFilter === opt.value}
                      onClick={() => setCategoryFilter(opt.value)}
                      className={cn(
                        "inline-flex h-8 items-center rounded-lg border px-2.5 text-xs font-semibold transition",
                        categoryFilter === opt.value
                          ? "border-primary/30 bg-primary-subtle text-primary"
                          : "border-border bg-surface text-muted-foreground hover:bg-warm/50 hover:text-foreground"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
              </div>
            ) : null}

            {availableCities.length > 1 ? (
              <div className="relative">
                <select
                  aria-label="Filter saved properties by city"
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  className="h-9 appearance-none rounded-lg border border-border bg-surface pl-3 pr-8 text-xs font-semibold text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
                >
                  <option value="all">All cities</option>
                  {availableCities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
            ) : null}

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
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="h-9 appearance-none rounded-lg border border-border bg-surface pl-8 pr-8 text-xs font-semibold text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25"
                >
                  <option value="recent">Recently saved</option>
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
