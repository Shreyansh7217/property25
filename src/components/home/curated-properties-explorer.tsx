"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  RotateCcw,
} from "lucide-react";
import { Container } from "@/components/layout/primitives";

import { PropertyCard } from "@/components/property/property-card";
import { SectionHead } from "@/components/home/sections/section-parts";
import { SnapRail } from "@/components/home/sections/snap-rail";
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
  title?: string;
  /** Starts filtered to this city when the row has listings there. */
  defaultCity?: string;
}

const TRANSACTION_LABELS: Record<TransactionTypeValue, string> = {
  BUY: "Buy",
  RENT: "Rent",
  COMMERCIAL: "Commercial",
  PLOT: "Plots",
  PG: "PG / Co-living",
};

function FilterChip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "p25-hit-area h-10 shrink-0 rounded-md border px-3.5 text-sm font-medium transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        pressed
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border-strong bg-surface text-foreground hover:border-primary hover:text-primary"
      )}
    >
      {children}
    </button>
  );
}

export function CuratedPropertiesExplorer({
  properties,
  dbStatus,
  statusMessage,
  title = "Featured Properties",
  defaultCity,
}: CuratedPropertiesExplorerProps) {
  const [selectedCity, setSelectedCity] = React.useState<string>(
    () =>
      properties.find((item) => item.location?.city?.toLowerCase() === defaultCity?.toLowerCase())?.location.city ??
      "ALL"
  );
  const [selectedBhk, setSelectedBhk] = React.useState<string>("ALL");
  const [selectedIntent, setSelectedIntent] = React.useState<
    "ALL" | TransactionTypeValue
  >("ALL");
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

  const bhkOptions = React.useMemo(
    () =>
      ["1", "2", "3", "4+"].filter((option) =>
        properties.some((p) => (option === "4+" ? (p.bedrooms ?? 0) >= 4 : p.bedrooms === Number(option)))
      ),
    [properties]
  );
  const hasResidentialBeds = bhkOptions.length > 1;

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

  const viewAllHref =
    selectedCity !== "ALL"
      ? `/properties?city=${encodeURIComponent(selectedCity.toLowerCase())}`
      : "/properties";
  const showFilters = properties.length > 3 && (intents.length > 1 || cities.length > 1 || hasResidentialBeds);

  return (
    <section id="featured-properties" className="lsf-section-warm scroll-mt-20 border-b-0">
      <Container width="standard" className="space-y-5 lg:space-y-6">
        <SectionHead
          title={title}
          more={{
            href: viewAllHref,
            label: selectedCity !== "ALL" ? `See all in ${selectedCity}` : "View all properties",
          }}
        />

        {showFilters ? (
          <div className="no-scrollbar relative -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            {intents.length > 1 ? (
              <div role="group" aria-label="Filter by transaction category" className="flex shrink-0 gap-2">
                {intents.map((intent) => (
                  <FilterChip
                    key={intent}
                    pressed={selectedIntent === intent}
                    onClick={() => setSelectedIntent(selectedIntent === intent ? "ALL" : intent)}
                  >
                    {TRANSACTION_LABELS[intent]}
                  </FilterChip>
                ))}
              </div>
            ) : null}
            {cities.length > 1 ? (
              <div role="group" aria-label="Filter featured properties by city" className="flex shrink-0 gap-2">
                {cities.map((city) => (
                  <FilterChip
                    key={city}
                    pressed={selectedCity === city}
                    onClick={() => setSelectedCity(selectedCity === city ? "ALL" : city)}
                  >
                    {city}
                  </FilterChip>
                ))}
              </div>
            ) : null}
            {hasResidentialBeds ? (
              <div role="group" aria-label="Filter featured properties by BHK configuration" className="flex shrink-0 gap-2">
                {bhkOptions.map((bhk) => (
                  <FilterChip
                    key={bhk}
                    pressed={selectedBhk === bhk}
                    onClick={() => setSelectedBhk(selectedBhk === bhk ? "ALL" : bhk)}
                  >
                    {`${bhk} BHK`}
                  </FilterChip>
                ))}
              </div>
            ) : null}
            {hasActiveFilter ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            ) : null}
          </div>
        ) : null}

        {filtered.length > 0 ? (
          <SnapRail
            label={title}
            itemClassName="w-[86%] max-w-[23rem] sm:w-[calc((100%-1.25rem)/2)] sm:max-w-none lg:w-[calc((100%-2.5rem)/3)]"
          >
            {filtered.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                variant="featured"
                className="h-full"
              />
            ))}
          </SnapRail>
        ) : dbStatus !== "connected" ? (
          <ErrorState
            title={`${title} are temporarily unavailable`}
            description={statusMessage ?? "Property listings could not be loaded right now. Please try again shortly."}
          />
        ) : properties.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No properties are listed yet"
            description="New listings appear here as soon as they pass review."
            actions={
              <Button asChild variant="primary" size="sm">
                <Link href="/post-property">Post a property</Link>
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Building2}
            title="Nothing here matches those filters"
            description="These filters only cover the listings in this row. Search looks through all of them."
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="primary" size="sm" onClick={resetFilters}>
                  Clear filters
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href={viewAllHref}>Search all properties</Link>
                </Button>
              </div>
            }
          />
        )}
      </Container>

    </section>
  );
}
