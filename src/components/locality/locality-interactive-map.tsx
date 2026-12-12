"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowUpRight,
  Building2,
  Compass,
  ExternalLink,
  GraduationCap,
  HeartPulse,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  Shield,
  ShoppingBag,
  TrainFront,
} from "lucide-react";
import { formatIndianPrice } from "@/lib/utils/format";
import type { LocalityPoiItemDto } from "@/lib/locality/intelligence-engine";
import {
  isValidLatLng,
  resolvePublicMapLocation,
} from "@/lib/maps/geo-validation";
import type { ClusterablePin } from "@/lib/maps/clustering";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import type { ProjectSummary, PropertySummary } from "@/types";

const LazyLeafletMapCanvas = dynamic(
  () => import("@/components/maps/leaflet-map-canvas").then((m) => m.LeafletMapCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[320px] w-full items-center justify-center rounded-xl border border-border bg-section text-xs text-muted-foreground">
        Loading neighborhood street map…
      </div>
    ),
  }
);

interface LocalityInteractiveMapProps {
  localityName: string;
  cityName: string;
  stateName: string;
  pincode?: string | null;
  latitude: number | null;
  longitude: number | null;
  coordinateSource: "LOCALITY_RECORD" | "ACTIVE_LISTINGS_CENTROID" | "UNAVAILABLE";
  verifiedBoundaryGeoJson?: GeoJSON.GeoJsonObject | null;
  properties: readonly PropertySummary[];
  projects: readonly ProjectSummary[];
  pois: readonly LocalityPoiItemDto[];
  poiProviderConfigured: boolean;
  searchHref: string;
}

type MapLayerKey = "properties" | "projects" | "transit" | "schools" | "hospitals" | "shopping";

/**
 * Real Street Map Locality Intelligence Explorer (BE-05 Phase 23 / UI-14 Phases 10–12)
 * - Renders real street tiles centered on verified locality coordinates.
 * - Plots genuine published property & project pins at privacy-safe public precision.
 * - Renders official boundary GeoJSON ONLY when genuinely provided (never fabricates polygons).
 * - Toggles verified Transit / Schools / Hospitals / Shopping POI layers when provider-backed,
 *   and displays an honest unavailability notice when no licensed POI provider is active.
 */
export function LocalityInteractiveMap({
  localityName,
  cityName,
  stateName,
  pincode,
  latitude,
  longitude,
  coordinateSource,
  verifiedBoundaryGeoJson = null,
  properties,
  projects,
  pois,
  poiProviderConfigured,
  searchHref,
}: LocalityInteractiveMapProps) {
  const [expanded, setExpanded] = React.useState(false);
  const [activeLayers, setActiveLayers] = React.useState<Record<MapLayerKey, boolean>>({
    properties: true,
    projects: true,
    transit: pois.some((p) => p.category === "TRANSIT"),
    schools: false,
    hospitals: false,
    shopping: false,
  });
  const [selectedPropertyId, setSelectedPropertyId] = React.useState<string | null>(
    properties[0]?.id ?? null
  );
  const [layerNotice, setLayerNotice] = React.useState<string | null>(null);

  const geocodedProperties = React.useMemo(
    () =>
      properties.filter((p) =>
        isValidLatLng(p.location.latitude, p.location.longitude)
      ),
    [properties]
  );

  const hasCenter = isValidLatLng(latitude, longitude);

  const toggleLayer = (key: MapLayerKey, label: string) => {
    const isPoiLayer =
      key === "transit" || key === "schools" || key === "hospitals" || key === "shopping";
    if (isPoiLayer && !poiProviderConfigured && pois.length === 0) {
      setLayerNotice(
        `${label} map markers require a licensed places/transit provider and are not simulated.`
      );
      return;
    }
    setLayerNotice(null);
    setActiveLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const mapPins = React.useMemo<ClusterablePin[]>(() => {
    const pins: ClusterablePin[] = [];

    if (activeLayers.properties) {
      for (const prop of geocodedProperties) {
        const safe = resolvePublicMapLocation({
          entityId: prop.id,
          latitude: prop.location.latitude,
          longitude: prop.location.longitude,
          precision: "APPROXIMATE_PUBLIC",
        });
        if (!safe) continue;
        const priceText =
          prop.price > 0
            ? formatIndianPrice(prop.price).compactFormatted
            : "Price on Request";
        pins.push({
          id: prop.id,
          lat: safe.lat,
          lng: safe.lng,
          priceLabel: priceText,
          label: `${prop.title} — ${priceText}`,
          kind: "property",
        });
      }
    }

    if (activeLayers.projects && hasCenter) {
      for (const proj of projects) {
        const pLat = proj.location?.latitude ?? latitude;
        const pLng = proj.location?.longitude ?? longitude;
        const safe = resolvePublicMapLocation({
          entityId: `proj-${proj.id}`,
          latitude: pLat,
          longitude: pLng,
          precision: "EXACT_PUBLIC",
        });
        if (!safe) continue;
        pins.push({
          id: `proj-${proj.id}`,
          lat: safe.lat,
          lng: safe.lng,
          priceLabel: proj.name,
          label: `Project: ${proj.name} in ${localityName}`,
          kind: "project",
        });
      }
    }

    const activePoiCategories = new Set<LocalityPoiItemDto["category"]>();
    if (activeLayers.transit) activePoiCategories.add("TRANSIT");
    if (activeLayers.schools) activePoiCategories.add("SCHOOL");
    if (activeLayers.hospitals) activePoiCategories.add("HOSPITAL");
    if (activeLayers.shopping) activePoiCategories.add("SHOPPING_PARK");

    if (activePoiCategories.size > 0) {
      for (const poi of pois) {
        if (!activePoiCategories.has(poi.category)) continue;
        if (!isValidLatLng(poi.latitude, poi.longitude)) continue;
        pins.push({
          id: `poi-${poi.id}`,
          lat: poi.latitude as number,
          lng: poi.longitude as number,
          priceLabel: poi.name,
          label: `${poi.name} (${poi.subCategory})`,
          kind: "poi",
          categoryTag: poi.category,
        });
      }
    }

    return pins;
  }, [activeLayers, geocodedProperties, projects, pois, hasCenter, latitude, longitude, localityName]);

  const selectedProp =
    geocodedProperties.find((p) => p.id === selectedPropertyId) ??
    geocodedProperties[0] ??
    null;

  const layerConfigs: Array<{
    key: MapLayerKey;
    label: string;
    count: number;
    icon: React.ReactNode;
    providerGated?: boolean;
  }> = [
    {
      key: "properties",
      label: "Properties",
      count: geocodedProperties.length,
      icon: <Building2 className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      key: "projects",
      label: "Projects",
      count: projects.length,
      icon: <Layers className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      key: "transit",
      label: "Transit",
      count: pois.filter((p) => p.category === "TRANSIT").length,
      icon: <TrainFront className="h-3.5 w-3.5" aria-hidden="true" />,
      providerGated: !poiProviderConfigured && pois.length === 0,
    },
    {
      key: "schools",
      label: "Schools",
      count: pois.filter((p) => p.category === "SCHOOL").length,
      icon: <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />,
      providerGated: !poiProviderConfigured && pois.length === 0,
    },
    {
      key: "hospitals",
      label: "Hospitals",
      count: pois.filter((p) => p.category === "HOSPITAL").length,
      icon: <HeartPulse className="h-3.5 w-3.5" aria-hidden="true" />,
      providerGated: !poiProviderConfigured && pois.length === 0,
    },
    {
      key: "shopping",
      label: "Parks & Shops",
      count: pois.filter((p) => p.category === "SHOPPING_PARK").length,
      icon: <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />,
      providerGated: !poiProviderConfigured && pois.length === 0,
    },
  ];

  return (
    <section id="locality-map" className="scroll-mt-32">
      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Compass className="h-5 w-5 text-accent" aria-hidden="true" />
                <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                  Interactive Neighborhood Map — {localityName}
                </CardTitle>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {[localityName, cityName, stateName, pincode ? `PIN ${pincode}` : null]
                  .filter(Boolean)
                  .join(" · ")}{" "}
                ·{" "}
                {verifiedBoundaryGeoJson
                  ? "Verified administrative boundary overlay active."
                  : "Official locality boundary polygons are not fabricated."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="w-fit gap-1 text-[11px] font-medium">
                <Shield className="h-3 w-3 text-accent" aria-hidden="true" />
                <span>Approximate Locality Precision</span>
              </Badge>
              {hasCenter ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setExpanded((e) => !e)}
                  className="h-7 gap-1 px-2.5 text-[11px]"
                >
                  {expanded ? (
                    <>
                      <Minimize2 className="h-3 w-3 text-accent" aria-hidden="true" />
                      <span>Compact</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3 w-3 text-accent" aria-hidden="true" />
                      <span>Expand Map</span>
                    </>
                  )}
                </Button>
              ) : null}
            </div>
          </div>

          {/* Map Layer Controls */}
          <div
            className="mt-3 flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Map layer controls"
          >
            {layerConfigs.map((layer) => {
              const active = activeLayers[layer.key] && !layer.providerGated;
              return (
                <button
                  key={layer.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleLayer(layer.key, layer.label)}
                  className={cn(
                    "inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition",
                    active
                      ? "border-primary bg-primary text-white"
                      : layer.providerGated
                        ? "border-dashed border-border bg-section/50 text-muted-foreground hover:border-slate-300"
                        : "border-border bg-section text-primary hover:border-slate-300"
                  )}
                >
                  {layer.icon}
                  <span>{layer.label}</span>
                  {layer.count > 0 ? (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px]",
                        active
                          ? "bg-white/20 text-white"
                          : "bg-surface text-muted-foreground"
                      )}
                    >
                      {layer.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {layerNotice ? (
            <p role="status" className="mt-2 text-xs font-medium text-amber-800">
              {layerNotice}
            </p>
          ) : null}
        </CardHeader>

        <CardContent className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-12">
          {/* Real Interactive Street Map Canvas */}
          <div className={cn(expanded ? "lg:col-span-12" : "lg:col-span-8", "space-y-2")}>
            {hasCenter ? (
              <>
                <LazyLeafletMapCanvas
                  pins={mapPins}
                  selectedId={selectedProp?.id ?? null}
                  center={{ lat: latitude as number, lng: longitude as number }}
                  initialZoom={13}
                  enableClustering={mapPins.length > 5}
                  scrollWheelZoom={expanded}
                  boundaryGeoJson={verifiedBoundaryGeoJson}
                  heightClassName={expanded ? "h-[460px]" : "h-[320px] sm:h-[360px]"}
                  ariaLabel={`Interactive street map of ${localityName}, ${cityName}`}
                  onSelectPin={(pin) => {
                    if (pin.kind === "property") {
                      setSelectedPropertyId(pin.id);
                    }
                  }}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/80 bg-section/70 px-3 py-1.5 text-[11px] text-muted-foreground">
                  <span>
                    <span className="font-mono font-semibold text-primary">
                      WGS84: {(latitude as number).toFixed(5)}, {(longitude as number).toFixed(5)}
                    </span>{" "}
                    ·{" "}
                    {coordinateSource === "LOCALITY_RECORD"
                      ? "Recorded locality coordinate"
                      : "Approximate centroid from active listings"}
                  </span>
                  <span>
                    {geocodedProperties.length} published{" "}
                    {geocodedProperties.length === 1 ? "listing" : "listings"} mapped
                  </span>
                </div>
              </>
            ) : (
              <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-section/60 p-6 text-center text-xs text-muted-foreground">
                <MapPin className="h-6 w-6 text-accent/70" aria-hidden="true" />
                <p className="mt-2 font-semibold text-primary">
                  Verified locality coordinates are not yet recorded for {localityName}
                </p>
                <p className="mt-1 max-w-md">
                  Geographic pins are displayed only when canonical coordinates exist in
                  the database — never simulated from city centers.
                </p>
              </div>
            )}
          </div>

          {/* Selected Marker Context & Accessible Textual Alternative */}
          <div className={cn("space-y-3", expanded ? "lg:col-span-12" : "lg:col-span-4")}>
            {selectedProp ? (
              <div className="space-y-2.5 rounded-xl border border-border bg-section/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline" className="bg-surface text-[10px] font-semibold">
                    {selectedProp.transactionType} · {selectedProp.propertyType.replaceAll("_", " ")}
                  </Badge>
                  <span className="font-display text-sm font-bold text-primary">
                    {selectedProp.price > 0
                      ? formatIndianPrice(selectedProp.price).compactFormatted
                      : "Price on Request"}
                  </span>
                </div>
                <h3 className="font-display text-sm font-bold text-foreground">
                  {selectedProp.title}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {selectedProp.location.locality}, {selectedProp.location.city}
                </p>
                <Button asChild size="sm" variant="accent" className="w-full gap-1 text-xs font-semibold">
                  <Link href={`/property/${encodeURIComponent(selectedProp.slug)}`}>
                    <span>Open Property Detail</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-section/60 p-4 text-xs text-muted-foreground">
                <p className="font-semibold text-primary">
                  {localityName}, {cityName}
                </p>
                <p className="mt-1 leading-relaxed">
                  {projects.length > 0
                    ? `${projects.length} published project(s) recorded in this locality.`
                    : "Explore verified property search across this canonical corridor."}
                </p>
              </div>
            )}

            {/* Keyboard-accessible listing switcher when multiple geocoded properties exist */}
            {geocodedProperties.length > 1 ? (
              <div className="space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Mapped Listings in {localityName}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {geocodedProperties.slice(0, 6).map((prop, idx) => (
                    <button
                      key={prop.id}
                      type="button"
                      onClick={() => setSelectedPropertyId(prop.id)}
                      className={cn(
                        "rounded-lg border px-2 py-1 text-[11px] font-semibold transition",
                        selectedProp?.id === prop.id
                          ? "border-primary bg-primary text-white"
                          : "border-border bg-surface text-primary hover:border-accent"
                      )}
                    >
                      #{idx + 1} ·{" "}
                      {prop.price > 0
                        ? formatIndianPrice(prop.price).compactFormatted
                        : "POR"}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              {hasCenter ? (
                <Button asChild size="sm" variant="outline" className="flex-1 gap-1.5 bg-surface text-xs">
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
              <Button asChild size="sm" variant="outline" className="flex-1 bg-surface text-xs">
                <Link href={searchHref}>Open in Search</Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
