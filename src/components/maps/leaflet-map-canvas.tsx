"use client";

import * as React from "react";
import "leaflet/dist/leaflet.css";
import {
  AlertTriangle,
  Crosshair,
  Loader2,
  Minus,
  PenTool,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Undo2,
  Check,
  X,
} from "lucide-react";
import type LType from "leaflet";
import { getMapProviderConfig } from "@/lib/maps/provider-config";
import {
  type GeoBoundingBox,
  type LatLngPoint,
  validateGeoPolygon,
} from "@/lib/maps/geo-validation";
import {
  computeSuperclusters,
  type ClusterablePin,
} from "@/lib/maps/clustering";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export interface LeafletMapCanvasProps {
  pins: readonly ClusterablePin[];
  selectedId?: string | null;
  hoveredId?: string | null;
  initialBounds?: GeoBoundingBox;
  center?: LatLngPoint;
  initialZoom?: number;
  heightClassName?: string;
  enableClustering?: boolean;
  scrollWheelZoom?: boolean;
  enableLocateMe?: boolean;
  enableDrawPolygon?: boolean;
  activePolygon?: readonly LatLngPoint[];
  activeRadius?: { lat: number; lng: number; radiusKm: number } | null;
  privacyZoneCircle?: { lat: number; lng: number; radiusMeters: number } | null;
  boundaryGeoJson?: GeoJSON.GeoJsonObject | null;
  ariaLabel?: string;
  onSelectPin?: (pin: ClusterablePin) => void;
  onSelectCluster?: (leafIds: string[], center: LatLngPoint, expansionZoom: number) => void;
  onViewportChanged?: (bounds: GeoBoundingBox, zoom: number, userInitiated: boolean) => void;
  onApplyPolygon?: (points: LatLngPoint[]) => void;
  onClearPolygon?: () => void;
  onLocateUser?: (point: LatLngPoint) => void;
  onResetView?: () => void;
  topOverlay?: React.ReactNode;
  bottomOverlay?: React.ReactNode;
  className?: string;
}

const INDIA_CENTER: [number, number] = [20.5937, 78.9629];

function computeFallbackBounds(
  pins: readonly ClusterablePin[],
  center?: LatLngPoint
): GeoBoundingBox {
  if (pins.length > 0) {
    const lats = pins.map((p) => p.lat);
    const lngs = pins.map((p) => p.lng);
    return {
      minLat: Math.min(...lats) - 0.1,
      maxLat: Math.max(...lats) + 0.1,
      minLng: Math.min(...lngs) - 0.12,
      maxLng: Math.max(...lngs) + 0.12,
    };
  }
  if (center) {
    return {
      minLat: center.lat - 0.1,
      maxLat: center.lat + 0.1,
      minLng: center.lng - 0.12,
      maxLng: center.lng + 0.12,
    };
  }
  return { minLat: 8.0, minLng: 68.0, maxLat: 34.5, maxLng: 96.5 };
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * property25 — Real Interactive Street Map Renderer (`LeafletMapCanvas`)
 * Built on Leaflet + Supercluster with provider-neutral tile configuration.
 *
 * Features:
 * - Real street map tiles with mandatory provider attribution.
 * - Supercluster hierarchical clustering with genuine counts and smooth expansion zoom.
 * - Architectural Clarity interactive HTML Price Pill markers (keyboard-focusable + aria-label).
 * - Interactive Draw-on-Map Polygon search with Undo, Validate, Apply, and Clear.
 * - Geodesic straight-line radius circle overlay & privacy-safe property zone circle.
 * - Graceful tile failure & offline detection with non-blocking retry banner.
 * - Strictly opt-in "Locate Me" browser geolocation (never prompts on page load).
 * - Embedded scroll-wheel lock option so page scrolling is never trapped.
 */
export function LeafletMapCanvas({
  pins,
  selectedId = null,
  hoveredId = null,
  initialBounds,
  center,
  initialZoom = 12,
  heightClassName = "h-[500px] sm:h-[580px] xl:h-[620px]",
  enableClustering = true,
  scrollWheelZoom = false,
  enableLocateMe = false,
  enableDrawPolygon = false,
  activePolygon,
  activeRadius = null,
  privacyZoneCircle = null,
  boundaryGeoJson = null,
  ariaLabel = "Interactive street map showing published property25 locations",
  onSelectPin,
  onSelectCluster,
  onViewportChanged,
  onApplyPolygon,
  onClearPolygon,
  onLocateUser,
  onResetView,
  topOverlay,
  bottomOverlay,
  className,
}: LeafletMapCanvasProps) {
  const providerConfig = React.useMemo(() => getMapProviderConfig(), []);
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const leafletRef = React.useRef<typeof LType | null>(null);
  const mapRef = React.useRef<LType.Map | null>(null);
  const tileLayerRef = React.useRef<LType.TileLayer | null>(null);
  const markerLayerRef = React.useRef<LType.LayerGroup | null>(null);
  const overlayLayerRef = React.useRef<LType.LayerGroup | null>(null);
  const drawLayerRef = React.useRef<LType.LayerGroup | null>(null);

  const programmaticUntilRef = React.useRef(0);
  const tileErrorCountRef = React.useRef(0);
  const hasFitInitialRef = React.useRef(false);

  const markProgrammaticMove = (durationMs = 550) => {
    programmaticUntilRef.current = Date.now() + durationMs;
  };

  const [mapReady, setMapReady] = React.useState(false);
  const [mapZoom, setMapZoom] = React.useState(initialZoom);
  const [mapBounds, setMapBounds] = React.useState<GeoBoundingBox | null>(
    initialBounds ?? null
  );
  const [tileDegraded, setTileDegraded] = React.useState(false);
  const [isOffline, setIsOffline] = React.useState(false);
  const [geoNotice, setGeoNotice] = React.useState<string | null>(null);
  const [locating, setLocating] = React.useState(false);

  // Interactive Polygon Drawing State
  const [isDrawing, setIsDrawing] = React.useState(false);
  const [draftVertices, setDraftVertices] = React.useState<LatLngPoint[]>([]);
  const [drawError, setDrawError] = React.useState<string | null>(null);

  // Latest callbacks in refs to avoid tearing down Leaflet map on parent re-renders
  const callbacksRef = React.useRef({
    onSelectPin,
    onSelectCluster,
    onViewportChanged,
  });
  callbacksRef.current = {
    onSelectPin,
    onSelectCluster,
    onViewportChanged,
  };

  const isDrawingRef = React.useRef(isDrawing);
  isDrawingRef.current = isDrawing;

  // Offline / online awareness
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOffline(!navigator.onLine);
    const onOffline = () => setIsOffline(true);
    const onOnline = () => {
      setIsOffline(false);
      tileErrorCountRef.current = 0;
      setTileDegraded(false);
      tileLayerRef.current?.redraw();
    };
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  // Initialize Leaflet map once on client mount
  React.useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;
    if (!container || typeof window === "undefined") return;

    async function initLeaflet() {
      try {
        const L = (await import("leaflet")).default;
        if (cancelled || !containerRef.current) return;
        leafletRef.current = L;

        const map = L.map(containerRef.current, {
          center: center ? [center.lat, center.lng] : INDIA_CENTER,
          zoom: initialZoom,
          minZoom: providerConfig.minZoom,
          maxZoom: providerConfig.maxZoom,
          zoomControl: false, // We provide custom accessible Architectural Clarity controls
          scrollWheelZoom,
          attributionControl: true,
        });

        const tileOpts: LType.TileLayerOptions = {
          attribution: providerConfig.attributionHtml,
          maxZoom: providerConfig.maxZoom,
          minZoom: providerConfig.minZoom,
          tileSize: providerConfig.tileSize,
          zoomOffset: providerConfig.zoomOffset,
        };
        if (providerConfig.subdomains) {
          tileOpts.subdomains = providerConfig.subdomains;
        }

        const tiles = L.tileLayer(providerConfig.tileUrl, tileOpts);
        tiles.on("tileerror", () => {
          tileErrorCountRef.current += 1;
          if (tileErrorCountRef.current >= 4) {
            setTileDegraded(true);
          }
        });
        tiles.on("tileload", () => {
          if (tileErrorCountRef.current > 0) {
            tileErrorCountRef.current = 0;
            setTileDegraded(false);
          }
        });
        tiles.addTo(map);

        const overlayLayer = L.layerGroup().addTo(map);
        const markerLayer = L.layerGroup().addTo(map);
        const drawLayer = L.layerGroup().addTo(map);

        mapRef.current = map;
        tileLayerRef.current = tiles;
        overlayLayerRef.current = overlayLayer;
        markerLayerRef.current = markerLayer;
        drawLayerRef.current = drawLayer;

        const syncViewport = (userInitiated: boolean) => {
          const b = map.getBounds();
          const nextBounds: GeoBoundingBox = {
            minLat: Number(b.getSouth().toFixed(5)),
            minLng: Number(b.getWest().toFixed(5)),
            maxLat: Number(b.getNorth().toFixed(5)),
            maxLng: Number(b.getEast().toFixed(5)),
          };
          const z = map.getZoom();
          setMapBounds(nextBounds);
          setMapZoom(z);
          callbacksRef.current.onViewportChanged?.(nextBounds, z, userInitiated);
        };

        map.on("moveend zoomend", () => {
          const isProg = Date.now() < programmaticUntilRef.current;
          syncViewport(!isProg);
        });

        map.on("click", (evt: LType.LeafletMouseEvent) => {
          if (!isDrawingRef.current) return;
          setDrawError(null);
          setDraftVertices((prev) => {
            if (prev.length >= 24) {
              setDrawError("Maximum 24 polygon vertices reached.");
              return prev;
            }
            return [
              ...prev,
              {
                lat: Number(evt.latlng.lat.toFixed(5)),
                lng: Number(evt.latlng.lng.toFixed(5)),
              },
            ];
          });
        });

        // Initial viewport fit
        markProgrammaticMove(700);
        if (initialBounds) {
          map.fitBounds(
            [
              [initialBounds.minLat, initialBounds.minLng],
              [initialBounds.maxLat, initialBounds.maxLng],
            ],
            { padding: [36, 36], maxZoom: 15, animate: false }
          );
          hasFitInitialRef.current = true;
        } else if (center) {
          map.setView([center.lat, center.lng], initialZoom, { animate: false });
          hasFitInitialRef.current = true;
        } else if (pins.length === 1) {
          map.setView([pins[0]!.lat, pins[0]!.lng], 14, { animate: false });
          hasFitInitialRef.current = true;
        } else if (pins.length > 1) {
          const latLngs = pins.map((p) => [p.lat, p.lng] as [number, number]);
          map.fitBounds(L.latLngBounds(latLngs), {
            padding: [48, 48],
            maxZoom: 14,
            animate: false,
          });
          hasFitInitialRef.current = true;
        }

        // Trigger initial bounds sync cleanly
        const b = map.getBounds();
        setMapBounds({
          minLat: Number(b.getSouth().toFixed(5)),
          minLng: Number(b.getWest().toFixed(5)),
          maxLat: Number(b.getNorth().toFixed(5)),
          maxLng: Number(b.getEast().toFixed(5)),
        });
        setMapZoom(map.getZoom());
        setMapReady(true);

        // Keep Leaflet container synchronized when parent resizes (e.g. mobile fullscreen toggle)
        const ro = new ResizeObserver(() => {
          map.invalidateSize({ animate: false });
        });
        ro.observe(containerRef.current);

        return () => {
          ro.disconnect();
        };
      } catch {
        if (!cancelled) {
          setTileDegraded(true);
        }
      }
    }

    const cleanupPromise = initLeaflet();
    return () => {
      cancelled = true;
      void cleanupPromise?.then((fn) => fn?.());
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      markerLayerRef.current = null;
      overlayLayerRef.current = null;
      drawLayerRef.current = null;
      tileLayerRef.current = null;
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [providerConfig.tileUrl]);

  // Refit map when pins change significantly (only when not currently drawing & no active bounds lock)
  const pinsSignature = React.useMemo(
    () => pins.map((p) => `${p.id}:${p.lat.toFixed(3)},${p.lng.toFixed(3)}`).join("|"),
    [pins]
  );

  React.useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L || !mapReady || isDrawing) return;
    if (initialBounds) return;
    if (center) {
      markProgrammaticMove(600);
      map.setView([center.lat, center.lng], initialZoom, { animate: false });
      return;
    }
    if (pins.length === 0) return;
    markProgrammaticMove(600);
    if (pins.length === 1) {
      map.setView([pins[0]!.lat, pins[0]!.lng], 14, { animate: false });
    } else {
      const latLngs = pins.map((p) => [p.lat, p.lng] as [number, number]);
      map.fitBounds(L.latLngBounds(latLngs), {
        padding: [48, 48],
        maxZoom: 14,
        animate: false,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinsSignature, mapReady]);

  // Render overlays: activePolygon, activeRadius, privacyZoneCircle, verified boundaryGeoJson
  React.useEffect(() => {
    const L = leafletRef.current;
    const layer = overlayLayerRef.current;
    if (!L || !layer || !mapReady) return;

    layer.clearLayers();

    if (boundaryGeoJson) {
      L.geoJSON(boundaryGeoJson, {
        style: {
          color: "#1E2936",
          weight: 2,
          dashArray: "6 4",
          fillColor: "#2F4A64",
          fillOpacity: 0.08,
        },
      }).addTo(layer);
    }

    if (activePolygon && activePolygon.length >= 3) {
      L.polygon(
        activePolygon.map((p) => [p.lat, p.lng] as [number, number]),
        {
          color: "#6B0F29",
          weight: 2.5,
          fillColor: "#6B0F29",
          fillOpacity: 0.14,
        }
      ).addTo(layer);
    }

    if (activeRadius) {
      L.circle([activeRadius.lat, activeRadius.lng], {
        radius: activeRadius.radiusKm * 1000,
        color: "#6B0F29",
        weight: 2,
        dashArray: "6 5",
        fillColor: "#6B0F29",
        fillOpacity: 0.1,
      }).addTo(layer);

      L.circleMarker([activeRadius.lat, activeRadius.lng], {
        radius: 5,
        color: "#FFFFFF",
        weight: 2,
        fillColor: "#6B0F29",
        fillOpacity: 1,
      }).addTo(layer);
    }

    if (privacyZoneCircle) {
      L.circle([privacyZoneCircle.lat, privacyZoneCircle.lng], {
        radius: privacyZoneCircle.radiusMeters,
        color: "#2F4A64",
        weight: 1.75,
        dashArray: "5 5",
        fillColor: "#2F4A64",
        fillOpacity: 0.12,
      }).addTo(layer);
    }
  }, [activePolygon, activeRadius, privacyZoneCircle, boundaryGeoJson, mapReady]);

  // Render live draft polygon preview during Draw Area mode
  React.useEffect(() => {
    const L = leafletRef.current;
    const layer = drawLayerRef.current;
    if (!L || !layer || !mapReady) return;
    layer.clearLayers();

    if (!isDrawing || draftVertices.length === 0) return;
    const latLngs = draftVertices.map((v) => [v.lat, v.lng] as [number, number]);

    if (latLngs.length >= 3) {
      L.polygon(latLngs, {
        color: "#6B0F29",
        weight: 2.5,
        dashArray: "6 4",
        fillColor: "#6B0F29",
        fillOpacity: 0.16,
      }).addTo(layer);
    } else if (latLngs.length === 2) {
      L.polyline(latLngs, {
        color: "#6B0F29",
        weight: 2.5,
        dashArray: "6 4",
      }).addTo(layer);
    }

    latLngs.forEach((pt, idx) => {
      L.circleMarker(pt, {
        radius: 6,
        color: "#FFFFFF",
        weight: 2,
        fillColor: idx === 0 ? "#1E2936" : "#6B0F29",
        fillOpacity: 1,
      }).addTo(layer);
    });
  }, [isDrawing, draftVertices, mapReady]);

  // Render clustered / individual Architectural Clarity markers
  React.useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const layer = markerLayerRef.current;
    if (!L || !map || !layer || !mapReady) return;

    layer.clearLayers();

    const effectiveBounds: GeoBoundingBox = mapBounds ?? {
      minLat: -85,
      minLng: -180,
      maxLat: 85,
      maxLng: 180,
    };

    const itemsToRender = enableClustering
      ? computeSuperclusters(pins, effectiveBounds, mapZoom, {
          radiusPx: 48,
          maxZoom: 14,
        })
      : pins.map((pin) => ({
          type: "point" as const,
          id: pin.id,
          lat: pin.lat,
          lng: pin.lng,
          pin,
        }));

    for (const node of itemsToRender) {
      if (node.type === "cluster") {
        const containsSelected = selectedId
          ? node.leafIds.includes(selectedId)
          : false;
        const icon = L.divIcon({
          className: "lsf-leaflet-div-icon",
          iconSize: [0, 0],
          iconAnchor: [0, 0],
          html: `<button type="button" data-cluster-count="${node.count}" aria-label="${node.count} listings in this area. Activate to expand." style="transform:translate(-50%,-50%)" class="lsf-map-cluster ${
            containsSelected
              ? "bg-[#6B0F29] text-white ring-2 ring-white scale-105"
              : "bg-[#1E2936] text-white hover:bg-[#6B0F29]"
          } inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-white/90 px-3 py-1.5 text-xs font-bold shadow-md transition cursor-pointer">
            <span class="tabular-nums">${node.count}</span>
            <span class="text-xs font-medium opacity-90">listings</span>
          </button>`,
        });
        const marker = L.marker([node.lat, node.lng], {
          icon,
          // The pill inside is the button; a second, zero-size tab stop around it cannot be seen.
          keyboard: false,
          zIndexOffset: containsSelected ? 400 : 250,
        });
        marker.on("click", (evt) => {
          L.DomEvent.stopPropagation(evt);
          if (isDrawingRef.current) return;
          if (node.expansionZoom > map.getZoom() && map.getZoom() < 15) {
            map.flyTo([node.lat, node.lng], Math.min(node.expansionZoom, 15), {
              duration: 0.45,
            });
          }
          callbacksRef.current.onSelectCluster?.(
            node.leafIds,
            { lat: node.lat, lng: node.lng },
            node.expansionZoom
          );
        });
        marker.addTo(layer);
      } else {
        const pin = node.pin;
        const isSelected = pin.id === selectedId;
        const isHovered = pin.id === hoveredId;

        let pillHtml = "";
        if (pin.kind === "compare") {
          pillHtml = `<button type="button" data-marker-id="${escapeHtml(pin.id)}" aria-label="${escapeHtml(pin.label)}" aria-pressed="${isSelected}" style="transform:translate(-50%,-50%)" class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-bold shadow-md transition cursor-pointer ${
            isSelected
              ? "border-white bg-[#1E2936] text-white scale-110"
              : "border-[#2F4A64]/40 bg-white text-[#1E2936] hover:border-[#6B0F29]"
          }">
            <span class="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#6B0F29] text-[10px] font-bold text-white">${pin.indexNumber ?? "•"}</span>
            <span>${escapeHtml(pin.priceLabel)}</span>
          </button>`;
        } else if (pin.kind === "poi") {
          pillHtml = `<button type="button" data-marker-id="${escapeHtml(pin.id)}" aria-label="${escapeHtml(pin.label)}" style="transform:translate(-50%,-50%)" class="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-700/30 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-900 shadow-sm cursor-pointer">
            <span>${escapeHtml(pin.priceLabel)}</span>
          </button>`;
        } else if (pin.kind === "project") {
          pillHtml = `<button type="button" data-marker-id="${escapeHtml(pin.id)}" aria-label="${escapeHtml(pin.label)}" aria-pressed="${isSelected}" style="transform:translate(-50%,-50%)" class="inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-bold shadow-md transition cursor-pointer ${
            isSelected
              ? "border-white bg-[#2F4A64] text-white scale-105"
              : "border-[#2F4A64]/35 bg-[#F8F4EA] text-[#1E2936] hover:bg-[#2F4A64] hover:text-white"
          }">
            <span>${escapeHtml(pin.priceLabel)}</span>
          </button>`;
        } else {
          // Property Price Pill (Phase 14 — Burgundy Prime selected, crisp White/Deep Slate unselected)
          pillHtml = `<button type="button" data-marker-id="${escapeHtml(pin.id)}" aria-label="${escapeHtml(pin.label)}" aria-pressed="${isSelected}" style="transform:translate(-50%,-50%)" class="inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-bold tabular-nums shadow-md transition cursor-pointer ${
            isSelected
              ? "border-white bg-[#6B0F29] text-white scale-110 ring-2 ring-[#6B0F29]/30"
              : isHovered
                ? "border-[#6B0F29] bg-[#1E2936] text-white scale-105"
                : "border-[#1E2936]/25 bg-white text-[#1E2936] hover:border-[#6B0F29] hover:bg-[#6B0F29] hover:text-white"
          }">
            <span>${escapeHtml(pin.priceLabel)}</span>
          </button>`;
        }

        const icon = L.divIcon({
          className: "lsf-leaflet-div-icon",
          iconSize: [0, 0],
          iconAnchor: [0, 0],
          html: pillHtml,
        });

        const marker = L.marker([node.lat, node.lng], {
          icon,
          // The pill inside is the button; a second, zero-size tab stop around it cannot be seen.
          keyboard: false,
          zIndexOffset: isSelected ? 600 : isHovered ? 500 : 150,
        });
        marker.on("click", (evt) => {
          L.DomEvent.stopPropagation(evt);
          if (isDrawingRef.current) return;
          callbacksRef.current.onSelectPin?.(pin);
        });
        marker.addTo(layer);
      }
    }
  }, [pins, selectedId, hoveredId, mapBounds, mapZoom, enableClustering, mapReady]);

  const handleZoomIn = () => {
    if (mapRef.current) {
      // A press right after the map settles is still the visitor's own move.
      programmaticUntilRef.current = 0;
      mapRef.current.zoomIn();
      return;
    }
    const base = mapBounds ?? initialBounds ?? computeFallbackBounds(pins, center);
    const cLat = (base.minLat + base.maxLat) / 2;
    const cLng = (base.minLng + base.maxLng) / 2;
    const hLat = Math.max(0.01, (base.maxLat - base.minLat) * 0.35);
    const hLng = Math.max(0.01, (base.maxLng - base.minLng) * 0.35);
    const next: GeoBoundingBox = {
      minLat: Number(Math.max(-85, cLat - hLat).toFixed(5)),
      maxLat: Number(Math.min(85, cLat + hLat).toFixed(5)),
      minLng: Number(Math.max(-180, cLng - hLng).toFixed(5)),
      maxLng: Number(Math.min(180, cLng + hLng).toFixed(5)),
    };
    setMapBounds(next);
    setMapZoom((z) => Math.min(19, z + 1));
    callbacksRef.current.onViewportChanged?.(next, Math.min(19, mapZoom + 1), true);
  };

  const handleZoomOut = () => {
    if (mapRef.current) {
      // A press right after the map settles is still the visitor's own move.
      programmaticUntilRef.current = 0;
      mapRef.current.zoomOut();
      return;
    }
    const base = mapBounds ?? initialBounds ?? computeFallbackBounds(pins, center);
    const cLat = (base.minLat + base.maxLat) / 2;
    const cLng = (base.minLng + base.maxLng) / 2;
    const hLat = Math.min(25, (base.maxLat - base.minLat) * 0.75);
    const hLng = Math.min(30, (base.maxLng - base.minLng) * 0.75);
    const next: GeoBoundingBox = {
      minLat: Number(Math.max(-85, cLat - hLat).toFixed(5)),
      maxLat: Number(Math.min(85, cLat + hLat).toFixed(5)),
      minLng: Number(Math.max(-180, cLng - hLng).toFixed(5)),
      maxLng: Number(Math.min(180, cLng + hLng).toFixed(5)),
    };
    setMapBounds(next);
    setMapZoom((z) => Math.max(4, z - 1));
    callbacksRef.current.onViewportChanged?.(next, Math.max(4, mapZoom - 1), true);
  };

  const handleReset = () => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (map && L) {
      markProgrammaticMove(700);
      if (center) {
        map.setView([center.lat, center.lng], initialZoom, { animate: true });
      } else if (pins.length === 1) {
        map.setView([pins[0]!.lat, pins[0]!.lng], 14, { animate: true });
      } else if (pins.length > 1) {
        map.fitBounds(
          L.latLngBounds(pins.map((p) => [p.lat, p.lng] as [number, number])),
          { padding: [48, 48], maxZoom: 14 }
        );
      } else {
        map.setView(INDIA_CENTER, 5);
      }
    }
    onResetView?.();
  };

  // Opt-in browser geolocation ONLY when user clicks Locate Me (Phase 39)
  const handleLocateMe = () => {
    setGeoNotice(null);
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGeoNotice(
        "Geolocation is not supported in this browser. Browse any Indian city or locality directly."
      );
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const point: LatLngPoint = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        };
        mapRef.current?.flyTo([point.lat, point.lng], 13, { duration: 0.7 });
        onLocateUser?.(point);
      },
      (err) => {
        setLocating(false);
        setGeoNotice(
          err.code === err.PERMISSION_DENIED
            ? "Location access was declined. You can continue exploring all Indian cities on the map."
            : "Current location could not be determined. Select a city or pan the map manually."
        );
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  };

  const handleStartDraw = () => {
    setIsDrawing(true);
    setDraftVertices([]);
    setDrawError(null);
  };

  const handleCancelDraw = () => {
    setIsDrawing(false);
    setDraftVertices([]);
    setDrawError(null);
  };

  const handleApplyDrawnPolygon = () => {
    const check = validateGeoPolygon(draftVertices);
    if (!check.valid) {
      setDrawError(check.error);
      return;
    }
    setIsDrawing(false);
    setDrawError(null);
    onApplyPolygon?.(check.points);
    setDraftVertices([]);
  };

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-2xl border border-border bg-[#EAF0F6] shadow-card",
        heightClassName,
        isDrawing && "cursor-crosshair",
        className
      )}
    >
      {/* Leaflet Mount Surface */}
      <div
        ref={containerRef}
        role="application"
        aria-label={ariaLabel}
        data-testid="lsf-leaflet-map"
        data-map-provider={providerConfig.providerId}
        className="h-full w-full z-0"
      />

      {/* Top Centered Overlay (e.g. Search This Area / Draw Toolbar) */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-[420] flex flex-col items-center gap-2">
        {topOverlay ? (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
            {topOverlay}
          </div>
        ) : null}

        {/* Active Polygon Drawing Guidance Bar */}
        {isDrawing ? (
          <div
            role="status"
            className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-xl border border-accent/40 bg-surface/95 px-3 py-2 text-xs shadow-floating backdrop-blur-sm"
          >
            <span className="font-semibold text-primary">
              Tap map to add area points ({draftVertices.length}/3+ pts)
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={draftVertices.length === 0}
              onClick={() => setDraftVertices((prev) => prev.slice(0, -1))}
              className="h-7 gap-1 px-2 text-xs"
            >
              <Undo2 className="h-3 w-3" aria-hidden="true" />
              <span>Undo</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="accent"
              disabled={draftVertices.length < 3}
              onClick={handleApplyDrawnPolygon}
              className="h-7 gap-1 px-2.5 text-xs"
            >
              <Check className="h-3 w-3" aria-hidden="true" />
              <span>Apply Area</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={handleCancelDraw}
              className="h-7 gap-1 px-2 text-xs"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              <span>Cancel</span>
            </Button>
          </div>
        ) : null}

        {drawError ? (
          <div
            role="alert"
            className="pointer-events-auto flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-800 shadow-card"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{drawError}</span>
          </div>
        ) : null}

        {geoNotice ? (
          <div
            role="status"
            className="pointer-events-auto flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 shadow-card"
          >
            <span>{geoNotice}</span>
            <button
              type="button"
              onClick={() => setGeoNotice(null)}
              aria-label="Dismiss location message"
              className="text-amber-700 hover:text-amber-950"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}

        {/* Tile Failure / Offline Non-Blocking Recovery Banner (Phase 38) */}
        {tileDegraded || isOffline ? (
          <div
            role="alert"
            data-testid="map-tile-fallback-banner"
            className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50/95 px-3.5 py-2 text-xs text-amber-950 shadow-card"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span className="font-medium">
              {isOffline
                ? "Network offline — map tiles paused. Cached pins & property list remain usable."
                : "Street map tiles are temporarily unavailable. Published markers and List View remain usable."}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                tileErrorCountRef.current = 0;
                setTileDegraded(false);
                tileLayerRef.current?.redraw();
              }}
              className="h-7 gap-1 border-amber-400 bg-white px-2.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              <span>Retry Tiles</span>
            </Button>
          </div>
        ) : null}
      </div>

      {/* Right Rail Accessible Controls (Zoom, Reset, Draw Polygon, Opt-in Locate Me) */}
      <div className="absolute right-3 top-3 z-[410] flex flex-col gap-1.5">
        <button
          type="button"
          onClick={handleZoomIn}
          aria-label="Zoom in map"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface/95 text-primary shadow-card backdrop-blur-sm transition hover:bg-section focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          aria-label="Zoom out map"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface/95 text-primary shadow-card backdrop-blur-sm transition hover:bg-section focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleReset}
          aria-label="Reset map view"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface/95 text-primary shadow-card backdrop-blur-sm transition hover:bg-section focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {enableDrawPolygon ? (
          activePolygon && activePolygon.length >= 3 && !isDrawing ? (
            <button
              type="button"
              onClick={() => onClearPolygon?.()}
              aria-label="Clear drawn search area"
              title="Clear drawn search area"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50/95 text-red-700 shadow-card transition hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={isDrawing ? handleCancelDraw : handleStartDraw}
              aria-label={isDrawing ? "Cancel polygon drawing" : "Draw search area on map"}
              aria-pressed={isDrawing}
              title={isDrawing ? "Cancel drawing" : "Draw custom search area"}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-lg border shadow-card backdrop-blur-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isDrawing
                  ? "border-accent bg-accent text-white"
                  : "border-border bg-surface/95 text-primary hover:bg-section"
              )}
            >
              <PenTool className="h-4 w-4" aria-hidden="true" />
            </button>
          )
        ) : null}

        {enableLocateMe ? (
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={locating}
            aria-label="Use my location (optional)"
            title="Use my location"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface/95 text-primary shadow-card backdrop-blur-sm transition hover:bg-section focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {locating ? (
              <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
            ) : (
              <Crosshair className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        ) : null}
      </div>

      {/* Bottom Overlay (e.g. Anchored Property Preview Card) */}
      {bottomOverlay ? (
        <div className="pointer-events-none absolute inset-x-3 bottom-8 z-[420] flex justify-center sm:justify-start">
          <div className="pointer-events-auto w-full max-w-[390px]">{bottomOverlay}</div>
        </div>
      ) : null}

      {/* Initial Loading Mask */}
      {!mapReady && !tileDegraded ? (
        <div className="pointer-events-none absolute inset-0 z-[405] flex items-center justify-center bg-[#EEF3F8]/80 text-xs font-medium text-muted-foreground">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-2 shadow-subtle">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" aria-hidden="true" />
            <span>Loading interactive street map…</span>
          </span>
        </div>
      ) : null}
    </div>
  );
}
