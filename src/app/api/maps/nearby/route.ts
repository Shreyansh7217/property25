import { NextResponse } from "next/server";
import { connectToMongoDB, isMongoConfigured } from "@/lib/db/mongodb";
import {
  calculateHaversineKm,
  isValidLatLng,
  validateGeoRadius,
} from "@/lib/maps/geo-validation";
import {
  isCachedPoiFresh,
  queryVerifiedNearbyPlaces,
  resolveNearbyPlacesProvider,
  type PoiCategory,
} from "@/lib/maps/poi-provider";
import { LocalityPoiModel } from "@/models/LocalityPoi";
import { trustedClientAddress } from "@/lib/auth/csrf";
import type { LocalityPoiItemDto } from "@/lib/locality/intelligence-engine";

export const dynamic = "force-dynamic";

const ALLOWED_CATEGORIES = new Set<PoiCategory>([
  "TRANSIT",
  "SCHOOL",
  "HOSPITAL",
  "SHOPPING_PARK",
]);

// Lightweight in-memory sliding window rate limit to prevent proxy abuse (BE-05 Phase 40)
const nearbyRateBuckets = new Map<string, { count: number; resetAt: number }>();
const MAX_REQUESTS_PER_MINUTE = 45;

function checkNearbyRateLimit(ip: string): boolean {
  const now = Date.now();
  const bucket = nearbyRateBuckets.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    nearbyRateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (bucket.count >= MAX_REQUESTS_PER_MINUTE) {
    return false;
  }
  bucket.count += 1;
  return true;
}

/**
 * GET /api/maps/nearby?lat=...&lng=...&radiusKm=3&categories=TRANSIT,SCHOOL,HOSPITAL,SHOPPING_PARK&localityId=...
 *
 * Provider-neutral Nearby Facilities & Transit endpoint (BE-05 Phases 25–30, 40–41).
 * - Strictly validates coordinates & radius (max 15 km).
 * - Checks legally fresh `locality_pois` cached records first when DB is available.
 * - Falls back to configured licensed provider (`GOOGLE_PLACES_API_KEY`) or returns an
 *   honest `UNCONFIGURED` status with zero fabricated places.
 */
export async function GET(request: Request) {
  const clientIp = trustedClientAddress(request);
  if (!checkNearbyRateLimit(clientIp)) {
    return NextResponse.json(
      {
        error: "RATE_LIMITED",
        message: "Too many nearby place requests. Please wait a minute and try again.",
      },
      { status: 429, headers: { "Cache-Control": "no-store" } }
    );
  }

  const url = new URL(request.url);
  const lat = Number(url.searchParams.get("lat"));
  const lng = Number(url.searchParams.get("lng"));
  const rawRadius = url.searchParams.get("radiusKm");
  const radiusKm = rawRadius ? Number(rawRadius) : 3;
  const localityId = url.searchParams.get("localityId")?.trim() || null;

  if (!isValidLatLng(lat, lng)) {
    return NextResponse.json(
      {
        error: "INVALID_COORDINATES",
        message: "Valid WGS84 lat and lng query parameters are required.",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const radiusCheck = validateGeoRadius({
    lat,
    lng,
    radiusKm: Math.min(Number.isFinite(radiusKm) ? radiusKm : 3, 15),
  });
  if (!radiusCheck.valid) {
    return NextResponse.json(
      {
        error: "INVALID_RADIUS",
        message: radiusCheck.error,
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const rawCategories = url.searchParams.get("categories");
  const categories: PoiCategory[] = rawCategories
    ? rawCategories
        .split(",")
        .map((c) => c.trim().toUpperCase())
        .filter((c): c is PoiCategory => ALLOWED_CATEGORIES.has(c as PoiCategory))
    : ["TRANSIT", "SCHOOL", "HOSPITAL", "SHOPPING_PARK"];

  // 1. Check legally fresh cached locality_pois records if MongoDB is connected
  if (isMongoConfigured()) {
    try {
      await connectToMongoDB();
      const now = new Date();
      const cachedDocs = await LocalityPoiModel.find({
        ...(localityId ? { localityId } : {}),
        category: { $in: categories },
        expiresAt: { $gt: now },
        locationPoint: {
          $geoWithin: {
            $centerSphere: [[lng, lat], radiusCheck.query.radiusKm / 6371.0088],
          },
        },
      })
        .limit(40)
        .lean();

      const freshCached: LocalityPoiItemDto[] = cachedDocs
        .filter((doc) => isCachedPoiFresh(doc.expiresAt, now) && isValidLatLng(doc.latitude, doc.longitude))
        .map((doc) => ({
          id: doc.id,
          name: doc.name,
          category: doc.category,
          subCategory: doc.subCategory,
          addressLabel: doc.addressLabel,
          distanceKm: calculateHaversineKm(lat, lng, doc.latitude, doc.longitude),
          distanceBasis: "STRAIGHT_LINE" as const,
          travelMinutes: null,
          travelMode: null,
          operationalStatus: doc.operationalStatus ?? null,
          latitude: doc.latitude,
          longitude: doc.longitude,
          sourceAttribution: doc.sourceAttribution,
        }))
        .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));

      if (freshCached.length > 0) {
        return NextResponse.json(
          {
            providerConfigured: true,
            providerId: cachedDocs[0]?.providerId ?? "verified_dataset",
            providerStatus: "CONFIGURED",
            sourceNotice: `Showing ${freshCached.length} verified nearby facilities within ${radiusCheck.query.radiusKm} km (straight-line geodesic distance).`,
            items: freshCached,
            fetchedAt: now.toISOString(),
          },
          { status: 200, headers: { "Cache-Control": "public, max-age=300" } }
        );
      }
    } catch {
      // Fall through cleanly to provider resolution
    }
  }

  // 2. Query configured external provider or return honest UNCONFIGURED response
  const provider = resolveNearbyPlacesProvider();
  const response = await queryVerifiedNearbyPlaces(
    {
      latitude: lat,
      longitude: lng,
      radiusKm: radiusCheck.query.radiusKm,
      categories,
      localityId,
    },
    provider
  );

  return NextResponse.json(response, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}
