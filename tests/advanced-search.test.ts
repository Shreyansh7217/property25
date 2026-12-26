import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockedPrisma,
  databaseConfigured,
  mockedGetCurrentActor,
  mockedResolveLocation,
} = vi.hoisted(() => ({
  mockedPrisma: {
    $transaction: vi.fn(),
    propertyCategoryDefinition: { findFirst: vi.fn(), findUnique: vi.fn() },
    propertyTypeDefinition: { findFirst: vi.fn(), findUnique: vi.fn() },
    listingPurpose: { findUnique: vi.fn() },
    propertyAmenity: { findMany: vi.fn() },
    propertyTypeField: { findMany: vi.fn() },
    searchFilterConfiguration: { findMany: vi.fn(), count: vi.fn() },
    searchConfigRevision: { findMany: vi.fn(), findFirst: vi.fn() },
    searchPreset: { findMany: vi.fn(), findUnique: vi.fn() },
    locality: { findMany: vi.fn(), findFirst: vi.fn() },
    property: { count: vi.fn(), findMany: vi.fn() },
    savedSearch: { findMany: vi.fn(), count: vi.fn(), findFirst: vi.fn() },
    auditLog: { create: vi.fn() },
  },
  databaseConfigured: vi.fn(),
  mockedGetCurrentActor: vi.fn(),
  mockedResolveLocation: vi.fn(),
}));

vi.mock("@/lib/db/client", () => ({
  prisma: mockedPrisma,
  isDatabaseConfigured: databaseConfigured,
}));

vi.mock("@/lib/auth/session", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    getCurrentActor: mockedGetCurrentActor,
  };
});

vi.mock("@/modules/locations/service", async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    resolveLocation: mockedResolveLocation,
  };
});

import { GUEST_ACTOR, type AuthorizationActor } from "@/lib/auth/session";
import { GET as publicPropertiesSearchRoute } from "@/app/api/search/properties/route";
import { GET as publicFiltersRoute } from "@/app/api/search/filters/route";
import { GET as publicPresetsRoute } from "@/app/api/search/presets/route";
import {
  GET as getSavedSearchesRoute,
  POST as postSavedSearchRoute,
} from "@/app/api/account/saved-searches/route";
import { DELETE as deleteSavedSearchRoute } from "@/app/api/account/saved-searches/[id]/route";
import {
  GET as adminGetFiltersRoute,
  PUT as adminSaveFiltersDraftRoute,
} from "@/app/api/admin/search/filters/route";
import { POST as adminPublishFiltersRoute } from "@/app/api/admin/search/filters/publish/route";
import { POST as adminCreatePresetRoute } from "@/app/api/admin/search/presets/route";
import {
  buildOfflineSearchFilters,
  pruneIncompatibleFilters,
} from "@/modules/search/filter-resolver";
import {
  compileAdvancedPropertyOrderBy,
  compileAdvancedPropertyWhere,
  resolveSearchLocationScope,
} from "@/modules/search/query-compiler";
import { executeAdvancedPropertySearch } from "@/modules/search/service";
import { cmsSectionSchema } from "@/validations/cms";
import {
  parseAdvancedSearchUrl,
  serializeAdvancedSearchUrl,
} from "@/validations/search-config";

const buyerActor: AuthorizationActor = {
  userId: "buyer-1",
  roles: ["BUYER"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "BUYER",
};

const adminActor: AuthorizationActor = {
  userId: "admin-1",
  roles: ["ADMIN"],
  organizations: [],
  isAuthenticated: true,
  activeRole: "ADMIN",
};

describe("Prompt 06 Tests A–G: Advanced Search, Dynamic Filters, Security & Saved Searches", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    databaseConfigured.mockReturnValue(false);
    mockedGetCurrentActor.mockResolvedValue(GUEST_ACTOR);
    mockedResolveLocation.mockResolvedValue({ found: false, matchedViaAlias: null, canonical: null });
    mockedPrisma.propertyAmenity.findMany.mockResolvedValue([]);
    mockedPrisma.searchFilterConfiguration.findMany.mockResolvedValue([]);
    mockedPrisma.searchPreset.findMany.mockResolvedValue([]);
  });

  it("Test A: parses & serializes full advanced search URL parameters accurately", () => {
    const rawParams = {
      purpose: "buy",
      category: "residential",
      type: "apartment",
      city: "gurugram",
      localities: "Sector 54, DLF Phase 4",
      minPrice: "10000000",
      maxPrice: "25000000",
      bhk: "3,4",
      areaMetric: "carpet",
      areaUnit: "SQYD",
      minArea: "200",
      furnishing: "semi_furnished,fully_furnished",
      possession: "ready_to_move",
      age: "0_5",
      floor: "mid,high",
      facing: "east,north_east",
      amenities: "POWER_BACKUP,CCTV_SECURITY",
      postedBy: "owner,builder",
      verifiedOnly: "true",
      hasPhotos: "true",
      recentlyPostedDays: "30",
      dyn_pet_friendly: "true",
      sort: "price_asc",
      page: "2",
    };

    const parsed = parseAdvancedSearchUrl(rawParams);
    expect(parsed.hasFatalError).toBe(false);
    expect(parsed.warnings).toEqual([]);
    expect(parsed.filters.bhk).toEqual([3, 4]);
    expect(parsed.filters.areaUnit).toBe("SQYD");
    expect(parsed.filters.furnishing).toEqual(["SEMI_FURNISHED", "FULLY_FURNISHED"]);
    expect(parsed.filters.amenities).toEqual(["POWER_BACKUP", "CCTV_SECURITY"]);
    expect(parsed.filters.dynamic.pet_friendly).toBe(true);
    expect(parsed.filters.sort).toBe("price_asc");
    expect(parsed.filters.page).toBe(2);

    const url = serializeAdvancedSearchUrl(parsed.filters);
    expect(url).toContain("/properties?");
    expect(url).toContain("purpose=buy");
    expect(url).toContain("city=gurugram");
    expect(url).toContain("bhk=3%2C4");
    expect(url).toContain("areaUnit=SQYD");
    expect(url).toContain("verifiedOnly=true");
    expect(url).toContain("dyn_pet_friendly=true");
    expect(url).toContain("sort=price_asc");
  });

  it("Test A (Negative): rejects minPrice > maxPrice, invalid sort keys, and unsafe XSS tokens with HTTP 400", async () => {
    const badRange = parseAdvancedSearchUrl({
      minPrice: "20000000",
      maxPrice: "5000000",
      sort: "DROP TABLE",
      q: "<script>alert(1)</script>",
    });
    expect(badRange.hasFatalError).toBe(true);
    expect(badRange.warnings.length).toBeGreaterThanOrEqual(3);

    const req = new Request(
      "http://localhost:3000/api/search/properties?minPrice=20000000&maxPrice=5000000"
    );
    const res = await publicPropertiesSearchRoute(req);
    expect(res.status).toBe(400);

    const badSortRes = await publicPropertiesSearchRoute(
      new Request("http://localhost:3000/api/search/properties?sort=invalid_col")
    );
    expect(badSortRes.status).toBe(400);
  });

  it("Test B: resolves context-appropriate filters per category & prunes incompatible criteria cleanly", () => {
    const apartmentSchema = buildOfflineSearchFilters("residential", "apartment", "BUY");
    expect(apartmentSchema.supportsBhk).toBe(true);
    expect(apartmentSchema.supportsFurnishing).toBe(true);
    expect(apartmentSchema.filters.some((f) => f.filterKey === "bhk")).toBe(true);

    const plotSchema = buildOfflineSearchFilters("land-plots", "residential-plot", "BUY");
    expect(plotSchema.supportsPlot).toBe(true);
    expect(plotSchema.supportsBhk).toBe(false);
    expect(plotSchema.defaultAreaMetric).toBe("plot");
    expect(plotSchema.filters.some((f) => f.filterKey === "road_width_ft")).toBe(true);
    expect(plotSchema.filters.some((f) => f.filterKey === "bhk")).toBe(false);

    const pgSchema = buildOfflineSearchFilters("pg-coliving", "unisex-pg", "RENT");
    expect(pgSchema.supportsPg).toBe(true);
    expect(pgSchema.filters.some((f) => f.filterKey === "pg_gender")).toBe(true);
    expect(pgSchema.filters.some((f) => f.filterKey === "pg_food")).toBe(true);

    const officeSchema = buildOfflineSearchFilters("commercial", "office-space", "LEASE");
    expect(officeSchema.supportsCommercial).toBe(true);
    expect(officeSchema.filters.some((f) => f.filterKey === "workstations_min")).toBe(true);

    const parsedApt = parseAdvancedSearchUrl({
      purpose: "buy",
      category: "residential",
      type: "apartment",
      city: "bengaluru",
      minPrice: "5000000",
      bhk: "3",
      furnishing: "semi_furnished",
    }).filters;

    const pruned = pruneIncompatibleFilters(parsedApt, plotSchema);
    expect(pruned.filters.bhk).toEqual([]);
    expect(pruned.filters.furnishing).toEqual([]);
    expect(pruned.filters.city).toBe("bengaluru");
    expect(pruned.filters.minPrice).toBe(5000000);
    expect(pruned.filters.areaMetric).toBe("plot");
    expect(pruned.removedKeys).toEqual(expect.arrayContaining(["bhk", "furnishing"]));
  });

  it("Test C: compiles parameterized Prisma clauses for area unit normalization, geo bounds, alias resolution & sorts", async () => {
    databaseConfigured.mockReturnValue(true);
    mockedResolveLocation.mockResolvedValue({
      found: true,
      dbStatus: "connected",
      matchedViaAlias: "Gurgaon",
      kind: "CITY",
      canonical: {
        id: "city-ggm",
        name: "Gurugram",
        slug: "gurugram",
        city: { id: "city-ggm", name: "Gurugram", slug: "gurugram" },
      },
    });
    mockedPrisma.locality.findMany.mockResolvedValue([
      { name: "DLF Cyber City", slug: "dlf-cyber-city" },
      { name: "Sector 54", slug: "sector-54" },
    ]);

    const filters = parseAdvancedSearchUrl({
      purpose: "buy",
      category: "land-plots",
      type: "residential-plot",
      city: "Gurgaon",
      localities: "Sector 54",
      areaUnit: "SQYD",
      minArea: "200",
      maxArea: "500",
      roadWidthMinFt: "40",
      bounds: "28.4,77.0,28.5,77.15",
      verifiedOnly: "true",
      sort: "area_desc",
    }).filters;

    const locationScope = await resolveSearchLocationScope(filters);
    expect(locationScope.locationValidationError).toBeNull();
    expect(locationScope.canonicalCityName).toBe("Gurugram");
    expect(locationScope.matchedViaAlias).toBe("Gurgaon");

    const schema = buildOfflineSearchFilters("land-plots", "residential-plot", "BUY");
    const where = compileAdvancedPropertyWhere(filters, locationScope, schema);
    const serializedWhere = JSON.stringify(where);

    // 200 sq yd = 1800 sq ft, 500 sq yd = 4500 sq ft
    expect(serializedWhere).toContain("1800");
    expect(serializedWhere).toContain("4500");
    expect(serializedWhere).toContain("40");
    expect(serializedWhere).toContain("28.4");
    expect(serializedWhere).toContain('"isVerified":true');

    const orderBy = compileAdvancedPropertyOrderBy("area_desc", "plot");
    expect(orderBy[0]).toEqual({ plotAreaSqft: { sort: "desc", nulls: "last" } });
    expect(compileAdvancedPropertyOrderBy("price_asc")[0]).toEqual({ price: "asc" });
    expect(compileAdvancedPropertyOrderBy("newest")[0]).toEqual({
      publishedAt: { sort: "desc", nulls: "last" },
    });

    // Reject impossible locality inside wrong city
    mockedPrisma.locality.findFirst.mockResolvedValue({
      name: "Whitefield",
      city: { name: "Bengaluru", slug: "bengaluru" },
    });
    const mismatchFilters = parseAdvancedSearchUrl({
      city: "Gurugram",
      localities: "Whitefield",
    }).filters;
    const mismatchScope = await resolveSearchLocationScope(mismatchFilters);
    expect(mismatchScope.locationValidationError).toContain("Whitefield");
  });

  it("Test D: returns honest 0 live count without fabricated listings when PostgreSQL has 0 properties", async () => {
    databaseConfigured.mockReturnValue(true);
    mockedPrisma.property.count.mockResolvedValue(0);
    mockedPrisma.property.findMany.mockResolvedValue([]);
    mockedPrisma.propertyAmenity.findMany.mockResolvedValue([]);

    const result = await executeAdvancedPropertySearch(
      parseAdvancedSearchUrl({ purpose: "buy", category: "residential" }).filters
    );
    expect(result.totalCount).toBe(0);
    expect(result.items).toEqual([]);
    expect(result.dbStatus).toBe("connected");
    expect(result.statusMessage).toContain("No published live listings");

    const presetRes = await publicPresetsRoute(
      new Request("http://localhost:3000/api/search/presets")
    );
    expect(presetRes.status).toBe(200);
    const presetJson = await presetRes.json();
    expect(Array.isArray(presetJson.presets)).toBe(true);
  });

  it("Test E & F: enforces RBAC & CSRF on admin search routes and keeps Draft configs invisible publicly", async () => {
    databaseConfigured.mockReturnValue(true);

    // Unauthenticated & Buyer blocked from Admin Search Configurator
    mockedGetCurrentActor.mockResolvedValue(GUEST_ACTOR);
    const guestAdminRes = await adminGetFiltersRoute(
      new Request("http://localhost:3000/api/admin/search/filters")
    );
    expect(guestAdminRes.status).toBe(401);

    mockedGetCurrentActor.mockResolvedValue(buyerActor);
    const buyerAdminRes = await adminGetFiltersRoute(
      new Request("http://localhost:3000/api/admin/search/filters")
    );
    expect(buyerAdminRes.status).toBe(403);

    // Cross-origin CSRF rejected
    mockedGetCurrentActor.mockResolvedValue(adminActor);
    const csrfRes = await adminSaveFiltersDraftRoute(
      new Request("http://localhost:3000/api/admin/search/filters", {
        method: "PUT",
        headers: {
          origin: "https://attacker.invalid",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ items: [] }),
      })
    );
    expect(csrfRes.status).toBe(403);

    // Public filter endpoint requests ONLY published rows (`isPublished: true`)
    mockedPrisma.searchFilterConfiguration.findMany.mockResolvedValue([
      {
        id: "cfg-1",
        scopeKey: "BUY:residential:*",
        filterKey: "budget",
        displayLabel: "Published Budget Label",
        helpText: null,
        controlType: "RANGE_BUDGET",
        displayOrder: 1,
        isEnabled: true,
        isVisibleInBasic: true,
        isDefaultExpanded: true,
        defaultValueJson: null,
        quickSelectRangesJson: null,
        allowedOptionValues: [],
        draftConfigJson: { displayLabel: "UNPUBLISHED SECRET DRAFT LABEL" },
        hasUnpublishedDraft: true,
        isPublished: true,
        configVersion: 2,
      },
    ]);

    const pubRes = await publicFiltersRoute(
      new Request("http://localhost:3000/api/search/filters?purpose=buy&category=residential")
    );
    expect(pubRes.status).toBe(200);
    const pubSchema = await pubRes.json();
    const budgetFilter = pubSchema.filters.find((f: { filterKey: string }) => f.filterKey === "budget");
    // Public API MUST serve published label, NEVER draft payload!
    expect(budgetFilter.displayLabel).toBe("Published Budget Label");
    expect(mockedPrisma.searchFilterConfiguration.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ isPublished: true }),
      })
    );

    // Admin Preset endpoint requires same-origin & validates JSON
    const presetDenyRes = await adminCreatePresetRoute(
      new Request("http://localhost:3000/api/admin/search/presets", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ slug: "BAD SLUG!", label: "" }),
      })
    );
    expect(presetDenyRes.status).toBe(400);

    // Admin Publish endpoint validates body & enforces admin:manage_search
    mockedGetCurrentActor.mockResolvedValue(buyerActor);
    const buyerPublishRes = await adminPublishFiltersRoute(
      new Request("http://localhost:3000/api/admin/search/filters/publish", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ purposeCode: "BUY", categorySlug: "residential" }),
      })
    );
    expect(buyerPublishRes.status).toBe(403);

    // SEARCH_PAGE_CONFIG CMS validation
    const validCms = cmsSectionSchema.safeParse({
      key: "search-page-config",
      type: "SEARCH_PAGE_CONFIG",
      heading: "Search Config",
      sortOrder: 0,
      isEnabled: true,
      assetId: null,
      payload: {
        headingTemplate: "{purpose} {type} in {location}",
        introText: "Verified Indian property search.",
        bannerImageUrl: "/images/hero/luxury-living-interior.jpg",
        showBanner: true,
        showFieldReadinessPanel: true,
        showHelpSection: true,
        showCta: true,
      },
    });
    expect(validCms.success).toBe(true);
  });

  it("Test G: authenticated Saved Searches support save/list/delete and block cross-user deletion", async () => {
    databaseConfigured.mockReturnValue(true);

    // Guest blocked (401)
    mockedGetCurrentActor.mockResolvedValue(GUEST_ACTOR);
    const unauthList = await getSavedSearchesRoute();
    expect(unauthList.status).toBe(401);

    // Signed-in buyer saves search
    mockedGetCurrentActor.mockResolvedValue(buyerActor);
    mockedPrisma.savedSearch.count.mockResolvedValue(0);
    mockedPrisma.savedSearch.findMany.mockResolvedValue([]);
    const now = new Date();
    mockedPrisma.$transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        savedSearch: {
          create: vi.fn().mockResolvedValue({
            id: "ss-1",
            userId: "buyer-1",
            name: "3 BHK Whitefield",
            transactionType: "BUY",
            purposeCode: "BUY",
            categorySlug: "residential",
            propertyTypeSlug: "apartment",
            locationSlug: "bengaluru",
            serializedQuery: "/properties?purpose=buy&category=residential&type=apartment&city=bengaluru&bhk=3",
            filters: { purpose: "buy", category: "residential", type: "apartment", city: "bengaluru", bhk: [3] },
            alertFrequency: "DAILY",
            createdAt: now,
            updatedAt: now,
          }),
        },
        auditLog: { create: vi.fn() },
      })
    );

    const createRes = await postSavedSearchRoute(
      new Request("http://localhost:3000/api/account/saved-searches", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          name: "3 BHK Whitefield",
          filters: {
            purpose: "buy",
            category: "residential",
            type: "apartment",
            city: "bengaluru",
            bhk: [3],
          },
          alertFrequency: "DAILY",
        }),
      })
    );
    expect(createRes.status).toBe(201);
    const createdJson = await createRes.json();
    expect(createdJson.id).toBe("ss-1");
    expect(createdJson.serializedQuery).toContain("city=bengaluru");

    // Cross-user delete returns 404 (not found for caller userId)
    mockedPrisma.savedSearch.findFirst.mockResolvedValue(null);
    const delOtherRes = await deleteSavedSearchRoute(
      new Request("http://localhost:3000/api/account/saved-searches/ss-other", {
        method: "DELETE",
        headers: {
          origin: "http://localhost:3000",
          host: "localhost:3000",
        },
      }),
      { params: Promise.resolve({ id: "ss-other" }) }
    );
    expect(delOtherRes.status).toBe(404);
  });
});
