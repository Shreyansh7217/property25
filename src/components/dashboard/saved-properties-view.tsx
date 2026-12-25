"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpDown,
  ChevronDown,
  GitCompareArrows,
  Heart,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { SettingsSection } from "@/components/account/account-settings-primitives";
import {
  ContinueBrowserSearchCard,
  CustomerAccountLayout,
  type CustomerAccountSectionKey,
} from "@/components/customer-account/customer-account-layout";
import {
  SavedSearchesManager,
  type SavedSearchCardItem,
} from "@/components/dashboard/saved-searches-manager";
import { PropertyCard } from "@/components/property/property-card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { UnavailableSavedPropertyItem } from "@/modules/properties/saved-property-service";
import type { DatabaseConnectionStatus, PropertySummary } from "@/types";
import { cn } from "@/lib/utils/cn";

export interface SavedPropertiesViewProps {
  initialItems: PropertySummary[];
  initialUnavailableItems?: UnavailableSavedPropertyItem[];
  initialSavedSearches?: SavedSearchCardItem[];
  initialPurposeFilter?: "all" | "buy" | "rent";
  unreadNotifications?: number;
  dbStatus: DatabaseConnectionStatus;
  onSelectSection?: (section: CustomerAccountSectionKey) => void;
}

type SortOption = "recent" | "price_asc" | "price_desc";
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

export function SavedPropertiesView({
  initialItems,
  initialUnavailableItems = [],
  initialSavedSearches,
  initialPurposeFilter = "all",
  unreadNotifications,
  dbStatus,
  onSelectSection,
}: SavedPropertiesViewProps) {
  const [items, setItems] = React.useState<PropertySummary[]>(initialItems);
  const [unavailableItems, setUnavailableItems] = React.useState<
    UnavailableSavedPropertyItem[]
  >(initialUnavailableItems);
  const [purposeFilter, setPurposeFilter] = React.useState<"all" | "buy" | "rent">(
    initialPurposeFilter
  );
  const [categoryFilter, setCategoryFilter] = React.useState<CategoryFilter>("all");
  const [cityFilter, setCityFilter] = React.useState<string>("all");
  const [sortBy, setSortBy] = React.useState<SortOption>("recent");
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");
  const [error, setError] = React.useState("");
  const [recentlyRemoved, setRecentlyRemoved] = React.useState<PropertySummary | null>(null);
  const [restoring, setRestoring] = React.useState(false);
  const pendingRemovalsRef = React.useRef<Set<string>>(new Set());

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
    const base = items.filter((item) => {
      if (purposeFilter === "rent" && !isRentalListing(item)) return false;
      if (purposeFilter === "buy" && isRentalListing(item)) return false;
      if (categoryFilter !== "all" && classifyPropertyBucket(item) !== categoryFilter) {
        return false;
      }
      if (cityFilter !== "all" && (item.location?.city ?? "").trim() !== cityFilter) {
        return false;
      }
      return true;
    });

    if (sortBy === "recent") return base;
    return [...base].sort((a, b) => {
      const pa = typeof a.price === "number" && Number.isFinite(a.price) ? a.price : null;
      const pb = typeof b.price === "number" && Number.isFinite(b.price) ? b.price : null;
      if (pa === null && pb === null) return 0;
      if (pa === null) return 1;
      if (pb === null) return -1;
      return sortBy === "price_asc" ? pa - pb : pb - pa;
    });
  }, [items, purposeFilter, categoryFilter, cityFilter, sortBy]);

  const hasActiveFilters =
    purposeFilter !== "all" || categoryFilter !== "all" || cityFilter !== "all";

  function resetFilters() {
    setPurposeFilter("all");
    setCategoryFilter("all");
    setCityFilter("all");
    setSortBy("recent");
  }

  const handleRemoveFavorite = async (propertyId: string, nextSaved: boolean) => {
    if (nextSaved || pendingRemovalsRef.current.has(propertyId)) return;
    pendingRemovalsRef.current.add(propertyId);
    setError("");
    const removedProperty = items.find((item) => item.id === propertyId) ?? null;
    const snapshot = items;
    setItems((prev) => prev.filter((item) => item.id !== propertyId));
    try {
      const res = await fetch(
        `/api/account/saved-properties/${encodeURIComponent(propertyId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const body = (await res.json()) as { message?: string };
        throw new Error(body.message ?? "Could not remove saved property.");
      }
      if (removedProperty) {
        setRecentlyRemoved(removedProperty);
      }
    } catch (err) {
      setItems(snapshot);
      setError(
        err instanceof Error ? err.message : "Could not remove saved property."
      );
    } finally {
      pendingRemovalsRef.current.delete(propertyId);
    }
  };

  const handleUndoRemove = async () => {
    if (!recentlyRemoved || restoring) return;
    const target = recentlyRemoved;
    setRestoring(true);
    setError("");
    try {
      const res = await fetch("/api/account/saved-properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId: target.id }),
      });
      if (!res.ok) {
        const body = (await res.json()) as { message?: string };
        throw new Error(body.message ?? "Could not restore saved property.");
      }
      setItems((prev) =>
        prev.some((p) => p.id === target.id) ? prev : [target, ...prev]
      );
      setRecentlyRemoved(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not restore saved property."
      );
    } finally {
      setRestoring(false);
    }
  };

  const handleRemoveUnavailable = async (propertyId: string) => {
    setError("");
    const snapshot = unavailableItems;
    setUnavailableItems((prev) =>
      prev.filter((item) => item.propertyId !== propertyId)
    );
    try {
      const res = await fetch(
        `/api/account/saved-properties/${encodeURIComponent(propertyId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const body = (await res.json()) as { message?: string };
        throw new Error(body.message ?? "Could not remove unavailable bookmark.");
      }
    } catch (err) {
      setUnavailableItems(snapshot);
      setError(
        err instanceof Error
          ? err.message
          : "Could not remove unavailable bookmark."
      );
    }
  };

  return (
    <CustomerAccountLayout
      activeSection="saved"
      eyebrow="Saved Shortlist"
      title={
        purposeFilter === "rent"
          ? "Saved Rental & PG Properties"
          : "Saved Properties"
      }
      description="Your synced shortlist of active properties across desktop and mobile sessions."
      badgeText={`${filteredAndSortedItems.length} Saved`}
      unreadNotifications={unreadNotifications}
      onSelectSection={onSelectSection}
      headerAction={
        <>
          <Button asChild variant="outline" size="sm">
            <Link href="/compare">
              <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
              <span>Compare</span>
            </Link>
          </Button>
          <Button asChild variant="primary" size="sm">
            <Link
              href={
                purposeFilter === "rent"
                  ? "/properties?purpose=rent"
                  : "/properties"
              }
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Browse Properties</span>
            </Link>
          </Button>
        </>
      }
    >
      {/* Controls Toolbar */}
      <div className="rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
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
            {items.length > 1 ? (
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
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
            ) : null}

            {filteredAndSortedItems.length > 0 ? (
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

      {/* Undo Banner after Confirmed Removal */}
      {recentlyRemoved ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-xs shadow-subtle"
        >
          <span className="text-foreground">
            Removed{" "}
            <strong className="font-semibold">{recentlyRemoved.title}</strong>{" "}
            from your saved properties. The listing itself is unaffected.
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              isLoading={restoring}
              loadingText="Restoring…"
              onClick={() => void handleUndoRemove()}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Undo</span>
            </Button>
            <button
              type="button"
              onClick={() => setRecentlyRemoved(null)}
              className="text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Dismiss
            </button>
          </div>
        </div>
      ) : null}

      {error ? <Alert tone="error">{error}</Alert> : null}

      {/* Active Saved Properties Grid / List */}
      {filteredAndSortedItems.length === 0 ? (
        <EmptyState
          icon={Heart}
          badge={dbStatus === "connected" ? "Synced Shortlist" : "Database Offline"}
          title={
            items.length > 0 && hasActiveFilters
              ? "No saved properties match these filters"
              : purposeFilter === "rent"
                ? "No saved rental properties yet"
                : "No saved properties yet"
          }
          description={
            items.length > 0 && hasActiveFilters
              ? "Try resetting your purpose, category, or city filter to see all saved listings."
              : purposeFilter === "rent"
                ? "Save published apartments, homes, or PG/co-living listings on rental search to compare monthly rents and shortlist your top options."
                : "Keep your favourite properties in one place. Click the heart icon on any active listing to shortlist homes, commercial spaces, or plots here."
          }
          actions={
            <div className="flex flex-wrap justify-center gap-2">
              {items.length > 0 && hasActiveFilters ? (
                <Button type="button" variant="primary" size="sm" onClick={resetFilters}>
                  Show all saved ({items.length})
                </Button>
              ) : (
                <Button asChild variant="primary" size="sm">
                  <Link
                    href={
                      purposeFilter === "rent"
                        ? "/properties?purpose=rent"
                        : "/properties?purpose=buy&category=residential"
                    }
                  >
                    {purposeFilter === "rent"
                      ? "Explore Rental Properties"
                      : "Explore Properties"}
                  </Link>
                </Button>
              )}
              <Button asChild variant="outline" size="sm">
                <Link href="/dashboard/buyer/enquiries">View My Enquiries</Link>
              </Button>
            </div>
          }
        />
      ) : (
        <div
          className={cn(
            "gap-5",
            viewMode === "list"
              ? "flex flex-col"
              : "grid grid-cols-1 md:grid-cols-2"
          )}
        >
          {filteredAndSortedItems.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              variant={viewMode}
              isSaved
              onToggleSave={handleRemoveFavorite}
            />
          ))}
        </div>
      )}

      {/* Publication-Safe Unavailable Saved References (Zero private draft exposure & zero active enquiry buttons) */}
      {unavailableItems.length > 0 ? (
        <section className="space-y-3 rounded-2xl border border-warning/30 bg-warm/70 p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-sm font-bold text-foreground">
                  Unavailable Shortlisted Listings ({unavailableItems.length})
                </h2>
                <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                  These previously saved properties are no longer publicly active (sold, rented, expired, or withdrawn). Private listing details and enquiries are disabled for safety.
                </p>
              </div>
            </div>
            <Button asChild variant="outline" size="sm" className="shrink-0">
              <Link href="/properties">Explore similar properties</Link>
            </Button>
          </div>
          <ul className="space-y-2">
            {unavailableItems.map((entry) => (
              <li
                key={entry.propertyId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="warning" className="text-[11px]">
                    Unavailable
                  </Badge>
                  <span className="font-semibold text-foreground">
                    {entry.statusLabel}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    Saved {entry.savedAt.slice(0, 10)}
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void handleRemoveUnavailable(entry.propertyId)}
                  className="h-8 gap-1 border-border px-2.5 text-xs text-destructive hover:border-destructive/40 hover:bg-destructive/10"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove</span>
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Synced Saved Searches Section (when provided by page) */}
      {Array.isArray(initialSavedSearches) ? (
        <SettingsSection
          id="saved-searches"
          eyebrow="Saved Searches"
          title={`Saved searches & alert cadence (${initialSavedSearches.length})`}
          description="Reopen your saved marketplace criteria anytime, edit alert frequency, or remove searches you no longer need."
          action={
            <Button asChild variant="outline" size="sm">
              <Link
                href={
                  purposeFilter === "rent"
                    ? "/properties?purpose=rent"
                    : "/properties?purpose=buy"
                }
              >
                New search
              </Link>
            </Button>
          }
        >
          <SavedSearchesManager
            initialItems={initialSavedSearches}
            defaultPurpose={purposeFilter === "rent" ? "rent" : "buy"}
          />
        </SettingsSection>
      ) : null}

      {/* Browser-local Recent Searches Continuation */}
      <ContinueBrowserSearchCard
        defaultSearchHref={
          purposeFilter === "rent" ? "/properties?purpose=rent" : "/properties"
        }
      />
    </CustomerAccountLayout>
  );
}
