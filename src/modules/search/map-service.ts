import type { Prisma } from "@/lib/db/types";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import {
  calculateHaversineKm,
  isPointInPolygon,
  validateGeoBounds,
  validateGeoPolygon,
  validateGeoRadius,
  type LatLngPoint,
} from "@/lib/maps/geo-validation";
import { resolvePlaceCentre, type PlaceCentre } from "@/lib/maps/place-centre";
import { mapPropertyToSummary, PUBLIC_PROPERTY_INCLUDE } from "@/modules/properties/service";
import { getSearchFilters } from "@/modules/search/filter-resolver";
import {
  compileAdvancedPropertyOrderBy,
  compileAdvancedPropertyWhere,
  resolveSearchLocationScope,
} from "@/modules/search/query-compiler";
import type { DatabaseConnectionStatus, PropertySummary } from "@/types";
import type { AdvancedPropertySearchFilters } from "@/validations/search-config";

type SpatialFilters = Pick<AdvancedPropertySearchFilters, "bounds" | "polygon" | "lat" | "lng" | "radiusKm">;

/** The requested area as a test on a point, or the reason it cannot be used. */
export function areaTest(filters: SpatialFilters):
  | { type: null; error: null; contains: null; areaSqKm: null }
  | { type: "POLYGON" | "RADIUS" | "BOUNDS"; error: string | null; contains: (p: LatLngPoint) => boolean; areaSqKm: number | null } {
  if (filters.polygon && filters.polygon.length > 0) {
    const check = validateGeoPolygon(filters.polygon);
    return check.valid
      ? { type: "POLYGON", error: null, contains: (p) => isPointInPolygon(p.lat, p.lng, check.points), areaSqKm: check.areaSqKm }
      : { type: "POLYGON", error: check.error, contains: () => false, areaSqKm: null };
  }
  if (filters.lat !== undefined || filters.lng !== undefined || filters.radiusKm !== undefined) {
    const check = validateGeoRadius({ lat: filters.lat, lng: filters.lng, radiusKm: filters.radiusKm });
    return check.valid
      ? {
          type: "RADIUS",
          error: null,
          contains: (p) => calculateHaversineKm(check.query.lat, check.query.lng, p.lat, p.lng) <= check.query.radiusKm + 0.05,
          areaSqKm: null,
        }
      : { type: "RADIUS", error: check.error, contains: () => false, areaSqKm: null };
  }
  if (filters.bounds) {
    const check = validateGeoBounds(filters.bounds);
    if (!check.valid) return { type: "BOUNDS", error: check.error, contains: () => false, areaSqKm: null };
    const { minLat, minLng, maxLat, maxLng } = check.bounds;
    return {
      type: "BOUNDS",
      error: null,
      contains: (p) =>
        p.lat >= minLat &&
        p.lat <= maxLat &&
        (check.crossesAntimeridian ? p.lng >= minLng || p.lng <= maxLng : p.lng >= minLng && p.lng <= maxLng),
      areaSqKm: null,
    };
  }
  return { type: null, error: null, contains: null, areaSqKm: null };
}

const PLACE_SELECT = {
  city: true,
  locality: true,
  localityRef: { select: { latitude: true, longitude: true } },
  cityRef: { select: { latitude: true, longitude: true } },
} as const;

type PlaceRow = {
  city: string;
  locality: string | null;
  localityRef?: { latitude: unknown; longitude: unknown } | null;
  cityRef?: { latitude: unknown; longitude: unknown } | null;
};

const centreOf = (row: PlaceRow) =>
  resolvePlaceCentre({
    city: row.city,
    locality: row.locality,
    localityLat: row.localityRef?.latitude,
    localityLng: row.localityRef?.longitude,
    cityLat: row.cityRef?.latitude,
    cityLng: row.cityRef?.longitude,
  });

export interface SearchMapGroup extends PlaceCentre {
  count: number;
  /** Lowest priced listing here, and whether that figure is a monthly rent. Null when none has a price. */
  fromPrice: number | null;
  monthly: boolean;
}

export interface SearchMapResult {
  groups: SearchMapGroup[];
  totalCount: number;
  /** Listings in places we have no public centre for; they stay in the list view. */
  unmappedCount: number;
  dbStatus: DatabaseConnectionStatus;
}

type MapRow = {
  id: string;
  price: unknown;
  listingPurposeCode: string | null;
  transactionType: string;
  location: PlaceRow | null;
};

const MAX_MAP_ROWS = 5000;

async function compileWhere(filters: AdvancedPropertySearchFilters): Promise<Prisma.PropertyWhereInput> {
  const [schema, scope] = await Promise.all([
    getSearchFilters({
      purposeCode: filters.purpose?.toUpperCase() ?? null,
      categorySlug: filters.category ?? null,
      propertyTypeSlug: filters.type ?? null,
    }),
    resolveSearchLocationScope({
      region: filters.region,
      city: filters.city,
      localities: filters.localities,
      subLocality: filters.subLocality,
    }),
  ]);
  return compileAdvancedPropertyWhere({ ...filters, bounds: undefined }, scope, schema);
}

async function findMapRows(where: Prisma.PropertyWhereInput) {
  return (await prisma.property.findMany({
    where,
    select: {
      id: true,
      price: true,
      listingPurposeCode: true,
      transactionType: true,
      location: { select: PLACE_SELECT },
    },
    orderBy: { id: "asc" },
    take: MAX_MAP_ROWS,
  })) as unknown as MapRow[];
}

const isMonthly = (row: MapRow) => {
  const purpose = row.listingPurposeCode?.toUpperCase();
  return purpose ? purpose === "RENT" || purpose === "LEASE" : row.transactionType === "RENT" || row.transactionType === "PG";
};

export async function getSearchMapGroups(filters: AdvancedPropertySearchFilters): Promise<SearchMapResult> {
  if (!isDatabaseConfigured()) return { groups: [], totalCount: 0, unmappedCount: 0, dbStatus: "unconfigured" };
  try {
    const rows = await findMapRows(await compileWhere(filters));
    const area = areaTest(filters);
    const groups = new Map<string, SearchMapGroup>();
    const mixed = new Set<string>();
    let unmappedCount = 0;
    for (const row of rows) {
      const centre = row.location ? centreOf(row.location) : null;
      if (!centre) {
        unmappedCount += 1;
        continue;
      }
      if (area.contains && !area.contains(centre)) continue;
      const group = groups.get(centre.key) ?? { ...centre, count: 0, fromPrice: null, monthly: false };
      group.count += 1;
      const price = Number(row.price);
      const monthly = isMonthly(row);
      // A monthly rent and a sale price are not comparable, so a mixed group shows no price.
      if (price > 0 && (group.fromPrice === null || price < group.fromPrice)) group.fromPrice = price;
      if (group.count === 1) group.monthly = monthly;
      else if (group.monthly !== monthly) mixed.add(centre.key);
      groups.set(centre.key, group);
    }
    const list = [...groups.values()].map((group) => (mixed.has(group.key) ? { ...group, fromPrice: null } : group));
    return {
      groups: list.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
      totalCount: list.reduce((sum, group) => sum + group.count, 0),
      unmappedCount: area.contains ? 0 : unmappedCount,
      dbStatus: "connected",
    };
  } catch (error) {
    console.error("Map search failed:", error instanceof Error ? error.name : "UnknownError");
    return { groups: [], totalCount: 0, unmappedCount: 0, dbStatus: "unreachable" };
  }
}

/** The listings behind one marker, in the same order as the results list. */
export async function getSearchMapGroupItems(
  filters: AdvancedPropertySearchFilters,
  groupKey: string,
  skip: number,
  take: number,
): Promise<{ items: PropertySummary[]; totalCount: number } | null> {
  if (!isDatabaseConfigured()) return null;
  try {
    const where = await compileWhere(filters);
    const ids = (await findMapRows(where))
      .filter((row) => row.location && centreOf(row.location)?.key === groupKey)
      .map((row) => row.id);
    if (ids.length === 0) return { items: [], totalCount: 0 };
    const rows = await prisma.property.findMany({
      where: { AND: [where, { id: { in: ids } }] },
      include: PUBLIC_PROPERTY_INCLUDE,
      orderBy: compileAdvancedPropertyOrderBy(filters.sort, filters.areaMetric),
      skip,
      take,
    });
    return { items: rows.map(mapPropertyToSummary), totalCount: ids.length };
  } catch (error) {
    console.error("Map listing lookup failed:", error instanceof Error ? error.name : "UnknownError");
    return null;
  }
}

/** Location ids whose public centre falls inside the requested area. */
export async function findLocationIdsInArea(contains: (point: LatLngPoint) => boolean): Promise<string[]> {
  const rows = (await prisma.location.findMany({
    select: { id: true, ...PLACE_SELECT },
  })) as unknown as Array<PlaceRow & { id: string }>;
  return rows
    .filter((row) => {
      const centre = centreOf(row);
      return centre !== null && contains(centre);
    })
    .map((row) => row.id);
}
