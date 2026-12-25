"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BarChart3,
  Compass,
  ExternalLink,
  MapPin,
  Shield,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PropertyDetailMap } from "@/components/maps/property-detail-map";
import { NearbyFacilitiesSection } from "@/components/property/detail/property-nearby-facilities";
import { formatIndianPrice, formatPricePerSqft } from "@/lib/utils/format";
import type { LocalityPoiItemDto } from "@/lib/locality/intelligence-engine";
import type {
  PropertyDetailDto,
  PropertyLocalityContextSummary,
} from "@/types/property-detail";
import type { PropertyDetailConfigPayload } from "@/validations/property-detail";

export interface PropertyLocationSectionProps {
  property: PropertyDetailDto;
  config: PropertyDetailConfigPayload;
  localityContext?: PropertyLocalityContextSummary | null;
  initialNearbyPois?: readonly LocalityPoiItemDto[];
  initialNearbyProviderStatus?: "CONFIGURED" | "UNCONFIGURED" | "PROVIDER_ERROR";
}

/**
 * Location, Interactive Street Map, Synchronized Nearby Facilities & Locality Intelligence.
 * - Strictly preserves privacy gates (never leaks protected addresses or derives fake coordinates).
 * - Synchronizes `PropertyDetailMap` markers with `NearbyFacilitiesSection` rows when coordinates exist.
 * - Renders truthful `LocalityInformationSection` strictly from active DB listings & locality records.
 */
export function PropertyLocationSection({
  property,
  config,
  localityContext = null,
  initialNearbyPois,
  initialNearbyProviderStatus,
}: PropertyLocationSectionProps) {
  const { location } = property;
  const [nearbyPois, setNearbyPois] = React.useState<readonly LocalityPoiItemDto[]>(
    initialNearbyPois ?? []
  );
  const [selectedPoiId, setSelectedPoiId] = React.useState<string | null>(null);

  const citySlug = location.citySlug ?? location.city.toLowerCase().replace(/\s+/g, "-");
  const effectiveLocalitySlug = location.localitySlug ?? localityContext?.localitySlug ?? null;
  const localityGuideHref = effectiveLocalitySlug
    ? `/cities/${encodeURIComponent(citySlug)}/${encodeURIComponent(effectiveLocalitySlug)}`
    : null;
  const compareLocalityHref = effectiveLocalitySlug
    ? `/localities/compare?a=${encodeURIComponent(`${citySlug}/${effectiveLocalitySlug}`)}`
    : null;
  const searchCityHref = `/properties?city=${encodeURIComponent(citySlug)}`;
  const searchLocalityHref = `/properties?city=${encodeURIComponent(
    citySlug
  )}&q=${encodeURIComponent(location.locality)}`;

  const safeLocationNotice = /Prompt\s*\d+/i.test(config.labels.locationMapNotice)
    ? "Locality hierarchy and geographic coordinates reflect recorded listing details. Exact unit or tower address is shared directly by the advertiser upon enquiry."
    : config.labels.locationMapNotice;

  const hasValidCoords =
    location.hasCoordinates &&
    typeof location.latitude === "number" &&
    typeof location.longitude === "number" &&
    Number.isFinite(location.latitude) &&
    Number.isFinite(location.longitude);

  const locationCells: Array<{ label: string; value: string }> = [];
  if (location.subLocality) {
    locationCells.push({ label: "Micro-locality / Sector", value: location.subLocality });
  }
  if (location.locality) {
    locationCells.push({ label: "Locality", value: location.locality });
  }
  if (location.city) {
    locationCells.push({ label: "City", value: location.city });
  }
  if (location.state) {
    locationCells.push({
      label: location.pincode ? "State / PIN" : "State",
      value: location.pincode ? `${location.state} · ${location.pincode}` : location.state,
    });
  }

  return (
    <section
      id="location"
      aria-labelledby="location-heading"
      data-testid="property-location-section"
      className="scroll-mt-32 space-y-5 border-t border-border pt-7"
    >
      {/* Clean Non-Wrapping Header + Compact Action Row */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="location-heading"
            className="flex items-center gap-2 font-display text-xl font-bold tracking-[-0.018em] text-foreground sm:text-[23px]"
          >
            <MapPin className="h-5 w-5 shrink-0 text-slate-blue-700" aria-hidden="true" />
            <span>{config.headings.locationHeading}</span>
          </h2>

          {hasValidCoords ? (
            <Button
              asChild
              size="sm"
              variant="outline"
              className="gap-1.5 border-border bg-surface text-xs font-semibold text-foreground hover:bg-warm/60"
            >
              <a
                href={`https://www.openstreetmap.org/?mlat=${encodeURIComponent(
                  String(location.latitude)
                )}&mlon=${encodeURIComponent(String(location.longitude))}#map=15/${encodeURIComponent(
                  String(location.latitude)
                )}/${encodeURIComponent(String(location.longitude))}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>Open Directions</span>
                <ExternalLink className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              </a>
            </Button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {localityGuideHref ? (
            <Button
              asChild
              size="sm"
              variant="outline"
              className="h-8 border-border bg-surface px-3 text-xs font-semibold text-foreground hover:border-border-strong hover:bg-warm/60"
            >
              <Link href={localityGuideHref}>
                <span>Explore {location.locality} Guide</span>
                <ArrowUpRight className="ml-1 h-3 w-3 text-slate-blue-700" aria-hidden="true" />
              </Link>
            </Button>
          ) : null}
          {location.locality ? (
            <Button
              asChild
              size="sm"
              variant="outline"
              className="h-8 border-border bg-surface px-3 text-xs font-semibold text-slate-blue-700 hover:bg-warm/60 hover:text-primary"
            >
              <Link href={searchLocalityHref}>More in {location.locality}</Link>
            </Button>
          ) : null}
          <Button
            asChild
            size="sm"
            variant="ghost"
            className="h-8 px-2.5 text-xs font-semibold text-slate-blue-700 hover:bg-warm/60 hover:text-primary"
          >
            <Link href={searchCityHref}>Explore {location.city} Properties</Link>
          </Button>
        </div>
      </div>

      {/* Authorized Street Address (only when privacy gate allows) */}
      {location.exactAddress ? (
        <div className="rounded-xl border border-border bg-warm/45 px-4 py-3 text-sm text-foreground">
          <span className="font-semibold text-slate-blue-700">Property address: </span>
          <span>{location.exactAddress}</span>
        </div>
      ) : null}

      {/* Clean Adaptive Location Hierarchy Bar */}
      <dl
        className={
          locationCells.length === 4
            ? "grid grid-cols-2 gap-x-6 gap-y-3 rounded-xl border border-border/80 bg-warm/35 p-4 text-xs sm:grid-cols-4"
            : "grid grid-cols-2 gap-x-6 gap-y-3 rounded-xl border border-border/80 bg-warm/35 p-4 text-xs sm:grid-cols-3"
        }
      >
        {locationCells.map((cell) => (
          <div key={cell.label} className="min-w-0">
            <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-slate-blue-700">
              {cell.label}
            </dt>
            <dd className="mt-1 text-sm font-semibold text-foreground tabular-nums">
              {cell.value}
            </dd>
          </div>
        ))}
      </dl>

      {/* Interactive Street Map + Synchronized Nearby Facilities */}
      <div className="space-y-4 rounded-xl border border-border/80 bg-surface p-4 sm:p-5">
        {hasValidCoords ? (
          <PropertyDetailMap
            propertyId={property.id}
            title={property.title}
            locality={location.locality}
            city={location.city}
            latitude={location.latitude as number}
            longitude={location.longitude as number}
            priceLabel={
              property.price > 0
                ? formatIndianPrice(property.price).compactFormatted
                : "Price on Request"
            }
            exactLocation={!property.requiresPhoneVerification}
            nearbyPois={nearbyPois}
            selectedPoiId={selectedPoiId}
            onSelectPoi={(poiId) =>
              setSelectedPoiId((prev) => (prev === poiId ? null : poiId))
            }
          />
        ) : null}

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-foreground">
            <Compass className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
            <span>
              {hasValidCoords
                ? "Verified Geocoordinates Recorded"
                : "Locality-Level Geographic Context"}
            </span>
            <Badge
              variant="outline"
              className="border-border bg-warm/50 text-[10px] font-medium text-slate-blue-700"
            >
              <Shield className="mr-1 h-3 w-3" aria-hidden="true" />
              Privacy Protected
            </Badge>
          </div>
          <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
            {property.requiresPhoneVerification
              ? safeLocationNotice
              : hasValidCoords
                ? "Property location details reflect recorded coordinates. Confirm exact entry gate or tower with the advertiser prior to visiting."
                : "Exact map coordinates were not provided for this listing. Explore the locality hierarchy and neighborhood context below."}
          </p>
          {hasValidCoords ? (
            <p className="font-mono text-[11px] font-medium text-slate-blue-700 tabular-nums">
              WGS84: {(location.latitude as number).toFixed(5)},{" "}
              {(location.longitude as number).toFixed(5)}
            </p>
          ) : null}
        </div>

        {/* Synchronized Nearby Facilities Explorer (lazy-loaded strictly when coordinates exist) */}
        {hasValidCoords || initialNearbyPois ? (
          <NearbyFacilitiesSection
            latitude={location.latitude}
            longitude={location.longitude}
            hasCoordinates={hasValidCoords}
            localityName={location.locality}
            cityName={location.city}
            initialPois={initialNearbyPois}
            initialProviderStatus={initialNearbyProviderStatus}
            selectedPoiId={selectedPoiId}
            onSelectPoi={(poiId) =>
              setSelectedPoiId((prev) => (prev === poiId ? null : poiId))
            }
            onPoisLoaded={setNearbyPois}
          />
        ) : null}
      </div>

      {/* Truthful Locality Information & Active Asking-Price Context */}
      {localityContext ? (
        <LocalityInformationSection
          context={localityContext}
          localityGuideHref={localityGuideHref}
          compareLocalityHref={compareLocalityHref}
        />
      ) : null}
    </section>
  );
}

/**
 * Compact Truthful Locality Snapshot & Market Context.
 * Strictly distinguishes Active Published Asking Listings from transaction prices,
 * surfaces explicit sample size & area basis, and omits metrics when sample data is absent.
 */
export function LocalityInformationSection({
  context,
  localityGuideHref,
  compareLocalityHref,
}: {
  context: PropertyLocalityContextSummary;
  localityGuideHref: string | null;
  compareLocalityHref: string | null;
}) {
  const showSaleMedian =
    context.saleMedianPricePerSqft !== null && context.saleSampleCount >= 2;
  const showRentMedian =
    context.rentMedianMonthly !== null && context.rentSampleCount >= 2;
  const hasMarketMetrics =
    showSaleMedian || showRentMedian || context.activePropertyCount > 0;

  if (!hasMarketMetrics && !context.editorialIntro) return null;

  return (
    <div
      data-testid="property-locality-insights"
      className="space-y-4 rounded-xl border border-border/80 bg-warm/30 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-foreground">
              About {context.localityName}, {context.cityName}
            </h3>
          </div>
          {context.editorialIntro ? (
            <p className="max-w-[65ch] text-xs leading-relaxed text-ink-slate sm:text-[13px]">
              {context.editorialIntro}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {localityGuideHref ? (
            <Button
              asChild
              size="sm"
              variant="outline"
              className="h-8 border-border bg-surface px-3 text-xs font-semibold text-foreground hover:bg-warm/60"
            >
              <Link href={localityGuideHref}>Full Locality Intelligence</Link>
            </Button>
          ) : null}
          {compareLocalityHref ? (
            <Button
              asChild
              size="sm"
              variant="ghost"
              className="h-8 px-2.5 text-xs font-semibold text-slate-blue-700 hover:bg-warm/60 hover:text-primary"
            >
              <Link href={compareLocalityHref}>Compare Localities</Link>
            </Button>
          ) : null}
        </div>
      </div>

      {hasMarketMetrics ? (
        <dl className="grid grid-cols-2 gap-x-5 gap-y-3 border-t border-border/70 pt-3.5 sm:grid-cols-4">
          <div>
            <dt className="text-[11px] font-medium text-slate-blue-700">
              Active Listings
            </dt>
            <dd className="mt-0.5 text-sm font-bold text-foreground tabular-nums">
              {context.activePropertyCount}{" "}
              {context.activePropertyCount === 1 ? "Property" : "Properties"}
            </dd>
          </div>

          {context.projectsCount > 0 ? (
            <div>
              <dt className="text-[11px] font-medium text-slate-blue-700">
                Active Projects
              </dt>
              <dd className="mt-0.5 text-sm font-bold text-foreground tabular-nums">
                {context.projectsCount}
              </dd>
            </div>
          ) : null}

          {showSaleMedian ? (
            <div>
              <dt className="text-[11px] font-medium text-slate-blue-700">
                Median Asking Rate
                {context.saleAreaBasisLabel ? ` (${context.saleAreaBasisLabel})` : ""}
              </dt>
              <dd className="mt-0.5 text-sm font-bold text-foreground tabular-nums">
                {formatPricePerSqft(context.saleMedianPricePerSqft)}
              </dd>
              <p className="text-[10.5px] text-muted-foreground tabular-nums">
                Based on {context.saleSampleCount} active listings
                {context.saleConfidenceStatus === "LIMITED_SAMPLE"
                  ? " · Limited sample"
                  : ""}
              </p>
            </div>
          ) : null}

          {showRentMedian ? (
            <div>
              <dt className="text-[11px] font-medium text-slate-blue-700">
                Median Asking Rent
              </dt>
              <dd className="mt-0.5 text-sm font-bold text-foreground tabular-nums">
                {formatIndianPrice(context.rentMedianMonthly as number).compactFormatted} / mo
              </dd>
              <p className="text-[10.5px] text-muted-foreground tabular-nums">
                Based on {context.rentSampleCount} rental listings
              </p>
            </div>
          ) : null}
        </dl>
      ) : null}

      <p className="border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
        {!showSaleMedian && !showRentMedian
          ? `More active published listings in ${context.localityName} are needed before locality asking-rate medians are calculated. `
          : ""}
        {context.dataSourceLabel}. Asking figures reflect active published listings on
        property25 — not government registration or closed transaction prices.
      </p>
    </div>
  );
}
