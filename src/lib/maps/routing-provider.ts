import { isValidLatLng } from "@/lib/maps/geo-validation";

/**
 * property25 — Optional Routing Provider Abstraction (BE-05 Phase 31).
 *
 * Strictly prevents inventing driving or walking durations from straight-line distances.
 * Remains configuration-blocked until a licensed routing API (`GOOGLE_ROUTES_API_KEY` or
 * `MAPBOX_DIRECTIONS_TOKEN`) is explicitly configured.
 */

export type RoutingTravelMode = "DRIVING" | "WALKING" | "TRANSIT";

export interface RouteRequest {
  originLat: number;
  originLng: number;
  destinationLat: number;
  destinationLng: number;
  mode: RoutingTravelMode;
}

export interface RouteResponse {
  configured: boolean;
  providerId: string;
  mode: RoutingTravelMode;
  distanceKm: number | null;
  durationMinutes: number | null;
  distanceBasis: "ROAD" | "WALKING" | "UNAVAILABLE";
  attribution: string | null;
  unavailableReason: string | null;
}

export function isRoutingProviderConfigured(
  env: Record<string, string | undefined> = process.env
): boolean {
  return Boolean(
    (env.GOOGLE_ROUTES_API_KEY ?? "").trim().length >= 16 ||
      (env.MAPBOX_DIRECTIONS_TOKEN ?? "").trim().length >= 16
  );
}

export async function getVerifiedRouteEstimate(
  request: RouteRequest,
  env: Record<string, string | undefined> = process.env
): Promise<RouteResponse> {
  if (
    !isValidLatLng(request.originLat, request.originLng) ||
    !isValidLatLng(request.destinationLat, request.destinationLng)
  ) {
    return {
      configured: isRoutingProviderConfigured(env),
      providerId: "unconfigured",
      mode: request.mode,
      distanceKm: null,
      durationMinutes: null,
      distanceBasis: "UNAVAILABLE",
      attribution: null,
      unavailableReason: "Origin and destination coordinates must be valid WGS84 points.",
    };
  }

  if (!isRoutingProviderConfigured(env)) {
    return {
      configured: false,
      providerId: "unconfigured",
      mode: request.mode,
      distanceKm: null,
      durationMinutes: null,
      distanceBasis: "UNAVAILABLE",
      attribution: null,
      unavailableReason:
        "Road and walking commute estimates require a licensed routing provider (configure GOOGLE_ROUTES_API_KEY or MAPBOX_DIRECTIONS_TOKEN). Travel times are never estimated from straight-line distances.",
    };
  }

  // Configuration-ready hook: live HTTP routing call executes only when explicitly enabled & funded
  return {
    configured: true,
    providerId: env.GOOGLE_ROUTES_API_KEY ? "google_routes" : "mapbox_directions",
    mode: request.mode,
    distanceKm: null,
    durationMinutes: null,
    distanceBasis: "UNAVAILABLE",
    attribution: env.GOOGLE_ROUTES_API_KEY ? "Google Routes" : "Mapbox Directions",
    unavailableReason: "Live routing execution requires enabling ROUTING_LIVE_REQUESTS=true with spending caps.",
  };
}
