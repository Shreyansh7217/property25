"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  Building2,
  CircleDot,
  Compass,
  List,
  Loader2,
  LockKeyhole,
  Map as MapIcon,
  MapPin,
  Maximize2,
  MessageSquare,
  Minimize2,
  RotateCcw,
  Search,
  Shield,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PriceDisplay } from "@/components/property/price-display";
import { LeafletMapCanvas } from "@/components/maps/leaflet-map-canvas";
import {
  resolveCardClassificationLabel,
  resolveCardSpecifications,
} from "@/lib/property/card-specs";
import { formatIndianPrice } from "@/lib/utils/format";
import {
  isValidLatLng,
  resolvePublicMapLocation,
  type LatLngPoint,
} from "@/lib/maps/geo-validation";
import type { ClusterablePin } from "@/lib/maps/clustering";
import type { PropertySummary } from "@/types";
import { cn } from "@/lib/utils/cn";
import {usePropertyLocations,PropertyMapAccessNotice} from "@/components/maps/use-property-locations";
import { usePublicReadOnly } from "@/components/shared/public-read-only-context";

export interface MapGeoBounds {
  minLat: number;
  minLng: number;
  maxLat: number;
  maxLng: number;
}

export interface SearchMapViewProps {
  items: readonly PropertySummary[];
  activeBounds?: MapGeoBounds;
  activePolygon?: readonly LatLngPoint[];
  activeRadius?: { lat: number; lng: number; radiusKm: number } | null;
  loading?: boolean;
  onApplyBounds: (bounds: MapGeoBounds) => void;
  onClearBounds: () => void;
  onApplyPolygon?: (points: LatLngPoint[]) => void;
  onClearPolygon?: () => void;
  onApplyRadius?: (radius: { lat: number; lng: number; radiusKm: number }) => void;
  onClearRadius?: () => void;
  onOpenMobileFilters?: () => void;
  onReturnToList: () => void;
  onContactAdvertiser?: (property: PropertySummary) => void;
  comparedIds?: readonly string[];
  onToggleCompare?: (property: PropertySummary) => void;
}

interface GeocodedProperty {
  property: PropertySummary;
  lat: number;
  lng: number;
  precisionLabel: string;
}

/**
 * Formats an authoritative compact price pill label matching Property Search:
 * - Sale: `₹4.2 Cr`, `₹85 L`
 * - Rent / PG / Commercial Lease: `₹68K/mo`
 * - Missing / ₹0: `Price on Request`
 */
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

export interface SearchThisAreaButtonProps {
  visible: boolean;
  loading?: boolean;
  onClick: () => void;
}

export function SearchThisAreaButton({
  visible,
  loading = false,
  onClick,
}: SearchThisAreaButtonProps) {
  if (!visible) return null;
  return (
    <Button
      type="button"
      variant="default"
      size="sm"
      disabled={loading}
      onClick={onClick}
      data-testid="search-this-area-btn"
      className="h-9 gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-white shadow-floating hover:bg-primary/95"
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <Search className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>{loading ? "Searching Area…" : "Search This Area"}</span>
    </Button>
  );
}

export interface PropertyMapPreviewProps {
  property: PropertySummary;
  clusterPeers?: readonly PropertySummary[];
  onSelectPeer?: (property: PropertySummary) => void;
  onClose: () => void;
  onContactAdvertiser?: (property: PropertySummary) => void;
}

export function PropertyMapPreview({
  property,
  clusterPeers = [],
  onSelectPeer,
  onClose,
  onContactAdvertiser,
}: PropertyMapPreviewProps) {
  const publicReadOnly = usePublicReadOnly();
  const { purposeLabel, typeLabel } = resolveCardClassificationLabel(property);
  const specs = resolveCardSpecifications(property).slice(0, 3);
  const cover = property.media[0];

  return (
    <div
      role="region"
      data-testid="property-map-preview"
      aria-label={`Selected property preview: ${property.title}`}
      className="w-full max-w-[390px] overflow-hidden rounded-xl border border-border bg-surface shadow-modal"
    >
      {clusterPeers.length > 1 && onSelectPeer ? (
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-border bg-warm/70 px-3 py-1.5">
          <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
            {clusterPeers.length} here:
          </span>
          {clusterPeers.map((peer, idx) => (
            <button
              key={peer.id}
              type="button"
              onClick={() => onSelectPeer(peer)}
              className={cn(
                "shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors",
                peer.id === property.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-surface text-foreground hover:bg-primary-subtle hover:text-primary"
              )}
            >
              #{idx + 1} · {formatMapMarkerPriceLabel(peer)}
            </button>
          ))}
        </div>
      ) : null}

      <div className="flex gap-3 p-3">
        <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-lg bg-section">
          {cover ? (
            <Image
              src={cover.url}
              alt={cover.altText || property.title}
              fill
              sizes="112px"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
              <Building2 className="h-6 w-6 opacity-40" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex items-center rounded bg-secondary-subtle px-1.5 py-0.5 text-[10px] font-semibold text-slate-blue-700">
              {purposeLabel} · {typeLabel}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close property map preview"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <PriceDisplay
            amountInr={property.price}
            transactionType={property.transactionType}
            size="sm"
          />

          <p className="line-clamp-1 font-display text-xs font-bold text-foreground">
            <Link
              href={`/property/${property.slug}`}
              className="hover:text-primary hover:underline"
            >
              {property.title}
            </Link>
          </p>

          <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
            <MapPin className="h-3 w-3 shrink-0 text-slate-blue-700" aria-hidden="true" />
            <span className="truncate">
              {property.location.locality}, {property.location.city}
            </span>
          </p>

          {specs.length > 0 ? (
            <p className="truncate text-[11px] font-medium text-muted-foreground">
              {specs.map((s) => s.value).join(" · ")}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-border/80 bg-warm/55 px-3 py-2">
        {publicReadOnly && property.status === "ACTIVE" ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled
            title="Contact actions are locked during launch"
            className="h-7 gap-1 border-border bg-surface-muted px-2.5 text-[11px] font-semibold text-muted-foreground"
          >
            <LockKeyhole className="h-3 w-3" aria-hidden="true" />
            <span>Locked</span>
          </Button>
        ) : onContactAdvertiser && property.status === "ACTIVE" ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onContactAdvertiser(property)}
            className="h-7 gap-1 border-border bg-surface px-2.5 text-[11px] font-semibold text-foreground hover:border-primary/40 hover:bg-primary-subtle hover:text-primary"
          >
            <MessageSquare className="h-3 w-3" aria-hidden="true" />
            <span>Enquire</span>
          </Button>
        ) : (
          <span className="text-[11px] text-muted-foreground">
            {property.listerName}
          </span>
        )}
        <Link
          href={`/property/${property.slug}`}
          className="inline-flex h-7 items-center gap-1 rounded-md bg-primary px-2.5 text-[11px] font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          <span>View Details</span>
          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

/**
 * property25 — Signature Real Street Map Property Discovery (`SearchMapView`)
 * (BE-05 Phases 07–21, 35–39, 46).
 * - Renders genuine interactive street map tiles via Leaflet + Supercluster.
 * - Plots ONLY genuine published properties at deterministic privacy-safe public coordinates.
 * - Supports Two-Way Card <-> Marker sync, Search This Area, Draw Polygon search,
 *   Straight-line Radius search, and Mobile Fullscreen Map Mode with bottom preview sheet.
 */
export function SearchMapView({
  items: publicItems,
  activeBounds,
  activePolygon,
  activeRadius = null,
  loading = false,
  onApplyBounds,
  onClearBounds,
  onApplyPolygon,
  onClearPolygon,
  onApplyRadius,
  onClearRadius,
  onOpenMobileFilters,
  onReturnToList,
  onContactAdvertiser,
}: SearchMapViewProps) {
  const {items,access}=usePropertyLocations(publicItems);
  const geocodedItems = React.useMemo<GeocodedProperty[]>(() => {
    const out: GeocodedProperty[] = [];
    for (const property of items) {
      if (property.status !== "ACTIVE") continue;
      const lat = property.location.latitude;
      const lng = property.location.longitude;
      if (!isValidLatLng(lat, lng)) continue;
      const safe = resolvePublicMapLocation({
        entityId: property.id,
        latitude: lat,
        longitude: lng,
        precision: "APPROXIMATE_PUBLIC",
      });
      if (!safe) continue;
      out.push({
        property,
        lat: safe.lat,
        lng: safe.lng,
        precisionLabel: safe.precisionLabel,
      });
    }
    return out;
  }, [items]);

  const pins = React.useMemo<ClusterablePin[]>(
    () =>
      geocodedItems.map(({ property, lat, lng }) => {
        const priceLabel = formatMapMarkerPriceLabel(property);
        return {
          id: property.id,
          lat,
          lng,
          priceLabel,
          label: `${property.title} — ${priceLabel} in ${property.location.locality}, ${property.location.city}`,
          kind: "property",
        };
      }),
    [geocodedItems]
  );

  const [selectedPropertyId, setSelectedPropertyId] = React.useState<string | null>(
    () => geocodedItems[0]?.property.id ?? null
  );
  const [hoveredPropertyId, setHoveredPropertyId] = React.useState<string | null>(null);
  const [activeClusterIds, setActiveClusterIds] = React.useState<string[]>([]);
  const [pendingBounds, setPendingBounds] = React.useState<MapGeoBounds | null>(null);
  const [hasMovedViewport, setHasMovedViewport] = React.useState(false);
  const [fullscreenMobile, setFullscreenMobile] = React.useState(false);
  const [radiusMenuOpen, setRadiusMenuOpen] = React.useState(false);

  // Sync selection cleanly when result list updates externally
  React.useEffect(() => {
    setHasMovedViewport(false);
    setPendingBounds(null);
    if (
      selectedPropertyId &&
      !geocodedItems.some((g) => g.property.id === selectedPropertyId)
    ) {
      setSelectedPropertyId(geocodedItems[0]?.property.id ?? null);
      setActiveClusterIds([]);
    }
  }, [geocodedItems, activeBounds, activePolygon, activeRadius, selectedPropertyId]);

  const selectedProperty = React.useMemo(
    () =>
      geocodedItems.find((g) => g.property.id === selectedPropertyId)?.property ??
      null,
    [geocodedItems, selectedPropertyId]
  );

  const clusterPeers = React.useMemo(() => {
    if (activeClusterIds.length <= 1) return [];
    const idSet = new Set(activeClusterIds);
    return geocodedItems
      .filter((g) => idSet.has(g.property.id))
      .map((g) => g.property);
  }, [activeClusterIds, geocodedItems]);

  const hasAnySpatialFilter = Boolean(
    activeBounds || (activePolygon && activePolygon.length >= 3) || activeRadius
  );

  // Honest fallback when zero properties have valid coordinates and no spatial filter is active
  if (geocodedItems.length === 0 && (!hasAnySpatialFilter || access!=="allowed")) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:p-8">
        <div className="mx-auto max-w-lg space-y-3 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-primary/20 bg-primary-subtle text-primary">
            <MapIcon className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-lg font-bold text-foreground">
            {access==="allowed"?"Interactive Map View Is Currently Unavailable":"Property map access"}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {access==="allowed"?"These listings do not have recorded coordinates. Explore every listing in List or Grid view.":"Public browsing remains available. Property locations require a verified account."}
          </p>
          <PropertyMapAccessNotice access={access}/>
          <div className="pt-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={onReturnToList}
            >
              Return to Property Listings
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const distinctCities = Array.from(
    new Set(geocodedItems.map((g) => g.property.location.city))
  );

  const handleApplyQuickRadius = (radiusKm: number) => {
    if (!onApplyRadius) return;
    const anchor =
      geocodedItems.find((g) => g.property.id === selectedPropertyId) ??
      geocodedItems[0];
    if (!anchor && !pendingBounds) return;
    const lat = anchor
      ? anchor.lat
      : ((pendingBounds!.minLat + pendingBounds!.maxLat) / 2);
    const lng = anchor
      ? anchor.lng
      : ((pendingBounds!.minLng + pendingBounds!.maxLng) / 2);
    onApplyRadius({ lat, lng, radiusKm });
    setRadiusMenuOpen(false);
  };

  const handleClearAllSpatial = () => {
    setHasMovedViewport(false);
    setPendingBounds(null);
    if (activeBounds) onClearBounds();
    if (activePolygon && activePolygon.length >= 3) onClearPolygon?.();
    if (activeRadius) onClearRadius?.();
  };

  const mapNode = (
    <LeafletMapCanvas
      pins={pins}
      selectedId={selectedPropertyId}
      hoveredId={hoveredPropertyId}
      initialBounds={activeBounds}
      enableClustering
      scrollWheelZoom={fullscreenMobile}
      enableLocateMe
      enableDrawPolygon={Boolean(onApplyPolygon)}
      activePolygon={activePolygon}
      activeRadius={activeRadius}
      heightClassName={
        fullscreenMobile
          ? "h-[calc(100dvh-116px)] rounded-none border-0"
          : "h-[460px] sm:h-[560px] xl:h-[640px]"
      }
      ariaLabel="Interactive street map of published properties. Drag to pan, use zoom or draw controls, and select price markers to preview properties."
      onSelectPin={(pin) => {
        setSelectedPropertyId(pin.id);
        setActiveClusterIds([]);
      }}
      onSelectCluster={(leafIds) => {
        setActiveClusterIds(leafIds);
        if (leafIds[0]) setSelectedPropertyId(leafIds[0]);
      }}
      onViewportChanged={(bounds, _zoom, userInitiated) => {
        setPendingBounds(bounds);
        if (userInitiated) {
          setHasMovedViewport(true);
        }
      }}
      onApplyPolygon={(points) => {
        setHasMovedViewport(false);
        onApplyPolygon?.(points);
      }}
      onClearPolygon={() => onClearPolygon?.()}
      onResetView={() => {
        if (hasAnySpatialFilter) handleClearAllSpatial();
      }}
      topOverlay={
        <>
          <SearchThisAreaButton
            visible={hasMovedViewport && Boolean(pendingBounds)}
            loading={loading}
            onClick={() => {
              if (!pendingBounds) return;
              setHasMovedViewport(false);
              onApplyBounds(pendingBounds);
            }}
          />
          {hasAnySpatialFilter && !hasMovedViewport ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleClearAllSpatial}
              className="h-8 gap-1 rounded-full border-border bg-surface/95 px-3 text-[11px] font-semibold text-primary shadow-card backdrop-blur-sm hover:bg-section"
            >
              <RotateCcw className="h-3 w-3 text-primary" aria-hidden="true" />
              <span>
                {activePolygon?.length
                  ? "Clear Drawn Area"
                  : activeRadius
                    ? `Clear ${activeRadius.radiusKm} km Radius`
                    : "Clear Map Area"}
              </span>
            </Button>
          ) : null}
        </>
      }
      bottomOverlay={
        selectedProperty ? (
          <PropertyMapPreview
            property={selectedProperty}
            clusterPeers={clusterPeers}
            onSelectPeer={(peer) => setSelectedPropertyId(peer.id)}
            onClose={() => {
              setSelectedPropertyId(null);
              setActiveClusterIds([]);
            }}
            onContactAdvertiser={onContactAdvertiser}
          />
        ) : null
      }
    />
  );

  // Mobile Fullscreen Map Sheet (Phase 35)
  if (fullscreenMobile) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Fullscreen Property Map Explorer"
        data-testid="mobile-fullscreen-map"
        className="fixed inset-0 z-50 flex flex-col bg-surface pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]"
      >
        <div className="flex items-center justify-between gap-2 border-b border-border bg-warm/75 px-3.5 py-2.5 shadow-subtle">
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold text-foreground">
              {geocodedItems.length}{" "}
              {geocodedItems.length === 1 ? "Property" : "Properties"} on Map
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              Approximate locality pins · Privacy protected
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {onOpenMobileFilters ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setFullscreenMobile(false);
                  onOpenMobileFilters();
                }}
                className="h-9 gap-1 px-2.5 text-xs"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Filters</span>
              </Button>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={() => {
                setFullscreenMobile(false);
                onReturnToList();
              }}
              className="h-9 gap-1 px-3 text-xs"
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>List</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label="Exit fullscreen map"
              onClick={() => setFullscreenMobile(false)}
              className="h-9 w-9 p-0"
            >
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="relative flex-1">{mapNode}</div>
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid="search-map-view">
      {/* Map Status, Straight-Line Radius Control & Privacy Notice Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-warm/65 px-3.5 py-2.5 text-xs shadow-subtle sm:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <Compass className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
          <span className="font-semibold text-foreground">
            Showing {geocodedItems.length} geocoded{" "}
            {geocodedItems.length === 1 ? "listing" : "listings"}
            {distinctCities.length > 0
              ? ` across ${distinctCities.slice(0, 3).join(", ")}${distinctCities.length > 3 ? ` +${distinctCities.length - 3}` : ""}`
              : ""}
          </span>
          <Badge
            variant="outline"
            className="gap-1 border-border bg-surface text-[10px] font-medium text-slate-blue-700"
          >
            <Shield className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
            <span>Approximate locality pins · Privacy protected</span>
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Straight-line Radius Filter Picker (Phase 20) */}
          {onApplyRadius ? (
            <div className="relative">
              <Button
                type="button"
                variant={activeRadius ? "primary" : "outline"}
                size="sm"
                onClick={() => setRadiusMenuOpen((prev) => !prev)}
                className={cn(
                  "h-7 gap-1 px-2.5 text-[11px]",
                  !activeRadius &&
                    "border-border bg-surface text-foreground hover:border-primary/40 hover:bg-primary-subtle hover:text-primary"
                )}
                aria-expanded={radiusMenuOpen}
              >
                <CircleDot className="h-3 w-3" aria-hidden="true" />
                <span>
                  {activeRadius ? `${activeRadius.radiusKm} km Radius` : "Radius"}
                </span>
              </Button>
              {radiusMenuOpen ? (
                <div className="absolute right-0 top-8 z-[450] w-56 rounded-xl border border-border bg-surface p-2.5 shadow-modal">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Straight-Line Distance
                  </p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    Geodesic radius around selected pin (not road driving distance).
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    {[2, 5, 10].map((km) => (
                      <button
                        key={km}
                        type="button"
                        onClick={() => handleApplyQuickRadius(km)}
                        className={cn(
                          "rounded-lg border px-2 py-1 text-[11px] font-semibold transition",
                          activeRadius?.radiusKm === km
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-surface-muted text-foreground hover:border-primary/40 hover:text-primary"
                        )}
                      >
                        {km} km
                      </button>
                    ))}
                  </div>
                  {activeRadius && onClearRadius ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClearRadius();
                        setRadiusMenuOpen(false);
                      }}
                      className="mt-2 w-full rounded-md border border-border py-1 text-[11px] font-medium text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                    >
                      Clear Radius
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {hasAnySpatialFilter ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClearAllSpatial}
              className="h-7 gap-1 px-2.5 text-[11px]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Clear Area</span>
            </Button>
          ) : null}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setFullscreenMobile(true)}
            className="h-7 gap-1 px-2.5 text-[11px] xl:hidden"
            aria-label="Open fullscreen map"
          >
            <Maximize2 className="h-3 w-3 text-accent" aria-hidden="true" />
            <span>Fullscreen</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReturnToList}
            className="h-7 gap-1 px-2.5 text-[11px] font-semibold text-primary hover:bg-section"
          >
            <List className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            <span>List View</span>
          </Button>
        </div>
      </div>

      {/* Desktop Split Layout (Left: Synchronized Compact Feed, Right: Real Street Map) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Synchronized Results Rail (Desktop XL+) */}
        <div className="hidden max-h-[640px] space-y-2.5 overflow-y-auto pr-1 xl:col-span-5 xl:block">
          {geocodedItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-surface p-6 text-center text-xs text-muted-foreground">
              <p className="font-semibold text-primary">
                No published listings fall inside this geographic area
              </p>
              <p className="mt-1">
                Zoom out, clear the drawn polygon/bounds, or relax active property filters.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClearAllSpatial}
                className="mt-3 h-7 text-xs"
              >
                Clear Geographic Filter
              </Button>
            </div>
          ) : (
            geocodedItems.map(({ property }) => {
              const isSelected = property.id === selectedPropertyId;
              return (
                <div
                  key={property.id}
                  onMouseEnter={() => setHoveredPropertyId(property.id)}
                  onMouseLeave={() =>
                    setHoveredPropertyId((curr) => (curr === property.id ? null : curr))
                  }
                  onClick={() => {
                    setSelectedPropertyId(property.id);
                    setActiveClusterIds([]);
                  }}
                  className={cn(
                    "cursor-pointer rounded-xl border bg-surface p-3.5 transition-all duration-fast",
                    isSelected
                      ? "border-primary bg-primary-subtle/50 shadow-card ring-1 ring-primary/25"
                      : "border-border shadow-subtle hover:border-slate-blue-300"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <PriceDisplay
                      amountInr={property.price}
                      transactionType={property.transactionType}
                      size="sm"
                    />
                    <Badge variant="outline" className="text-[10px] text-slate-blue-700">
                      {property.location.city}
                    </Badge>
                  </div>
                  <p className="mt-1.5 line-clamp-1 font-display text-sm font-bold text-foreground">
                    {property.title}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3 shrink-0 text-slate-blue-700" aria-hidden="true" />
                    <span className="truncate">
                      {property.location.locality}, {property.location.city}
                    </span>
                  </p>
                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border/60 pt-2">
                    <span className="text-[11px] font-medium text-muted-foreground">
                      {resolveCardSpecifications(property)
                        .slice(0, 2)
                        .map((s) => s.value)
                        .join(" · ") || property.propertyType.replaceAll("_", " ")}
                    </span>
                    <Link
                      href={`/property/${property.slug}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      <span>Details</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Real Interactive Street Map Column */}
        <div className="xl:col-span-7">{mapNode}</div>
      </div>
    </div>
  );
}

export { SearchMapView as MobileMapMode };
