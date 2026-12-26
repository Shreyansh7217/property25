"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Hand, Lock, Maximize2, Minimize2 } from "lucide-react";
import { resolvePublicMapLocation } from "@/lib/maps/geo-validation";
import type { ClusterablePin } from "@/lib/maps/clustering";
import type { LocalityPoiItemDto } from "@/lib/locality/intelligence-engine";
import type { LeafletMapCanvasProps } from "@/components/maps/leaflet-map-canvas";
import type { PropertyDetailDto } from "@/types/property-detail";
import { Skeleton } from "@/components/ui/skeleton";

export function PropertyMapLoadingState() {
  return (
    <div
      role="status"
      aria-label="Loading neighborhood map"
      className="relative flex h-[260px] w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-border bg-warm/35 sm:h-[340px]"
    >
      <Skeleton className="h-full w-full rounded-none opacity-65" />
      <span className="pointer-events-none absolute rounded-lg border border-border bg-surface/95 px-3 py-1.5 text-xs font-medium text-slate-blue-700 shadow-subtle">
        Loading neighborhood street map…
      </span>
    </div>
  );
}

const LeafletMap = dynamic(
  () => import("@/components/maps/leaflet-map-canvas").then((m) => m.LeafletMapCanvas),
  {
    ssr: false,
    loading: () => <PropertyMapLoadingState />,
  }
);

/** Loads the map code and tiles only when the reader gets near the map. */
function LazyLeafletMapCanvas(props: LeafletMapCanvasProps) {
  const holder = React.useRef<HTMLDivElement>(null);
  const [near, setNear] = React.useState(false);
  React.useEffect(() => {
    const element = holder.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "400px" }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <div ref={holder}>{near ? <LeafletMap {...props} /> : <PropertyMapLoadingState />}</div>;
}

/**
 * The locality or city as a whole, for listings whose own position is private or was never
 * given. It is drawn from public place data and says so.
 */
export function AreaMap({
  centre,
  note,
}: {
  centre: NonNullable<PropertyDetailDto["areaCentre"]>;
  note?: string;
}) {
  const place = centre.precision === "LOCALITY" ? "locality" : "city";
  const pins = React.useMemo<ClusterablePin[]>(
    () => [
      {
        id: "area",
        lat: centre.lat,
        lng: centre.lng,
        label: `Centre of ${centre.label}, not a property`,
        priceLabel: centre.label,
        kind: "project",
      },
    ],
    [centre]
  );
  return (
    <figure className="space-y-2" data-testid="property-area-map">
      <div className="overflow-hidden rounded-xl border border-border">
        <LazyLeafletMapCanvas
          pins={pins}
          center={centre}
          initialZoom={centre.precision === "LOCALITY" ? 13 : 11}
          enableClustering={false}
          scrollWheelZoom={false}
          heightClassName="h-[240px] sm:h-[320px]"
          ariaLabel={`Map of ${centre.label}. It does not show where any property is.`}
        />
      </div>
      <figcaption className="text-xs text-muted-foreground">
        {note ?? `Centre of the ${place}, not the property's position.`}
      </figcaption>
    </figure>
  );
}

export interface PropertyDetailMapProps {
  propertyId: string;
  title: string;
  locality: string;
  city: string;
  latitude: number;
  longitude: number;
  priceLabel: string;
  exactLocation?: boolean;
  /** Verified nearby facilities with valid coordinates to plot alongside the property marker. */
  nearbyPois?: readonly LocalityPoiItemDto[];
  /** Currently highlighted nearby facility ID (bidirectional sync with NearbyFacilitiesSection). */
  selectedPoiId?: string | null;
  onSelectPoi?: (poiId: string) => void;
}

/**
 * Privacy-Protected Interactive Street Map for Property Detail Pages.
 * - Preserves ~450m approximate zone privacy when `exactLocation` is false.
 * - Supports synchronized nearby facility pins with valid coordinates only.
 * - Protects mobile page scrolling with an explicit "Interact with Map" toggle on small viewports
 *   while keeping desktop scroll-wheel locked unless expanded.
 */
export function PropertyDetailMap({
  propertyId,
  title,
  locality,
  city,
  latitude,
  longitude,
  priceLabel,
  exactLocation = false,
  nearbyPois = [],
  selectedPoiId = null,
  onSelectPoi,
}: PropertyDetailMapProps) {
  const [expanded, setExpanded] = React.useState(false);
  const [mobileInteractive, setMobileInteractive] = React.useState(false);

  const safeCoord = React.useMemo(
    () =>
      resolvePublicMapLocation({
        entityId: propertyId,
        latitude,
        longitude,
        precision: exactLocation ? "EXACT_PUBLIC" : "APPROXIMATE_PUBLIC",
      }),
    [propertyId, latitude, longitude, exactLocation]
  );

  const pins = React.useMemo<ClusterablePin[]>(() => {
    if (!safeCoord) return [];
    const propertyPin: ClusterablePin = {
      id: propertyId,
      lat: safeCoord.lat,
      lng: safeCoord.lng,
      label: `${title} — ${exactLocation ? "recorded location" : "approximate area"} in ${locality}, ${city}`,
      priceLabel,
      kind: "property",
    };

    const poiPins: ClusterablePin[] = nearbyPois
      .filter(
        (poi) =>
          typeof poi.latitude === "number" &&
          typeof poi.longitude === "number" &&
          Number.isFinite(poi.latitude) &&
          Number.isFinite(poi.longitude)
      )
      .map((poi) => ({
        id: poi.id,
        lat: poi.latitude as number,
        lng: poi.longitude as number,
        label: `${poi.name} (${poi.subCategory})`,
        priceLabel: poi.distanceKm != null ? `${poi.distanceKm.toFixed(1)} km` : poi.subCategory,
        kind: "poi" as const,
      }));

    return [propertyPin, ...poiPins];
  }, [safeCoord, propertyId, title, exactLocation, locality, city, priceLabel, nearbyPois]);

  if (!safeCoord) return null;

  const activeSelectedId = selectedPoiId || propertyId;

  return (
    <div className="space-y-2.5" data-testid="property-location-map">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-blue-700">
          {exactLocation
            ? "Recorded property coordinates · Interactive street map"
            : `${safeCoord.precisionLabel} · Shaded ~450 m neighborhood zone`}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileInteractive((prev) => !prev)}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-foreground transition-colors hover:bg-warm/60 sm:hidden"
          >
            {mobileInteractive ? (
              <>
                <Lock className="h-3 w-3 text-primary" aria-hidden="true" />
                <span>Lock Map</span>
              </>
            ) : (
              <>
                <Hand className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
                <span>Move Map</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-warm/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {expanded ? (
              <>
                <Minimize2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Compact Map</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Larger Map</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-border">
        <LazyLeafletMapCanvas
          pins={pins}
          selectedId={activeSelectedId}
          center={{ lat: safeCoord.lat, lng: safeCoord.lng }}
          initialZoom={exactLocation ? 15 : 14}
          enableClustering={false}
          scrollWheelZoom={expanded}
          onSelectPin={(pin) => {
            if (pin.id !== propertyId) {
              onSelectPoi?.(pin.id);
            }
          }}
          privacyZoneCircle={
            exactLocation
              ? undefined
              : {
                  lat: safeCoord.lat,
                  lng: safeCoord.lng,
                  radiusMeters: 450,
                }
          }
          heightClassName={expanded ? "h-[440px]" : "h-[260px] sm:h-[350px]"}
          ariaLabel={`${exactLocation ? "Property location" : "Approximate neighborhood street"} map for ${title} in ${locality}, ${city}`}
        />

        {/* Mobile scroll-protection shield preventing accidental map drag while reading page */}
        {!mobileInteractive ? (
          <div className="absolute inset-0 z-[400] flex items-end justify-center bg-transparent p-3 sm:hidden">
            <button
              type="button"
              onClick={() => setMobileInteractive(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-border bg-surface/95 px-3.5 py-1.5 text-xs font-semibold text-foreground shadow-card"
            >
              <Hand className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Tap to explore map</span>
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
