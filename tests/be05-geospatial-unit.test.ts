import { describe, expect, it } from "vitest";
import {
  calculateHaversineKm,
  formatGeoDistance,
  isPointInPolygon,
  isValidGeoJsonPoint,
  isValidLatLng,
  parsePolygonParam,
  resolvePublicMapLocation,
  serializePolygonParam,
  toGeoJsonPoint,
  validateGeoBounds,
  validateGeoPolygon,
  validateGeoRadius,
} from "@/lib/maps/geo-validation";
import { computeSuperclusters, type ClusterablePin } from "@/lib/maps/clustering";
import { getMapProviderConfig } from "@/lib/maps/provider-config";
import {
  isCachedPoiFresh,
  normalizeAndDeduplicatePois,
  queryVerifiedNearbyPlaces,
  type NearbyPlacesProvider,
  type RawProviderPoi,
} from "@/lib/maps/poi-provider";
import { getVerifiedRouteEstimate } from "@/lib/maps/routing-provider";
import { formatMapMarkerPriceLabel } from "@/components/search/search-map-view";
import type { PropertySummary } from "@/types";

describe("BE-05 Phase 43 — Geographic Validation, GeoJSON, Clustering, Privacy & POI Engine", () => {
  it("1–5. validates WGS84 coordinates, rejects invalid lat/lng & Null Island [0,0], and enforces GeoJSON [lng, lat] order", () => {
    expect(isValidLatLng(12.9698, 77.75)).toBe(true);
    expect(isValidLatLng(91, 77.75)).toBe(false);
    expect(isValidLatLng(-90.1, 77.75)).toBe(false);
    expect(isValidLatLng(12.96, 181)).toBe(false);
    expect(isValidLatLng(12.96, -180.5)).toBe(false);
    expect(isValidLatLng(Number.NaN, 77.75)).toBe(false);
    expect(isValidLatLng(null, undefined)).toBe(false);
    expect(isValidLatLng(0, 0)).toBe(false);

    const pt = toGeoJsonPoint(12.9698, 77.75);
    expect(pt).toEqual({
      type: "Point",
      coordinates: [77.75, 12.9698], // Strictly [longitude, latitude]
    });
    expect(isValidGeoJsonPoint(pt)).toBe(true);
    expect(toGeoJsonPoint(0, 0)).toBeNull();
    expect(isValidGeoJsonPoint({ type: "Point", coordinates: [0, 0] })).toBe(false);
    expect(isValidGeoJsonPoint({ type: "Point", coordinates: [77.75, 95] })).toBe(false);
  });

  it("6–8. validates bounding boxes, rejects inverted/oversized bounds, and flags antimeridian crossing", () => {
    const valid = validateGeoBounds({
      minLat: 12.85,
      minLng: 77.5,
      maxLat: 13.1,
      maxLng: 77.85,
    });
    expect(valid.valid).toBe(true);
    if (valid.valid) {
      expect(valid.crossesAntimeridian).toBe(false);
    }

    const invertedLat = validateGeoBounds({
      minLat: 13.2,
      minLng: 77.5,
      maxLat: 12.8,
      maxLng: 77.8,
    });
    expect(invertedLat.valid).toBe(false);

    const oversized = validateGeoBounds({
      minLat: -40,
      minLng: 20,
      maxLat: 50,
      maxLng: 130,
    });
    expect(oversized.valid).toBe(false);

    const antimeridian = validateGeoBounds({
      minLat: 10,
      minLng: 170,
      maxLat: 20,
      maxLng: -170,
    });
    expect(antimeridian.valid).toBe(true);
    if (antimeridian.valid) {
      expect(antimeridian.crossesAntimeridian).toBe(true);
    }
  });

  it("9–10. enforces deterministic privacy-safe public coordinates and truthful price pill formatting", () => {
    const a1 = resolvePublicMapLocation({
      entityId: "prop-whitefield-1",
      latitude: 12.96984,
      longitude: 77.75001,
      precision: "APPROXIMATE_PUBLIC",
    });
    const a2 = resolvePublicMapLocation({
      entityId: "prop-whitefield-1",
      latitude: 12.96984,
      longitude: 77.75001,
      precision: "APPROXIMATE_PUBLIC",
    });
    expect(a1).not.toBeNull();
    expect(a1).toEqual(a2); // Deterministic across reloads (no random jitter)
    expect(a1?.lat).not.toBe(12.96984); // Never reveals raw private coordinate
    expect(a1?.precision).toBe("APPROXIMATE_PUBLIC");

    const exact = resolvePublicMapLocation({
      entityId: "proj-1",
      latitude: 12.96984,
      longitude: 77.75001,
      precision: "EXACT_PUBLIC",
    });
    expect(exact?.lat).toBe(12.96984);
    expect(exact?.lng).toBe(77.75001);

    const baseProp = {
      id: "p1",
      price: 42000000,
      transactionType: "BUY",
      listingPurposeCode: "BUY",
    } as PropertySummary;
    expect(formatMapMarkerPriceLabel(baseProp)).toBe("₹4.2 Cr");
    expect(
      formatMapMarkerPriceLabel({
        ...baseProp,
        price: 68000,
        transactionType: "RENT",
        listingPurposeCode: "RENT",
      })
    ).toBe("₹68,000/mo");
    expect(formatMapMarkerPriceLabel({ ...baseProp, price: 0 })).toBe(
      "Price on Request"
    );
  });

  it("11. computes Haversine geodesic distance accurately and validates radius limits", () => {
    // Whitefield (12.9698, 77.75) to Indiranagar (12.9719, 77.6412) is ~11.8 km straight-line
    const km = calculateHaversineKm(12.9698, 77.75, 12.9719, 77.6412);
    expect(km).toBeGreaterThan(11.0);
    expect(km).toBeLessThan(12.5);

    expect(validateGeoRadius({ lat: 12.97, lng: 77.75, radiusKm: 5 }).valid).toBe(true);
    expect(validateGeoRadius({ lat: 12.97, lng: 77.75, radiusKm: 0 }).valid).toBe(false);
    expect(validateGeoRadius({ lat: 12.97, lng: 77.75, radiusKm: 150 }).valid).toBe(false);
    expect(validateGeoRadius({ lat: 0, lng: 0, radiusKm: 5 }).valid).toBe(false);
  });

  it("12–14. validates polygons, normalizes CCW closed GeoJSON rings, checks inclusion/exclusion, and rejects self-intersecting/oversized shapes", () => {
    const box = [
      { lat: 12.9, lng: 77.6 },
      { lat: 12.9, lng: 77.8 },
      { lat: 13.05, lng: 77.8 },
      { lat: 13.05, lng: 77.6 },
    ];
    const check = validateGeoPolygon(box);
    expect(check.valid).toBe(true);
    if (check.valid) {
      const ring = check.geoJson.coordinates[0]!;
      expect(ring[0]).toEqual(ring[ring.length - 1]); // Closed GeoJSON ring
      expect(ring[0]![0]).toBeGreaterThan(70); // Longitude first!
      expect(isPointInPolygon(12.9698, 77.75, check.points)).toBe(true); // Inside (Whitefield)
      expect(isPointInPolygon(12.9, 77.7, check.points)).toBe(true); // Boundary edge
      expect(isPointInPolygon(19.0176, 72.815, check.points)).toBe(false); // Outside (Mumbai)

      // URL roundtrip
      const encoded = serializePolygonParam(check.points);
      const reparsed = parsePolygonParam(encoded);
      expect(reparsed && reparsed.valid).toBe(true);
    }

    // Reject <3 points
    expect(validateGeoPolygon([{ lat: 12.9, lng: 77.6 }, { lat: 13.0, lng: 77.7 }]).valid).toBe(false);

    // Reject self-intersecting bowtie polygon
    const bowtie = [
      { lat: 12.9, lng: 77.6 },
      { lat: 13.05, lng: 77.8 },
      { lat: 13.05, lng: 77.6 },
      { lat: 12.9, lng: 77.8 },
    ];
    const bowtieRes = validateGeoPolygon(bowtie);
    expect(bowtieRes.valid).toBe(false);
    if (!bowtieRes.valid) {
      expect(bowtieRes.error).toMatch(/cross/i);
    }

    // Reject oversized continent polygon
    const huge = [
      { lat: 5, lng: 60 },
      { lat: 5, lng: 100 },
      { lat: 38, lng: 100 },
      { lat: 38, lng: 60 },
    ];
    expect(validateGeoPolygon(huge).valid).toBe(false);
  });

  it("15. computes accurate Supercluster counts at low zoom and expands individual pins at high zoom", () => {
    const pins: ClusterablePin[] = [
      { id: "wf-1", lat: 12.9698, lng: 77.75, label: "Villa", priceLabel: "₹4.2 Cr", kind: "property" },
      { id: "wf-2", lat: 12.9704, lng: 77.7506, label: "Plot", priceLabel: "₹1.65 Cr", kind: "property" },
      { id: "wf-3", lat: 12.9692, lng: 77.7495, label: "Studio", priceLabel: "₹24K/mo", kind: "property" },
      { id: "mum-1", lat: 19.0176, lng: 72.815, label: "Sky Residence", priceLabel: "₹8.5 Cr", kind: "property" },
    ];

    const indiaBounds = { minLat: 8, minLng: 68, maxLat: 35, maxLng: 97 };
    const lowZoom = computeSuperclusters(pins, indiaBounds, 5);
    const wfCluster = lowZoom.find((n) => n.type === "cluster");
    expect(wfCluster).toBeDefined();
    if (wfCluster && wfCluster.type === "cluster") {
      expect(wfCluster.count).toBe(3);
      expect(wfCluster.leafIds).toHaveLength(3);
    }

    const highZoom = computeSuperclusters(pins, { minLat: 12.9, minLng: 77.7, maxLat: 13.05, maxLng: 77.8 }, 16);
    expect(highZoom.filter((n) => n.type === "point")).toHaveLength(3);
  });

  it("16–20. normalizes POIs without merging distinct places, handles provider failure, enforces cache TTL, and formats transparent distances", async () => {
    const rawPois: RawProviderPoi[] = [
      {
        providerId: "official_metro",
        providerPlaceId: "metro-1",
        name: "Whitefield (Kadugodi) Metro",
        category: "TRANSIT",
        subCategory: "Metro Station",
        latitude: 12.9958,
        longitude: 77.7576,
        operationalStatus: "OPERATIONAL",
        sourceAttribution: "BMRCL Dataset",
      },
      // Duplicate exact provider + placeId -> deduped
      {
        providerId: "official_metro",
        providerPlaceId: "metro-1",
        name: "Whitefield (Kadugodi) Metro",
        category: "TRANSIT",
        subCategory: "Metro Station",
        latitude: 12.9958,
        longitude: 77.7576,
        sourceAttribution: "BMRCL Dataset",
      },
      // Distinct place with same name but different placeId -> preserved!
      {
        providerId: "official_metro",
        providerPlaceId: "metro-2",
        name: "Whitefield (Kadugodi) Metro",
        category: "TRANSIT",
        subCategory: "Metro Gate 2",
        latitude: 12.9965,
        longitude: 77.758,
        sourceAttribution: "BMRCL Dataset",
      },
      // Invalid coordinate -> dropped
      {
        providerId: "official_metro",
        providerPlaceId: "bad-1",
        name: "Invalid Station",
        category: "TRANSIT",
        subCategory: "Metro",
        latitude: 0,
        longitude: 0,
        sourceAttribution: "Bad Source",
      },
    ];

    const normalized = normalizeAndDeduplicatePois(rawPois, {
      latitude: 12.9698,
      longitude: 77.75,
    });
    expect(normalized).toHaveLength(2);
    expect(normalized[0]!.distanceBasis).toBe("STRAIGHT_LINE");
    expect(normalized[0]!.travelMinutes).toBeNull(); // Never fabricated!

    // Provider error handling
    const failingProvider: NearbyPlacesProvider = {
      providerId: "mock_failing",
      isConfigured: true,
      async fetchNearby() {
        throw new Error("Simulated upstream timeout");
      },
    };
    const errRes = await queryVerifiedNearbyPlaces(
      { latitude: 12.9698, longitude: 77.75 },
      failingProvider
    );
    expect(errRes.providerStatus).toBe("PROVIDER_ERROR");
    expect(errRes.items).toEqual([]);

    // Cache expiry validation
    expect(isCachedPoiFresh(new Date(Date.now() + 60_000))).toBe(true);
    expect(isCachedPoiFresh(new Date(Date.now() - 1000))).toBe(false);

    // Distance formatting & unconfigured routing honesty
    expect(formatGeoDistance(0.65, "STRAIGHT_LINE")).toBe("Approx. 650 m (straight-line)");
    expect(formatGeoDistance(1.8, "STRAIGHT_LINE")).toBe("Approx. 1.8 km (straight-line)");
    expect(formatGeoDistance(2.1, "WALKING")).toBe("2.1 km walking route");

    const routeRes = await getVerifiedRouteEstimate(
      {
        originLat: 12.9698,
        originLng: 77.75,
        destinationLat: 12.9958,
        destinationLng: 77.7576,
        mode: "DRIVING",
      },
      {}
    );
    expect(routeRes.configured).toBe(false);
    expect(routeRes.durationMinutes).toBeNull();

    // Map provider config check
    expect(getMapProviderConfig({}).providerId).toBe("osm_dev");
    expect(getMapProviderConfig({}).isCommercialProductionReady).toBe(false);
    expect(
      getMapProviderConfig({
        NEXT_PUBLIC_MAP_PROVIDER: "maptiler",
        NEXT_PUBLIC_MAP_API_KEY: "mt_live_1234567890",
      }).isCommercialProductionReady
    ).toBe(true);
  });
});
