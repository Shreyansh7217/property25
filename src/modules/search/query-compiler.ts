import type { Prisma } from "@/lib/db/types";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import {
  getVerifiedCityAliasVariants,
  normalizeLocalityMatchKey,
} from "@/lib/locations/normalization";
import { resolveLocation } from "@/modules/locations/service";
import { normalizeLocationAliasText } from "@/validations/locations";
import { buildPublicActivePropertyWhere } from "@/modules/properties/service";
import {
  AREA_TO_SQFT_MULTIPLIER,
  type AdvancedPropertySearchFilters,
  type AdvancedSortValue,
  type AreaMetricValue,
} from "@/validations/search-config";
import type { ResolvedSearchFilterSchema } from "./filter-resolver";
import { SEED_PROPERTY_TYPES } from "@/modules/taxonomy/seed-data";
import type { PropertyTypeValue } from "@/validations/search";
import { buildPgSharingWhere } from "./pg-filters";

/** Legacy types that map to exactly one of the requested slugs (a "duplex" is not every apartment). */
function legacyTypesForSlugs(slugs: readonly string[]): PropertyTypeValue[] {
  const primary = new Map<PropertyTypeValue, string>();
  for (const type of SEED_PROPERTY_TYPES) {
    if (type.legacyPropertyType && !primary.has(type.legacyPropertyType)) {
      primary.set(type.legacyPropertyType, type.slug);
    }
  }
  return [...primary].filter(([, slug]) => slugs.includes(slug)).map(([legacy]) => legacy);
}

export interface ResolvedSearchLocationScope {
  matchedKind: "REGION" | "CITY" | "LOCALITY" | null;
  canonicalRegionSlug: string | null;
  canonicalRegionName: string | null;
  canonicalCityId: string | null;
  canonicalCitySlug: string | null;
  canonicalCityName: string | null;
  regionCityIds: string[];
  regionCityNames: string[];
  validLocalities: string[];
  matchedViaAlias: string | null;
  locationValidationError: string | null;
}

/**
 * Resolves region, city alias, and locality filters against PostgreSQL location tables.
 * Rejects impossible locality-inside-wrong-city pairs so invalid filter states fail safely.
 */
export async function resolveSearchLocationScope(
  filters: Pick<
    AdvancedPropertySearchFilters,
    "region" | "city" | "localities" | "subLocality"
  >
): Promise<ResolvedSearchLocationScope> {
  const result: ResolvedSearchLocationScope = {
    matchedKind: null,
    canonicalRegionSlug: null,
    canonicalRegionName: null,
    canonicalCityId: null,
    canonicalCitySlug: null,
    canonicalCityName: null,
    regionCityIds: [],
    regionCityNames: [],
    validLocalities: [...filters.localities],
    matchedViaAlias: null,
    locationValidationError: null,
  };

  if (!isDatabaseConfigured()) {
    return result;
  }

  try {
    if (filters.region) {
      const resolvedRegion = await resolveLocation(filters.region);
      if (resolvedRegion.found && resolvedRegion.canonical?.region) {
        result.matchedKind = "REGION";
        result.canonicalRegionSlug = resolvedRegion.canonical.region.slug;
        result.canonicalRegionName = resolvedRegion.canonical.region.name;
        result.regionCityIds = resolvedRegion.canonical.region.cities.map((c) => c.id);
        result.regionCityNames = resolvedRegion.canonical.region.cities.map((c) => c.name);
        result.matchedViaAlias = resolvedRegion.matchedViaAlias;
      } else {
        result.locationValidationError = `Search region "${filters.region}" is not active or could not be found.`;
        return result;
      }
    }

    if (filters.city) {
      const resolvedCity = await resolveLocation(filters.city);
      if (resolvedCity.found && resolvedCity.canonical?.region && !resolvedCity.canonical.city) {
        result.matchedKind = "REGION";
        result.canonicalRegionSlug = resolvedCity.canonical.region.slug;
        result.canonicalRegionName = resolvedCity.canonical.region.name;
        result.regionCityIds = resolvedCity.canonical.region.cities.map((c) => c.id);
        result.regionCityNames = resolvedCity.canonical.region.cities.map((c) => c.name);
        result.matchedViaAlias = resolvedCity.matchedViaAlias;
      } else if (resolvedCity.found && resolvedCity.canonical?.city) {
        result.matchedKind = "CITY";
        result.canonicalCityId = resolvedCity.canonical.city.id;
        result.canonicalCitySlug = resolvedCity.canonical.city.slug;
        result.canonicalCityName = resolvedCity.canonical.city.name;
        result.matchedViaAlias = resolvedCity.matchedViaAlias;
      } else {
        result.locationValidationError = `City "${filters.city}" is not present in the active India location directory.`;
        return result;
      }
    }

    if (filters.localities.length > 0 && result.canonicalCityId) {
      const cityLocalities = await prisma.locality.findMany({
        where: { cityId: result.canonicalCityId, isActive: true },
        select: { id: true, name: true, slug: true },
      });

      const knownSet = new Map<string, string>();
      const localityIdToName = new Map<string, string>();
      for (const loc of cityLocalities) {
        knownSet.set(loc.name.toLowerCase(), loc.name);
        knownSet.set(loc.slug.toLowerCase(), loc.name);
        const normKey = normalizeLocalityMatchKey(loc.name);
        if (normKey && !knownSet.has(normKey)) {
          knownSet.set(normKey, loc.name);
        }
        localityIdToName.set(loc.id, loc.name);
      }

      if (cityLocalities.length > 0) {
        const cityLocalityIds = cityLocalities
          .map((l) => l.id)
          .filter((id): id is string => Boolean(id));
        const cityLocAliases =
          cityLocalityIds.length > 0 &&
            prisma.locationAlias &&
            typeof prisma.locationAlias.findMany === "function"
            ? await prisma.locationAlias.findMany({
              where: {
                isActive: true,
                targetType: "LOCALITY",
                localityId: { in: cityLocalityIds },
              },
              select: { localityId: true, alias: true, normalizedAlias: true },
            })
            : [];
        for (const a of cityLocAliases ?? []) {
          const targetName = a.localityId ? localityIdToName.get(a.localityId) : undefined;
          if (!targetName) continue;
          if (a.normalizedAlias && !knownSet.has(a.normalizedAlias)) {
            knownSet.set(a.normalizedAlias, targetName);
          }
          const normAliasKey = normalizeLocalityMatchKey(a.alias);
          if (normAliasKey && !knownSet.has(normAliasKey)) {
            knownSet.set(normAliasKey, targetName);
          }
        }

        const matched: string[] = [];
        for (const requested of filters.localities) {
          const hit =
            knownSet.get(requested.toLowerCase()) ??
            knownSet.get(normalizeLocalityMatchKey(requested)) ??
            knownSet.get(normalizeLocationAliasText(requested));
          if (hit) {
            matched.push(hit);
          } else {
            // Check whether that locality explicitly belongs to another canonical city
            const otherCityLoc = await prisma.locality.findFirst({
              where: {
                OR: [
                  { name: { equals: requested, mode: "insensitive" } },
                  { slug: requested.toLowerCase() },
                ],
                isActive: true,
              },
              include: { city: { select: { name: true, slug: true } } },
            });

            if (otherCityLoc && otherCityLoc.city.slug !== result.canonicalCitySlug) {
              result.locationValidationError = `Locality "${requested}" belongs to ${otherCityLoc.city.name}, not ${result.canonicalCityName}.`;
              return result;
            }
            matched.push(requested);
          }
        }
        result.validLocalities = matched;
      }
    }

    return result;
  } catch {
    return result;
  }
}

/**
 * Validates that requested filters do not include attributes incompatible with the
 * resolved category/subtype schema (server-side enforcement).
 */
export function validateFiltersAgainstSchema(
  filters: AdvancedPropertySearchFilters,
  schema: ResolvedSearchFilterSchema
): string[] {
  const issues: string[] = [];
  if (!schema.supportsBhk && filters.bhk.length > 0) {
    issues.push(`BHK filters are not applicable to ${schema.propertyTypeName ?? schema.categoryName}.`);
  }
  if (!schema.supportsFurnishing && filters.furnishing.length > 0) {
    issues.push(`Furnishing filters are not applicable to ${schema.propertyTypeName ?? schema.categoryName}.`);
  }
  if (!schema.supportsPg && (filters.pgGender || filters.pgSharing.length > 0)) {
    issues.push("PG occupancy/gender filters require a PG / Co-living property category.");
  }
  if (!schema.supportsPlot && filters.roadWidthMinFt !== undefined) {
    issues.push("Road width filter is only applicable to Plot / Land properties.");
  }
  return issues;
}

/**
 * Compiles validated search filters into parameterized Prisma PropertyWhereInput.
 * Zero dynamic SQL concatenation; all field names are statically whitelisted.
 */
export function compileAdvancedPropertyWhere(
  filters: AdvancedPropertySearchFilters,
  locationScope: ResolvedSearchLocationScope,
  schema: ResolvedSearchFilterSchema,
  referenceDate: Date = new Date(),
  geospatialLocationIds?: string[] | null
): Prisma.PropertyWhereInput {
  const clauses: Prisma.PropertyWhereInput[] = [];

  // Purpose & Taxonomy scope. The legacy transactionType only stands in for records without a
  // listingPurposeCode: every commercial listing carries COMMERCIAL whether it is sold, let or leased.
  const legacyOnly = (transactionType: "BUY" | "RENT" | "PG" | "PLOT" | "COMMERCIAL"): Prisma.PropertyWhereInput => ({
    transactionType,
    listingPurposeCode: null,
  });
  if (filters.purpose === "rent") {
    clauses.push({
      OR: [
        { listingPurposeCode: "RENT" },
        ...(schema.categorySlug === "pg-coliving" ? [legacyOnly("PG")] : []),
        legacyOnly("RENT"),
      ],
    });
  } else if (filters.purpose === "lease") {
    clauses.push({
      OR: [{ listingPurposeCode: "LEASE" }, legacyOnly("COMMERCIAL"), legacyOnly("RENT")],
    });
  } else if (filters.purpose === "buy") {
    clauses.push({
      OR: [
        { listingPurposeCode: "BUY" },
        legacyOnly(schema.categorySlug === "land-plots" ? "PLOT" : schema.supportsCommercial ? "COMMERCIAL" : "BUY"),
      ],
    });
  }

  if (filters.category) {
    clauses.push({
      OR: [
        { categoryDefinition: { slug: filters.category } },
        ...(filters.category === "residential" ? [{ category: "RESIDENTIAL" as const }] : []),
        ...(filters.category === "commercial" ? [{ category: "COMMERCIAL" as const }] : []),
        ...(filters.category === "land-plots" ? [{ category: "PLOT_LAND" as const }] : []),
        ...(filters.category === "pg-coliving" ? [{ category: "PG_COLIVING" as const }] : []),
      ],
    });
  }

  const requestedTypeSlugs = [
    ...(filters.type ? [filters.type] : []),
    ...filters.types,
  ];
  if (requestedTypeSlugs.length > 0) {
    // Older listings only carry the legacy type, so it stands in where no definition is linked.
    const legacyTypes = legacyTypesForSlugs(requestedTypeSlugs);
    clauses.push(
      legacyTypes.length > 0
        ? {
            OR: [
              { propertyTypeDefinition: { slug: { in: requestedTypeSlugs } } },
              { propertyTypeDefinitionId: null, propertyType: { in: legacyTypes } },
            ],
          }
        : { propertyTypeDefinition: { slug: { in: requestedTypeSlugs } } }
    );
  }

  // Location & Alias-Resolved City / Region / Localities
  if (locationScope.canonicalRegionSlug && locationScope.regionCityIds.length > 0) {
    clauses.push({
      location: {
        OR: [
          { cityRefId: { in: locationScope.regionCityIds } },
          { city: { in: locationScope.regionCityNames, mode: "insensitive" } },
        ],
      },
    });
  } else if (locationScope.canonicalCityId || locationScope.canonicalCityName) {
    const cityVariants = locationScope.canonicalCityName
      ? getVerifiedCityAliasVariants(locationScope.canonicalCityName)
      : [];
    clauses.push({
      location: {
        OR: [
          ...(locationScope.canonicalCityId ? [{ cityRefId: locationScope.canonicalCityId }] : []),
          ...(cityVariants.length > 1
            ? [{ city: { in: cityVariants, mode: "insensitive" as const } }]
            : locationScope.canonicalCityName
              ? [{ city: { equals: locationScope.canonicalCityName, mode: "insensitive" as const } }]
              : []),
        ],
      },
    });
  } else if (filters.region || filters.city) {
    // A place we could not resolve must not widen the search to all of India.
    clauses.push({
      location: {
        city: {
          equals: filters.city ?? filters.region!.replaceAll("-", " "),
          mode: "insensitive",
        },
      },
    });
  } else if (filters.state || filters.district) {
    clauses.push({
      location: {
        ...(filters.state
          ? { state: { equals: filters.state, mode: "insensitive" as const } }
          : {}),
        ...(filters.district
          ? {
            OR: [
              { city: { contains: filters.district, mode: "insensitive" as const } },
              { locality: { contains: filters.district, mode: "insensitive" as const } },
            ],
          }
          : {}),
      },
    });
  }

  if (locationScope.validLocalities.length > 0) {
    // Without a chosen city, the typed place may itself be a city, state or PIN code.
    const anyPlace = !filters.city && !filters.region;
    // The search box also offers project names, so homes inside a matching project count too.
    clauses.push({
      OR: locationScope.validLocalities.flatMap((loc) => [
        { location: { locality: { contains: loc, mode: "insensitive" as const } } },
        { location: { subLocality: { contains: loc, mode: "insensitive" as const } } },
        { location: { localityRef: { name: { contains: loc, mode: "insensitive" as const } } } },
        { project: { name: { contains: loc, mode: "insensitive" as const } } },
        ...(/^\d{6}$/.test(loc) ? [{ location: { pincode: loc } }] : []),
        ...(anyPlace
          ? [
              { location: { city: { contains: loc, mode: "insensitive" as const } } },
              { location: { state: { contains: loc, mode: "insensitive" as const } } },
            ]
          : []),
      ]),
    });
  }

  if (filters.subLocality) {
    clauses.push({
      location: {
        OR: [
          { subLocality: { contains: filters.subLocality, mode: "insensitive" } },
          { subLocalityRef: { name: { contains: filters.subLocality, mode: "insensitive" } } },
        ],
      },
    });
  }

  if (filters.q) {
    clauses.push({
      OR: [
        { title: { contains: filters.q, mode: "insensitive" } },
        { description: { contains: filters.q, mode: "insensitive" } },
        { location: { locality: { contains: filters.q, mode: "insensitive" } } },
        { location: { city: { contains: filters.q, mode: "insensitive" } } },
      ],
    });
  }

  // Budget & Deposit
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    clauses.push({
      price: {
        ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
        ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
      },
    });
  }
  if (filters.depositMax !== undefined) {
    clauses.push({
      securityDeposit: { lte: filters.depositMax },
    });
  }

  // BHK (0 = 1 RK mapped safely as bedrooms <= 1, 5 = 5+ mapped as bedrooms >= 5)
  if (filters.bhk.length > 0 && schema.supportsBhk) {
    const exactRooms = filters.bhk.filter((n) => n >= 1 && n <= 4);
    const bhkOr: Prisma.PropertyWhereInput[] = [];
    if (exactRooms.length > 0) {
      bhkOr.push({ bedrooms: { in: exactRooms } });
    }
    if (filters.bhk.includes(0)) {
      bhkOr.push({ bedrooms: { in: [0, 1] } });
    }
    if (filters.bhk.some((n) => n >= 5)) {
      bhkOr.push({ bedrooms: { gte: 5 } });
    }
    if (bhkOr.length > 0) {
      clauses.push({ OR: bhkOr });
    }
  }

  // Normalized Area (Metric + Unit conversion -> Sq Ft)
  if (filters.minArea !== undefined || filters.maxArea !== undefined) {
    const multiplier = AREA_TO_SQFT_MULTIPLIER[filters.areaUnit];
    const minSqft = filters.minArea !== undefined ? Math.round(filters.minArea * multiplier * 100) / 100 : undefined;
    const maxSqft = filters.maxArea !== undefined ? Math.round(filters.maxArea * multiplier * 100) / 100 : undefined;
    const areaRange: Prisma.DecimalNullableFilter = {
      ...(minSqft !== undefined ? { gte: minSqft } : {}),
      ...(maxSqft !== undefined ? { lte: maxSqft } : {}),
    };
    if (filters.areaMetric === "built_up") {
      clauses.push({ builtUpAreaSqft: areaRange });
    } else if (filters.areaMetric === "super_built_up") {
      clauses.push({ superBuiltUpAreaSqft: areaRange });
    } else if (filters.areaMetric === "plot") {
      clauses.push({ plotAreaSqft: areaRange });
    } else {
      clauses.push({ carpetAreaSqft: areaRange });
    }
  }

  // Furnishing & Possession
  if (filters.furnishing.length > 0 && schema.supportsFurnishing) {
    clauses.push({ furnishingStatus: { in: filters.furnishing } });
  }
  if (filters.possession.length > 0 && schema.supportsPossession) {
    clauses.push({ possessionStatus: { in: filters.possession } });
  }
  if (filters.availableFrom && schema.supportsAvailableFrom) {
    clauses.push({ availableFrom: { lte: new Date(filters.availableFrom) } });
  }

  // Construction Age brackets -> numeric propertyAgeYears
  if (filters.age.length > 0 && schema.supportsAge) {
    const ageOr: Prisma.PropertyWhereInput[] = [];
    for (const bracket of filters.age) {
      if (bracket === "NEW") ageOr.push({ propertyAgeYears: { lte: 1 } });
      if (bracket === "0_5") ageOr.push({ propertyAgeYears: { gte: 0, lte: 5 } });
      if (bracket === "5_10") ageOr.push({ propertyAgeYears: { gte: 5, lte: 10 } });
      if (bracket === "10_PLUS") ageOr.push({ propertyAgeYears: { gte: 10 } });
    }
    if (ageOr.length > 0) clauses.push({ OR: ageOr });
  }

  // Floor preferences
  if (filters.floor.length > 0 && schema.supportsFloor) {
    const floorOr: Prisma.PropertyWhereInput[] = [];
    for (const f of filters.floor) {
      if (f === "GROUND") floorOr.push({ floorNumber: 0 });
      if (f === "LOW") floorOr.push({ floorNumber: { gte: 1, lte: 4 } });
      if (f === "MID") floorOr.push({ floorNumber: { gte: 5, lte: 12 } });
      if (f === "HIGH" || f === "TOP") floorOr.push({ floorNumber: { gte: 13 } });
    }
    if (floorOr.length > 0) clauses.push({ OR: floorOr });
  }

  // Numeric & Enum property attributes
  if (filters.bathrooms !== undefined) {
    clauses.push({ bathrooms: { gte: filters.bathrooms } });
  }
  if (filters.balconies !== undefined) {
    clauses.push({ balconies: { gte: filters.balconies } });
  }
  if (filters.parkingSpaces !== undefined) {
    clauses.push({ coveredParkingCount: { gte: filters.parkingSpaces } });
  }
  if (filters.facing.length > 0) {
    clauses.push({ facing: { in: filters.facing } });
  }

  // Amenities (AND each required amenity code)
  for (const amenityCode of filters.amenities) {
    clauses.push({
      amenities: { some: { code: amenityCode } },
    });
  }

  // Posted By
  if (filters.postedBy.length > 0) {
    const postedByOr: Prisma.PropertyWhereInput[] = [];
    if (filters.postedBy.includes("OWNER")) postedByOr.push({ organizationId: null });
    if (filters.postedBy.includes("BROKER")) {
      postedByOr.push({ organization: { type: "BROKER_AGENCY", status: "VERIFIED" } });
    }
    if (filters.postedBy.includes("BUILDER")) {
      postedByOr.push({ organization: { type: "BUILDER_DEVELOPER", status: "VERIFIED" } });
    }
    if (postedByOr.length > 0) clauses.push({ OR: postedByOr });
  }

  // Verification, Featured, Media & Recency flags
  if (filters.verifiedOnly) clauses.push({ isVerified: true });
  if (filters.featuredOnly) clauses.push({ isFeatured: true });
  if (filters.hasPhotos) clauses.push({ media: { some: { mediaType: "IMAGE" } } });
  if (filters.hasVideos) clauses.push({ media: { some: { mediaType: "VIDEO" } } });
  if (filters.recentlyPostedDays) {
    const cutoff = new Date(referenceDate.getTime() - filters.recentlyPostedDays * 86_400_000);
    clauses.push({ publishedAt: { gte: cutoff } });
  }

  // Dynamic Attribute JSON Path filtering strictly restricted to active filterable keys
  const filterableKeySet = new Set(
    schema.filters.filter((f) => f.isEnabled).map((f) => f.filterKey)
  );
  if (filters.ownershipType && filterableKeySet.has("ownership_type")) {
    clauses.push({
      dynamicAttributes: { path: ["ownership_type"], equals: filters.ownershipType },
    });
  }
  if (filters.roadWidthMinFt !== undefined && filterableKeySet.has("road_width_ft")) {
    clauses.push({
      dynamicAttributes: { path: ["road_width_ft"], gte: filters.roadWidthMinFt },
    });
  }
  if (filters.pgGender && filterableKeySet.has("pg_gender")) {
    // The posting form stores mixed-gender homes as UNISEX; the URL calls them COED.
    const stored = filters.pgGender === "COED" ? ["UNISEX", "COED"] : [filters.pgGender];
    clauses.push({
      OR: stored.map((value) => ({
        dynamicAttributes: { path: ["gender_eligibility"], equals: value },
      })),
    });
  }
  if (filters.pgSharing.length > 0 && filterableKeySet.has("pg_sharing")) {
    clauses.push(buildPgSharingWhere(filters.pgSharing));
  }
  if (filters.foodIncluded !== undefined && filterableKeySet.has("pg_food")) {
    clauses.push({
      dynamicAttributes: { path: ["food_included"], equals: filters.foodIncluded },
    });
  }
  if (filters.acAvailable !== undefined && filterableKeySet.has("pg_ac")) {
    clauses.push({
      dynamicAttributes: { path: ["ac_available"], equals: filters.acAvailable },
    });
  }
  if (filters.wifiAvailable !== undefined && filterableKeySet.has("pg_wifi")) {
    clauses.push({
      dynamicAttributes: { path: ["wifi_available"], equals: filters.wifiAvailable },
    });
  }
  if (filters.workstationsMin !== undefined && filterableKeySet.has("workstations_min")) {
    clauses.push({
      dynamicAttributes: { path: ["workstations"], gte: filters.workstationsMin },
    });
  }
  if (filters.cabinsMin !== undefined && filterableKeySet.has("cabins_min")) {
    clauses.push({
      dynamicAttributes: { path: ["cabins"], gte: filters.cabinsMin },
    });
  }

  for (const [dynKey, dynVal] of Object.entries(filters.dynamic)) {
    if (!filterableKeySet.has(dynKey)) continue;
    if (Array.isArray(dynVal)) {
      if (dynVal.length === 0) continue;
      clauses.push({
        OR: dynVal.map((val) => ({
          dynamicAttributes: { path: [dynKey], equals: val },
        })),
      });
    } else {
      clauses.push({
        dynamicAttributes: { path: [dynKey], equals: dynVal },
      });
    }
  }

  // Geospatial Filter Compilation (BE-05: 2dsphere Polygon, Radius, or Viewport Bounds)
  if (Array.isArray(geospatialLocationIds)) {
    clauses.push({
      locationId: { in: geospatialLocationIds },
    });
  } else if (filters.bounds) {
    clauses.push({
      location: {
        latitude: { gte: filters.bounds.minLat, lte: filters.bounds.maxLat },
        longitude: { gte: filters.bounds.minLng, lte: filters.bounds.maxLng },
      },
    });
  }

  return buildPublicActivePropertyWhere(
    clauses.length > 0 ? { AND: clauses } : undefined,
    referenceDate
  );
}

/**
 * Whitelisted sort compiler with deterministic tie-breakers for stable pagination.
 */
export function compileAdvancedPropertyOrderBy(
  sort: AdvancedSortValue,
  areaMetric: AreaMetricValue = "carpet"
): Prisma.PropertyOrderByWithRelationInput[] {
  switch (sort) {
    case "price_asc":
      return [{ price: "asc" }, { publishedAt: "desc" }, { id: "asc" }];
    case "price_desc":
      return [{ price: "desc" }, { publishedAt: "desc" }, { id: "asc" }];
    case "newest":
      return [{ publishedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }, { id: "asc" }];
    case "area_asc":
      return [
        areaMetric === "plot"
          ? { plotAreaSqft: { sort: "asc", nulls: "last" } }
          : areaMetric === "built_up"
            ? { builtUpAreaSqft: { sort: "asc", nulls: "last" } }
            : areaMetric === "super_built_up"
              ? { superBuiltUpAreaSqft: { sort: "asc", nulls: "last" } }
              : { carpetAreaSqft: { sort: "asc", nulls: "last" } },
        { price: "asc" },
        { id: "asc" },
      ];
    case "area_desc":
      return [
        areaMetric === "plot"
          ? { plotAreaSqft: { sort: "desc", nulls: "last" } }
          : areaMetric === "built_up"
            ? { builtUpAreaSqft: { sort: "desc", nulls: "last" } }
            : areaMetric === "super_built_up"
              ? { superBuiltUpAreaSqft: { sort: "desc", nulls: "last" } }
              : { carpetAreaSqft: { sort: "desc", nulls: "last" } },
        { price: "desc" },
        { id: "asc" },
      ];
    case "relevance":
    default:
      return [
        { isFeatured: "desc" },
        { isVerified: "desc" },
        { publishedAt: { sort: "desc", nulls: "last" } },
        { id: "asc" },
      ];
  }
}
