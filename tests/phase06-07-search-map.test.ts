import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  property: { count: vi.fn(), findMany: vi.fn() },
  location: { findMany: vi.fn() },
}));
vi.mock("@/lib/db/client", async (original) => ({
  ...(await original<object>()),
  isDatabaseConfigured: () => true,
  prisma: db,
}));

import { computeSuperclusters } from "@/lib/maps/clustering";
import { filtersFromResultsUrl, filtersFromSearchUrl } from "@/lib/search/legacy-search-url";
import { resolveGeospatialLocationIds } from "@/modules/search/geo-query";
import { resolvePlaceCentre } from "@/lib/maps/place-centre";
import { getSearchMapGroups } from "@/modules/search/map-service";
import { compileAdvancedPropertyWhere } from "@/modules/search/query-compiler";
import { buildOfflineSearchFilters } from "@/modules/search/filter-resolver";
import { computeSearchRobotsAndCanonical } from "@/modules/seo/service";
import { parseAdvancedSearchUrl } from "@/validations/search-config";
import { parseSearchUrlParams } from "@/validations/search";

beforeEach(() => vi.clearAllMocks());

const noScope = {
  matchedKind: null, canonicalRegionSlug: null, canonicalRegionName: null, canonicalCityId: null,
  canonicalCitySlug: null, canonicalCityName: null, regionCityIds: [], regionCityNames: [],
  validLocalities: [], matchedViaAlias: null, locationValidationError: null,
};

describe("results URLs survive bad input", () => {
  const many = (n: number, prefix: string) => Array.from({ length: n }, (_, i) => `${prefix}${i}`).join(",");
  it.each<Record<string, string>>([
    { city: "a" }, { state: "x" }, { type: "a" }, { category: "b" }, { region: "z" }, { localities: "<b>x" },
    { localities: many(12, "loc") }, { types: many(14, "type") }, { bhk: "0,1,2,3,4,5,6,7,8,9" },
    { subLocality: "<script>" }, { roadWidthMinFt: "900" }, { amenities: many(30, "AM") },
    { city: "x".repeat(200) }, { localities: "y".repeat(200) }, { types: "a" },
  ])("%o", (params) => {
    const { filters, warnings } = parseAdvancedSearchUrl({ ...params, purpose: "rent" });
    expect(filters.purpose).toBe("rent");
    expect(warnings.length).toBeGreaterThan(0);
  });

  it("keeps the valid part of a list", () => {
    expect(parseAdvancedSearchUrl({ localities: "Worli,<b>x" }).filters.localities).toEqual(["Worli"]);
    expect(parseAdvancedSearchUrl({ localities: many(12, "loc") }).filters.localities).toHaveLength(10);
  });

  it("does the same for /search links", () => {
    const parsed = parseSearchUrlParams({ intent: "buy", bhk: "1,2,3,4,5,6,7,8", city: "Pune" });
    expect(parsed.filters.bedrooms).toHaveLength(6);
    expect(parsed.filters.city).toBe("Pune");
  });
});

describe("/search links on the shared results page", () => {
  it("carries every supported filter across", () => {
    const { filters, warnings } = filtersFromSearchUrl({
      intent: "buy", city: "Pune", locality: "Baner", propertyType: "APARTMENT,VILLA", minPrice: "5000000",
      maxPrice: "9000000", bhk: "2,3", status: "READY_TO_MOVE", listedBy: "OWNER", rera: "true", sort: "PRICE_ASC", page: "2", view: "grid",
    });
    expect(warnings).toEqual([]);
    expect(filters).toMatchObject({
      purpose: "buy", category: "residential", city: "Pune", localities: ["Baner"], types: ["apartment", "villa"],
      minPrice: 5000000, maxPrice: 9000000, bhk: [2, 3], possession: ["READY_TO_MOVE"], postedBy: ["OWNER"],
      verifiedOnly: true, sort: "price_asc", page: 2, view: "grid",
    });
  });

  it("maps the other categories", () => {
    expect(filtersFromSearchUrl({ intent: "pg", sharing: "TWIN_SHARING" }).filters).toMatchObject({ purpose: "rent", category: "pg-coliving", pgSharing: ["TWIN_SHARING"] });
    expect(filtersFromSearchUrl({ intent: "plots" }).filters).toMatchObject({ category: "land-plots" });
    const commercial = filtersFromSearchUrl({ intent: "commercial" }).filters;
    expect(commercial.category).toBe("commercial");
    expect(commercial.purpose).toBeUndefined();
  });

  it("says when a filter does not apply instead of dropping it silently", () => {
    expect(filtersFromSearchUrl({ intent: "buy", propertyType: "WAREHOUSE" }).warnings).toHaveLength(1);
    expect(filtersFromSearchUrl({ intent: "plots", status: "READY_TO_MOVE" }).warnings).toHaveLength(1);
  });

  it("reads either address after Back or Forward", () => {
    expect(filtersFromResultsUrl("/search", "intent=rent&city=Noida")).toMatchObject({ purpose: "rent", city: "Noida" });
    expect(filtersFromResultsUrl("/properties", "purpose=rent&city=noida")).toMatchObject({ purpose: "rent", city: "noida" });
  });
});

describe("search scope", () => {
  const schema = buildOfflineSearchFilters("residential", null, "BUY");
  it("keeps an unknown city in the query instead of searching all of India", () => {
    const where = compileAdvancedPropertyWhere(parseAdvancedSearchUrl({ city: "nowhereville" }).filters, noScope, schema);
    expect(JSON.stringify(where)).toContain('"city":{"equals":"nowhereville"');
  });
  it("lets a typed PIN code match", () => {
    const where = compileAdvancedPropertyWhere(parseAdvancedSearchUrl({ locality: "400018" }).filters, { ...noScope, validLocalities: ["400018"] }, schema);
    expect(JSON.stringify(where)).toContain('"pincode":"400018"');
  });
  it("gives an unfiltered address its own canonical", () => {
    const seo = (purpose?: string) => computeSearchRobotsAndCanonical({ basePath: "/properties", purpose, hasFacetedFilters: false, totalCount: 3 });
    expect(seo().canonicalPath).toBe("/properties");
    expect(seo("rent").canonicalPath).toBe("/properties?purpose=rent");
  });
});

describe("map positions", () => {
  const row = (id: string, city: string, locality: string, price: number, extra: object = {}) => ({
    id, price, listingPurposeCode: "BUY", transactionType: "BUY",
    location: { city, locality, latitude: 1.23456, longitude: 6.54321, ...extra },
  });

  it("uses the locality centre, then the city centre, and never a listing's own point", () => {
    expect(resolvePlaceCentre({ city: "Mumbai", locality: "Worli" })).toMatchObject({ precision: "LOCALITY", lat: 19 });
    expect(resolvePlaceCentre({ city: "Mumbai", locality: "Somewhere" })).toMatchObject({ precision: "CITY", label: "Mumbai" });
    expect(resolvePlaceCentre({ city: "Mumbai", locality: "Worli", localityLat: "19.01", localityLng: "72.82" })).toMatchObject({ lat: 19.01 });
    expect(resolvePlaceCentre({ city: "Nowhereville", locality: "X" })).toBeNull();
  });

  it("groups listings with true counts and reports the ones it cannot place", async () => {
    db.property.findMany.mockResolvedValue([
      row("1", "Mumbai", "Worli", 9_000_000), row("2", "Mumbai", "Worli", 7_000_000),
      row("3", "Pune", "Unknown Lane", 0), row("4", "Nowhereville", "X", 5),
    ]);
    const result = await getSearchMapGroups(parseAdvancedSearchUrl({ purpose: "buy" }).filters);
    expect(result.groups.map((g) => [g.label, g.count, g.fromPrice])).toEqual([["Worli, Mumbai", 2, 7_000_000], ["Pune", 1, null]]);
    expect(result).toMatchObject({ totalCount: 3, unmappedCount: 1 });
    expect(JSON.stringify(result)).not.toContain("1.23456");
    expect(JSON.stringify(db.property.findMany.mock.calls[0]![0].select.location.select)).not.toMatch(/"latitude":true.*"subLocality"/);
    expect(db.property.findMany.mock.calls[0]![0].select.location.select).not.toHaveProperty("latitude");
  });

  it("shows no price where rents and sale prices share a marker", async () => {
    db.property.findMany.mockResolvedValue([
      row("1", "Mumbai", "Worli", 9_000_000), { ...row("2", "Mumbai", "Worli", 40_000), listingPurposeCode: "RENT" },
    ]);
    const { groups } = await getSearchMapGroups(parseAdvancedSearchUrl({}).filters);
    expect(groups[0]).toMatchObject({ count: 2, fromPrice: null });
  });

  it("tests an area against place centres, so shrinking it cannot locate a listing", async () => {
    db.location.findMany.mockResolvedValue([{ id: "loc", city: "Mumbai", locality: "Worli", latitude: 19.05, longitude: 72.9 }]);
    const around = (lat: number, lng: number) =>
      resolveGeospatialLocationIds({ bounds: { minLat: lat - 0.01, minLng: lng - 0.01, maxLat: lat + 0.01, maxLng: lng + 0.01 } } as never);
    expect((await around(19.05, 72.9)).matchingLocationIds).toEqual([]);
    expect((await around(19, 72.815)).matchingLocationIds).toEqual(["loc"]);
    expect(db.location.findMany.mock.calls[0]![0].select).not.toHaveProperty("latitude");
  });

  it("adds up listings, not markers, in a cluster", () => {
    const pin = (id: string, lng: number, weight: number) => ({ id, lat: 19, lng, weight, label: id, priceLabel: "", kind: "property" as const });
    const [cluster] = computeSuperclusters([pin("a", 72.8, 7), pin("b", 72.81, 5)], { minLat: 0, minLng: 60, maxLat: 40, maxLng: 100 }, 5);
    expect(cluster).toMatchObject({ type: "cluster", count: 12 });
  });
});
