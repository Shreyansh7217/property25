"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Building2, MapPin, SlidersHorizontal } from "lucide-react";
import { PropertyCard } from "@/components/property/property-card";
import { SectionHeading } from "@/components/shared/section-heading";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { cn } from "@/lib/utils/cn";
import type { DatabaseConnectionStatus, PropertySummary } from "@/types";

export interface CuratedPropertiesExplorerProps {
  properties: readonly PropertySummary[];
  dbStatus: DatabaseConnectionStatus;
  statusMessage?: string | null;
}

export function CuratedPropertiesExplorer({
  properties,
  dbStatus,
  statusMessage,
}: CuratedPropertiesExplorerProps) {
  const [selectedCity, setSelectedCity] = React.useState<string>("ALL");
  const [selectedBhk, setSelectedBhk] = React.useState<string>("ALL");

  const cities = React.useMemo(() => {
    const unique = new Set<string>();
    for (const p of properties) {
      if (p.location?.city) unique.add(p.location.city);
    }
    return Array.from(unique);
  }, [properties]);

  const filtered = React.useMemo(() => {
    return properties.filter((p) => {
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
  }, [properties, selectedCity, selectedBhk]);

  return (
    <section
      id="featured-properties"
      className="lsf-section-white scroll-mt-20"
    >
      <div className="container space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            eyebrow="Verified Inventory"
            title="Featured Properties"
            description="Browse RERA-registered residences with real photography, transparent pricing, and instant city & BHK filtering."
          />

          <Button asChild variant="outline" size="sm" className="w-fit shrink-0">
            <Link href="/properties" className="inline-flex items-center gap-1.5">
              <span>Explore All Listings</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {/* Instant One-Click City & BHK Filter Bar */}
        {properties.length > 0 ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-section p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                City:
              </span>
              <button
                type="button"
                onClick={() => setSelectedCity("ALL")}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                  selectedCity === "ALL"
                    ? "bg-primary text-primary-foreground shadow-subtle"
                    : "bg-surface text-ink-slate hover:bg-secondary-subtle"
                )}
              >
                All ({properties.length})
              </button>
              {cities.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => setSelectedCity(city)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                    selectedCity === city
                      ? "bg-primary text-primary-foreground shadow-subtle"
                      : "bg-surface text-ink-slate hover:bg-secondary-subtle"
                  )}
                >
                  {city}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <SlidersHorizontal className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                BHK:
              </span>
              {["ALL", "2", "3", "4+"].map((bhk) => (
                <button
                  key={bhk}
                  type="button"
                  onClick={() => setSelectedBhk(bhk)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                    selectedBhk === bhk
                      ? "bg-accent text-accent-foreground shadow-subtle"
                      : "bg-surface text-ink-slate hover:bg-secondary-subtle"
                  )}
                >
                  {bhk === "ALL" ? "Any" : `${bhk} BHK`}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                variant="featured"
              />
            ))}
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
            description="Try selecting All Cities or Any BHK, or open the full search workspace."
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => {
                    setSelectedCity("ALL");
                    setSelectedBhk("ALL");
                  }}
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
      </div>
    </section>
  );
}

