import type { LocalityPoiItemDto } from "@/lib/locality/intelligence-engine";
import {
  calculateHaversineKm,
  isValidLatLng,
} from "@/lib/maps/geo-validation";

/**
 * property25 — Provider-Neutral Nearby Places & Transit Architecture
 * (BE-05 Phases 25, 26, 27, 28, 29, 30).
 *
 * Non-negotiable rules:
 * - Never fabricates stations, schools, hospitals, or commute times.
 * - Never scrapes public Nominatim/Overpass servers for commercial traffic.
 * - Deduplicates strictly by (providerId, providerPlaceId) — never merges distinct places by name alone.
 * - Labels straight-line Haversine distance explicitly as `STRAIGHT_LINE` (never `ROAD` or `WALKING`
 *   without an actual routing provider).
 */

export type PoiCategory = LocalityPoiItemDto["category"];

export interface RawProviderPoi {
  providerId: string;
  providerPlaceId: string;
  name: string;
  category: PoiCategory;
  subCategory: string;
  addressLabel?: string | null;
  latitude: number;
  longitude: number;
  operationalStatus?: "OPERATIONAL" | "UNDER_CONSTRUCTION" | "ANNOUNCED" | null;
  sourceAttribution: string;
  observedAtIso?: string;
}

export interface NearbyPlacesQuery {
  latitude: number;
  longitude: number;
  radiusKm?: number;
  categories?: PoiCategory[];
  limit?: number;
  localityId?: string | null;
}

export interface NearbyPlacesResponse {
  providerConfigured: boolean;
  providerId: string;
  providerStatus: "CONFIGURED" | "UNCONFIGURED" | "PROVIDER_ERROR";
  sourceNotice: string;
  items: LocalityPoiItemDto[];
  fetchedAt: string;
}

export interface NearbyPlacesProvider {
  readonly providerId: string;
  readonly isConfigured: boolean;
  fetchNearby(query: NearbyPlacesQuery): Promise<RawProviderPoi[]>;
}

/**
 * Normalizes, validates coordinates, deduplicates strictly by provider + placeId,
 * computes honest straight-line Haversine distance, and sorts nearest-first.
 */
export function normalizeAndDeduplicatePois(
  rawItems: readonly RawProviderPoi[],
  origin: { latitude: number; longitude: number },
  options?: {
    categories?: readonly PoiCategory[];
    maxRadiusKm?: number;
    limit?: number;
  }
): LocalityPoiItemDto[] {
  if (!isValidLatLng(origin.latitude, origin.longitude)) return [];
  const allowedCats =
    options?.categories && options.categories.length > 0
      ? new Set(options.categories)
      : null;
  const maxRadius = options?.maxRadiusKm ?? 10;
  const limit = options?.limit ?? 40;

  const seenKeys = new Set<string>();
  const normalized: LocalityPoiItemDto[] = [];

  for (const raw of rawItems) {
    if (!raw.name?.trim() || !raw.providerPlaceId?.trim() || !raw.providerId?.trim()) {
      continue;
    }
    if (!isValidLatLng(raw.latitude, raw.longitude)) continue;
    if (allowedCats && !allowedCats.has(raw.category)) continue;

    // Strict identity deduplication by provider + external Place ID (never merges different places sharing a name)
    const dedupKey = `${raw.providerId.toLowerCase()}::${raw.providerPlaceId}`;
    if (seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);

    const distanceKm = calculateHaversineKm(
      origin.latitude,
      origin.longitude,
      raw.latitude,
      raw.longitude
    );
    if (distanceKm > maxRadius) continue;

    normalized.push({
      id: `${raw.providerId}-${raw.providerPlaceId}`,
      name: raw.name.trim(),
      category: raw.category,
      subCategory: raw.subCategory.trim() || raw.category,
      addressLabel: raw.addressLabel?.trim() || "Public address on provider record",
      distanceKm,
      distanceBasis: "STRAIGHT_LINE",
      travelMinutes: null, // Never invented without a live routing provider
      travelMode: null,
      operationalStatus: raw.operationalStatus ?? null,
      latitude: Number(raw.latitude.toFixed(6)),
      longitude: Number(raw.longitude.toFixed(6)),
      sourceAttribution: raw.sourceAttribution.trim(),
    });
  }

  normalized.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
  return normalized.slice(0, limit);
}

/**
 * Checks whether a cached POI record is still within its legally permitted retention expiry.
 */
export function isCachedPoiFresh(expiresAt: Date | string, now: Date = new Date()): boolean {
  const exp = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);
  return Number.isFinite(exp.getTime()) && exp.getTime() > now.getTime();
}

/**
 * Licensed Google Places (New) Nearby Search adapter.
 * Activated ONLY when `GOOGLE_PLACES_API_KEY` is explicitly configured in server env.
 * Respects Google Places terms: uses Place IDs + short session display without unauthorized permanent scraping.
 */
export class GooglePlacesNearbyProvider implements NearbyPlacesProvider {
  readonly providerId = "google_places";
  private readonly apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey.trim();
  }

  get isConfigured(): boolean {
    return this.apiKey.length >= 16;
  }

  async fetchNearby(query: NearbyPlacesQuery): Promise<RawProviderPoi[]> {
    if (!this.isConfigured) return [];
    const radiusMeters = Math.min(Math.max((query.radiusKm ?? 3) * 1000, 500), 15000);

    const categoryTypeMap: Record<PoiCategory, { types: string[]; sub: string }> = {
      TRANSIT: {
        types: ["subway_station", "train_station", "transit_station", "bus_station"],
        sub: "Transit Station",
      },
      SCHOOL: { types: ["school", "university"], sub: "School / Institution" },
      HOSPITAL: { types: ["hospital", "medical_lab"], sub: "Hospital / Medical" },
      SHOPPING_PARK: {
        types: ["park", "shopping_mall", "supermarket"],
        sub: "Park / Shopping",
      },
    };

    const categories: PoiCategory[] =
      query.categories && query.categories.length > 0
        ? query.categories
        : ["TRANSIT", "SCHOOL", "HOSPITAL", "SHOPPING_PARK"];

    const results: RawProviderPoi[] = [];

    for (const cat of categories) {
      const cfg = categoryTypeMap[cat];
      const res = await fetch(
        "https://places.googleapis.com/v1/places:searchNearby",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": this.apiKey,
            "X-Goog-FieldMask":
              "places.id,places.displayName,places.formattedAddress,places.location,places.primaryTypeDisplayName",
          },
          body: JSON.stringify({
            includedTypes: cfg.types,
            maxResultCount: 8,
            locationRestriction: {
              circle: {
                center: {
                  latitude: query.latitude,
                  longitude: query.longitude,
                },
                radius: radiusMeters,
              },
            },
          }),
          signal: AbortSignal.timeout(6000),
        }
      );

      if (!res.ok) {
        throw new Error(`Google Places API returned HTTP ${res.status}`);
      }

      const payload = (await res.json()) as {
        places?: Array<{
          id?: string;
          displayName?: { text?: string };
          formattedAddress?: string;
          location?: { latitude?: number; longitude?: number };
          primaryTypeDisplayName?: { text?: string };
        }>;
      };

      for (const place of payload.places ?? []) {
        if (
          !place.id ||
          !place.displayName?.text ||
          typeof place.location?.latitude !== "number" ||
          typeof place.location?.longitude !== "number"
        ) {
          continue;
        }
        results.push({
          providerId: this.providerId,
          providerPlaceId: place.id,
          name: place.displayName.text,
          category: cat,
          subCategory: place.primaryTypeDisplayName?.text ?? cfg.sub,
          addressLabel: place.formattedAddress ?? null,
          latitude: place.location.latitude,
          longitude: place.location.longitude,
          operationalStatus: null,
          sourceAttribution: "Google Places",
          observedAtIso: new Date().toISOString(),
        });
      }
    }

    return results;
  }
}

export class UnconfiguredNearbyPlacesProvider implements NearbyPlacesProvider {
  readonly providerId = "unconfigured";
  readonly isConfigured = false;
  async fetchNearby(): Promise<RawProviderPoi[]> {
    return [];
  }
}

export function resolveNearbyPlacesProvider(
  env: Record<string, string | undefined> = process.env
): NearbyPlacesProvider {
  const googleKey = (env.GOOGLE_PLACES_API_KEY ?? "").trim();
  if (googleKey.length >= 16) {
    return new GooglePlacesNearbyProvider(googleKey);
  }
  return new UnconfiguredNearbyPlacesProvider();
}

/**
 * Executes a verified nearby places lookup with graceful error handling.
 * Accepts an optional custom provider for isolated testing without external network calls.
 */
export async function queryVerifiedNearbyPlaces(
  query: NearbyPlacesQuery,
  provider: NearbyPlacesProvider = resolveNearbyPlacesProvider()
): Promise<NearbyPlacesResponse> {
  const fetchedAt = new Date().toISOString();
  if (!isValidLatLng(query.latitude, query.longitude)) {
    return {
      providerConfigured: provider.isConfigured,
      providerId: provider.providerId,
      providerStatus: provider.isConfigured ? "PROVIDER_ERROR" : "UNCONFIGURED",
      sourceNotice: "Valid WGS84 coordinates are required to query nearby facilities.",
      items: [],
      fetchedAt,
    };
  }

  if (!provider.isConfigured) {
    return {
      providerConfigured: false,
      providerId: provider.providerId,
      providerStatus: "UNCONFIGURED",
      sourceNotice:
        "No licensed nearby places / transit provider is configured (set GOOGLE_PLACES_API_KEY or connect an approved Indian transit/POI dataset). property25 never fabricates stations, schools, hospitals, or commute times.",
      items: [],
      fetchedAt,
    };
  }

  try {
    const raw = await provider.fetchNearby(query);
    const items = normalizeAndDeduplicatePois(
      raw,
      { latitude: query.latitude, longitude: query.longitude },
      {
        categories: query.categories,
        maxRadiusKm: query.radiusKm ?? 5,
        limit: query.limit ?? 30,
      }
    );

    return {
      providerConfigured: true,
      providerId: provider.providerId,
      providerStatus: "CONFIGURED",
      sourceNotice:
        items.length > 0
          ? `Showing ${items.length} verified nearby places from ${provider.providerId}. Distances are straight-line geodesic unless a routing provider is connected.`
          : `Connected to ${provider.providerId}, but no verified places matched within ${query.radiusKm ?? 5} km.`,
      items,
      fetchedAt,
    };
  } catch {
    return {
      providerConfigured: true,
      providerId: provider.providerId,
      providerStatus: "PROVIDER_ERROR",
      sourceNotice:
        "Nearby places provider is temporarily unreachable. Property listings remain unaffected.",
      items: [],
      fetchedAt,
    };
  }
}
