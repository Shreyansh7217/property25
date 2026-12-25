"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Heart,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Container } from "@/components/layout/primitives";

const AuthDialog = dynamic(
  () => import("@/components/auth/auth-dialog").then((m) => m.AuthDialog),
  { ssr: false }
);
import { PropertyCard } from "@/components/property/property-card";
import { SectionHeading } from "@/components/shared/section-heading";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { cn } from "@/lib/utils/cn";
import type { DatabaseConnectionStatus, PropertySummary } from "@/types";
import type { TransactionTypeValue } from "@/validations/search";

export interface CuratedPropertiesExplorerProps {
  properties: readonly PropertySummary[];
  dbStatus: DatabaseConnectionStatus;
  statusMessage?: string | null;
  initialSavedIds?: readonly string[];
  isAuthenticated?: boolean;
}

const TRANSACTION_LABELS: Record<TransactionTypeValue, string> = {
  BUY: "Buy",
  RENT: "Rent",
  COMMERCIAL: "Commercial",
  PLOT: "Plots",
  PG: "PG / Co-living",
};

interface SaveFeedbackState {
  kind: "auth" | "error";
  message: string;
}

const EMPTY_SAVED_IDS: readonly string[] = [];

export function CuratedPropertiesExplorer({
  properties,
  dbStatus,
  statusMessage,
  initialSavedIds = EMPTY_SAVED_IDS,
  isAuthenticated = false,
}: CuratedPropertiesExplorerProps) {
  const [selectedCity, setSelectedCity] = React.useState<string>("ALL");
  const [selectedBhk, setSelectedBhk] = React.useState<string>("ALL");
  const [selectedIntent, setSelectedIntent] = React.useState<
    "ALL" | TransactionTypeValue
  >("ALL");
  const [savedIds, setSavedIds] = React.useState<Set<string>>(
    () => new Set(initialSavedIds)
  );
  const [saveFeedback, setSaveFeedback] =
    React.useState<SaveFeedbackState | null>(null);

  const [authDialogOpen, setAuthDialogOpen] = React.useState(false);

  const savedIdsSyncKey = initialSavedIds.join(",");
  React.useEffect(() => {
    setSavedIds(new Set(initialSavedIds));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedIdsSyncKey]);

  const cities = React.useMemo(() => {
    const unique = new Set<string>();
    for (const p of properties) {
      if (p.location?.city) unique.add(p.location.city);
    }
    return Array.from(unique);
  }, [properties]);

  const intents = React.useMemo(() => {
    const unique = new Set<TransactionTypeValue>();
    for (const p of properties) {
      if (p.transactionType) unique.add(p.transactionType);
    }
    return Array.from(unique);
  }, [properties]);

  const hasResidentialBeds = React.useMemo(
    () => properties.some((p) => typeof p.bedrooms === "number" && p.bedrooms > 0),
    [properties]
  );

  const filtered = React.useMemo(() => {
    return properties.filter((p) => {
      if (selectedIntent !== "ALL" && p.transactionType !== selectedIntent) {
        return false;
      }
      if (selectedCity !== "ALL" && p.location?.city !== selectedCity) {
        return false;
      }
      if (selectedBhk !== "ALL") {
        const beds = p.bedrooms ?? 0;
        if (selectedBhk === "4+" && beds < 4) return false;
        if (selectedBhk !== "4+" && beds !== Number(selectedBhk)) return false;
      }
      return true;
    });
  }, [properties, selectedIntent, selectedCity, selectedBhk]);

  const hasActiveFilter =
    selectedCity !== "ALL" ||
    selectedBhk !== "ALL" ||
    selectedIntent !== "ALL";

  const resetFilters = () => {
    setSelectedCity("ALL");
    setSelectedBhk("ALL");
    setSelectedIntent("ALL");
  };

  const handleToggleSave = React.useCallback(
    (propertyId: string, nextSaved: boolean) => {
      if (!isAuthenticated) {
        setSaveFeedback({
          kind: "auth",
          message:
            "Sign in to save properties to your Property25 shortlist across devices.",
        });
        return;
      }

      setSaveFeedback(null);
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (nextSaved) {
          next.add(propertyId);
        } else {
          next.delete(propertyId);
        }
        return next;
      });

      return (async () => {
        try {
          const res = nextSaved
            ? await fetch("/api/account/saved-properties", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ propertyId }),
              })
            : await fetch(
                `/api/account/saved-properties?propertyId=${encodeURIComponent(propertyId)}`,
                { method: "DELETE" }
              );

          if (res.status === 401) {
            setSavedIds((prev) => {
              const next = new Set(prev);
              if (nextSaved) next.delete(propertyId);
              else next.add(propertyId);
              return next;
            });
            setSaveFeedback({
              kind: "auth",
              message:
                "Your session expired. Sign in to save properties to your shortlist.",
            });
            return;
          }

          if (!res.ok) {
            throw new Error("Could not update saved shortlist.");
          }
        } catch {
          setSavedIds((prev) => {
            const next = new Set(prev);
            if (nextSaved) next.delete(propertyId);
            else next.add(propertyId);
            return next;
          });
          setSaveFeedback({
            kind: "error",
            message:
              "Unable to update saved properties right now. Please try again.",
          });
        }
      })();
    },
    [isAuthenticated]
  );

  const viewAllHref =
    selectedCity !== "ALL"
      ? `/properties?city=${encodeURIComponent(selectedCity.toLowerCase())}`
      : "/properties";

  return (
    <section
      id="featured-properties"
      className="lsf-section-white scroll-mt-20"
    >
      <Container width="standard" className="space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            eyebrow="Verified Inventory"
            title="Featured Properties"
            description="Browse active residences with transparent INR pricing, structured specifications, and instant city or configuration filtering."
          />

          <Button asChild variant="outline" size="sm" className="w-fit shrink-0">
            <Link href={viewAllHref} className="inline-flex items-center gap-1.5">
              <span>
                {selectedCity !== "ALL"
                  ? `Explore ${selectedCity} Listings`
                  : "Explore All Listings"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {/* Dismissible Auth / Persistence Feedback Banner for Wishlist Actions */}
        {saveFeedback ? (
          <div
            role="status"
            aria-live="polite"
            className={cn(
              "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm",
              saveFeedback.kind === "auth"
                ? "border-primary/25 bg-warm text-foreground"
                : "border-destructive/30 bg-destructive/10 text-destructive"
            )}
          >
            <div className="flex items-center gap-2.5">
              <Heart
                className={cn(
                  "h-4 w-4 shrink-0",
                  saveFeedback.kind === "auth"
                    ? "text-primary"
                    : "text-destructive"
                )}
                aria-hidden="true"
              />
              <span className="font-medium">{saveFeedback.message}</span>
            </div>
            <div className="flex items-center gap-2">
              {saveFeedback.kind === "auth" ? (
                <Button asChild variant="primary" size="sm" className="h-8 px-3 text-xs">
                  <Link
                    href="/login?next=/"
                    onClick={(event) => {
                      if (
                        !event.metaKey &&
                        !event.ctrlKey &&
                        !event.shiftKey &&
                        !event.altKey
                      ) {
                        event.preventDefault();
                        setAuthDialogOpen(true);
                      }
                    }}
                  >
                    Sign In to Save
                  </Link>
                </Button>
              ) : null}
              <button
                type="button"
                onClick={() => setSaveFeedback(null)}
                aria-label="Dismiss notification"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}

        {/* Warm Ivory Creme One-Click Discovery Filter Bar */}
        {properties.length > 0 ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-warm/65 p-3.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {intents.length > 1 ? (
                <div
                  role="group"
                  aria-label="Filter by transaction category"
                  className="mr-1 flex flex-wrap items-center gap-1.5 border-r border-border/80 pr-3"
                >
                  <button
                    type="button"
                    aria-pressed={selectedIntent === "ALL"}
                    onClick={() => setSelectedIntent("ALL")}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      selectedIntent === "ALL"
                        ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                        : "border-border/80 bg-surface text-foreground hover:border-border-strong hover:bg-surface-muted"
                    )}
                  >
                    All Types
                  </button>
                  {intents.map((intent) => (
                    <button
                      key={intent}
                      type="button"
                      aria-pressed={selectedIntent === intent}
                      onClick={() => setSelectedIntent(intent)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        selectedIntent === intent
                          ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                          : "border-border/80 bg-surface text-foreground hover:border-border-strong hover:bg-surface-muted"
                      )}
                    >
                      {TRANSACTION_LABELS[intent]}
                    </button>
                  ))}
                </div>
              ) : null}

              <div
                role="group"
                aria-label="Filter featured properties by city"
                className="flex flex-wrap items-center gap-1.5"
              >
                <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-blue-700">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>City:</span>
                </span>
                <button
                  type="button"
                  aria-pressed={selectedCity === "ALL"}
                  onClick={() => setSelectedCity("ALL")}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selectedCity === "ALL"
                      ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                      : "border-border/80 bg-surface text-foreground hover:border-border-strong hover:bg-surface-muted"
                  )}
                >
                  All ({properties.length})
                </button>
                {cities.map((city) => (
                  <button
                    key={city}
                    type="button"
                    aria-pressed={selectedCity === city}
                    onClick={() => setSelectedCity(city)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      selectedCity === city
                        ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                        : "border-border/80 bg-surface text-foreground hover:border-border-strong hover:bg-surface-muted"
                    )}
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>

            {hasResidentialBeds ? (
              <div
                role="group"
                aria-label="Filter featured properties by BHK configuration"
                className="flex flex-wrap items-center gap-1.5"
              >
                <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-blue-700">
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>BHK:</span>
                </span>
                {["ALL", "2", "3", "4+"].map((bhk) => (
                  <button
                    key={bhk}
                    type="button"
                    aria-pressed={selectedBhk === bhk}
                    onClick={() => setSelectedBhk(bhk)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      selectedBhk === bhk
                        ? "border-slate-blue-700 bg-slate-blue-700 text-white shadow-subtle"
                        : "border-border/80 bg-surface text-foreground hover:border-border-strong hover:bg-surface-muted"
                    )}
                  >
                    {bhk === "ALL" ? "Any" : `${bhk} BHK`}
                  </button>
                ))}

                {hasActiveFilter ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="ml-1 inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                variant="featured"
                isSaved={savedIds.has(property.id)}
                onToggleSave={handleToggleSave}
              />
            ))}

            {/* Symmetrical 6th-slot marketplace continuation card when unfiltered feed leaves 1 open cell in 3-col desktop grid */}
            {!hasActiveFilter && filtered.length >= 5 && filtered.length % 3 === 2 ? (
              <div className="hidden flex-col justify-between rounded-2xl border border-border bg-warm/70 p-6 shadow-subtle lg:flex">
                <div className="space-y-4">
                  <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-border/80 bg-surface px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-blue-700">
                    <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Full Marketplace</span>
                  </span>
                  <div className="space-y-2">
                    <h3 className="font-display text-xl font-extrabold leading-snug tracking-[-0.02em] text-foreground">
                      Explore every active listing across India
                    </h3>
                    <p className="text-sm leading-relaxed text-ink-slate">
                      Filter residential homes, rentals, commercial offices, plots, and new developments by budget, locality, area, and possession status.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[
                      { label: "Buy Homes", href: "/search?intent=buy" },
                      { label: "Rentals", href: "/search?intent=rent" },
                      { label: "Commercial", href: "/search?intent=commercial" },
                      { label: "Plots & Land", href: "/search?intent=plots" },
                    ].map((shortcut) => (
                      <Link
                        key={shortcut.href}
                        href={shortcut.href}
                        className="rounded-md border border-border/80 bg-surface px-2.5 py-1 text-xs font-semibold text-slate-blue-700 transition-colors hover:border-primary/35 hover:text-primary"
                      >
                        {shortcut.label}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="mt-6 border-t border-border/80 pt-4">
                  <Button asChild variant="primary" size="default" fullWidth className="gap-1.5">
                    <Link href="/properties">
                      <span>Open Full Search Workspace</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        ) : dbStatus !== "connected" ? (
          <ErrorState
            title="Featured Properties are temporarily unavailable"
            description={
              statusMessage ??
              "Property listings could not be loaded right now. Please try again shortly."
            }
          />
        ) : (
          <EmptyState
            icon={Building2}
            badge="No Exact Match"
            title="No properties match this quick filter"
            description="Try selecting All Cities or Any BHK, or open the full search workspace to browse all active listings."
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={resetFilters}
                >
                  Reset Filters
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href="/properties">Open Full Search</Link>
                </Button>
              </div>
            }
          />
        )}
      </Container>

      {authDialogOpen ? (
        <AuthDialog
          open={authDialogOpen}
          onOpenChange={setAuthDialogOpen}
          initialMode="login"
          context="wishlist"
          redirectTo="/"
          initialIntent="VIEWER"
        />
      ) : null}
    </section>
  );
}
