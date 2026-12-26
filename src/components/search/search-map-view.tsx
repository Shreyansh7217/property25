"use client";

import * as React from "react";
import {
  ArrowLeft,
  ChevronRight,
  CircleDot,
  List,
  Loader2,
  MapPin,
  RotateCcw,
  Search,
} from "lucide-react";
import { LeafletMapCanvas } from "@/components/maps/leaflet-map-canvas";
import { MapListingCard } from "@/components/search/map-listing-card";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { ClusterablePin } from "@/lib/maps/clustering";
import type { LatLngPoint } from "@/lib/maps/geo-validation";
import { formatIndianPrice } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import type { SearchMapGroup, SearchMapResult } from "@/modules/search/map-service";
import type { PropertySummary } from "@/types";
import {
  serializeAdvancedSearchUrl,
  type AdvancedPropertySearchFilters,
} from "@/validations/search-config";

export interface MapGeoBounds {
  minLat: number;
  minLng: number;
  maxLat: number;
  maxLng: number;
}

export function formatMapMarkerPriceLabel(property: PropertySummary): string {
  if (!Number.isFinite(property.price) || property.price <= 0) {
    return "Price on Request";
  }
  const compact = formatIndianPrice(property.price).compactFormatted;
  const purpose = property.listingPurposeCode?.toUpperCase();
  const isRental =
    purpose === "RENT" ||
    purpose === "LEASE" ||
    property.transactionType === "RENT" ||
    property.transactionType === "PG";
  return isRental ? `${compact}/mo` : compact;
}

const listings = (count: number) => `${count} ${count === 1 ? "listing" : "listings"}`;

const priceFrom = (group: SearchMapGroup) =>
  group.fromPrice === null
    ? null
    : `${formatIndianPrice(group.fromPrice).compactFormatted}${group.monthly ? "/mo" : ""}`;

/** Marker text: a price alone would suggest one listing at one spot, so shared areas also show the count. */
export function mapGroupLabel(group: SearchMapGroup): string {
  const price = priceFrom(group);
  if (group.count === 1) return price ?? "1 listing";
  return price ? `${group.count} from ${price}` : listings(group.count);
}

export interface SearchMapViewProps {
  filters: AdvancedPropertySearchFilters;
  onApplyBounds: (bounds: MapGeoBounds) => void;
  onApplyPolygon: (points: LatLngPoint[]) => void;
  onApplyRadius: (radius: { lat: number; lng: number; radiusKm: number }) => void;
  onClearArea: () => void;
  onReturnToList: () => void;
  onContactAdvertiser?: (property: PropertySummary) => void;
}

interface GroupListings {
  key: string;
  items: PropertySummary[];
  total: number;
  page: number;
  status: "loading" | "ready" | "error";
}

const RADIUS_OPTIONS = [2, 5, 10];

/**
 * Search results on a map. Markers sit on public locality or city centres, one per place, so
 * the map never shows or implies where an individual property is. The list beside the map
 * offers the same places and listings without needing the map at all.
 */
export function SearchMapView({
  filters,
  onApplyBounds,
  onApplyPolygon,
  onApplyRadius,
  onClearArea,
  onReturnToList,
  onContactAdvertiser,
}: SearchMapViewProps) {
  const query = React.useMemo(
    () => serializeAdvancedSearchUrl({ ...filters, page: 1, pageSize: 12, view: undefined }, ""),
    [filters]
  );
  const apiUrl = React.useCallback(
    (extra: Record<string, string> = {}) => {
      const params = new URLSearchParams(query.slice(1));
      for (const [key, value] of Object.entries(extra)) params.set(key, value);
      return `/api/search/map?${params}`;
    },
    [query]
  );

  const [result, setResult] = React.useState<SearchMapResult | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [attempt, setAttempt] = React.useState(0);
  const [selected, setSelected] = React.useState<GroupListings | null>(null);
  const [hoveredKey, setHoveredKey] = React.useState<string | null>(null);
  const [movedTo, setMovedTo] = React.useState<MapGeoBounds | null>(null);
  const [isWide, setIsWide] = React.useState(true);

  React.useEffect(() => {
    const media = window.matchMedia?.("(min-width: 1024px)");
    if (!media) return;
    const update = () => setIsWide(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  React.useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setFailed(false);
    setMovedTo(null);
    setSelected(null);
    fetch(apiUrl(), { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Map request failed");
        setResult((await response.json()) as SearchMapResult);
        setLoading(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setFailed(true);
        setLoading(false);
      });
    return () => controller.abort();
  }, [apiUrl, attempt]);

  const listRequest = React.useRef(0);
  const openGroup = React.useCallback(
    async (key: string, page = 1) => {
      const request = ++listRequest.current;
      setSelected((current) =>
        page > 1 && current?.key === key
          ? { ...current, status: "loading" }
          : { key, items: [], total: 0, page: 1, status: "loading" }
      );
      try {
        const response = await fetch(apiUrl({ group: key, groupPage: String(page) }), { cache: "no-store" });
        if (!response.ok) throw new Error("Listing request failed");
        const data = (await response.json()) as { items: PropertySummary[]; totalCount: number };
        if (request !== listRequest.current) return;
        setSelected((current) => ({
          key,
          items: page > 1 && current ? [...current.items, ...data.items] : data.items,
          total: data.totalCount,
          page,
          status: "ready",
        }));
      } catch {
        if (request !== listRequest.current) return;
        setSelected((current) => (current ? { ...current, status: "error" } : current));
      }
    },
    [apiUrl]
  );
  const closeGroup = () => {
    listRequest.current += 1;
    setSelected(null);
  };

  const groups = React.useMemo(() => result?.groups ?? [], [result]);
  const pins = React.useMemo<ClusterablePin[]>(
    () =>
      groups.map((group) => ({
        id: group.key,
        lat: group.lat,
        lng: group.lng,
        weight: group.count,
        priceLabel: mapGroupLabel(group),
        label: `${group.label}: ${mapGroupLabel(group)}. Show listings.`,
        kind: "property",
      })),
    [groups]
  );

  const selectedGroup = groups.find((group) => group.key === selected?.key) ?? null;
  const hasArea = Boolean(filters.bounds || filters.polygon?.length || filters.radiusKm);

  if (failed) {
    return (
      <div className="space-y-3">
        <ErrorState
          title="The map could not be loaded"
          description="Your search is unchanged. Try again, or use the list instead."
          onRetry={() => setAttempt((value) => value + 1)}
          retryLabel="Try again"
        />
        <div className="flex justify-center">
          <Button type="button" variant="outline" size="sm" onClick={onReturnToList}>
            Show the list
          </Button>
        </div>
      </div>
    );
  }

  const listingPanel = selected ? (
    <div className="space-y-3">
      {selected.items.map((property) => (
        <MapListingCard
          key={property.id}
          property={property}
          onContactAdvertiser={onContactAdvertiser}
        />
      ))}
      {selected.status === "loading" ? (
        <p role="status" className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading listings
        </p>
      ) : selected.status === "error" ? (
        <div role="alert" className="space-y-2 py-4 text-sm text-foreground">
          <p>These listings could not be loaded.</p>
          <Button type="button" variant="outline" size="sm" onClick={() => void openGroup(selected.key)}>
            Try again
          </Button>
        </div>
      ) : selected.items.length < selected.total ? (
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => void openGroup(selected.key, selected.page + 1)}
        >
          Show more ({selected.total - selected.items.length} left)
        </Button>
      ) : null}
    </div>
  ) : null;

  const selectedNote = selectedGroup
    ? `${listings(selectedGroup.count)}. The marker shows the ${
        selectedGroup.precision === "LOCALITY" ? "locality" : "city"
      }, not an address.`
    : "";

  return (
    <section aria-label="Results on a map" data-testid="search-map-view" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p role="status" className="text-foreground">
          {loading ? (
            "Loading the map"
          ) : (
            <>
              <strong className="font-semibold tabular-nums">{listings(result?.totalCount ?? 0)}</strong>{" "}
              in {groups.length} {groups.length === 1 ? "area" : "areas"}
              <span className="text-muted-foreground"> · Markers show areas, not addresses</span>
            </>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {selectedGroup ? (
            <div role="group" aria-label={`Distance from ${selectedGroup.label}`} className="flex items-center gap-1">
              <CircleDot className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              {RADIUS_OPTIONS.map((km) => (
                <button
                  key={km}
                  type="button"
                  onClick={() => onApplyRadius({ lat: selectedGroup.lat, lng: selectedGroup.lng, radiusKm: km })}
                  className="h-8 rounded-md border border-border bg-surface px-2 text-xs font-semibold text-foreground hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Within {km} km
                </button>
              ))}
            </div>
          ) : null}
          {hasArea ? (
            <Button type="button" variant="outline" size="sm" onClick={onClearArea}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear area
            </Button>
          ) : null}
          <Button type="button" variant="ghost" size="sm" className="max-lg:hidden" onClick={onReturnToList}>
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            List view
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)]">
        <LeafletMapCanvas
          pins={pins}
          selectedId={selected?.key ?? null}
          hoveredId={hoveredKey}
          initialBounds={filters.bounds}
          initialZoom={5}
          enableClustering
          scrollWheelZoom={false}
          enableLocateMe
          enableDrawPolygon
          activePolygon={filters.polygon}
          activeRadius={
            filters.lat !== undefined && filters.lng !== undefined && filters.radiusKm !== undefined
              ? { lat: filters.lat, lng: filters.lng, radiusKm: filters.radiusKm }
              : null
          }
          heightClassName="h-[62dvh] min-h-[340px] lg:h-[640px]"
          ariaLabel="Map of areas with matching properties. The same areas are listed next to the map."
          onSelectPin={(pin) => void openGroup(pin.id)}
          onViewportChanged={(bounds, _zoom, userInitiated) => {
            if (userInitiated) setMovedTo(bounds);
          }}
          onApplyPolygon={onApplyPolygon}
          onClearPolygon={onClearArea}
          topOverlay={
            movedTo ? (
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={loading}
                onClick={() => {
                  onApplyBounds(movedTo);
                  setMovedTo(null);
                }}
                className="rounded-full shadow-floating"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                Search this area
              </Button>
            ) : null
          }
          bottomOverlay={
            loading ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground shadow-card">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Finding listings
              </span>
            ) : null
          }
        />

        <div className="space-y-3 lg:max-h-[640px] lg:overflow-y-auto lg:pr-1">
          {isWide && selected && selectedGroup ? (
            <>
              <button
                type="button"
                onClick={closeGroup}
                className="inline-flex min-h-8 items-center gap-1.5 text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All areas
              </button>
              <div>
                <h2 className="font-display text-base font-bold text-foreground">{selectedGroup.label}</h2>
                <p className="text-xs text-muted-foreground">{selectedNote}</p>
              </div>
              {listingPanel}
            </>
          ) : (
            <>
              <h2 className="font-display text-base font-bold text-foreground">Areas</h2>
              {!loading && groups.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {hasArea
                    ? "No listings in this area. Clear the area or zoom out and search again."
                    : "None of the matching listings are in an area we can place on the map yet. The list shows them all."}
                </p>
              ) : null}
              <ul className="divide-y divide-border rounded-xl border border-border bg-surface empty:hidden">
                {groups.map((group) => (
                  <li key={group.key}>
                    <button
                      type="button"
                      onClick={() => void openGroup(group.key)}
                      onMouseEnter={() => setHoveredKey(group.key)}
                      onMouseLeave={() => setHoveredKey(null)}
                      onFocus={() => setHoveredKey(group.key)}
                      onBlur={() => setHoveredKey(null)}
                      className={cn(
                        "flex min-h-12 w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-surface-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                        selected?.key === group.key && "bg-primary-subtle"
                      )}
                    >
                      <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-foreground">{group.label}</span>
                        <span className="block text-xs text-muted-foreground">
                          {listings(group.count)}
                          {priceFrom(group) ? `, from ${priceFrom(group)}` : ""}
                        </span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
              {result && result.unmappedCount > 0 ? (
                <p className="text-xs text-muted-foreground">
                  {listings(result.unmappedCount)} not on the map, because we have no position for that place.{" "}
                  <button type="button" onClick={onReturnToList} className="font-semibold text-primary underline">
                    See them in the list
                  </button>
                </p>
              ) : null}
            </>
          )}
        </div>
      </div>

      {/* On phones and tablets a tapped marker opens its listings over the map. */}
      <Sheet open={!isWide && Boolean(selectedGroup)} onOpenChange={(open) => !open && closeGroup()}>
        <SheetContent side="bottom" className="flex max-h-[72dvh] flex-col rounded-t-2xl bg-surface p-0">
          <SheetHeader className="border-b border-border px-4 py-3 pr-12 text-left">
            <SheetTitle className="font-display text-base font-bold">{selectedGroup?.label}</SheetTitle>
            <SheetDescription className="text-xs">{selectedNote}</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[max(1rem,var(--safe-bottom))] pt-3">
            {isWide ? null : listingPanel}
          </div>
        </SheetContent>
      </Sheet>
    </section>
  );
}
