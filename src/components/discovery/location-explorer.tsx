"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Compass,
  ExternalLink,
  MapPin,
  Shield,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PropertyCard } from "@/components/property/property-card";
import {
  toCompareTrayEntry,
  useCompareOptional,
} from "@/components/compare/compare-context";
import { MAX_COMPARE_PROPERTIES } from "@/lib/compare/comparison-engine";
import { CardContactAdvertiserModal } from "@/components/search/card-contact-modal";
import { startNavigationProgress } from "@/components/loading/navigation-progress";
import type { PropertySummary } from "@/types";
import type {
  DiscoveryCityItem,
  DiscoveryLocalityItem,
} from "@/components/discovery/city-discovery-ui";

/**
 * Interactive Property Grid for Discovery Pages (City, Locality, Category, Project)
 * Wires real Contact Advertiser modal support cleanly on every active listing card.
 */
export function DiscoveryPropertyGrid({
  items,
}: {
  items: readonly PropertySummary[];
}) {
  const compareCtx = useCompareOptional();
  const [contactProperty, setContactProperty] =
    React.useState<PropertySummary | null>(null);

  if (items.length === 0) return null;

  return (
    <>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {items.map((property) => {
          const isCompared = compareCtx?.isCompared(property.id) ?? false;
          const compareDisabled = Boolean(
            compareCtx &&
              !isCompared &&
              compareCtx.items.length >= MAX_COMPARE_PROPERTIES
          );
          return (
            <PropertyCard
              key={property.id}
              property={property}
              variant="grid"
              isCompared={isCompared}
              compareDisabled={compareDisabled}
              onToggleCompare={
                compareCtx && property.status === "ACTIVE"
                  ? (target) => {
                      compareCtx.toggleCompare(toCompareTrayEntry(target));
                    }
                  : undefined
              }
              onContactAdvertiser={
                property.status === "ACTIVE"
                  ? (target) => setContactProperty(target)
                  : undefined
              }
            />
          );
        })}
      </div>

      <CardContactAdvertiserModal
        property={contactProperty}
        open={Boolean(contactProperty)}
        onClose={() => setContactProperty(null)}
      />
    </>
  );
}

/**
 * Privacy-Safe Location Explorer Panel
 * Navigates State → City → Locality hierarchy cleanly and links to OpenStreetMap only when real coordinates exist.
 */
export function LocationExplorer({
  title = "Location Context & Geographic Explorer",
  cityName,
  localityName,
  stateName,
  pincode,
  latitude,
  longitude,
  searchHref,
}: {
  title?: string;
  cityName: string;
  localityName?: string | null;
  stateName?: string | null;
  pincode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  searchHref: string;
}) {
  const hasCoords =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  return (
    <section
      aria-label={title}
      className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-slate-blue-700">
              <Compass className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>{title}</span>
            </span>
            <Badge variant="outline" className="text-[10px] font-medium">
              <Shield className="mr-1 h-3 w-3 text-slate-blue-700" aria-hidden="true" />
              Privacy Protected
            </Badge>
          </div>
          <p className="text-sm font-semibold text-foreground">
            {[localityName, cityName, stateName, pincode ? `PIN ${pincode}` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
            {hasCoords
              ? "Canonical geographic coordinates are recorded for this area. Exact street or unit numbers remain private until shared directly by the advertiser."
              : "Browse verified listings by canonical city and locality hierarchy. Interactive street-level map tiles require a map provider integration and are not simulated."}
          </p>
          {hasCoords ? (
            <p className="font-mono text-xs font-medium text-primary">
              WGS84: {latitude.toFixed(5)}, {longitude.toFixed(5)}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {hasCoords ? (
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <a
                href={`https://www.openstreetmap.org/?mlat=${encodeURIComponent(
                  String(latitude)
                )}&mlon=${encodeURIComponent(String(longitude))}#map=14/${encodeURIComponent(
                  String(latitude)
                )}/${encodeURIComponent(String(longitude))}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>View on OpenStreetMap</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </Button>
          ) : null}
          <Button asChild variant="primary" size="sm" className="gap-1.5">
            <Link href={searchHref} onClick={() => startNavigationProgress(searchHref)}>
              <span>View Matching Listings</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

/**
 * Feature-Gated Landmark Search Notice (UI-04 Section 24)
 * Never fabricates commute times or unverified distances when no geocoded landmark provider is active.
 */
export function LandmarkSearchNotice({ locationLabel }: { locationLabel: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-surface p-4 text-xs text-muted-foreground">
      <div className="flex items-center gap-2 font-semibold text-primary">
        <MapPin className="h-4 w-4 text-accent" aria-hidden="true" />
        <span>Landmark Proximity Search ({locationLabel})</span>
      </div>
      <p className="mt-1 leading-relaxed">
        Verified distance-based search for metro stations, schools, hospitals, and business parks
        will activate once a live geocoded landmark provider is connected. Use canonical locality
        filters above for accurate results today.
      </p>
    </div>
  );
}

/**
 * Related Locations Navigation Strip (Cities or Sibling Localities)
 */
export function RelatedLocations({
  heading,
  items,
}: {
  heading: string;
  items: readonly (
    | Pick<DiscoveryCityItem, "id" | "name" | "href" | "activePropertyCount">
    | Pick<DiscoveryLocalityItem, "id" | "name" | "href" | "activePropertyCount">
  )[];
}) {
  if (items.length === 0) return null;

  return (
    <section aria-label={heading} className="space-y-3.5">
      <h2 className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
        {heading}
      </h2>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {items.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            onClick={() => startNavigationProgress(item.href)}
            className="group flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs font-semibold text-foreground shadow-subtle transition-colors hover:border-primary/40 hover:bg-warm/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex min-w-0 items-center gap-2">
              <MapPin
                className="h-3.5 w-3.5 shrink-0 text-slate-blue-700 group-hover:text-primary"
                aria-hidden="true"
              />
              <span className="truncate">{item.name}</span>
            </span>
            {item.activePropertyCount > 0 ? (
              <span className="shrink-0 rounded-full bg-primary-subtle px-1.5 py-0.5 text-[10px] font-semibold text-primary tabular-nums">
                {item.activePropertyCount}
              </span>
            ) : null}
          </Link>
        ))}
      </div>
    </section>
  );
}
