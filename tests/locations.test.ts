import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockedPrisma, databaseConfigured } = vi.hoisted(() => ({
  mockedPrisma: {
    $transaction: vi.fn(),
    city: { findMany: vi.fn(), findFirst: vi.fn() },
    searchRegion: { findMany: vi.fn(), findFirst: vi.fn() },
    locality: { findMany: vi.fn(), findFirst: vi.fn() },
    subLocality: { findFirst: vi.fn() },
    locationAlias: { findFirst: vi.fn() },
  },
  databaseConfigured: vi.fn(),
}));

vi.mock("@/lib/db/client", () => ({
  prisma: mockedPrisma,
  isDatabaseConfigured: databaseConfigured,
}));

import { AuthorizationError, GUEST_ACTOR } from "@/lib/auth/session";
import type { AuthorizationActor } from "@/lib/auth/rbac";
import {
  createAdminLocation,
  deleteOrDeactivateAdminLocation,
  LocationConflictError,
  resolveLocation,
  searchCities,
  searchLocalities,
} from "@/modules/locations/service";
import {
  SEED_INDIAN_CITIES,
  SEED_INDIAN_STATES,
  SEED_SEARCH_REGIONS,
} from "@/modules/locations/seed-data";
import {
  cityInputSchema,
  localityInputSchema,
  normalizeLocationAliasText,
} from "@/validations/locations";

const adminActor: AuthorizationActor = {
  userId: "admin-1",
  roles: ["ADMIN"],
  organizations: [],
  isAuthenticated: true,
};

describe("India Location Hierarchy, Aliases & Validation (Prompt 05)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    databaseConfigured.mockReturnValue(true);
  });

  it("defines all 12 required initial Indian cities with accurate State/UT parents and Delhi NCR region", () => {
    const cityNames = SEED_INDIAN_CITIES.map((c) => c.name);
    expect(cityNames).toEqual(
      expect.arrayContaining([
        "Delhi",
        "Gurugram",
        "Noida",
        "Greater Noida",
        "Ghaziabad",
        "Faridabad",
        "Mumbai",
        "Pune",
        "Bengaluru",
        "Hyderabad",
        "Chennai",
        "Ahmedabad",
      ])
    );

    const stateByCode = new Map(SEED_INDIAN_STATES.map((s) => [s.code, s]));
    expect(stateByCode.get("DL")?.type).toBe("UNION_TERRITORY");
    expect(SEED_INDIAN_CITIES.find((c) => c.name === "Gurugram")?.stateCode).toBe("HR");
    expect(SEED_INDIAN_CITIES.find((c) => c.name === "Noida")?.stateCode).toBe("UP");
    expect(SEED_INDIAN_CITIES.find((c) => c.name === "Bengaluru")?.stateCode).toBe("KA");

    const ncr = SEED_SEARCH_REGIONS.find((r) => r.code === "DELHI_NCR");
    expect(ncr?.citySlugs).toEqual(
      expect.arrayContaining([
        "delhi",
        "gurugram",
        "noida",
        "greater-noida",
        "ghaziabad",
        "faridabad",
      ])
    );
  });

  it("validates coordinates, pincodes, and alias normalization strictly", () => {
    expect(normalizeLocationAliasText("  Delhi-NCR! ")).toBe("delhi ncr");
    expect(normalizeLocationAliasText("Gurgaon")).toBe("gurgaon");

    // Unpaired latitude without longitude must fail
    expect(
      cityInputSchema.safeParse({
        stateId: "cly1234567890abcdefghijk1",
        name: "Jaipur",
        slug: "jaipur",
        latitude: 26.9124,
      }).success
    ).toBe(false);

    // Out of range coordinates must fail
    expect(
      cityInputSchema.safeParse({
        stateId: "cly1234567890abcdefghijk1",
        name: "Jaipur",
        slug: "jaipur",
        latitude: 120,
        longitude: 75.7873,
      }).success
    ).toBe(false);

    // Invalid Indian pincode (starts with 0 or wrong length) must fail
    expect(
      localityInputSchema.safeParse({
        cityId: "cly1234567890abcdefghijk1",
        name: "Malviya Nagar",
        slug: "malviya-nagar-jaipur",
        pincode: "012345",
      }).success
    ).toBe(false);

    // Valid locality with empty optional coordinates passes
    expect(
      localityInputSchema.safeParse({
        cityId: "cly1234567890abcdefghijk1",
        name: "Malviya Nagar",
        slug: "malviya-nagar-jaipur",
        pincode: "302017",
      }).success
    ).toBe(true);
  });

  it("Test C: prevents duplicate canonical cities, blocks unauthorized mutations, and blocks deleting referenced cities", async () => {
    await expect(
      createAdminLocation(GUEST_ACTOR, "CITY", {})
    ).rejects.toBeInstanceOf(AuthorizationError);

    const tx = {
      state: {
        findUnique: vi.fn().mockResolvedValue({ id: "cly1234567890abcdefghijk1" }),
      },
      city: {
        findFirst: vi.fn().mockResolvedValue({ id: "city-existing" }),
      },
    };
    mockedPrisma.$transaction.mockImplementation(((cb: (client: typeof tx) => unknown) =>
      cb(tx)) as never);

    await expect(
      createAdminLocation(adminActor, "CITY", {
        stateId: "cly1234567890abcdefghijk1",
        name: "Gurugram",
        slug: "gurugram",
      })
    ).rejects.toBeInstanceOf(LocationConflictError);

    const delTx = {
      city: {
        findUnique: vi.fn().mockResolvedValue({
          id: "city-ggn",
          name: "Gurugram",
          isActive: true,
          _count: { localities: 4, legacyLocations: 1 },
        }),
        delete: vi.fn(),
        update: vi.fn().mockResolvedValue({ id: "city-ggn", isActive: false }),
      },
      auditLog: { create: vi.fn() },
    };
    mockedPrisma.$transaction.mockImplementation(((cb: (client: typeof delTx) => unknown) =>
      cb(delTx)) as never);

    await expect(
      deleteOrDeactivateAdminLocation(adminActor, "CITY", "city-ggn", "DELETE")
    ).rejects.toBeInstanceOf(LocationConflictError);
    expect(delTx.city.delete).not.toHaveBeenCalled();

    const deactivated = await deleteOrDeactivateAdminLocation(
      adminActor,
      "CITY",
      "city-ggn",
      "DEACTIVATE"
    );
    expect(deactivated).toMatchObject({ isActive: false });
  });

  it("resolves aliases (Gurgaon -> Gurugram, NCR -> Delhi NCR) and searches localities within resolved cities/regions", async () => {
    mockedPrisma.searchRegion.findFirst.mockResolvedValue(null);
    mockedPrisma.city.findFirst.mockResolvedValue(null);
    mockedPrisma.locality.findFirst.mockResolvedValue(null);
    mockedPrisma.subLocality.findFirst.mockResolvedValue(null);
    mockedPrisma.locationAlias.findFirst.mockResolvedValue({
      alias: "Gurgaon",
      city: {
        id: "city-ggn",
        name: "Gurugram",
        slug: "gurugram",
        isActive: true,
        state: {
          id: "st-hr",
          code: "HR",
          name: "Haryana",
          slug: "haryana",
          type: "STATE",
          country: { id: "c-in", code: "IN", name: "India", slug: "india" },
        },
      },
    });

    const resolved = await resolveLocation("Gurgaon");
    expect(resolved.found).toBe(true);
    expect(resolved.kind).toBe("CITY");
    expect(resolved.matchedViaAlias).toBe("Gurgaon");
    expect(resolved.canonical?.name).toBe("Gurugram");

    // searchCities surfaces matchedAlias without duplicating city
    mockedPrisma.city.findMany.mockResolvedValue([
      {
        id: "city-ggn",
        name: "Gurugram",
        slug: "gurugram",
        administrativeDistrict: "Gurugram",
        isPopular: true,
        aliases: [{ alias: "Gurgaon", normalizedAlias: "gurgaon" }],
        state: {
          name: "Haryana",
          code: "HR",
          country: { code: "IN" },
        },
      },
    ]);
    mockedPrisma.searchRegion.findMany.mockResolvedValue([]);

    const citySearch = await searchCities("Gurgaon");
    expect(citySearch.items).toHaveLength(1);
    expect(citySearch.items[0]?.name).toBe("Gurugram");
    expect(citySearch.items[0]?.matchedAlias).toBe("Gurgaon");

    // searchLocalities scoped by resolved city
    mockedPrisma.locality.findMany.mockResolvedValue([
      {
        id: "loc-gcr",
        name: "Golf Course Road",
        slug: "golf-course-road-gurugram",
        district: null,
        pincode: null,
        isPopular: true,
        city: {
          id: "city-ggn",
          name: "Gurugram",
          slug: "gurugram",
          state: { name: "Haryana" },
        },
        aliases: [],
        subLocalities: [],
      },
    ]);

    const locSearch = await searchLocalities("Gurgaon", "Golf");
    expect(locSearch.items).toHaveLength(1);
    expect(locSearch.items[0]?.localityName).toBe("Golf Course Road");
    expect(locSearch.items[0]?.cityName).toBe("Gurugram");
  });
});
