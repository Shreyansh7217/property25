"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  GitCompareArrows,
  Heart,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { SettingsSection } from "@/components/account/account-settings-primitives";
import {
  CustomerAccountLayout,
  type CustomerAccountSectionKey,
} from "@/components/customer-account/customer-account-layout";
import {
  SavedSearchesManager,
  type SavedSearchCardItem,
} from "@/components/dashboard/saved-searches-manager";
import { PropertyCard } from "@/components/property/property-card";
import { RecentlyViewedProperties } from "@/components/property/recently-viewed-properties";
import { SuggestedFromSaved } from "@/components/property/suggested-from-saved";
import { ContinueBrowserSearchCard } from "@/components/search/recent-searches-card";
import { SavedListToolbar, useSavedList } from "@/components/property/saved-list-controls";
import { useInBuyerShell } from "@/components/buyer/buyer-shell-context";
import { SavedPropertyNote } from "@/components/buyer/saved-property-note";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { notifySavedPropertiesChanged } from "@/lib/properties/saved-events";
import type { UnavailableSavedPropertyItem } from "@/modules/properties/saved-property-service";
import type { DatabaseConnectionStatus, PropertySummary } from "@/types";
import { cn } from "@/lib/utils/cn";

export interface SavedPropertiesViewProps {
  initialItems: PropertySummary[];
  initialUnavailableItems?: UnavailableSavedPropertyItem[];
  /** Private notes by property id. Leave out where notes cannot be edited. */
  initialNotes?: Record<string, string | null>;
  initialSavedSearches?: SavedSearchCardItem[];
  initialPurposeFilter?: "all" | "buy" | "rent";
  unreadNotifications?: number;
  dbStatus: DatabaseConnectionStatus;
  onSelectSection?: (section: CustomerAccountSectionKey) => void;
}

export function SavedPropertiesView({
  initialItems,
  initialUnavailableItems = [],
  initialNotes,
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
  const list = useSavedList(items, initialPurposeFilter);
  const { purposeFilter, viewMode, resetFilters, hasActiveFilters, visible: filteredAndSortedItems } = list;
  const [error, setError] = React.useState("");
  const [recentlyRemoved, setRecentlyRemoved] = React.useState<PropertySummary | null>(null);
  const [restoring, setRestoring] = React.useState(false);
  const [notes, setNotes] = React.useState(initialNotes ?? {});
  const inBuyerShell = useInBuyerShell();
  const pendingRemovalsRef = React.useRef<Set<string>>(new Set());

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
      notifySavedPropertiesChanged({ propertyId, saved: false });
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
        body: JSON.stringify({ propertyId: target.id, notes: notes[target.id] ?? null }),
      });
      if (!res.ok) {
        const body = (await res.json()) as { message?: string };
        throw new Error(body.message ?? "Could not restore saved property.");
      }
      notifySavedPropertiesChanged({ propertyId: target.id, saved: true });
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
      notifySavedPropertiesChanged({ propertyId, saved: false });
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
      badgeText={hasActiveFilters ? `${filteredAndSortedItems.length} of ${items.length}` : `${items.length} Saved`}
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
      <SavedListToolbar list={list} />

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
      {dbStatus !== "connected" && items.length === 0 ? (
        // A failed read is not an empty list: never tell people their saved homes are gone.
        <EmptyState
          icon={Heart}
          title="Your saved properties could not be loaded"
          description="Nothing has been removed from your list. Check your connection and try again in a moment."
          actions={
            <Button type="button" variant="primary" size="sm" onClick={() => window.location.reload()}>
              Try again
            </Button>
          }
        />
      ) : filteredAndSortedItems.length === 0 ? (
        <EmptyState
          icon={Heart}
          badge="Synced Shortlist"
          title={
            items.length > 0 && hasActiveFilters
              ? "No saved properties match these filters"
              : purposeFilter === "rent"
                ? "No saved rental properties yet"
                : "No saved properties yet"
          }
          description={
            items.length > 0 && hasActiveFilters
              ? "Try resetting your search, purpose, category, or city filter to see all saved listings."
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
                <Link href={inBuyerShell ? "/dashboard/buyer/enquiries" : "/my-enquiries"}>View My Enquiries</Link>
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
              : cn("grid grid-cols-1 md:grid-cols-2", inBuyerShell && "xl:grid-cols-3")
          )}
        >
          {filteredAndSortedItems.map((property) => (
            <div key={property.id} className="flex flex-col gap-2">
              <PropertyCard
                property={property}
                variant={viewMode}
                isSaved
                onToggleSave={handleRemoveFavorite}
                className="flex-1"
              />
              {initialNotes ? (
                <SavedPropertyNote
                  propertyId={property.id}
                  title={property.title}
                  note={notes[property.id] ?? null}
                  onSaved={(note) => setNotes((current) => ({ ...current, [property.id]: note }))}
                />
              ) : null}
            </div>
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

      <SuggestedFromSaved saved={items} />
      {inBuyerShell ? null : (
        <>
      <RecentlyViewedProperties />

      {/* Browser-local Recent Searches Continuation */}
      <ContinueBrowserSearchCard
        defaultSearchHref={
          purposeFilter === "rent" ? "/properties?purpose=rent" : "/properties"
        }
      />
        </>
      )}
    </CustomerAccountLayout>
  );
}
