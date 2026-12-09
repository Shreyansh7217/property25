/**
 * property25 — Provider-Neutral Map Tile & Basemap Configuration (BE-05 Phases 05, 06, 47, 48)
 *
 * Strictly separates map rendering (Leaflet + Supercluster) from tile CDN delivery.
 * - Never embeds secret server-side API keys in browser code.
 * - Never claims community OpenStreetMap tile servers are an unlimited commercial CDN.
 * - Defaults cleanly to CARTO Voyager raster tiles for development/evaluation with mandatory
 *   attribution, and switches cleanly to licensed commercial tile providers (MapTiler, Mapbox,
 *   or custom self-hosted PMTiles/XYZ CDN) when configured via NEXT_PUBLIC_MAP_* env vars.
 */

export type MapProviderId = "maptiler" | "mapbox" | "custom" | "osm_dev";

export interface MapProviderConfig {
  providerId: MapProviderId;
  providerLabel: string;
  isCommercialProductionReady: boolean;
  tileUrl: string;
  subdomains?: string | string[];
  attributionHtml: string;
  attributionText: string;
  maxZoom: number;
  minZoom: number;
  tileSize: number;
  zoomOffset: number;
  configurationNotice: string | null;
}

const DEFAULT_OSM_DEV_TILE_URL =
  "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

/**
 * Resolves the active client-safe map tile configuration from public environment variables.
 * Safe to invoke in both Server and Client components.
 */
export function getMapProviderConfig(
  env: Record<string, string | undefined> = {
    NEXT_PUBLIC_MAP_PROVIDER: process.env.NEXT_PUBLIC_MAP_PROVIDER,
    NEXT_PUBLIC_MAP_TILE_URL: process.env.NEXT_PUBLIC_MAP_TILE_URL,
    NEXT_PUBLIC_MAP_API_KEY: process.env.NEXT_PUBLIC_MAP_API_KEY,
    NEXT_PUBLIC_MAP_ATTRIBUTION: process.env.NEXT_PUBLIC_MAP_ATTRIBUTION,
  }
): MapProviderConfig {
  const rawProvider = (env.NEXT_PUBLIC_MAP_PROVIDER ?? "").trim().toLowerCase();
  const customTileUrl = (env.NEXT_PUBLIC_MAP_TILE_URL ?? "").trim();
  const publicApiKey = (env.NEXT_PUBLIC_MAP_API_KEY ?? "").trim();
  const customAttribution = (env.NEXT_PUBLIC_MAP_ATTRIBUTION ?? "").trim();

  if (rawProvider === "custom" && customTileUrl.startsWith("https://")) {
    const attributionText =
      customAttribution || "© OpenStreetMap contributors";
    return {
      providerId: "custom",
      providerLabel: "Custom Licensed Tile CDN",
      isCommercialProductionReady: true,
      tileUrl: customTileUrl,
      attributionHtml: attributionText,
      attributionText,
      maxZoom: 19,
      minZoom: 4,
      tileSize: 256,
      zoomOffset: 0,
      configurationNotice: null,
    };
  }

  if (rawProvider === "maptiler" && publicApiKey.length >= 8) {
    return {
      providerId: "maptiler",
      providerLabel: "MapTiler Streets",
      isCommercialProductionReady: true,
      tileUrl: `https://api.maptiler.com/maps/streets-v2/256/{z}/{x}/{y}.png?key=${encodeURIComponent(publicApiKey)}`,
      attributionHtml:
        '&copy; <a href="https://www.maptiler.com/copyright/" target="_blank" rel="noopener noreferrer">MapTiler</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>',
      attributionText: "© MapTiler © OpenStreetMap contributors",
      maxZoom: 19,
      minZoom: 4,
      tileSize: 256,
      zoomOffset: 0,
      configurationNotice: null,
    };
  }

  if (rawProvider === "mapbox" && publicApiKey.startsWith("pk.")) {
    return {
      providerId: "mapbox",
      providerLabel: "Mapbox Streets",
      isCommercialProductionReady: true,
      tileUrl: `https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/256/{z}/{x}/{y}@2x?access_token=${encodeURIComponent(publicApiKey)}`,
      attributionHtml:
        '&copy; <a href="https://www.mapbox.com/about/maps/" target="_blank" rel="noopener noreferrer">Mapbox</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>',
      attributionText: "© Mapbox © OpenStreetMap contributors",
      maxZoom: 19,
      minZoom: 4,
      tileSize: 256,
      zoomOffset: 0,
      configurationNotice: null,
    };
  }

  return {
    providerId: "osm_dev",
    providerLabel: "OpenStreetMap Standard (Development / Evaluation Only)",
    isCommercialProductionReady: false,
    tileUrl: DEFAULT_OSM_DEV_TILE_URL,
    attributionHtml:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>',
    attributionText: "© OpenStreetMap contributors",
    maxZoom: 19,
    minZoom: 4,
    tileSize: 256,
    zoomOffset: 0,
    configurationNotice:
      "Using OpenStreetMap standard tiles strictly for local development/evaluation. Community OSM servers are NOT a commercial production CDN — configure NEXT_PUBLIC_MAP_PROVIDER (maptiler | mapbox | custom) with a licensed tile CDN before commercial launch.",
  };
}
