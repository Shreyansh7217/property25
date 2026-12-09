"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, Heart, LayoutGrid, List, Search, Trash2 } from "lucide-react";
import { PropertyCard } from "@/components/property/property-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { UnavailableSavedPropertyItem } from "@/modules/properties/saved-property-service";
import type { DatabaseConnectionStatus, PropertySummary } from "@/types";
import { cn } from "@/lib/utils/cn";

export interface SavedPropertiesViewProps {
  initialItems: PropertySummary[];
  initialUnavailableItems?: UnavailableSavedPropertyItem[];
  initialPurposeFilter?: "all" | "buy" | "rent";
  dbStatus: DatabaseConnectionStatus;
}

function isRentalListing(property: PropertySummary): boolean {
  return (
    property.transactionType === "RENT" ||
    property.transactionType === "PG" ||
    property.listingPurposeCode === "RENT" ||
    property.listingPurposeCode === "LEASE"
  );
}

export function SavedPropertiesView({
  initialItems,
  initialUnavailableItems = [],
  initialPurposeFilter = "all",
  dbStatus,
}: SavedPropertiesViewProps) {
  const [items, setItems] = React.useState<PropertySummary[]>(initialItems);
  const [unavailableItems, setUnavailableItems] = React.useState<
    UnavailableSavedPropertyItem[]
  >(initialUnavailableItems);
  const [purposeFilter, setPurposeFilter] = React.useState<"all" | "buy" | "rent">(
    initialPurposeFilter
  );
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");
  const [error, setError] = React.useState("");

  const filteredItems = React.useMemo(() => {
    if (purposeFilter === "rent") return items.filter(isRentalListing);
    if (purposeFilter === "buy") return items.filter((item) => !isRentalListing(item));
    return items;
  }, [items, purposeFilter]);

  const handleRemoveFavorite = async (propertyId: string, nextSaved: boolean) => {
    if (nextSaved) return;
    setError("");
    const snapshot = items;
    setItems((prev) => prev.filter((item) => item.id !== propertyId));
    try {
      const res = await fetch(`/api/account/saved-properties/${propertyId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.message ?? "Could not remove saved property.");
      }
    } catch (err) {
      setItems(snapshot);
      setError(
        err instanceof Error ? err.message : "Could not remove saved property."
      );
    }
  };

  const handleRemoveUnavailable = async (propertyId: string) => {
    setError("");
    const snapshot = unavailableItems;
    setUnavailableItems((prev) => prev.filter((item) => item.propertyId !== propertyId));
    try {
      const res = await fetch(`/api/account/saved-properties/${propertyId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.message ?? "Could not remove unavailable bookmark.");
      }
    } catch (err) {
      setUnavailableItems(snapshot);
      setError(
        err instanceof Error ? err.message : "Could not remove unavailable bookmark."
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
              {purposeFilter === "rent" ? "Saved Rental & PG Properties" : "Saved Properties"}
            </h2>
            <Badge variant={dbStatus === "connected" ? "accent" : "warning"}>
              {filteredItems.length} Saved
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Your synced shortlist of active properties across desktop and mobile sessions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter saved properties by purpose"
            className="inline-flex rounded-lg border border-border bg-surface-muted/40 p-1"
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
                  "inline-flex h-8 items-center rounded-md px-2.5 text-xs font-semibold transition",
                  purposeFilter === tab.value
                    ? "bg-primary text-primary-foreground shadow-subtle"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredItems.length > 0 ? (
            <div
              role="group"
              aria-label="Saved properties view mode"
              className="inline-flex rounded-lg border border-border bg-surface-muted/40 p-1"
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
                <LayoutGrid className="h-3.5 w-3.5" />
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
                <List className="h-3.5 w-3.5" />
                <span>List</span>
              </button>
            </div>
          ) : null}

          <Button asChild variant="accent" size="sm">
            <Link href={purposeFilter === "rent" ? "/properties?purpose=rent" : "/properties"}>
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Browse Properties</span>
            </Link>
          </Button>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}

      {filteredItems.length === 0 ? (
        <EmptyState
          icon={Heart}
          badge={dbStatus === "connected" ? "Synced Shortlist" : "Database Offline"}
          title={
            purposeFilter === "rent"
              ? "No saved rental properties yet"
              : "No saved properties yet"
          }
          description={
            purposeFilter === "rent"
              ? "Save published apartments, homes, or PG/co-living listings on rental search to compare monthly rents and shortlist your top options."
              : "When active property listings are published on property25, click the heart icon on any card to shortlist homes, commercial spaces, or plots here."
          }
          actions={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild variant="accent" size="sm">
                <Link
                  href={
                    purposeFilter === "rent"
                      ? "/properties?purpose=rent"
                      : "/properties?purpose=buy&category=residential"
                  }
                >
                  {purposeFilter === "rent"
                    ? "Explore Rental Properties"
                    : "Explore Residential Search"}
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={purposeFilter === "rent" ? "/dashboard/tenant" : "/dashboard/buyer"}>
                  Back to Overview
                </Link>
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
          {filteredItems.map((property) => (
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

      {/* Publication-Safe Unavailable Saved References (BE-07 Phase 15 — zero private draft exposure) */}
      {unavailableItems.length > 0 ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-bold text-amber-950">
                Unavailable Shortlisted Listings ({unavailableItems.length})
              </h3>
              <p className="text-xs text-amber-900/90">
                These previously saved properties are no longer publicly active (paused, closed, or unpublished).
                Private listing details are hidden for safety.
              </p>
            </div>
          </div>
          <ul className="space-y-2">
            {unavailableItems.map((entry) => (
              <li
                key={entry.propertyId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-white px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-semibold text-foreground">{entry.statusLabel}</span>
                  <span className="ml-2 text-muted-foreground">
                    Saved on {entry.savedAt.slice(0, 10)}
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void handleRemoveUnavailable(entry.propertyId)}
                  className="h-7 gap-1 px-2.5 text-xs text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>Remove</span>
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
