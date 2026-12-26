import { illustrationUrl, resolveIllustrationKind } from "@/lib/property/listing-media";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { getVerifiedCityAliasVariants } from "@/lib/locations/normalization";
import type {
  DiscoveryDatasetResult,
  PropertySummary,
} from "@/types";
import {
  propertySearchFilterSchema,
  type PropertySearchFilters,
  type TransactionTypeValue,
} from "@/validations/search";
import type { Prisma } from "@/lib/db/types";
import { buildPgSharingWhere } from "@/modules/search/pg-filters";

/**
 * Strict public select/include projection.
 * Explicitly excludes private user credentials, emails, phone numbers,
 * moderation notes, and internal audit fields.
 */
export const PUBLIC_PROPERTY_INCLUDE = {
  location: {
    select: {
      id: true,
      slug: true,
      city: true,
      state: true,
      locality: true,
      subLocality: true,
      pincode: true,
      latitude: true,
      longitude: true,
    },
  },
  categoryDefinition: {
    select: {
      name: true,
      slug: true,
    },
  },
  propertyTypeDefinition: {
    select: {
      name: true,
      slug: true,
    },
  },
  project: {
    select: {
      name: true,
      slug: true,
    },
  },
  amenities: {
    select: {
      code: true,
      name: true,
    },
    take: 8,
  },
  media: {
    where: { mediaType: "IMAGE" as const, moderationStatus: "APPROVED" },
    select: {
      id: true,
      url: true,
      altText: true,
      caption: true,
      isPrimary: true,
    },
    orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }],
    take: 8,
  },
  owner: {
    select: {
      roles: true,
      status: true,
    },
  },
  organization: {
    select: {
      name: true,
      slug: true,
      type: true,
      status: true,
    },
  },
} satisfies Prisma.PropertyInclude;

export type PublicPropertyRow = Prisma.PropertyGetPayload<{
  include: typeof PUBLIC_PROPERTY_INCLUDE;
}>;

/**
 * Constructs the mandatory Prisma WhereInput for public property queries.
 * Guarantees that DRAFT, PENDING_MODERATION, REJECTED, EXPIRED, ARCHIVED,
 * soft-deleted, or suspended-account listings never appear in public feeds.
 */
export function buildPublicActivePropertyWhere(
  additionalWhere?: Prisma.PropertyWhereInput,
  referenceDate: Date = new Date()
): Prisma.PropertyWhereInput {
  return {
    status: "ACTIVE",
    deletedAt: null,
    owner: {
      status: "ACTIVE",
      deletedAt: null,
    },
    AND: [
      { OR: [{ expiresAt: null }, { expiresAt: { gt: referenceDate } }] },
      {
        OR: [
          { organizationId: null },
          {
            organization: {
              is: { status: "VERIFIED", deletedAt: null },
            },
          },
        ],
      },
      ...(additionalWhere ? [additionalWhere] : []),
    ],
  };
}

/**
 * Pure predicate verifying whether a candidate property record satisfies
 * public visibility and publication rules. Useful for both service guards and tests.
 */
export function isPubliclyVisibleProperty(
  record: {
    status: string;
    deletedAt?: Date | null;
    expiresAt?: Date | null;
    ownerStatus?: string;
    ownerDeletedAt?: Date | null;
    organizationStatus?: string | null;
    organizationDeletedAt?: Date | null;
  },
  referenceDate: Date = new Date()
): boolean {
  if (record.status !== "ACTIVE") return false;
  if (record.deletedAt !== null && record.deletedAt !== undefined) return false;
  if (record.expiresAt && record.expiresAt <= referenceDate) return false;
  if (record.ownerStatus && record.ownerStatus !== "ACTIVE") return false;
  if (record.ownerDeletedAt) return false;
  if (record.organizationStatus && record.organizationStatus !== "VERIFIED") {
    return false;
  }
  if (record.organizationDeletedAt) return false;
  return true;
}

/**
 * Maps a Prisma Property row into a sanitized public PropertySummary view model.
 */
function extractPublicSpecs(dynamicAttributes: Prisma.JsonValue | null | undefined) {
  if (!dynamicAttributes || typeof dynamicAttributes !== "object" || Array.isArray(dynamicAttributes)) {
    return undefined;
  }
  const raw = dynamicAttributes as Record<string, unknown>;
  const specs: PropertySummary["publicSpecs"] = {};
  if (typeof raw.road_width_ft === "number") specs.roadWidthFt = raw.road_width_ft;
  if (typeof raw.workstations === "number") specs.workstations = raw.workstations;
  if (typeof raw.cabins === "number") specs.cabins = raw.cabins;
  if (typeof raw.gender_eligibility === "string") specs.pgGender = raw.gender_eligibility;
  if (typeof raw.sharing_type === "string") specs.pgSharing = raw.sharing_type;
  if (typeof raw.food_included === "boolean") specs.foodIncluded = raw.food_included;
  if (typeof raw.ac_available === "boolean") specs.acAvailable = raw.ac_available;
  if (typeof raw.wifi_available === "boolean") specs.wifiAvailable = raw.wifi_available;
  if (typeof raw.ownership_type === "string") specs.ownershipType = raw.ownership_type;
  return Object.keys(specs).length > 0 ? specs : undefined;
}

export function mapPropertyToSummary(row: PublicPropertyRow): PropertySummary {
  const listerType: PropertySummary["listerType"] =
    row.organization?.type === "BUILDER_DEVELOPER"
      ? "BUILDER"
      : row.organization?.type === "BROKER_AGENCY" ||
          row.owner.roles.includes("BROKER")
        ? "BROKER"
        : "OWNER";
  const illustrationKind = resolveIllustrationKind({
    transactionType: row.transactionType,
    category: row.category,
    propertyType: row.propertyType,
    propertyTypeName: row.propertyTypeDefinition?.name,
  });

  return {
    id: row.id,
    slug: row.slug,
    referenceCode: row.referenceCode,
    title: row.title,
    transactionType: row.transactionType,
    category: row.category,
    categoryName: row.categoryDefinition?.name ?? null,
    propertyType: row.propertyType,
    propertyTypeName: row.propertyTypeDefinition?.name ?? null,
    listingPurposeCode: row.listingPurposeCode ?? null,
    status: row.status,
    price: Number(row.price),
    pricePerSqft: row.pricePerSqft ? Number(row.pricePerSqft) : null,
    securityDeposit: row.securityDeposit ? Number(row.securityDeposit) : null,
    maintenanceMonthly: row.maintenanceMonthly
      ? Number(row.maintenanceMonthly)
      : null,
    isPriceNegotiable: row.isPriceNegotiable,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    balconies: row.balconies,
    carpetAreaSqft: row.carpetAreaSqft ? Number(row.carpetAreaSqft) : null,
    builtUpAreaSqft: row.builtUpAreaSqft ? Number(row.builtUpAreaSqft) : null,
    superBuiltUpAreaSqft: row.superBuiltUpAreaSqft
      ? Number(row.superBuiltUpAreaSqft)
      : null,
    plotAreaSqft: row.plotAreaSqft ? Number(row.plotAreaSqft) : null,
    furnishingStatus: row.furnishingStatus,
    facing: row.facing,
    possessionStatus: row.possessionStatus,
    availableFrom: row.availableFrom ? row.availableFrom.toISOString().slice(0, 10) : null,
    propertyAgeYears: row.propertyAgeYears,
    coveredParkingCount: row.coveredParkingCount,
    openParkingCount: row.openParkingCount,
    floorNumber: row.floorNumber,
    totalFloors: row.totalFloors,
    projectName: row.project?.name ?? null,
    reraRegistrationNo: row.reraRegistrationNo,
    isVerified: row.isVerified,
    isFeatured: row.isFeatured,
    isExclusive: row.isExclusive,
    createdAt: row.createdAt ? row.createdAt.toISOString() : null,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    location: {
      id: row.location.id,
      slug: row.location.slug,
      city: row.location.city,
      state: row.location.state,
      locality: row.location.locality,
      subLocality: null,
      pincode: null,
      latitude: null,
      longitude: null,
    },
    media: row.media.map((item) => ({
      id: item.id,
      // The stored address is never published; `id` lets a verified viewer ask for the photo itself.
      url: illustrationUrl(illustrationKind),
      altText: item.altText?.trim() || `Photo of ${row.title}`,
      caption: item.caption,
      isPrimary: item.isPrimary,
      isIllustration: true,
    })),
    amenities: row.amenities.map((a) => ({ code: a.code, name: a.name })),
    publicSpecs: extractPublicSpecs(row.dynamicAttributes),
    listerName:
      row.organization?.name ??
      (listerType === "OWNER"
        ? "Property Owner"
        : listerType === "BROKER"
          ? "Real Estate Professional"
          : "Property Builder"),
    listerType,
    organizationName: row.organization?.name ?? null,
    organizationSlug: row.organization?.slug ?? null,
  };
}

/** Public summaries in the order asked for, or null when the listings cannot be read. */
export async function getPublicPropertySummariesByIds(
  ids: readonly string[],
  key: "id" | "slug" = "id"
): Promise<PropertySummary[] | null> {
  if (ids.length === 0) return [];
  if (!isDatabaseConfigured()) return null;
  try {
    const rows = await prisma.property.findMany({
      where: buildPublicActivePropertyWhere({ [key]: { in: [...ids] } }),
      include: PUBLIC_PROPERTY_INCLUDE,
      take: ids.length,
    });
    const byId = new Map(rows.map((row) => [row[key], mapPropertyToSummary(row)]));
    return ids.flatMap((id) => byId.get(id) ?? []);
  } catch {
    return null;
  }
}

/**
 * Fetches featured active properties from PostgreSQL.
 * Never labels ordinary listings as Featured (`isFeatured: true` required).
 */
export async function getFeaturedProperties(
  limit = 6
): Promise<DiscoveryDatasetResult<PropertySummary>> {
  if (!isDatabaseConfigured()) {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unconfigured",
      statusMessage: "Database connection string is not configured.",
    };
  }

  try {
    const where = buildPublicActivePropertyWhere({
      isFeatured: true,
    });

    const [rows, totalCount] = await Promise.all([
      prisma.property.findMany({
        where,
        include: PUBLIC_PROPERTY_INCLUDE,
        orderBy: [
          { publishedAt: { sort: "desc", nulls: "last" } },
          { createdAt: "desc" },
        ],
        take: limit,
      }),
      prisma.property.count({ where }),
    ]);

    return {
      items: rows.map(mapPropertyToSummary),
      totalCount,
      dbStatus: "connected",
    };
  } catch {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unreachable",
      statusMessage:
        "PostgreSQL database is currently unreachable. Start the local PostgreSQL instance and run migrations to query live listings.",
    };
  }
}

/**
 * Fetches newly listed active properties from PostgreSQL ordered by publication timestamp.
 */
export async function getNewlyListedProperties(
  limit = 6
): Promise<DiscoveryDatasetResult<PropertySummary>> {
  if (!isDatabaseConfigured()) {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unconfigured",
      statusMessage: "Database connection string is not configured.",
    };
  }

  try {
    const where = buildPublicActivePropertyWhere();

    const [rows, totalCount] = await Promise.all([
      prisma.property.findMany({
        where,
        include: PUBLIC_PROPERTY_INCLUDE,
        orderBy: [
          { publishedAt: { sort: "desc", nulls: "last" } },
          { createdAt: "desc" },
        ],
        take: limit,
      }),
      prisma.property.count({ where }),
    ]);

    return {
      items: rows.map(mapPropertyToSummary),
      totalCount,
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

/**
 * Fetches verified / recommended active properties filtered by transaction type.
 */
export async function getRecommendedProperties(
  transactionType: TransactionTypeValue = "BUY",
  limit = 6
): Promise<DiscoveryDatasetResult<PropertySummary>> {
  if (!isDatabaseConfigured()) {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unconfigured",
      statusMessage: "Database connection string is not configured.",
    };
  }

  try {
    const where = buildPublicActivePropertyWhere({
      transactionType,
      isVerified: true,
    });

    const [rows, totalCount] = await Promise.all([
      prisma.property.findMany({
        where,
        include: PUBLIC_PROPERTY_INCLUDE,
        orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
        take: limit,
      }),
      prisma.property.count({ where }),
    ]);

    return {
      items: rows.map(mapPropertyToSummary),
      totalCount,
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

/**
 * Executes a validated server-side property query against PostgreSQL.
 */
export async function searchActiveProperties(
  rawFilters: Partial<PropertySearchFilters>
): Promise<DiscoveryDatasetResult<PropertySummary>> {
  const filters = propertySearchFilterSchema.parse(rawFilters);

  if (!isDatabaseConfigured()) {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unconfigured",
      statusMessage: "Database connection string is not configured.",
    };
  }

  try {
    const filterClauses: Prisma.PropertyWhereInput = {
      transactionType: filters.transactionType,
      ...(filters.propertyTypes.length > 0
        ? { propertyType: { in: filters.propertyTypes } }
        : {}),
      ...(filters.bedrooms.length > 0
        ? { bedrooms: { in: filters.bedrooms } }
        : {}),
      ...(filters.possessionStatus
        ? { possessionStatus: filters.possessionStatus }
        : {}),
      ...(filters.furnishingStatus
        ? { furnishingStatus: filters.furnishingStatus }
        : {}),
      ...(filters.transactionType === "PG" && filters.pgSharing
        ? { AND: [buildPgSharingWhere([filters.pgSharing])] }
        : {}),
      ...(filters.reraVerifiedOnly ? { isVerified: true } : {}),
      ...(filters.listedBy === "OWNER"
        ? { organizationId: null }
        : filters.listedBy === "BROKER"
          ? { organization: { type: "BROKER_AGENCY", status: "VERIFIED" } }
          : filters.listedBy === "BUILDER"
            ? { organization: { type: "BUILDER_DEVELOPER", status: "VERIFIED" } }
            : {}),
      ...(filters.minBudget !== undefined || filters.maxBudget !== undefined
        ? {
            price: {
              ...(filters.minBudget !== undefined
                ? { gte: filters.minBudget }
                : {}),
              ...(filters.maxBudget !== undefined
                ? { lte: filters.maxBudget }
                : {}),
            },
          }
        : {}),
      ...(filters.state || filters.district || filters.city || filters.localityQuery
        ? {
            location: {
              ...(filters.state
                ? { state: { equals: filters.state, mode: "insensitive" } }
                : {}),
              ...(filters.city
                ? (() => {
                    const variants = getVerifiedCityAliasVariants(filters.city);
                    return variants.length > 1
                      ? { city: { in: variants, mode: "insensitive" } }
                      : { city: { equals: filters.city, mode: "insensitive" } };
                  })()
                : {}),
              ...(filters.district && !filters.city
                ? {
                    OR: [
                      { city: { contains: filters.district, mode: "insensitive" } },
                      { locality: { contains: filters.district, mode: "insensitive" } },
                    ],
                  }
                : {}),
              ...(filters.localityQuery
                ? {
                    OR: [
                      {
                        locality: {
                          contains: filters.localityQuery,
                          mode: "insensitive",
                        },
                      },
                      {
                        subLocality: {
                          contains: filters.localityQuery,
                          mode: "insensitive",
                        },
                      },
                      {
                        city: {
                          contains: filters.localityQuery,
                          mode: "insensitive",
                        },
                      },
                      {
                        state: {
                          contains: filters.localityQuery,
                          mode: "insensitive",
                        },
                      },
                      {
                        pincode: {
                          contains: filters.localityQuery,
                        },
                      },
                    ],
                  }
                : {}),
            },
          }
        : {}),
    };

    const where = buildPublicActivePropertyWhere(filterClauses);

    const orderBy: Prisma.PropertyOrderByWithRelationInput[] =
      filters.sortBy === "PRICE_ASC"
        ? [{ price: "asc" }, { publishedAt: "desc" }, { id: "asc" }]
        : filters.sortBy === "PRICE_DESC"
          ? [{ price: "desc" }, { publishedAt: "desc" }, { id: "asc" }]
          : filters.sortBy === "AREA_ASC"
            ? [
                { carpetAreaSqft: { sort: "asc", nulls: "last" } },
                { plotAreaSqft: { sort: "asc", nulls: "last" } },
                { id: "asc" },
              ]
            : filters.sortBy === "AREA_DESC"
              ? [
                  { carpetAreaSqft: { sort: "desc", nulls: "last" } },
                  { plotAreaSqft: { sort: "desc", nulls: "last" } },
                  { id: "asc" },
                ]
              : filters.sortBy === "NEWEST"
                ? [{ publishedAt: "desc" }, { createdAt: "desc" }, { id: "asc" }]
                : [
                    { isFeatured: "desc" },
                    { isVerified: "desc" },
                    { publishedAt: "desc" },
                    { id: "asc" },
                  ];

    const skip = (filters.page - 1) * filters.pageSize;

    const [rows, totalCount] = await Promise.all([
      prisma.property.findMany({
        where,
        include: PUBLIC_PROPERTY_INCLUDE,
        orderBy,
        skip,
        take: filters.pageSize,
      }),
      prisma.property.count({ where }),
    ]);

    const mapped = rows.map(mapPropertyToSummary);
    const items =
      filters.sortBy === "PRICE_ASC" || filters.sortBy === "PRICE_DESC"
        ? [
            ...mapped.filter((item) => item.price > 0),
            ...mapped.filter((item) => item.price <= 0),
          ]
        : mapped;

    return {
      items,
      totalCount,
      dbStatus: "connected",
    };
  } catch {
    return {
      items: [],
      totalCount: 0,
      dbStatus: "unreachable",
      statusMessage: "Property directory is temporarily unavailable.",
    };
  }
}
