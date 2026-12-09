import { Prisma, type LocationAliasTargetType, type SettlementType } from "@/lib/db/types";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { connectToMongoDB } from "@/lib/db/mongodb";
import { invalidateMongooseAdapterCache } from "@/lib/db/mongoose-adapter";
import {
  CityModel,
  DistrictModel,
  LocalityModel,
  LocationAliasModel,
  StateModel,
} from "@/models/Location";
import { SETTLEMENT_TYPE_LABELS } from "@/modules/locations/india-lgd-dataset";
import { assertPermission, type AuthorizationActor } from "@/lib/auth/session";
import { STATIC_LOCATION_TAXONOMY } from "@/lib/constants/marketplace";
import { buildPublicActivePropertyWhere } from "@/modules/properties/service";
import {
  adminLocationListQuerySchema,
  cityInputSchema,
  cityUpdateSchema,
  countryInputSchema,
  districtInputSchema,
  districtUpdateSchema,
  localityInputSchema,
  localityUpdateSchema,
  locationAliasInputSchema,
  locationAliasUpdateSchema,
  normalizeLocationAliasText,
  publicCitySearchQuerySchema,
  publicLocalitySearchQuerySchema,
  searchRegionInputSchema,
  stateInputSchema,
  subLocalityInputSchema,
  subLocalityUpdateSchema,
  type LocationAliasTargetTypeValue,
  type LocationLevelValue,
} from "@/validations/locations";
import type {
  DatabaseConnectionStatus,
  DiscoveryDatasetResult,
  LocationSuggestionItem,
  LocationSummary,
} from "@/types";

export class LocationConflictError extends Error {
  readonly code = "LOCATION_CONFLICT";
  constructor(message: string) {
    super(message);
    this.name = "LocationConflictError";
  }
}

export class LocationNotFoundError extends Error {
  readonly code = "LOCATION_NOT_FOUND";
  constructor(message = "Location record was not found.") {
    super(message);
    this.name = "LocationNotFoundError";
  }
}

export class LocationValidationError extends Error {
  readonly code = "LOCATION_VALIDATION_ERROR";
  constructor(message: string) {
    super(message);
    this.name = "LocationValidationError";
  }
}

export interface PublicCityOrRegionDto {
  id: string;
  kind: "CITY" | "SEARCH_REGION";
  name: string;
  slug: string;
  stateId?: string | null;
  stateName: string | null;
  stateCode: string | null;
  stateType?: "STATE" | "UNION_TERRITORY" | null;
  districtId?: string | null;
  districtName?: string | null;
  countryCode: string;
  administrativeDistrict: string | null;
  settlementType?: SettlementType | null;
  settlementTypeLabel?: string | null;
  lgdCode?: string | null;
  pincodes?: string[];
  description: string | null;
  isPopular: boolean;
  aliases: string[];
  matchedAlias: string | null;
  memberCities?: Array<{ id: string; name: string; slug: string; stateName: string }>;
}

export interface PublicLocalityDto {
  id: string;
  kind: "LOCALITY" | "SUB_LOCALITY";
  name: string;
  slug: string;
  cityId: string;
  cityName: string;
  citySlug: string;
  stateName: string;
  localityName: string;
  subLocalityName: string | null;
  district: string | null;
  pincode: string | null;
  isPopular: boolean;
  aliases: string[];
  matchedAlias: string | null;
  subLocalities?: Array<{
    id: string;
    name: string;
    slug: string;
    type: string;
    pincode: string | null;
  }>;
}

export interface ResolvedLocationResult {
  found: boolean;
  dbStatus: DatabaseConnectionStatus;
  matchedViaAlias: string | null;
  kind: "COUNTRY" | "STATE" | "CITY" | "LOCALITY" | "SUB_LOCALITY" | "SEARCH_REGION" | null;
  canonical: {
    id: string;
    name: string;
    slug: string;
    country?: { id: string; code: string; name: string; slug: string };
    state?: { id: string; code: string; name: string; slug: string; type: string };
    city?: { id: string; name: string; slug: string };
    locality?: { id: string; name: string; slug: string };
    subLocality?: { id: string; name: string; slug: string; type: string };
    region?: {
      id: string;
      code: string;
      name: string;
      slug: string;
      cities: Array<{ id: string; name: string; slug: string }>;
    };
  } | null;
}

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

async function writeLocationAudit(
  tx: Prisma.TransactionClient,
  actor: AuthorizationActor,
  action: string,
  entityType: string,
  entityId: string,
  previousState: unknown,
  nextState: unknown
) {
  await tx.auditLog.create({
    data: {
      actorId: actor.userId,
      action,
      entityType,
      entityId,
      previousState: previousState === null ? Prisma.DbNull : toJson(previousState),
      nextState: nextState === null ? Prisma.DbNull : toJson(nextState),
    },
  });
}

function scoreMatch(canonicalName: string, aliases: string[], normalizedQuery: string): number {
  if (!normalizedQuery) return 10;
  const normName = normalizeLocationAliasText(canonicalName);
  if (normName === normalizedQuery) return 100;
  for (const alias of aliases) {
    if (normalizeLocationAliasText(alias) === normalizedQuery) return 95;
  }
  if (normName.startsWith(normalizedQuery)) return 80;
  for (const alias of aliases) {
    if (normalizeLocationAliasText(alias).startsWith(normalizedQuery)) return 75;
  }
  if (normName.includes(normalizedQuery)) return 50;
  return 30;
}

// ===========================================================================
// PUBLIC LOCATION DISCOVERY, SEARCH & ALIAS RESOLUTION
// ===========================================================================

export async function getPopularLocalities(
  city?: string,
  limit = 8
): Promise<DiscoveryDatasetResult<LocationSummary>> {
  if (!isDatabaseConfigured()) {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unconfigured",
      statusMessage: "Database connection string is not configured.",
    };
  }

  try {
    const where: Prisma.LocationWhereInput = {
      isPopular: true,
      ...(city ? { city: { equals: city, mode: "insensitive" } } : {}),
    };

    const [rows, totalCount] = await Promise.all([
      prisma.location.findMany({
        where,
        include: {
          _count: {
            select: {
              properties: {
                where: buildPublicActivePropertyWhere(),
              },
            },
          },
        },
        orderBy: [{ city: "asc" }, { locality: "asc" }],
        take: limit,
      }),
      prisma.location.count({ where }),
    ]);

    if (rows.length > 0) {
      const items: LocationSummary[] = rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        city: row.city,
        state: row.state,
        locality: row.locality,
        subLocality: row.subLocality,
        pincode: row.pincode,
        latitude: row.latitude ? Number(row.latitude) : null,
        longitude: row.longitude ? Number(row.longitude) : null,
        activePropertyCount: row._count.properties,
      }));

      return {
        items,
        totalCount,
        dbStatus: "connected",
      };
    }

    // Fallback to normalized popular Locality records if Location bridge table has not been populated yet
    const normLocalities = await prisma.locality.findMany({
      where: {
        isActive: true,
        isPopular: true,
        city: {
          isActive: true,
          ...(city ? { name: { equals: city, mode: "insensitive" } } : {}),
        },
      },
      include: {
        city: {
          include: {
            state: true,
          },
        },
      },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      take: limit,
    });

    const items: LocationSummary[] = normLocalities.map((loc) => ({
      id: loc.id,
      slug: loc.slug,
      city: loc.city.name,
      state: loc.city.state.name,
      locality: loc.name,
      subLocality: null,
      pincode: loc.pincode,
      latitude: loc.latitude ? Number(loc.latitude) : null,
      longitude: loc.longitude ? Number(loc.longitude) : null,
    }));

    return {
      items,
      totalCount: items.length,
      dbStatus: "connected",
    };
  } catch {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unreachable",
      statusMessage: "PostgreSQL database is currently unreachable.",
    };
  }
}

export async function searchCities(
  rawQuery = "",
  options?: {
    stateId?: string;
    popularOnly?: boolean;
    includeRegions?: boolean;
    limit?: number;
  }
): Promise<DiscoveryDatasetResult<PublicCityOrRegionDto>> {
  const parsed = publicCitySearchQuerySchema.parse({
    q: rawQuery,
    stateId: options?.stateId,
    popularOnly: options?.popularOnly,
    includeRegions: options?.includeRegions ?? true,
    limit: options?.limit ?? 15,
  });

  if (!isDatabaseConfigured()) {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unconfigured",
      statusMessage: "Database connection string is not configured.",
    };
  }

  const normalizedQ = normalizeLocationAliasText(parsed.q);

  try {
    const cityWhere: Prisma.CityWhereInput = {
      isActive: true,
      state: { isActive: true, country: { isActive: true } },
      ...(parsed.stateId ? { stateId: parsed.stateId } : {}),
      ...(parsed.popularOnly ? { isPopular: true } : {}),
      ...(parsed.q
        ? {
            OR: [
              { name: { contains: parsed.q, mode: "insensitive" } },
              { slug: { contains: parsed.q.toLowerCase(), mode: "insensitive" } },
              {
                aliases: {
                  some: {
                    isActive: true,
                    normalizedAlias: { contains: normalizedQ },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [cities, regions] = await Promise.all([
      prisma.city.findMany({
        where: cityWhere,
        include: {
          state: { include: { country: true } },
          aliases: { where: { isActive: true }, select: { alias: true, normalizedAlias: true } },
        },
        orderBy: [{ isPopular: "desc" }, { displayOrder: "asc" }, { name: "asc" }],
        take: parsed.limit,
      }),
      parsed.includeRegions && !parsed.stateId
        ? prisma.searchRegion.findMany({
            where: {
              isActive: true,
              country: { isActive: true },
              ...(parsed.popularOnly ? { isPopular: true } : {}),
              ...(parsed.q
                ? {
                    OR: [
                      { name: { contains: parsed.q, mode: "insensitive" } },
                      { slug: { contains: parsed.q.toLowerCase(), mode: "insensitive" } },
                      {
                        aliases: {
                          some: {
                            isActive: true,
                            normalizedAlias: { contains: normalizedQ },
                          },
                        },
                      },
                    ],
                  }
                : {}),
            },
            include: {
              country: true,
              aliases: { where: { isActive: true }, select: { alias: true, normalizedAlias: true } },
              cities: {
                where: { city: { isActive: true } },
                include: { city: { include: { state: true } } },
                orderBy: { displayOrder: "asc" },
              },
            },
            orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
            take: 5,
          })
        : Promise.resolve([]),
    ]);

    const mappedRegions: Array<{ item: PublicCityOrRegionDto; score: number }> = regions.map(
      (region) => {
        const aliasStrings = region.aliases.map((a) => a.alias);
        const matchedAlias =
          normalizedQ &&
          !normalizeLocationAliasText(region.name).includes(normalizedQ)
            ? region.aliases.find((a) => a.normalizedAlias.includes(normalizedQ))?.alias ?? null
            : null;
        return {
          item: {
            id: region.id,
            kind: "SEARCH_REGION",
            name: region.name,
            slug: region.slug,
            stateName: null,
            stateCode: null,
            countryCode: region.country.code,
            administrativeDistrict: null,
            description: region.description,
            isPopular: region.isPopular,
            aliases: aliasStrings,
            matchedAlias,
            memberCities: region.cities.map((c) => ({
              id: c.city.id,
              name: c.city.name,
              slug: c.city.slug,
              stateName: c.city.state.name,
            })),
          },
          score: scoreMatch(region.name, aliasStrings, normalizedQ) + 5,
        };
      }
    );

    const mappedCities: Array<{ item: PublicCityOrRegionDto; score: number }> = cities.map(
      (city) => {
        const aliasStrings = city.aliases.map((a) => a.alias);
        const matchedAlias =
          normalizedQ &&
          !normalizeLocationAliasText(city.name).includes(normalizedQ)
            ? city.aliases.find((a) => a.normalizedAlias.includes(normalizedQ))?.alias ?? null
            : null;
        return {
          item: {
            id: city.id,
            kind: "CITY",
            name: city.name,
            slug: city.slug,
            stateName: city.state.name,
            stateCode: city.state.code,
            countryCode: city.state.country.code,
            administrativeDistrict: city.administrativeDistrict,
            description: null,
            isPopular: city.isPopular,
            aliases: aliasStrings,
            matchedAlias,
          },
          score: scoreMatch(city.name, aliasStrings, normalizedQ) + (city.isPopular ? 3 : 0),
        };
      }
    );

    const combined = [...mappedRegions, ...mappedCities]
      .sort((a, b) => b.score - a.score)
      .slice(0, parsed.limit)
      .map((entry) => entry.item);

    return {
      items: combined,
      totalCount: combined.length,
      dbStatus: "connected",
    };
  } catch {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unreachable",
      statusMessage: "PostgreSQL database is currently unreachable.",
    };
  }
}

export async function searchLocalities(
  cityOrRegionIdentifier?: string,
  rawQuery = "",
  options?: { limit?: number }
): Promise<DiscoveryDatasetResult<PublicLocalityDto>> {
  const parsed = publicLocalitySearchQuerySchema.parse({
    city: cityOrRegionIdentifier,
    q: rawQuery,
    limit: options?.limit ?? 12,
  });

  if (!isDatabaseConfigured()) {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unconfigured",
      statusMessage: "Database connection string is not configured.",
    };
  }

  try {
    let scopedCityIds: string[] | undefined;
    if (parsed.city && parsed.city !== "ALL_INDIA") {
      const resolved = await resolveLocation(parsed.city);
      if (resolved.found && resolved.canonical) {
        if (resolved.kind === "CITY" && resolved.canonical.city) {
          scopedCityIds = [resolved.canonical.city.id];
        } else if (resolved.kind === "SEARCH_REGION" && resolved.canonical.region) {
          scopedCityIds = resolved.canonical.region.cities.map((c) => c.id);
        }
      }
      if (!scopedCityIds || scopedCityIds.length === 0) {
        // Explicit unknown city name requested — do not match unrelated cities
        return { items: [], totalCount: 0, dbStatus: "connected" };
      }
    }

    const normalizedQ = normalizeLocationAliasText(parsed.q);

    const localityRows = await prisma.locality.findMany({
      where: {
        isActive: true,
        city: {
          isActive: true,
          ...(scopedCityIds ? { id: { in: scopedCityIds } } : {}),
        },
        ...(parsed.q
          ? {
              OR: [
                { name: { contains: parsed.q, mode: "insensitive" } },
                { pincode: { contains: parsed.q } },
                {
                  aliases: {
                    some: {
                      isActive: true,
                      normalizedAlias: { contains: normalizedQ },
                    },
                  },
                },
                {
                  subLocalities: {
                    some: {
                      isActive: true,
                      name: { contains: parsed.q, mode: "insensitive" },
                    },
                  },
                },
              ],
            }
          : {}),
      },
      include: {
        city: { include: { state: true } },
        aliases: { where: { isActive: true }, select: { alias: true, normalizedAlias: true } },
        subLocalities: {
          where: {
            isActive: true,
            ...(parsed.q ? { name: { contains: parsed.q, mode: "insensitive" } } : {}),
          },
          orderBy: { displayOrder: "asc" },
          take: parsed.q ? 3 : 20,
        },
      },
      orderBy: [{ isPopular: "desc" }, { displayOrder: "asc" }, { name: "asc" }],
      take: parsed.limit,
    });

    const results: Array<{ dto: PublicLocalityDto; score: number }> = [];

    for (const loc of localityRows) {
      const aliasStrings = loc.aliases.map((a) => a.alias);
      const matchedAlias =
        normalizedQ && !normalizeLocationAliasText(loc.name).includes(normalizedQ)
          ? loc.aliases.find((a) => a.normalizedAlias.includes(normalizedQ))?.alias ?? null
          : null;

      results.push({
        dto: {
          id: loc.id,
          kind: "LOCALITY",
          name: loc.name,
          slug: loc.slug,
          cityId: loc.city.id,
          cityName: loc.city.name,
          citySlug: loc.city.slug,
          stateName: loc.city.state.name,
          localityName: loc.name,
          subLocalityName: null,
          district: loc.district,
          pincode: loc.pincode,
          isPopular: loc.isPopular,
          aliases: aliasStrings,
          matchedAlias,
          subLocalities: loc.subLocalities.map((sub) => ({
            id: sub.id,
            name: sub.name,
            slug: sub.slug,
            type: sub.type,
            pincode: sub.pincode,
          })),
        },
        score: scoreMatch(loc.name, aliasStrings, normalizedQ) + (loc.isPopular ? 3 : 0),
      });

      if (parsed.q) {
        for (const sub of loc.subLocalities) {
          results.push({
            dto: {
              id: sub.id,
              kind: "SUB_LOCALITY",
              name: `${sub.name}, ${loc.name}`,
              slug: sub.slug,
              cityId: loc.city.id,
              cityName: loc.city.name,
              citySlug: loc.city.slug,
              stateName: loc.city.state.name,
              localityName: loc.name,
              subLocalityName: sub.name,
              district: loc.district,
              pincode: sub.pincode ?? loc.pincode,
              isPopular: loc.isPopular,
              aliases: [],
              matchedAlias: null,
            },
            score: scoreMatch(sub.name, [], normalizedQ) - 2,
          });
        }
      }
    }

    const sorted = results
      .sort((a, b) => b.score - a.score)
      .slice(0, parsed.limit)
      .map((entry) => entry.dto);

    return {
      items: sorted,
      totalCount: sorted.length,
      dbStatus: "connected",
    };
  } catch {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unreachable",
      statusMessage: "PostgreSQL database is currently unreachable.",
    };
  }
}

export async function resolveLocation(
  identifier: string
): Promise<ResolvedLocationResult> {
  const raw = identifier.trim();
  if (!raw || !isDatabaseConfigured()) {
    return {
      found: false,
      dbStatus: isDatabaseConfigured() ? "connected" : "unconfigured",
      matchedViaAlias: null,
      kind: null,
      canonical: null,
    };
  }

  const slugCandidate = raw.toLowerCase();
  const normalized = normalizeLocationAliasText(raw);

  try {
    // 1. Check exact SearchRegion by id, slug, code, or name
    const region = await prisma.searchRegion.findFirst({
      where: {
        isActive: true,
        OR: [
          { id: raw },
          { slug: slugCandidate },
          { code: raw.toUpperCase() },
          { name: { equals: raw, mode: "insensitive" } },
        ],
      },
      include: {
        country: true,
        cities: {
          where: { city: { isActive: true } },
          include: { city: true },
          orderBy: { displayOrder: "asc" },
        },
      },
    });
    if (region) {
      return {
        found: true,
        dbStatus: "connected",
        matchedViaAlias: null,
        kind: "SEARCH_REGION",
        canonical: {
          id: region.id,
          name: region.name,
          slug: region.slug,
          country: {
            id: region.country.id,
            code: region.country.code,
            name: region.country.name,
            slug: region.country.slug,
          },
          region: {
            id: region.id,
            code: region.code,
            name: region.name,
            slug: region.slug,
            cities: region.cities.map((c) => ({
              id: c.city.id,
              name: c.city.name,
              slug: c.city.slug,
            })),
          },
        },
      };
    }

    // 2. Check exact City by id, slug, or name
    const city = await prisma.city.findFirst({
      where: {
        isActive: true,
        state: { isActive: true },
        OR: [
          { id: raw },
          { slug: slugCandidate },
          { name: { equals: raw, mode: "insensitive" } },
        ],
      },
      include: { state: { include: { country: true } } },
    });
    if (city) {
      return {
        found: true,
        dbStatus: "connected",
        matchedViaAlias: null,
        kind: "CITY",
        canonical: {
          id: city.id,
          name: city.name,
          slug: city.slug,
          country: {
            id: city.state.country.id,
            code: city.state.country.code,
            name: city.state.country.name,
            slug: city.state.country.slug,
          },
          state: {
            id: city.state.id,
            code: city.state.code,
            name: city.state.name,
            slug: city.state.slug,
            type: city.state.type,
          },
          city: { id: city.id, name: city.name, slug: city.slug },
        },
      };
    }

    // 3. Check exact Locality
    const locality = await prisma.locality.findFirst({
      where: {
        isActive: true,
        city: { isActive: true },
        OR: [
          { id: raw },
          { slug: slugCandidate },
          { name: { equals: raw, mode: "insensitive" } },
        ],
      },
      include: { city: { include: { state: { include: { country: true } } } } },
    });
    if (locality) {
      return {
        found: true,
        dbStatus: "connected",
        matchedViaAlias: null,
        kind: "LOCALITY",
        canonical: {
          id: locality.id,
          name: locality.name,
          slug: locality.slug,
          country: {
            id: locality.city.state.country.id,
            code: locality.city.state.country.code,
            name: locality.city.state.country.name,
            slug: locality.city.state.country.slug,
          },
          state: {
            id: locality.city.state.id,
            code: locality.city.state.code,
            name: locality.city.state.name,
            slug: locality.city.state.slug,
            type: locality.city.state.type,
          },
          city: {
            id: locality.city.id,
            name: locality.city.name,
            slug: locality.city.slug,
          },
          locality: { id: locality.id, name: locality.name, slug: locality.slug },
        },
      };
    }

    // 4. Check SubLocality
    const subLocality = await prisma.subLocality.findFirst({
      where: {
        isActive: true,
        locality: { isActive: true, city: { isActive: true } },
        OR: [
          { id: raw },
          { slug: slugCandidate },
          { name: { equals: raw, mode: "insensitive" } },
        ],
      },
      include: {
        locality: {
          include: { city: { include: { state: { include: { country: true } } } } },
        },
      },
    });
    if (subLocality) {
      return {
        found: true,
        dbStatus: "connected",
        matchedViaAlias: null,
        kind: "SUB_LOCALITY",
        canonical: {
          id: subLocality.id,
          name: subLocality.name,
          slug: subLocality.slug,
          country: {
            id: subLocality.locality.city.state.country.id,
            code: subLocality.locality.city.state.country.code,
            name: subLocality.locality.city.state.country.name,
            slug: subLocality.locality.city.state.country.slug,
          },
          state: {
            id: subLocality.locality.city.state.id,
            code: subLocality.locality.city.state.code,
            name: subLocality.locality.city.state.name,
            slug: subLocality.locality.city.state.slug,
            type: subLocality.locality.city.state.type,
          },
          city: {
            id: subLocality.locality.city.id,
            name: subLocality.locality.city.name,
            slug: subLocality.locality.city.slug,
          },
          locality: {
            id: subLocality.locality.id,
            name: subLocality.locality.name,
            slug: subLocality.locality.slug,
          },
          subLocality: {
            id: subLocality.id,
            name: subLocality.name,
            slug: subLocality.slug,
            type: subLocality.type,
          },
        },
      };
    }

    // 5. Check LocationAlias (e.g. "Gurgaon" -> Gurugram, "Bangalore" -> Bengaluru, "NCR" -> Delhi NCR)
    if (normalized) {
      const aliasRow = await prisma.locationAlias.findFirst({
        where: { isActive: true, normalizedAlias: normalized },
        include: {
          searchRegion: {
            include: {
              country: true,
              cities: { where: { city: { isActive: true } }, include: { city: true } },
            },
          },
          city: { include: { state: { include: { country: true } } } },
          locality: {
            include: { city: { include: { state: { include: { country: true } } } } },
          },
          subLocality: {
            include: {
              locality: {
                include: { city: { include: { state: { include: { country: true } } } } },
              },
            },
          },
        },
      });

      if (aliasRow?.searchRegion?.isActive) {
        const reg = aliasRow.searchRegion;
        return {
          found: true,
          dbStatus: "connected",
          matchedViaAlias: aliasRow.alias,
          kind: "SEARCH_REGION",
          canonical: {
            id: reg.id,
            name: reg.name,
            slug: reg.slug,
            country: {
              id: reg.country.id,
              code: reg.country.code,
              name: reg.country.name,
              slug: reg.country.slug,
            },
            region: {
              id: reg.id,
              code: reg.code,
              name: reg.name,
              slug: reg.slug,
              cities: reg.cities.map((c) => ({
                id: c.city.id,
                name: c.city.name,
                slug: c.city.slug,
              })),
            },
          },
        };
      }

      if (aliasRow?.city?.isActive) {
        const c = aliasRow.city;
        return {
          found: true,
          dbStatus: "connected",
          matchedViaAlias: aliasRow.alias,
          kind: "CITY",
          canonical: {
            id: c.id,
            name: c.name,
            slug: c.slug,
            country: {
              id: c.state.country.id,
              code: c.state.country.code,
              name: c.state.country.name,
              slug: c.state.country.slug,
            },
            state: {
              id: c.state.id,
              code: c.state.code,
              name: c.state.name,
              slug: c.state.slug,
              type: c.state.type,
            },
            city: { id: c.id, name: c.name, slug: c.slug },
          },
        };
      }

      if (aliasRow?.locality?.isActive && aliasRow.locality.city.isActive) {
        const l = aliasRow.locality;
        return {
          found: true,
          dbStatus: "connected",
          matchedViaAlias: aliasRow.alias,
          kind: "LOCALITY",
          canonical: {
            id: l.id,
            name: l.name,
            slug: l.slug,
            country: {
              id: l.city.state.country.id,
              code: l.city.state.country.code,
              name: l.city.state.country.name,
              slug: l.city.state.country.slug,
            },
            state: {
              id: l.city.state.id,
              code: l.city.state.code,
              name: l.city.state.name,
              slug: l.city.state.slug,
              type: l.city.state.type,
            },
            city: { id: l.city.id, name: l.city.name, slug: l.city.slug },
            locality: { id: l.id, name: l.name, slug: l.slug },
          },
        };
      }
    }

    return {
      found: false,
      dbStatus: "connected",
      matchedViaAlias: null,
      kind: null,
      canonical: null,
    };
  } catch {
    return {
      found: false,
      dbStatus: "unreachable",
      matchedViaAlias: null,
      kind: null,
      canonical: null,
    };
  }
}

export async function getLocationHierarchy(countryCode = "IN") {
  if (!isDatabaseConfigured()) {
    return { country: null, regions: [], dbStatus: "unconfigured" as const };
  }
  try {
    const country = await prisma.country.findFirst({
      where: { code: countryCode.toUpperCase(), isActive: true },
      include: {
        states: {
          where: { isActive: true },
          orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
          include: {
            cities: {
              where: { isActive: true },
              orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
              include: {
                localities: {
                  where: { isActive: true },
                  orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
                  take: 50,
                },
              },
            },
          },
        },
        searchRegions: {
          where: { isActive: true },
          orderBy: { displayOrder: "asc" },
          include: {
            cities: {
              where: { city: { isActive: true } },
              include: { city: { select: { id: true, name: true, slug: true } } },
              orderBy: { displayOrder: "asc" },
            },
          },
        },
      },
    });
    return {
      country,
      regions: country?.searchRegions ?? [],
      dbStatus: "connected" as const,
    };
  } catch {
    return { country: null, regions: [], dbStatus: "unreachable" as const };
  }
}

/**
 * Filters the documented static navigation taxonomy when the database has
 * no matching location rows or is offline.
 */
export function filterStaticLocationTaxonomy(
  query = "",
  city?: string,
  limit = 6
): LocationSuggestionItem[] {
  const normalizedQuery = query.trim().toLowerCase();
  const normalizedCity =
    city && city !== "ALL_INDIA" ? city.trim().toLowerCase() : undefined;

  return STATIC_LOCATION_TAXONOMY.filter((item) => {
    const cityMatches = normalizedCity
      ? item.city.toLowerCase() === normalizedCity
      : true;
    if (!cityMatches) return false;

    if (!normalizedQuery) return true;

    return (
      item.locality.toLowerCase().includes(normalizedQuery) ||
      item.city.toLowerCase().includes(normalizedQuery) ||
      (item.subLocality?.toLowerCase().includes(normalizedQuery) ?? false) ||
      (item.pincode?.includes(normalizedQuery) ?? false)
    );
  }).slice(0, limit);
}

/**
 * Searches normalized PostgreSQL location hierarchy (Regions, Cities, Localities, Sub-localities, Aliases),
 * then legacy Location table, and falls back to static navigation taxonomy only when unseeded or offline.
 */
export async function searchLocationSuggestions(
  query = "",
  city?: string,
  limit = 8
): Promise<DiscoveryDatasetResult<LocationSuggestionItem>> {
  const normalizedQuery = query.trim();
  const normalizedCity =
    city && city !== "ALL_INDIA" ? city.trim() : undefined;

  if (!isDatabaseConfigured()) {
    const fallback = filterStaticLocationTaxonomy(
      normalizedQuery,
      normalizedCity,
      limit
    );
    return {
      items: fallback,
      totalCount: fallback.length,
      dbStatus: "unconfigured",
      statusMessage: "Using static city/locality navigation taxonomy.",
    };
  }

  try {
    // 1. Search normalized Locality & SubLocality records (plus City/Region when no city filter locks it down)
    const [localityRes, cityRes] = await Promise.all([
      searchLocalities(normalizedCity, normalizedQuery, { limit }),
      !normalizedCity && normalizedQuery
        ? searchCities(normalizedQuery, { limit: 4, includeRegions: true })
        : Promise.resolve({ items: [], totalCount: 0, dbStatus: "connected" as const }),
    ]);

    const items: LocationSuggestionItem[] = [];

    for (const c of cityRes.items) {
      items.push({
        id: c.id,
        city: c.name,
        state: c.stateName ?? "Region",
        locality: c.name,
        subLocality: c.kind === "SEARCH_REGION" ? "Search Region" : "City",
        pincode: null,
        source: "database",
        kind: c.kind,
        slug: c.slug,
        matchedAlias: c.matchedAlias,
      });
    }

    for (const loc of localityRes.items) {
      items.push({
        id: loc.id,
        city: loc.cityName,
        state: loc.stateName,
        locality: loc.localityName,
        subLocality: loc.subLocalityName,
        pincode: loc.pincode,
        source: "database",
        kind: loc.kind,
        slug: loc.slug,
        matchedAlias: loc.matchedAlias,
      });
    }

    if (items.length > 0) {
      const sliced = items.slice(0, limit);
      return {
        items: sliced,
        totalCount: sliced.length,
        dbStatus: "connected",
      };
    }

    // 2. Legacy Location table check
    const where: Prisma.LocationWhereInput = {
      ...(normalizedCity
        ? { city: { equals: normalizedCity, mode: "insensitive" } }
        : {}),
      ...(normalizedQuery
        ? {
            OR: [
              { locality: { contains: normalizedQuery, mode: "insensitive" } },
              {
                subLocality: {
                  contains: normalizedQuery,
                  mode: "insensitive",
                },
              },
              { city: { contains: normalizedQuery, mode: "insensitive" } },
              { pincode: { contains: normalizedQuery } },
            ],
          }
        : {}),
    };

    const rows = await prisma.location.findMany({
      where,
      orderBy: [{ isPopular: "desc" }, { locality: "asc" }],
      take: limit,
    });

    if (rows.length > 0) {
      const legacyItems: LocationSuggestionItem[] = rows.map((row) => ({
        id: row.id,
        city: row.city,
        state: row.state,
        locality: row.locality,
        subLocality: row.subLocality,
        pincode: row.pincode,
        source: "database",
      }));
      return {
        items: legacyItems,
        totalCount: legacyItems.length,
        dbStatus: "connected",
      };
    }

    // 3. Static taxonomy fallback when DB has 0 matching rows
    const fallback = filterStaticLocationTaxonomy(
      normalizedQuery,
      normalizedCity,
      limit
    );
    return {
      items: fallback,
      totalCount: fallback.length,
      dbStatus: "connected",
      statusMessage:
        "No matching database Location rows; showing static navigation taxonomy.",
    };
  } catch {
    const fallback = filterStaticLocationTaxonomy(
      normalizedQuery,
      normalizedCity,
      limit
    );
    return {
      items: fallback,
      totalCount: fallback.length,
      dbStatus: "unreachable",
      statusMessage: "Database unreachable; showing static navigation taxonomy.",
    };
  }
}

// ===========================================================================
// ADMIN LOCATION MANAGEMENT (Protected by admin:manage_locations + AuditLog)
// ===========================================================================

export async function listAdminLocations(actor: AuthorizationActor, rawQuery: unknown) {
  assertPermission(actor, "admin:manage_locations");
  const query = adminLocationListQuerySchema.parse(rawQuery ?? {});

  if (!isDatabaseConfigured()) {
    return { items: [], total: 0, page: query.page, pageSize: query.pageSize, level: query.level };
  }

  const skip = (query.page - 1) * query.pageSize;
  const activeFilter =
    query.status === "ACTIVE" ? true : query.status === "INACTIVE" ? false : undefined;
  const q = query.q?.trim();

  switch (query.level) {
    case "COUNTRY": {
      const where: Prisma.CountryWhereInput = {
        ...(activeFilter !== undefined ? { isActive: activeFilter } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { code: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      };
      const [items, total] = await Promise.all([
        prisma.country.findMany({
          where,
          include: { _count: { select: { states: true, searchRegions: true } } },
          orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
          skip,
          take: query.pageSize,
        }),
        prisma.country.count({ where }),
      ]);
      return { items, total, page: query.page, pageSize: query.pageSize, level: query.level };
    }

    case "STATE": {
      await connectToMongoDB();
      const filter: Record<string, unknown> = {};
      if (activeFilter !== undefined) filter.isActive = activeFilter;
      if (query.parentId) filter.countryId = query.parentId;
      if (query.stateType) filter.type = query.stateType;
      if (q) {
        const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        filter.$or = [{ name: rx }, { code: rx }, { slug: rx }, { lgdCode: rx }];
      }

      const [stateDocs, total, distAgg, cityAgg, countryDocs] = await Promise.all([
        StateModel.find(filter)
          .sort({ displayOrder: 1, name: 1 })
          .skip(skip)
          .limit(query.pageSize)
          .lean(),
        StateModel.countDocuments(filter),
        DistrictModel.aggregate([{ $group: { _id: "$stateId", count: { $sum: 1 } } }]),
        CityModel.aggregate([{ $group: { _id: "$stateId", count: { $sum: 1 } } }]),
        prisma.country.findMany({ select: { id: true, name: true, code: true } }),
      ]);

      const distCountMap = new Map(distAgg.map((r) => [String(r._id), Number(r.count)]));
      const cityCountMap = new Map(cityAgg.map((r) => [String(r._id), Number(r.count)]));
      const countryMap = new Map(countryDocs.map((c) => [c.id, c]));

      const items = stateDocs.map((s) => ({
        ...s,
        id: String(s.id),
        country: countryMap.get(String(s.countryId)) ?? null,
        _count: {
          districts: distCountMap.get(String(s.id)) ?? 0,
          cities: cityCountMap.get(String(s.id)) ?? 0,
        },
      }));
      return { items, total, page: query.page, pageSize: query.pageSize, level: query.level };
    }

    case "DISTRICT": {
      await connectToMongoDB();
      const filter: Record<string, unknown> = {};
      if (activeFilter !== undefined) filter.isActive = activeFilter;
      const filterStateId = query.stateId ?? query.parentId;
      if (filterStateId) filter.stateId = filterStateId;
      if (q) {
        const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        filter.$or = [{ name: rx }, { slug: rx }, { lgdCode: rx }];
      }

      const [districtDocs, total] = await Promise.all([
        DistrictModel.find(filter)
          .sort({ name: 1 })
          .skip(skip)
          .limit(query.pageSize)
          .lean(),
        DistrictModel.countDocuments(filter),
      ]);

      const stateIds = Array.from(new Set(districtDocs.map((d) => String(d.stateId))));
      const districtIds = districtDocs.map((d) => String(d.id));
      const [states, cityAgg] = await Promise.all([
        stateIds.length > 0
          ? StateModel.find({ id: { $in: stateIds } })
              .select("id name code type")
              .lean()
          : Promise.resolve([]),
        districtIds.length > 0
          ? CityModel.aggregate([
              { $match: { districtId: { $in: districtIds } } },
              { $group: { _id: "$districtId", count: { $sum: 1 } } },
            ])
          : Promise.resolve([]),
      ]);
      const stateById = new Map(states.map((s) => [String(s.id), s]));
      const cityCountMap = new Map(cityAgg.map((r) => [String(r._id), Number(r.count)]));

      const items = districtDocs.map((d) => {
        const st = stateById.get(String(d.stateId));
        return {
          ...d,
          id: String(d.id),
          state: st
            ? { id: String(st.id), name: String(st.name), code: String(st.code), type: String(st.type) }
            : null,
          _count: {
            cities: cityCountMap.get(String(d.id)) ?? 0,
          },
        };
      });
      return { items, total, page: query.page, pageSize: query.pageSize, level: query.level };
    }

    case "CITY": {
      await connectToMongoDB();
      const filter: Record<string, unknown> = {};
      if (activeFilter !== undefined) filter.isActive = activeFilter;
      if (query.popularOnly !== undefined) filter.isPopular = query.popularOnly;
      const filterStateId = query.stateId ?? query.parentId;
      if (filterStateId) filter.stateId = filterStateId;
      if (query.districtId) filter.districtId = query.districtId;
      if (query.settlementType) filter.settlementType = query.settlementType;

      if (q) {
        const normQ = normalizeLocationAliasText(q);
        const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        const aliasHits = normQ
          ? await LocationAliasModel.find({
              targetType: "CITY",
              normalizedAlias: { $regex: normQ.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") },
            })
              .select("cityId targetId")
              .limit(50)
              .lean()
          : [];
        const aliasCityIds = aliasHits
          .map((a) => String(a.cityId ?? a.targetId ?? ""))
          .filter(Boolean);

        filter.$or = [
          { name: rx },
          { slug: rx },
          { lgdCode: rx },
          { administrativeDistrict: rx },
          { pincodes: rx },
          ...(normQ ? [{ normalizedName: new RegExp(normQ.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) }] : []),
          ...(aliasCityIds.length > 0 ? [{ id: { $in: aliasCityIds } }] : []),
        ];
      }

      const [cityDocs, total] = await Promise.all([
        CityModel.find(filter)
          .sort({ isPopular: -1, displayOrder: 1, name: 1 })
          .skip(skip)
          .limit(query.pageSize)
          .lean(),
        CityModel.countDocuments(filter),
      ]);

      const stateIds = Array.from(new Set(cityDocs.map((c) => String(c.stateId))));
      const districtIds = Array.from(
        new Set(cityDocs.map((c) => (c.districtId ? String(c.districtId) : "")).filter(Boolean))
      );
      const cityIds = cityDocs.map((c) => String(c.id));

      const [states, districts, aliases, locAgg] = await Promise.all([
        stateIds.length > 0
          ? StateModel.find({ id: { $in: stateIds } })
              .select("id name code type")
              .lean()
          : Promise.resolve([]),
        districtIds.length > 0
          ? DistrictModel.find({ id: { $in: districtIds } })
              .select("id name")
              .lean()
          : Promise.resolve([]),
        cityIds.length > 0
          ? LocationAliasModel.find({ cityId: { $in: cityIds } })
              .select("id cityId alias isActive")
              .lean()
          : Promise.resolve([]),
        cityIds.length > 0
          ? LocalityModel.aggregate([
              { $match: { cityId: { $in: cityIds } } },
              { $group: { _id: "$cityId", count: { $sum: 1 } } },
            ])
          : Promise.resolve([]),
      ]);

      const stateById = new Map(states.map((s) => [String(s.id), s]));
      const districtById = new Map(districts.map((d) => [String(d.id), String(d.name)]));
      const aliasMap = new Map<string, Array<{ id: string; alias: string; isActive: boolean }>>();
      for (const a of aliases) {
        const cid = String(a.cityId ?? "");
        const arr = aliasMap.get(cid) ?? [];
        arr.push({ id: String(a.id), alias: String(a.alias), isActive: Boolean(a.isActive) });
        aliasMap.set(cid, arr);
      }
      const locCountMap = new Map(locAgg.map((r) => [String(r._id), Number(r.count)]));

      const items = cityDocs.map((c) => {
        const st = stateById.get(String(c.stateId));
        const sType = (c.settlementType as SettlementType | null | undefined) ?? null;
        return {
          ...c,
          id: String(c.id),
          districtName: c.districtId
            ? districtById.get(String(c.districtId)) ?? (c.administrativeDistrict ? String(c.administrativeDistrict) : null)
            : c.administrativeDistrict
              ? String(c.administrativeDistrict)
              : null,
          settlementTypeLabel: sType ? SETTLEMENT_TYPE_LABELS[sType] : null,
          state: st
            ? {
                id: String(st.id),
                name: String(st.name),
                code: String(st.code),
                type: String(st.type),
                country: { id: "india", name: "India", code: "IN" },
              }
            : null,
          aliases: aliasMap.get(String(c.id)) ?? [],
          _count: {
            localities: locCountMap.get(String(c.id)) ?? 0,
            regionLinks: 0,
          },
        };
      });
      return { items, total, page: query.page, pageSize: query.pageSize, level: query.level };
    }

    case "LOCALITY": {
      const where: Prisma.LocalityWhereInput = {
        ...(activeFilter !== undefined ? { isActive: activeFilter } : {}),
        ...(query.popularOnly !== undefined ? { isPopular: query.popularOnly } : {}),
        ...(query.parentId ? { cityId: query.parentId } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { slug: { contains: q, mode: "insensitive" } },
                { pincode: { contains: q } },
                { city: { name: { contains: q, mode: "insensitive" } } },
              ],
            }
          : {}),
      };
      const [items, total] = await Promise.all([
        prisma.locality.findMany({
          where,
          include: {
            city: { include: { state: { select: { id: true, name: true, code: true } } } },
            aliases: { select: { id: true, alias: true, isActive: true } },
            _count: { select: { subLocalities: true } },
          },
          orderBy: [{ city: { name: "asc" } }, { displayOrder: "asc" }, { name: "asc" }],
          skip,
          take: query.pageSize,
        }),
        prisma.locality.count({ where }),
      ]);
      return { items, total, page: query.page, pageSize: query.pageSize, level: query.level };
    }

    case "SUB_LOCALITY": {
      const where: Prisma.SubLocalityWhereInput = {
        ...(activeFilter !== undefined ? { isActive: activeFilter } : {}),
        ...(query.parentId ? { localityId: query.parentId } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { slug: { contains: q, mode: "insensitive" } },
                { pincode: { contains: q } },
              ],
            }
          : {}),
      };
      const [items, total] = await Promise.all([
        prisma.subLocality.findMany({
          where,
          include: {
            locality: {
              include: { city: { select: { id: true, name: true, state: { select: { name: true } } } } },
            },
          },
          orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
          skip,
          take: query.pageSize,
        }),
        prisma.subLocality.count({ where }),
      ]);
      return { items, total, page: query.page, pageSize: query.pageSize, level: query.level };
    }

    case "SEARCH_REGION": {
      const where: Prisma.SearchRegionWhereInput = {
        ...(activeFilter !== undefined ? { isActive: activeFilter } : {}),
        ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
      };
      const [items, total] = await Promise.all([
        prisma.searchRegion.findMany({
          where,
          include: {
            country: { select: { id: true, name: true, code: true } },
            cities: {
              include: { city: { select: { id: true, name: true, slug: true, state: { select: { name: true } } } } },
              orderBy: { displayOrder: "asc" },
            },
            aliases: { select: { id: true, alias: true, isActive: true } },
          },
          orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
          skip,
          take: query.pageSize,
        }),
        prisma.searchRegion.count({ where }),
      ]);
      return { items, total, page: query.page, pageSize: query.pageSize, level: query.level };
    }

    case "ALIAS": {
      const where: Prisma.LocationAliasWhereInput = {
        ...(activeFilter !== undefined ? { isActive: activeFilter } : {}),
        ...(q
          ? {
              OR: [
                { alias: { contains: q, mode: "insensitive" } },
                { normalizedAlias: { contains: normalizeLocationAliasText(q) } },
              ],
            }
          : {}),
      };
      const [items, total] = await Promise.all([
        prisma.locationAlias.findMany({
          where,
          include: {
            city: { select: { id: true, name: true, slug: true } },
            locality: { select: { id: true, name: true, slug: true, city: { select: { name: true } } } },
            searchRegion: { select: { id: true, name: true, slug: true } },
            state: { select: { id: true, name: true } },
            country: { select: { id: true, name: true } },
          },
          orderBy: [{ createdAt: "desc" }],
          skip,
          take: query.pageSize,
        }),
        prisma.locationAlias.count({ where }),
      ]);
      return { items, total, page: query.page, pageSize: query.pageSize, level: query.level };
    }
  }
}

export async function createAdminLocation(
  actor: AuthorizationActor,
  level: LocationLevelValue,
  rawInput: unknown
) {
  assertPermission(actor, "admin:manage_locations");

  return prisma.$transaction(async (tx) => {
    switch (level) {
      case "COUNTRY": {
        const data = countryInputSchema.parse(rawInput);
        const dup = await tx.country.findFirst({
          where: { OR: [{ code: data.code }, { slug: data.slug }] },
        });
        if (dup) throw new LocationConflictError("A country with this code or slug already exists.");
        const created = await tx.country.create({ data });
        await writeLocationAudit(tx, actor, "location.country.create", "Country", created.id, null, created);
        return created;
      }

      case "STATE": {
        const data = stateInputSchema.parse(rawInput);
        const country = await tx.country.findUnique({ where: { id: data.countryId } });
        if (!country) throw new LocationValidationError("Parent country does not exist.");
        const dup = await tx.state.findFirst({
          where: {
            OR: [
              { slug: data.slug },
              { countryId: data.countryId, code: data.code },
              { countryId: data.countryId, name: { equals: data.name, mode: "insensitive" } },
            ],
          },
        });
        if (dup) throw new LocationConflictError("A state/UT with this name, code, or slug already exists.");
        const created = await tx.state.create({
          data: {
            ...data,
            normalizedName: normalizeLocationAliasText(data.name),
          },
        });
        invalidateMongooseAdapterCache("State");
        await writeLocationAudit(tx, actor, "location.state.create", "State", created.id, null, created);
        return created;
      }

      case "DISTRICT": {
        const data = districtInputSchema.parse(rawInput);
        const state = await tx.state.findUnique({ where: { id: data.stateId } });
        if (!state) throw new LocationValidationError("Parent state/UT does not exist.");
        const dup = await tx.district.findFirst({
          where: {
            OR: [
              { slug: data.slug },
              { stateId: data.stateId, name: { equals: data.name, mode: "insensitive" } },
            ],
          },
        });
        if (dup) throw new LocationConflictError(`District "${data.name}" or slug "${data.slug}" already exists.`);
        const created = await tx.district.create({
          data: {
            ...data,
            normalizedName: normalizeLocationAliasText(data.name),
            lgdCode: data.lgdCode ?? null,
            census2011Code: data.census2011Code ?? null,
            sourceName: "ADMIN_CURATED",
            lastVerifiedAt: new Date(),
          },
        });
        invalidateMongooseAdapterCache("District");
        await writeLocationAudit(tx, actor, "location.district.create", "District", created.id, null, {
          name: created.name,
          slug: created.slug,
          stateId: created.stateId,
        });
        return created;
      }

      case "CITY": {
        const data = cityInputSchema.parse(rawInput);
        const state = await tx.state.findUnique({ where: { id: data.stateId } });
        if (!state) throw new LocationValidationError("Parent state/UT does not exist.");
        let districtName = data.administrativeDistrict ?? null;
        if (data.districtId) {
          const dist = await tx.district.findUnique({ where: { id: data.districtId } });
          if (!dist || dist.stateId !== data.stateId) {
            throw new LocationValidationError("Selected district does not belong to the chosen state/UT.");
          }
          districtName = districtName ?? dist.name;
        }
        const dup = await tx.city.findFirst({
          where: {
            OR: [
              { slug: data.slug },
              data.districtId
                ? {
                    stateId: data.stateId,
                    districtId: data.districtId,
                    name: { equals: data.name, mode: "insensitive" },
                  }
                : { stateId: data.stateId, name: { equals: data.name, mode: "insensitive" } },
            ],
          },
        });
        if (dup) throw new LocationConflictError(`City "${data.name}" or slug "${data.slug}" already exists.`);
        const created = await tx.city.create({
          data: {
            ...data,
            districtId: data.districtId ?? null,
            administrativeDistrict: districtName,
            settlementType: data.settlementType ?? "TOWN",
            normalizedName: normalizeLocationAliasText(data.name),
            pincodes: data.pincodes ?? [],
            sourceName: "ADMIN_CURATED",
            lastVerifiedAt: new Date(),
            latitude: data.latitude ?? null,
            longitude: data.longitude ?? null,
            seoTitle: data.seoTitle ?? null,
            seoDescription: data.seoDescription ?? null,
          },
          include: { state: true },
        });
        invalidateMongooseAdapterCache("City");
        await writeLocationAudit(tx, actor, "location.city.create", "City", created.id, null, {
          name: created.name,
          slug: created.slug,
          stateId: created.stateId,
          districtId: created.districtId ?? null,
        });
        return created;
      }

      case "LOCALITY": {
        const data = localityInputSchema.parse(rawInput);
        const city = await tx.city.findUnique({ where: { id: data.cityId } });
        if (!city) throw new LocationValidationError("Parent city does not exist.");
        const dup = await tx.locality.findFirst({
          where: {
            OR: [
              { slug: data.slug },
              { cityId: data.cityId, name: { equals: data.name, mode: "insensitive" } },
            ],
          },
        });
        if (dup) throw new LocationConflictError(`Locality "${data.name}" already exists in ${city.name}.`);
        const created = await tx.locality.create({
          data: {
            ...data,
            district: data.district ?? null,
            pincode: data.pincode ?? null,
            latitude: data.latitude ?? null,
            longitude: data.longitude ?? null,
          },
          include: { city: { include: { state: true } } },
        });
        await writeLocationAudit(tx, actor, "location.locality.create", "Locality", created.id, null, {
          name: created.name,
          slug: created.slug,
          cityId: created.cityId,
        });
        return created;
      }

      case "SUB_LOCALITY": {
        const data = subLocalityInputSchema.parse(rawInput);
        const locality = await tx.locality.findUnique({ where: { id: data.localityId } });
        if (!locality) throw new LocationValidationError("Parent locality does not exist.");
        const dup = await tx.subLocality.findFirst({
          where: {
            OR: [
              { slug: data.slug },
              { localityId: data.localityId, name: { equals: data.name, mode: "insensitive" } },
            ],
          },
        });
        if (dup) throw new LocationConflictError(`Sub-locality "${data.name}" already exists in ${locality.name}.`);
        const created = await tx.subLocality.create({
          data: {
            ...data,
            pincode: data.pincode ?? null,
            latitude: data.latitude ?? null,
            longitude: data.longitude ?? null,
          },
        });
        await writeLocationAudit(tx, actor, "location.sub_locality.create", "SubLocality", created.id, null, {
          name: created.name,
          slug: created.slug,
          localityId: created.localityId,
        });
        return created;
      }

      case "SEARCH_REGION": {
        const data = searchRegionInputSchema.parse(rawInput);
        const country = await tx.country.findUnique({ where: { id: data.countryId } });
        if (!country) throw new LocationValidationError("Parent country does not exist.");
        const dup = await tx.searchRegion.findFirst({
          where: { OR: [{ code: data.code }, { slug: data.slug }] },
        });
        if (dup) throw new LocationConflictError("A search region with this code or slug already exists.");
        const uniqueCityIds = Array.from(new Set(data.cityIds));
        if (uniqueCityIds.length > 0) {
          const validCount = await tx.city.count({ where: { id: { in: uniqueCityIds } } });
          if (validCount !== uniqueCityIds.length) {
            throw new LocationValidationError("One or more member city IDs do not exist.");
          }
        }
        const created = await tx.searchRegion.create({
          data: {
            countryId: data.countryId,
            code: data.code,
            name: data.name,
            slug: data.slug,
            description: data.description ?? null,
            isActive: data.isActive,
            isPopular: data.isPopular,
            displayOrder: data.displayOrder,
            cities: {
              create: uniqueCityIds.map((cityId, idx) => ({ cityId, displayOrder: idx })),
            },
          },
          include: { cities: { include: { city: true } } },
        });
        await writeLocationAudit(tx, actor, "location.search_region.create", "SearchRegion", created.id, null, {
          code: created.code,
          name: created.name,
          cityCount: uniqueCityIds.length,
        });
        return created;
      }

      case "ALIAS": {
        const data = locationAliasInputSchema.parse(rawInput);
        const normalizedAlias = normalizeLocationAliasText(data.alias);
        const fkField = await resolveAliasTargetFk(tx, data.targetType, data.targetId);

        const existingAlias = await tx.locationAlias.findFirst({
          where: {
            targetType: data.targetType as LocationAliasTargetType,
            normalizedAlias,
          },
        });
        if (existingAlias) {
          throw new LocationConflictError(
            `Alias "${data.alias}" is already assigned for ${data.targetType}.`
          );
        }

        const created = await tx.locationAlias.create({
          data: {
            targetType: data.targetType as LocationAliasTargetType,
            targetId: data.targetId,
            alias: data.alias,
            normalizedAlias,
            isActive: data.isActive,
            ...fkField,
          },
        });
        await writeLocationAudit(tx, actor, "location.alias.create", "LocationAlias", created.id, null, created);
        return created;
      }
    }
  });
}

async function resolveAliasTargetFk(
  tx: Prisma.TransactionClient,
  targetType: LocationAliasTargetTypeValue,
  targetId: string
) {
  switch (targetType) {
    case "COUNTRY": {
      const row = await tx.country.findUnique({ where: { id: targetId }, select: { id: true } });
      if (!row) throw new LocationValidationError("Target country does not exist.");
      return { countryId: targetId };
    }
    case "STATE": {
      const row = await tx.state.findUnique({ where: { id: targetId }, select: { id: true } });
      if (!row) throw new LocationValidationError("Target state does not exist.");
      return { stateId: targetId };
    }
    case "DISTRICT": {
      const row = await tx.district.findUnique({ where: { id: targetId }, select: { id: true } });
      if (!row) throw new LocationValidationError("Target district does not exist.");
      return { districtId: targetId };
    }
    case "CITY": {
      const row = await tx.city.findUnique({ where: { id: targetId }, select: { id: true } });
      if (!row) throw new LocationValidationError("Target city does not exist.");
      return { cityId: targetId };
    }
    case "LOCALITY": {
      const row = await tx.locality.findUnique({ where: { id: targetId }, select: { id: true } });
      if (!row) throw new LocationValidationError("Target locality does not exist.");
      return { localityId: targetId };
    }
    case "SUB_LOCALITY": {
      const row = await tx.subLocality.findUnique({ where: { id: targetId }, select: { id: true } });
      if (!row) throw new LocationValidationError("Target sub-locality does not exist.");
      return { subLocalityId: targetId };
    }
    case "SEARCH_REGION": {
      const row = await tx.searchRegion.findUnique({ where: { id: targetId }, select: { id: true } });
      if (!row) throw new LocationValidationError("Target search region does not exist.");
      return { searchRegionId: targetId };
    }
  }
}

export async function updateAdminLocation(
  actor: AuthorizationActor,
  level: LocationLevelValue,
  id: string,
  rawInput: unknown
) {
  assertPermission(actor, "admin:manage_locations");

  return prisma.$transaction(async (tx) => {
    switch (level) {
      case "COUNTRY": {
        const data = countryInputSchema.partial().parse(rawInput);
        const current = await tx.country.findUnique({ where: { id } });
        if (!current) throw new LocationNotFoundError("Country not found.");
        const updated = await tx.country.update({ where: { id }, data });
        await writeLocationAudit(tx, actor, "location.country.update", "Country", id, current, updated);
        return updated;
      }

      case "STATE": {
        const data = stateInputSchema.partial().parse(rawInput);
        const current = await tx.state.findUnique({ where: { id } });
        if (!current) throw new LocationNotFoundError("State not found.");
        if (data.countryId) {
          const parent = await tx.country.findUnique({ where: { id: data.countryId } });
          if (!parent) throw new LocationValidationError("Parent country does not exist.");
        }
        if (data.slug && data.slug !== current.slug) {
          const dup = await tx.state.findFirst({ where: { slug: data.slug, id: { not: id } } });
          if (dup) throw new LocationConflictError(`State slug "${data.slug}" already exists.`);
        }
        const updated = await tx.state.update({
          where: { id },
          data: {
            ...data,
            ...(data.name ? { normalizedName: normalizeLocationAliasText(data.name) } : {}),
          },
        });
        invalidateMongooseAdapterCache("State");
        await writeLocationAudit(tx, actor, "location.state.update", "State", id, current, updated);
        return updated;
      }

      case "DISTRICT": {
        const data = districtUpdateSchema.parse(rawInput);
        const current = await tx.district.findUnique({ where: { id } });
        if (!current) throw new LocationNotFoundError("District not found.");
        if (data.stateId) {
          const st = await tx.state.findUnique({ where: { id: data.stateId } });
          if (!st) throw new LocationValidationError("Parent state/UT does not exist.");
        }
        if (data.slug && data.slug !== current.slug) {
          const dupSlug = await tx.district.findFirst({ where: { slug: data.slug, id: { not: id } } });
          if (dupSlug) throw new LocationConflictError(`District slug "${data.slug}" already exists.`);
        }
        const updated = await tx.district.update({
          where: { id },
          data: {
            ...data,
            ...(data.name ? { normalizedName: normalizeLocationAliasText(data.name) } : {}),
          },
        });
        invalidateMongooseAdapterCache("District");
        await writeLocationAudit(tx, actor, "location.district.update", "District", id, { name: current.name, isActive: current.isActive }, { name: updated.name, isActive: updated.isActive });
        return updated;
      }

      case "CITY": {
        const data = cityUpdateSchema.parse(rawInput);
        const current = await tx.city.findUnique({ where: { id } });
        if (!current) throw new LocationNotFoundError("City not found.");
        const nextStateId = data.stateId ?? current.stateId;
        const nextDistrictId = data.districtId !== undefined ? data.districtId : current.districtId ?? null;
        if (data.stateId) {
          const state = await tx.state.findUnique({ where: { id: data.stateId } });
          if (!state) throw new LocationValidationError("Parent state does not exist.");
        }
        if (data.districtId) {
          const dist = await tx.district.findUnique({ where: { id: data.districtId } });
          if (!dist || dist.stateId !== nextStateId) {
            throw new LocationValidationError("Selected district does not belong to the chosen state/UT.");
          }
        }
        if (data.slug && data.slug !== current.slug) {
          const dupSlug = await tx.city.findFirst({ where: { slug: data.slug, id: { not: id } } });
          if (dupSlug) throw new LocationConflictError(`City slug "${data.slug}" already exists.`);
        }
        if (data.name && data.name.toLowerCase() !== current.name.toLowerCase()) {
          const dupName = await tx.city.findFirst({
            where: {
              stateId: nextStateId,
              ...(nextDistrictId ? { districtId: nextDistrictId } : {}),
              name: { equals: data.name, mode: "insensitive" },
              id: { not: id },
            },
          });
          if (dupName) throw new LocationConflictError(`City "${data.name}" already exists in this district/state.`);
        }
        const updated = await tx.city.update({
          where: { id },
          data: {
            ...data,
            ...(data.name ? { normalizedName: normalizeLocationAliasText(data.name) } : {}),
          },
        });
        invalidateMongooseAdapterCache("City");
        await writeLocationAudit(tx, actor, "location.city.update", "City", id, { name: current.name, isActive: current.isActive }, { name: updated.name, isActive: updated.isActive });
        return updated;
      }

      case "LOCALITY": {
        const data = localityUpdateSchema.parse(rawInput);
        const current = await tx.locality.findUnique({ where: { id } });
        if (!current) throw new LocationNotFoundError("Locality not found.");
        const nextCityId = data.cityId ?? current.cityId;
        if (data.cityId) {
          const city = await tx.city.findUnique({ where: { id: data.cityId } });
          if (!city) throw new LocationValidationError("Parent city does not exist.");
        }
        if (data.slug && data.slug !== current.slug) {
          const dupSlug = await tx.locality.findFirst({ where: { slug: data.slug, id: { not: id } } });
          if (dupSlug) throw new LocationConflictError(`Locality slug "${data.slug}" already exists.`);
        }
        if (data.name && data.name.toLowerCase() !== current.name.toLowerCase()) {
          const dupName = await tx.locality.findFirst({
            where: { cityId: nextCityId, name: { equals: data.name, mode: "insensitive" }, id: { not: id } },
          });
          if (dupName) throw new LocationConflictError(`Locality "${data.name}" already exists in this city.`);
        }
        const updated = await tx.locality.update({ where: { id }, data });
        await writeLocationAudit(tx, actor, "location.locality.update", "Locality", id, { name: current.name, isActive: current.isActive }, { name: updated.name, isActive: updated.isActive });
        return updated;
      }

      case "SUB_LOCALITY": {
        const data = subLocalityUpdateSchema.parse(rawInput);
        const current = await tx.subLocality.findUnique({ where: { id } });
        if (!current) throw new LocationNotFoundError("Sub-locality not found.");
        if (data.localityId) {
          const loc = await tx.locality.findUnique({ where: { id: data.localityId } });
          if (!loc) throw new LocationValidationError("Parent locality does not exist.");
        }
        if (data.slug && data.slug !== current.slug) {
          const dupSlug = await tx.subLocality.findFirst({ where: { slug: data.slug, id: { not: id } } });
          if (dupSlug) throw new LocationConflictError(`Sub-locality slug "${data.slug}" already exists.`);
        }
        const updated = await tx.subLocality.update({ where: { id }, data });
        await writeLocationAudit(tx, actor, "location.sub_locality.update", "SubLocality", id, { name: current.name, isActive: current.isActive }, { name: updated.name, isActive: updated.isActive });
        return updated;
      }

      case "SEARCH_REGION": {
        const data = searchRegionInputSchema.partial().parse(rawInput);
        const current = await tx.searchRegion.findUnique({ where: { id } });
        if (!current) throw new LocationNotFoundError("Search region not found.");
        if (data.cityIds !== undefined) {
          const uniqueCityIds = Array.from(new Set(data.cityIds));
          if (uniqueCityIds.length > 0) {
            const validCount = await tx.city.count({ where: { id: { in: uniqueCityIds } } });
            if (validCount !== uniqueCityIds.length) {
              throw new LocationValidationError("One or more member city IDs do not exist.");
            }
          }
          await tx.searchRegionCity.deleteMany({ where: { regionId: id } });
          if (uniqueCityIds.length > 0) {
            await tx.searchRegionCity.createMany({
              data: uniqueCityIds.map((cityId, idx) => ({ regionId: id, cityId, displayOrder: idx })),
            });
          }
        }
        const { cityIds: _ignored, ...rest } = data;
        void _ignored;
        const updated = await tx.searchRegion.update({
          where: { id },
          data: rest,
          include: { cities: { include: { city: true } } },
        });
        await writeLocationAudit(tx, actor, "location.search_region.update", "SearchRegion", id, { name: current.name, isActive: current.isActive }, { name: updated.name, isActive: updated.isActive });
        return updated;
      }

      case "ALIAS": {
        const current = await tx.locationAlias.findUnique({ where: { id } });
        if (!current) throw new LocationNotFoundError("Location alias not found.");
        const patch = locationAliasUpdateSchema.parse(rawInput);
        const normalizedAlias = patch.alias
          ? normalizeLocationAliasText(patch.alias)
          : current.normalizedAlias;
        const updated = await tx.locationAlias.update({
          where: { id },
          data: {
            ...(patch.alias !== undefined ? { alias: patch.alias, normalizedAlias } : {}),
            ...(patch.isActive !== undefined ? { isActive: patch.isActive } : {}),
          },
        });
        await writeLocationAudit(tx, actor, "location.alias.update", "LocationAlias", id, current, updated);
        return updated;
      }
    }
  });
}

export async function deleteOrDeactivateAdminLocation(
  actor: AuthorizationActor,
  level: LocationLevelValue,
  id: string,
  mode: "DEACTIVATE" | "DELETE" = "DEACTIVATE"
) {
  assertPermission(actor, "admin:manage_locations");

  return prisma.$transaction(async (tx) => {
    switch (level) {
      case "COUNTRY": {
        const current = await tx.country.findUnique({
          where: { id },
          include: { _count: { select: { states: true, searchRegions: true } } },
        });
        if (!current) throw new LocationNotFoundError("Country not found.");
        if (mode === "DELETE") {
          if (current._count.states > 0 || current._count.searchRegions > 0) {
            throw new LocationConflictError("Cannot delete a country with states or search regions. Deactivate instead.");
          }
          await tx.country.delete({ where: { id } });
          await writeLocationAudit(tx, actor, "location.country.delete", "Country", id, current, null);
          return { deleted: true, id };
        }
        const updated = await tx.country.update({ where: { id }, data: { isActive: false } });
        await writeLocationAudit(tx, actor, "location.country.deactivate", "Country", id, { isActive: current.isActive }, { isActive: false });
        return updated;
      }

      case "STATE": {
        const current = await tx.state.findUnique({
          where: { id },
          include: { _count: { select: { cities: true, districts: true } } },
        });
        if (!current) throw new LocationNotFoundError("State not found.");
        if (mode === "DELETE") {
          if ((current._count?.cities ?? 0) > 0 || (current._count?.districts ?? 0) > 0) {
            throw new LocationConflictError("Cannot delete a state/UT that has districts or cities. Deactivate instead.");
          }
          await tx.state.delete({ where: { id } });
          invalidateMongooseAdapterCache("State");
          await writeLocationAudit(tx, actor, "location.state.delete", "State", id, current, null);
          return { deleted: true, id };
        }
        const updated = await tx.state.update({ where: { id }, data: { isActive: false } });
        invalidateMongooseAdapterCache("State");
        await writeLocationAudit(tx, actor, "location.state.deactivate", "State", id, { isActive: current.isActive }, { isActive: false });
        return updated;
      }

      case "DISTRICT": {
        const current = await tx.district.findUnique({
          where: { id },
          include: { _count: { select: { cities: true } } },
        });
        if (!current) throw new LocationNotFoundError("District not found.");
        if (mode === "DELETE") {
          if ((current._count?.cities ?? 0) > 0) {
            throw new LocationConflictError("Cannot delete a district that has cities or towns. Deactivate instead.");
          }
          await tx.district.delete({ where: { id } });
          invalidateMongooseAdapterCache("District");
          await writeLocationAudit(tx, actor, "location.district.delete", "District", id, current, null);
          return { deleted: true, id };
        }
        const updated = await tx.district.update({ where: { id }, data: { isActive: false } });
        invalidateMongooseAdapterCache("District");
        await writeLocationAudit(tx, actor, "location.district.deactivate", "District", id, { isActive: current.isActive }, { isActive: false });
        return updated;
      }

      case "CITY": {
        const current = await tx.city.findUnique({
          where: { id },
          include: { _count: { select: { localities: true, legacyLocations: true } } },
        });
        if (!current) throw new LocationNotFoundError("City not found.");
        if (mode === "DELETE") {
          if (current._count.localities > 0 || current._count.legacyLocations > 0) {
            throw new LocationConflictError("Cannot delete a city referenced by localities or listings. Deactivate instead.");
          }
          await tx.city.delete({ where: { id } });
          await writeLocationAudit(tx, actor, "location.city.delete", "City", id, current, null);
          return { deleted: true, id };
        }
        const updated = await tx.city.update({ where: { id }, data: { isActive: false } });
        await writeLocationAudit(tx, actor, "location.city.deactivate", "City", id, { isActive: current.isActive }, { isActive: false });
        return updated;
      }

      case "LOCALITY": {
        const current = await tx.locality.findUnique({
          where: { id },
          include: { _count: { select: { subLocalities: true, legacyLocations: true } } },
        });
        if (!current) throw new LocationNotFoundError("Locality not found.");
        if (mode === "DELETE") {
          if (current._count.subLocalities > 0 || current._count.legacyLocations > 0) {
            throw new LocationConflictError("Cannot delete a locality referenced by sub-localities or listings. Deactivate instead.");
          }
          await tx.locality.delete({ where: { id } });
          await writeLocationAudit(tx, actor, "location.locality.delete", "Locality", id, current, null);
          return { deleted: true, id };
        }
        const updated = await tx.locality.update({ where: { id }, data: { isActive: false } });
        await writeLocationAudit(tx, actor, "location.locality.deactivate", "Locality", id, { isActive: current.isActive }, { isActive: false });
        return updated;
      }

      case "SUB_LOCALITY": {
        const current = await tx.subLocality.findUnique({
          where: { id },
          include: { _count: { select: { legacyLocations: true } } },
        });
        if (!current) throw new LocationNotFoundError("Sub-locality not found.");
        if (mode === "DELETE") {
          if (current._count.legacyLocations > 0) {
            throw new LocationConflictError("Cannot delete a sub-locality referenced by listings. Deactivate instead.");
          }
          await tx.subLocality.delete({ where: { id } });
          await writeLocationAudit(tx, actor, "location.sub_locality.delete", "SubLocality", id, current, null);
          return { deleted: true, id };
        }
        const updated = await tx.subLocality.update({ where: { id }, data: { isActive: false } });
        await writeLocationAudit(tx, actor, "location.sub_locality.deactivate", "SubLocality", id, { isActive: current.isActive }, { isActive: false });
        return updated;
      }

      case "SEARCH_REGION": {
        const current = await tx.searchRegion.findUnique({ where: { id } });
        if (!current) throw new LocationNotFoundError("Search region not found.");
        if (mode === "DELETE") {
          await tx.searchRegion.delete({ where: { id } });
          await writeLocationAudit(tx, actor, "location.search_region.delete", "SearchRegion", id, current, null);
          return { deleted: true, id };
        }
        const updated = await tx.searchRegion.update({ where: { id }, data: { isActive: false } });
        await writeLocationAudit(tx, actor, "location.search_region.deactivate", "SearchRegion", id, { isActive: current.isActive }, { isActive: false });
        return updated;
      }

      case "ALIAS": {
        const current = await tx.locationAlias.findUnique({ where: { id } });
        if (!current) throw new LocationNotFoundError("Location alias not found.");
        if (mode === "DELETE") {
          await tx.locationAlias.delete({ where: { id } });
          await writeLocationAudit(tx, actor, "location.alias.delete", "LocationAlias", id, current, null);
          return { deleted: true, id };
        }
        const updated = await tx.locationAlias.update({ where: { id }, data: { isActive: false } });
        await writeLocationAudit(tx, actor, "location.alias.deactivate", "LocationAlias", id, { isActive: current.isActive }, { isActive: false });
        return updated;
      }
    }
  });
}
