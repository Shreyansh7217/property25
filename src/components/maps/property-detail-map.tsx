"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Maximize2, Minimize2 } from "lucide-react";
import { resolvePublicMapLocation } from "@/lib/maps/geo-validation";
import type { ClusterablePin } from "@/lib/maps/clustering";

const LazyLeafletMapCanvas = dynamic(
  () => import("@/components/maps/leaflet-map-canvas").then((m) => m.LeafletMapCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[260px] w-full items-center justify-center rounded-xl border border-border bg-section text-xs text-muted-foreground">
        Loading neighborhood street map…
      </div>
    ),
  }
);

export interface PropertyDetailMapProps {
  propertyId: string;
  title: string;
  locality: string;
  city: string;
  latitude: number;
  longitude: number;
  priceLabel: string;
  exactLocation?: boolean;
}

/**
 * Privacy-Protected Interactive Street Map for Property Detail Pages (BE-05 Phase 34).
 * - Displays an approximate ~450m neighborhood zone around deterministic privacy-safe
 *   coordinates so exact private residential tower/house positions are never disclosed.
 * - Includes an explicit View Larger Map toggle and keeps scroll-wheel locked inline.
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
}: PropertyDetailMapProps) {
  const [expanded, setExpanded] = React.useState(false);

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

  if (!safeCoord) return null;

  const pins: ClusterablePin[] = [
    {
      id: propertyId,
      lat: safeCoord.lat,
      lng: safeCoord.lng,
      label: `${title} — ${exactLocation ? "recorded location" : "approximate area"} in ${locality}, ${city}`,
      priceLabel,
      kind: "property",
    },
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-muted-foreground">
          {exactLocation ? "Recorded property location · Verified account access" : `${safeCoord.precisionLabel} · Shaded ~450 m zone`}
        </span>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-primary transition hover:bg-section"
        >
          {expanded ? (
            <>
              <Minimize2 className="h-3 w-3 text-accent" aria-hidden="true" />
              <span>Compact Map</span>
            </>
          ) : (
            <>
              <Maximize2 className="h-3 w-3 text-accent" aria-hidden="true" />
              <span>View Larger Map</span>
            </>
          )}
        </button>
      </div>

      <LazyLeafletMapCanvas
        pins={pins}
        selectedId={propertyId}
        center={{ lat: safeCoord.lat, lng: safeCoord.lng }}
        initialZoom={exactLocation ? 16 : 14}
        enableClustering={false}
        scrollWheelZoom={expanded}
        privacyZoneCircle={exactLocation ? undefined : {
          lat: safeCoord.lat,
          lng: safeCoord.lng,
          radiusMeters: 450,
        }}
        heightClassName={expanded ? "h-[420px]" : "h-[260px] sm:h-[290px]"}
        ariaLabel={`${exactLocation ? "Property location" : "Approximate neighborhood street"} map for ${title} in ${locality}, ${city}`}
      />
    </div>
  );
}
