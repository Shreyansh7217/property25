"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { LayoutGrid, List, Map as MapIcon } from "lucide-react";
import { PropertyCard } from "@/components/property/property-card";
import { CardContactAdvertiserModal } from "@/components/search/card-contact-modal";
import {
  CompareTray,
  MAX_COMPARE_PROPERTIES,
} from "@/components/search/property-compare";
import type { MapGeoBounds } from "@/components/search/search-map-view";
import { serializePolygonParam, type LatLngPoint } from "@/lib/maps/geo-validation";
import type { PropertySummary } from "@/types";
import { cn } from "@/lib/utils/cn";

const LazySearchMapView = dynamic(
  () => import("@/components/search/search-map-view").then((m) => m.SearchMapView),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[520px] items-center justify-center rounded-2xl border border-border bg-surface text-xs text-muted-foreground shadow-subtle">
        Loading interactive property map…
      </div>
    ),
  }
);

export interface SearchResultsInteractiveListProps {
  items: readonly PropertySummary[];
  defaultView?: "list" | "grid" | "map";
}

const VIEW_KEY = "bhumisetu_results_view";

/**
 * Interactive property list/grid/map container for `/search` intent pages with
 * persisted List/Grid/Map switcher, anonymous Compare Tray, real Street Map exploration,
 * and genuine Contact Advertiser modal (BE-05 Phase 07 & 45).
 */
export function SearchResultsInteractiveList({
  items,
  defaultView = "list",
}: SearchResultsInteractiveListProps) {
  const router = useRouter();
  const [viewMode, setViewMode] = React.useState<"list" | "grid" | "map">(defaultView);
  const [contactProperty, setContactProperty] =
    React.useState<PropertySummary | null>(null);
  const [comparedProperties, setComparedProperties] = React.useState<
    PropertySummary[]
  >([]);

  React.useEffect(() => {
    try {
      const stored = window.localStorage.getItem(VIEW_KEY);
      if (stored === "grid" || stored === "list") {
        setViewMode(stored);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleSetView = (mode: "list" | "grid" | "map") => {
    setViewMode(mode);
    if (mode !== "map") {
      try {
        window.localStorage.setItem(VIEW_KEY, mode);
      } catch {
        // Ignore storage write errors
      }
    }
  };

  const comparedIds = React.useMemo(
    () => comparedProperties.map((p) => p.id),
    [comparedProperties]
  );

  const handleToggleCompare = React.useCallback((property: PropertySummary) => {
    setComparedProperties((prev) => {
      if (prev.some((p) => p.id === property.id)) {
        return prev.filter((p) => p.id !== property.id);
      }
      if (prev.length >= MAX_COMPARE_PROPERTIES) return prev;
      return [...prev, property];
    });
  }, []);

  const handleApplyBounds = (bounds: MapGeoBounds) => {
    const bParam = [
      bounds.minLat.toFixed(5),
      bounds.minLng.toFixed(5),
      bounds.maxLat.toFixed(5),
      bounds.maxLng.toFixed(5),
    ].join(",");
    router.push(`/properties?bounds=${encodeURIComponent(bParam)}&view=map`);
  };

  const handleApplyPolygon = (points: LatLngPoint[]) => {
    router.push(
      `/properties?polygon=${encodeURIComponent(serializePolygonParam(points))}&view=map`
    );
  };

  const handleApplyRadius = (r: { lat: number; lng: number; radiusKm: number }) => {
    router.push(
      `/properties?lat=${r.lat.toFixed(5)}&lng=${r.lng.toFixed(5)}&radiusKm=${r.radiusKm}&view=map`
    );
  };

  return (
    <div className={cn("space-y-4", comparedProperties.length > 0 && "pb-20")}>
      <div className="flex items-center justify-end">
        <div
          role="group"
          aria-label="Results view mode"
          className="inline-flex rounded-lg border border-border bg-surface p-0.5 shadow-subtle"
        >
          <button
            type="button"
            aria-pressed={viewMode === "list"}
            aria-label="List view"
            onClick={() => handleSetView("list")}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              viewMode === "list"
                ? "bg-primary text-primary-foreground shadow-subtle"
                : "text-muted-foreground hover:text-primary"
            )}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            <span>List</span>
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "grid"}
            aria-label="Grid view"
            onClick={() => handleSetView("grid")}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              viewMode === "grid"
                ? "bg-primary text-primary-foreground shadow-subtle"
                : "text-muted-foreground hover:text-primary"
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Grid</span>
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "map"}
            aria-label="Map view"
            onClick={() => handleSetView("map")}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              viewMode === "map"
                ? "bg-primary text-primary-foreground shadow-subtle"
                : "text-muted-foreground hover:text-primary"
            )}
          >
            <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Map</span>
          </button>
        </div>
      </div>

      {viewMode === "map" ? (
        <LazySearchMapView
          items={items}
          onApplyBounds={handleApplyBounds}
          onClearBounds={() => router.push("/properties?view=map")}
          onApplyPolygon={handleApplyPolygon}
          onClearPolygon={() => router.push("/properties?view=map")}
          onApplyRadius={handleApplyRadius}
          onClearRadius={() => router.push("/properties?view=map")}
          onReturnToList={() => handleSetView("list")}
          onContactAdvertiser={(target) => setContactProperty(target)}
          comparedIds={comparedIds}
          onToggleCompare={handleToggleCompare}
        />
      ) : (
        <div
          data-view-mode={viewMode}
          className={cn(
            "gap-5",
            viewMode === "list"
              ? "flex flex-col"
              : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
          )}
        >
          {items.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              variant={viewMode}
              isCompared={comparedIds.includes(property.id)}
              compareDisabled={comparedIds.length >= MAX_COMPARE_PROPERTIES}
              onToggleCompare={handleToggleCompare}
              onContactAdvertiser={
                property.status === "ACTIVE"
                  ? (target) => setContactProperty(target)
                  : undefined
              }
            />
          ))}
        </div>
      )}

      <CompareTray
        items={comparedProperties}
        onRemove={(id) =>
          setComparedProperties((prev) => prev.filter((p) => p.id !== id))
        }
        onClear={() => setComparedProperties([])}
      />

      <CardContactAdvertiserModal
        property={contactProperty}
        open={Boolean(contactProperty)}
        onClose={() => setContactProperty(null)}
      />
    </div>
  );
}
