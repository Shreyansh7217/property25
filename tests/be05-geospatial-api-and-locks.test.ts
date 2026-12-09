import { describe, expect, it, vi } from "vitest";
import { FEATURE_REGISTRY_MAP } from "@/modules/features/registry";
import {
  parseAdvancedSearchUrl,
  serializeAdvancedSearchUrl,
} from "@/validations/search-config";
import { compileAdvancedPropertyWhere } from "@/modules/search/query-compiler";
import { buildOfflineSearchFilters } from "@/modules/search/filter-resolver";

vi.mock("@/lib/db/mongodb", () => ({
  isMongoConfigured: () => false,
  connectToMongoDB: async () => undefined,
}));

describe("BE-05 Phase 44 — Geospatial Search API, Bounds/Polygon/Radius, Nearby API & Lock Preservation", () => {
  it("Tests A & B: parses bounds combined with purpose/category/budget/BHK filters and compiles locationId intersection cleanly", () => {
    const parsed = parseAdvancedSearchUrl({
      purpose: "buy",
      category: "residential",
      minPrice: "10000000",
      maxPrice: "50000000",
      bhk: "3,4",
      bounds: "12.85,77.55,13.08,77.85",
      view: "map",
    });

    expect(parsed.hasFatalError).toBe(false);
    expect(parsed.filters.bounds).toEqual({
      minLat: 12.85,
      minLng: 77.55,
      maxLat: 13.08,
      maxLng: 77.85,
    });
    expect(parsed.filters.view).toBe("map");
    expect(parsed.filters.bhk).toEqual([3, 4]);
    expect(parsed.filters.minPrice).toBe(10000000);

    const url = serializeAdvancedSearchUrl(parsed.filters);
    expect(url).toContain("bounds=12.85000%2C77.55000%2C13.08000%2C77.85000");
    expect(url).toContain("view=map");
    expect(url).toContain("bhk=3%2C4");

    const schema = buildOfflineSearchFilters("residential", null, "BUY");
    const where = compileAdvancedPropertyWhere(
      parsed.filters,
      {
        matchedKind: null,
        canonicalRegionSlug: null,
        canonicalRegionName: null,
        canonicalCityId: null,
        canonicalCitySlug: null,
        canonicalCityName: null,
        regionCityIds: [],
        regionCityNames: [],
        validLocalities: [],
        matchedViaAlias: null,
        locationValidationError: null,
      },
      schema,
      new Date(),
      ["loc-wf", "loc-ind"]
    );

    // Enforces published-only status AND exact spatial locationId intersection
    expect(where.status).toBe("ACTIVE");
    expect(where.deletedAt).toBeNull();
    expect(JSON.stringify(where)).toContain("loc-wf");
    expect(JSON.stringify(where)).toContain("loc-ind");

    // Rejects invalid bounds cleanly
    const badBounds = parseAdvancedSearchUrl({ bounds: "14,77,12,78" });
    expect(badBounds.hasFatalError).toBe(true);
  });

  it("Tests C & D: validates polygon & radius query params and rejects malformed/oversized geometries with HTTP 400 on /api/search/properties", async () => {
    const validPoly = parseAdvancedSearchUrl({
      polygon: "12.90,77.60;12.90,77.80;13.05,77.80;13.05,77.60",
    });
    expect(validPoly.hasFatalError).toBe(false);
    expect(validPoly.filters.polygon).toHaveLength(4);

    const validRadius = parseAdvancedSearchUrl({
      lat: "12.9698",
      lng: "77.75",
      radiusKm: "5",
    });
    expect(validRadius.hasFatalError).toBe(false);
    expect(validRadius.filters.radiusKm).toBe(5);

    const { GET } = await import("@/app/api/search/properties/route");

    // Self-intersecting polygon -> 400
    const badPolyRes = await GET(
      new Request(
        "http://localhost:3005/api/search/properties?polygon=12.9,77.6;13.05,77.8;13.05,77.6;12.9,77.8"
      )
    );
    expect(badPolyRes.status).toBe(400);

    // Oversized radius (>100 km) -> 400
    const badRadiusRes = await GET(
      new Request(
        "http://localhost:3005/api/search/properties?lat=12.97&lng=77.75&radiusKm=500"
      )
    );
    expect(badRadiusRes.status).toBe(400);
  });

  it("Test E: /api/maps/nearby rejects invalid coordinates (400) and returns honest UNCONFIGURED response with zero fabricated places", async () => {
    const { GET } = await import("@/app/api/maps/nearby/route");

    const invalidRes = await GET(
      new Request("http://localhost:3005/api/maps/nearby?lat=0&lng=0")
    );
    expect(invalidRes.status).toBe(400);

    const prevKey = process.env.GOOGLE_PLACES_API_KEY;
    delete process.env.GOOGLE_PLACES_API_KEY;
    try {
      const okRes = await GET(
        new Request(
          "http://localhost:3005/api/maps/nearby?lat=12.9698&lng=77.75&radiusKm=3&categories=TRANSIT,SCHOOL,HOSPITAL"
        )
      );
      expect(okRes.status).toBe(200);
      const json = await okRes.json();
      expect(json.providerConfigured).toBe(false);
      expect(json.providerStatus).toBe("UNCONFIGURED");
      expect(json.items).toEqual([]);
    } finally {
      if (prevKey !== undefined) process.env.GOOGLE_PLACES_API_KEY = prevKey;
    }
  });

  it("Test F (Mandatory Guardrail): ZERO feature registry lock changes across all 27 registered features", () => {
    expect(FEATURE_REGISTRY_MAP.size).toBe(27);
    const activeKeys = Array.from(FEATURE_REGISTRY_MAP.values())
      .filter((f) => f.defaultLaunchState === "ACTIVE")
      .map((f) => f.featureKey)
      .sort();
    expect(activeKeys).toEqual([
      "admin_dashboard_auth",
      "admin_feature_management",
      "admin_media_library",
      "admin_property_management",
      "admin_website_cms",
      "public_website_core",
    ]);

    const lockedCount = Array.from(FEATURE_REGISTRY_MAP.values()).filter(
      (f) => f.defaultLaunchState !== "ACTIVE"
    ).length;
    expect(lockedCount).toBe(21);
    expect(FEATURE_REGISTRY_MAP.get("admin_locations")?.defaultLaunchState).toBe("LOCKED");
    expect(FEATURE_REGISTRY_MAP.get("admin_categories_and_fields")?.defaultLaunchState).toBe("LOCKED");
    expect(FEATURE_REGISTRY_MAP.get("admin_enquiries_and_listing_requests")?.defaultLaunchState).toBe("LOCKED");
    expect(FEATURE_REGISTRY_MAP.get("builder_dashboard")?.defaultLaunchState).toBe("LOCKED");
  });
});
