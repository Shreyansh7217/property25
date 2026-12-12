"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Compass, ExternalLink, MapPin, Shield } from "lucide-react";
import {
  formatAskingPriceDisplay,
  type ComparablePropertyDto,
} from "@/lib/compare/comparison-engine";
import {
  isValidLatLng,
  resolvePublicMapLocation,
} from "@/lib/maps/geo-validation";
import type { ClusterablePin } from "@/lib/maps/clustering";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {usePropertyLocations,PropertyMapAccessNotice} from "@/components/maps/use-property-locations";

const LazyLeafletMapCanvas = dynamic(
  () => import("@/components/maps/leaflet-map-canvas").then((m) => m.LeafletMapCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[280px] w-full items-center justify-center rounded-xl border border-border bg-section text-xs text-muted-foreground">
        Loading comparison street map…
      </div>
    ),
  }
);

/**
 * Real Street Map Multi-Property Location Comparison Card (BE-05 Phase 33 / UI-13 Section 31)
 * - Plots only genuine canonical locality coordinates at deterministic privacy-safe precision.
 * - Uses numbered comparison pins (#1–#4) on a real Leaflet basemap with auto-fit bounds.
 * - Never exposes exact private residential addresses or invents commute times/safety scores.
 */
export function CompareLocationMap({
  items: publicItems,
}: {
  items: readonly ComparablePropertyDto[];
}) {
  const {items,access}=usePropertyLocations(publicItems);
  const [focusedId, setFocusedId] = React.useState<string>(items[0]?.id ?? "");

  const geocodedPins = React.useMemo<ClusterablePin[]>(() => {
    const out: ClusterablePin[] = [];
    items.forEach((item, idx) => {
      if (!isValidLatLng(item.location.latitude, item.location.longitude)) return;
      const safe = resolvePublicMapLocation({
        entityId: item.id,
        latitude: item.location.latitude,
        longitude: item.location.longitude,
        precision: "APPROXIMATE_PUBLIC",
      });
      if (!safe) return;
      out.push({
        id: item.id,
        lat: safe.lat,
        lng: safe.lng,
        indexNumber: idx + 1,
        priceLabel: item.location.locality,
        label: `#${idx + 1} ${item.title} — ${item.location.locality}, ${item.location.city}`,
        kind: "compare",
      });
    });
    return out;
  }, [items]);

  const focusedItem =
    items.find((i) => i.id === focusedId) ?? items[0] ?? null;

  return (
    <Card className="border-border bg-surface shadow-subtle">
      <CardHeader className="border-b border-border/70 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-accent" aria-hidden="true" />
            <CardTitle className="font-display text-lg font-bold text-foreground">
              Geographic &amp; Locality Comparison
            </CardTitle>
          </div>
          <Badge variant="outline" className="gap-1 text-[11px] font-medium">
            <Shield className="h-3 w-3 text-accent" aria-hidden="true" />
            <span>Approximate Locality Pins Only</span>
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Exact street and flat locations remain private until shared by the advertiser.
          Commute times, walkability scores, and nearby landmark distances are not estimated.
        </p>
      </CardHeader>

      <CardContent className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-12">
        {access!=="allowed"&&<div className="lg:col-span-12"><PropertyMapAccessNotice access={access}/></div>}
        {/* Real Interactive Street Basemap */}
        <div className="space-y-2 lg:col-span-7">
          {geocodedPins.length > 0 ? (
            <>
              <LazyLeafletMapCanvas
                pins={geocodedPins}
                selectedId={focusedItem?.id ?? null}
                enableClustering={false}
                scrollWheelZoom={false}
                heightClassName="h-[280px] sm:h-[320px]"
                ariaLabel="Interactive street map comparing approximate locations of selected properties"
                onSelectPin={(pin) => setFocusedId(pin.id)}
              />
              <p className="text-[11px] text-muted-foreground">
                Relative WGS84 locality coordinates ({geocodedPins.length} of{" "}
                {items.length} geocoded) plotted on interactive street map.
              </p>
            </>
          ) : (
            <div className="flex h-52 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-section/60 p-6 text-center text-xs text-muted-foreground">
              <MapPin className="h-6 w-6 text-accent/70" aria-hidden="true" />
              <p className="mt-2 font-semibold text-primary">
                Locality coordinates not recorded for selected listings
              </p>
              <p className="mt-1 max-w-sm">
                Compare city, locality, state, and PIN code context in the summary list alongside.
              </p>
            </div>
          )}
        </div>

        {/* Location List Breakdown */}
        <div className="space-y-2.5 lg:col-span-5">
          {items.map((item, idx) => {
            const hasCoords = isValidLatLng(
              item.location.latitude,
              item.location.longitude
            );
            const isSelected = focusedItem?.id === item.id;

            return (
              <div
                key={item.id}
                onClick={() => setFocusedId(item.id)}
                className={`cursor-pointer rounded-xl border p-3 transition ${isSelected
                  ? "border-accent/50 bg-accent/5"
                  : "border-border bg-section/40 hover:border-slate-300"
                  }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <p className="truncate text-xs font-bold text-primary">
                        {item.title}
                      </p>
                    </div>
                    <p className="mt-1 pl-7 text-xs text-slate-700">
                      {[
                        item.location.locality,
                        item.location.city,
                        item.location.state,
                        item.location.pincode ? `PIN ${item.location.pincode}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <p className="mt-0.5 pl-7 text-[11px] font-semibold text-accent">
                      {formatAskingPriceDisplay(item)}
                    </p>
                  </div>

                  {hasCoords ? (
                    <Button
                      asChild
                      size="sm"
                      variant="outline"
                      className="h-7 shrink-0 gap-1 bg-surface px-2 text-[11px]"
                    >
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${encodeURIComponent(
                          String(item.location.latitude)
                        )}&mlon=${encodeURIComponent(
                          String(item.location.longitude)
                        )}#map=14/${encodeURIComponent(
                          String(item.location.latitude)
                        )}/${encodeURIComponent(String(item.location.longitude))}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span>Map</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}

          {focusedItem ? (
            <div className="pt-1">
              <Link
                href={`/properties?city=${encodeURIComponent(focusedItem.location.city)}&localities=${encodeURIComponent(focusedItem.location.locality)}&view=map`}
                className="text-xs font-semibold text-accent hover:underline"
              >
                Explore more listings in {focusedItem.location.locality},{" "}
                {focusedItem.location.city} on Map →
              </Link>
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
