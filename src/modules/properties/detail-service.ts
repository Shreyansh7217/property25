import { restrictPropertyDetail } from "@/modules/property-access/service";
import type { Prisma } from "@/lib/db/types";
import { hasPermission } from "@/lib/auth/rbac";
import type { AuthorizationActor } from "@/lib/auth/session";
import {
  createPublicCachedLoader,
  PUBLIC_CACHE_TAGS,
} from "@/lib/cache/public-cache";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { buildLocalityMarketIntelligence } from "@/lib/locality/intelligence-engine";
import {
  buildDynamicAttributeSections,
  buildPropertyBreadcrumbs,
  buildPropertyHighlights,
  categorizePropertyMedia,
  sanitizePublicAdvertiser,
} from "@/lib/property/detail-helpers";
import { PropertyNotFoundError } from "@/modules/properties/errors";
import {
  buildPublicActivePropertyWhere,
  isPubliclyVisibleProperty,
  mapPropertyToSummary,
  PUBLIC_PROPERTY_INCLUDE,
} from "@/modules/properties/service";
import { getPropertyFieldSchema } from "@/modules/taxonomy/service";
import type { PublicPropertySpecs, PropertySummary } from "@/types";
import type {
  PropertyDetailDto,
  PropertyDetailMediaItem,
  PropertyLocalityContextSummary,
} from "@/types/property-detail";
import type { FacingDirectionValue, ListingStatusValue } from "@/validations/property";
import { propertySlugParamSchema } from "@/validations/property-detail";
import type { ListingPurposeCodeValue } from "@/validations/taxonomy";
import type {
  FurnishingStatusValue,
  PossessionStatusValue,
  PropertyCategoryValue,
  PropertyTypeValue,
  TransactionTypeValue,
} from "@/validations/search";

export const DETAIL_PROPERTY_INCLUDE = {
  location: {
    select: {
      id: true,
      country: true,
      state: true,
      city: true,
      locality: true,
      subLocality: true,
      pincode: true,
      latitude: true,
      longitude: true,
      cityRef: { select: { slug: true, name: true } },
      localityRef: { select: { slug: true, name: true } },
      subLocalityRef: { select: { slug: true, name: true } },
    },
  },
  categoryDefinition: { select: { code: true, name: true, slug: true } },
  propertyTypeDefinition: { select: { id: true, code: true, name: true, slug: true } },
  project: {
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      coverImageUrl: true,
      reraRegistrationNo: true,
      possessionStatus: true,
      totalAreaAcres: true,
      totalTowers: true,
      totalUnits: true,
      priceRangeMin: true,
      priceRangeMax: true,
      launchDate: true,
      possessionDate: true,
      isVerified: true,
      deletedAt: true,
      units: {
        select: {
          bhkConfig: true,
        },
      },
      organization: {
        select: {
          name: true,
          slug: true,
          status: true,
          description: true,
          establishedYear: true,
          headquartersCity: true,
          logoUrl: true,
        },
      },
    },
  },
  owner: {
    select: {
      id: true,
      fullName: true,
      roles: true,
      status: true,
      deletedAt: true,
      businessVerification: {
        where: { status: "VERIFIED" },
        select: { type: true, status: true },
      },
    },
  },
  listedBy: {
    select: {
      id: true,
      fullName: true,
      roles: true,
      businessVerification: {
        where: { status: "VERIFIED" },
        select: { type: true, status: true },
      },
    },
  },
  organization: {
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      type: true,
      status: true,
      deletedAt: true,
      reraRegistrationNo: true,
      headquartersCity: true,
      establishedYear: true,
      logoUrl: true,
    },
  },
  media: {
    where: { moderationStatus: "APPROVED" },
    orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
    select: {
      id: true,
      url: true,
      altText: true,
      caption: true,
      mediaType: true,
      sortOrder: true,
      isPrimary: true,
      width: true,
      height: true,
      mediaCategory: true,
      floorPlanTitle: true,
      floorPlanAreaSqft: true,
    },
  },
  amenities: {
    orderBy: [{ category: "asc" }, { name: "asc" }],
    select: {
      id: true,
      code: true,
      name: true,
      category: true,
      iconName: true,
    },
  },
} satisfies Prisma.PropertyInclude;

export type DetailPropertyRow = Prisma.PropertyGetPayload<{
  include: typeof DETAIL_PROPERTY_INCLUDE;
}>;

async function canActorPreviewDraft(
  actor: AuthorizationActor | undefined,
  row: Pick<DetailPropertyRow, "ownerId" | "listedById" | "organizationId">
): Promise<boolean> {
  if (!actor || !actor.isAuthenticated || !actor.userId) return false;
  if (hasPermission(actor, "property:moderate")) return true;
  if (row.ownerId === actor.userId || row.listedById === actor.userId) return true;

  if (row.organizationId) {
    const membership = await prisma.organizationMembership.findFirst({
      where: {
        userId: actor.userId,
        organizationId: row.organizationId,
        status: "ACTIVE",
      },
      select: { id: true },
    });
    if (membership) return true;
  }

  return false;
}

function resolveNumericDecimal(val: Prisma.Decimal | null | undefined): number | null {
  if (val === null || val === undefined) return null;
  const num = Number(val.toString());
  return Number.isFinite(num) ? num : null;
}

const resolveNumericCoordinate = resolveNumericDecimal;

function toListingPurposeCode(
  row: Pick<DetailPropertyRow, "listingPurposeCode" | "transactionType">
): ListingPurposeCodeValue {
  const raw = row.listingPurposeCode?.toUpperCase();
  if (raw === "BUY" || raw === "RENT" || raw === "LEASE") return raw;
  if (row.transactionType === "RENT" || row.transactionType === "PG") return "RENT";
  if (row.transactionType === "COMMERCIAL") return "LEASE";
  return "BUY";
}

function extractPublicSpecs(dynamicAttributes: unknown): PublicPropertySpecs | undefined {
  if (!dynamicAttributes || typeof dynamicAttributes !== "object" || Array.isArray(dynamicAttributes)) {
    return undefined;
  }
  const attrs = dynamicAttributes as Record<string, unknown>;
  const specs: PublicPropertySpecs = {};

  if (typeof attrs.pg_gender === "string") specs.pgGender = attrs.pg_gender;
  else if (typeof attrs.pgGender === "string") specs.pgGender = attrs.pgGender;

  if (typeof attrs.pg_sharing === "string") specs.pgSharing = attrs.pg_sharing;
  else if (typeof attrs.pgSharing === "string") specs.pgSharing = attrs.pgSharing;

  if (typeof attrs.food_included === "boolean") specs.foodIncluded = attrs.food_included;
  else if (typeof attrs.foodIncluded === "boolean") specs.foodIncluded = attrs.foodIncluded;

  if (typeof attrs.workstations === "number") specs.workstations = attrs.workstations;
  if (typeof attrs.cabins === "number") specs.cabins = attrs.cabins;

  if (typeof attrs.road_width_ft === "number") specs.roadWidthFt = attrs.road_width_ft;
  else if (typeof attrs.roadWidthFt === "number") specs.roadWidthFt = attrs.roadWidthFt;

  if (typeof attrs.ownership_type === "string") specs.ownershipType = attrs.ownership_type;
  else if (typeof attrs.ownershipType === "string") specs.ownershipType = attrs.ownershipType;

  return Object.keys(specs).length > 0 ? specs : undefined;
}

export async function getPublicPropertyDetailBySlug(
  rawSlug: string,
  options?: {
    actor?: AuthorizationActor;
    allowDraftPreview?: boolean;
  }
): Promise<PropertyDetailDto> {
  const parsedSlug = propertySlugParamSchema.safeParse(rawSlug);
  if (!parsedSlug.success) {
    throw new PropertyNotFoundError("Listing was not found.");
  }

  if (!isDatabaseConfigured()) {
    throw new PropertyNotFoundError("Property listing inventory is unavailable.");
  }

  const row = await prisma.property.findUnique({
    where: { slug: parsedSlug.data.toLowerCase() },
    include: DETAIL_PROPERTY_INCLUDE,
  });

  if (!row || row.deletedAt !== null) {
    throw new PropertyNotFoundError("Listing was not found.");
  }

  const isPublicActive = isPubliclyVisibleProperty({
    status: row.status,
    deletedAt: row.deletedAt,
    expiresAt: row.expiresAt,
    ownerStatus: row.owner.status,
    ownerDeletedAt: row.owner.deletedAt,
    organizationStatus: row.organization?.status,
    organizationDeletedAt: row.organization?.deletedAt,
  });

  let isPreviewMode = false;
  if (!isPublicActive) {
    if (!options?.allowDraftPreview) {
      throw new PropertyNotFoundError("Listing was not found or is not currently active.");
    }
    const authorized = await canActorPreviewDraft(options.actor, row);
    if (!authorized) {
      throw new PropertyNotFoundError("Listing was not found or is not currently active.");
    }
    isPreviewMode = true;
  }

  const rawAttrs =
    row.dynamicAttributes &&
    typeof row.dynamicAttributes === "object" &&
    !Array.isArray(row.dynamicAttributes)
      ? (row.dynamicAttributes as Record<string, unknown>)
      : {};

  const purposeCode = toListingPurposeCode(row);
  const [schemaResult, activeListingsCount, savedRecord] = await Promise.all([
    getPropertyFieldSchema(
      row.propertyTypeDefinitionId ?? row.propertyType,
      purposeCode,
      rawAttrs
    ),
    prisma.property.count({
      where: buildPublicActivePropertyWhere({
        OR: [
          { ownerId: row.ownerId },
          ...(row.organizationId ? [{ organizationId: row.organizationId }] : []),
        ],
      }),
    }),
    options?.actor?.isAuthenticated && options.actor.userId
      ? prisma.savedProperty.findUnique({
          where: {
            userId_propertyId: {
              userId: options.actor.userId,
              propertyId: row.id,
            },
          },
          select: { id: true },
        })
      : Promise.resolve(null),
  ]);

  const mediaItems: PropertyDetailMediaItem[] = row.media.map((m) => ({
    id: m.id,
    url: m.url,
    altText: m.altText ?? row.title,
    caption: m.caption ?? null,
    mediaType: m.mediaType,
    isPrimary: m.isPrimary,
    sortOrder: m.sortOrder,
    width: m.width,
    height: m.height,
    mediaCategory: m.mediaCategory ?? null,
    floorPlanTitle: m.floorPlanTitle ?? null,
    floorPlanAreaSqft: m.floorPlanAreaSqft ?? null,
  }));

  const categorizedMedia = categorizePropertyMedia(mediaItems);
  const publicSpecs = extractPublicSpecs(rawAttrs);

  const transactionType = row.transactionType as TransactionTypeValue;
  const category = row.category as PropertyCategoryValue;
  const propertyType = row.propertyType as PropertyTypeValue;
  const possessionStatus = row.possessionStatus as PossessionStatusValue;

  const carpetAreaSqft = resolveNumericDecimal(row.carpetAreaSqft);
  const builtUpAreaSqft = resolveNumericDecimal(row.builtUpAreaSqft);
  const superBuiltUpAreaSqft = resolveNumericDecimal(row.superBuiltUpAreaSqft);
  const plotAreaSqft = resolveNumericDecimal(row.plotAreaSqft);

  const highlights = buildPropertyHighlights({
    transactionType,
    category,
    propertyType,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    balconies: row.balconies,
    carpetAreaSqft,
    builtUpAreaSqft,
    superBuiltUpAreaSqft,
    plotAreaSqft,
    floorNumber: row.floorNumber,
    totalFloors: row.totalFloors,
    coveredParkingCount: row.coveredParkingCount,
    openParkingCount: row.openParkingCount,
    furnishingStatus: row.furnishingStatus as FurnishingStatusValue | null,
    facing: row.facing as FacingDirectionValue | null,
    possessionStatus,
    propertyAgeYears: row.propertyAgeYears,
    availableFrom: row.availableFrom?.toISOString().split("T")[0] ?? null,
    securityDeposit: row.securityDeposit ? Number(row.securityDeposit.toString()) : null,
    reraRegistrationNo: row.reraRegistrationNo,
    publicSpecs,
  });

  const dynamicAttributeSections = buildDynamicAttributeSections(
    schemaResult.fields,
    rawAttrs
  );

  const latitude = resolveNumericCoordinate(row.location.latitude);
  const longitude = resolveNumericCoordinate(row.location.longitude);

  const listerVerified = (row.listedBy?.businessVerification.length ?? 0) > 0;
  const ownerVerified = row.owner.businessVerification.length > 0;

  const advertiser = sanitizePublicAdvertiser({
    listerFullName: row.listedBy?.fullName,
    ownerFullName: row.owner.fullName,
    listerRoles: row.listedBy?.roles,
    ownerRoles: row.owner.roles,
    isVerifiedBusiness: listerVerified || ownerVerified,
    organization: row.organization,
    activeListingsCount,
  });

  const breadcrumbs = buildPropertyBreadcrumbs({
    title: row.title,
    transactionType,
    category,
    propertyType,
    categoryName: row.categoryDefinition?.name ?? null,
    propertyTypeName: row.propertyTypeDefinition?.name ?? null,
    listingPurposeCode: purposeCode,
    city: row.location.city,
    citySlug: row.location.cityRef?.slug ?? null,
    locality: row.location.locality,
    localitySlug: row.location.localityRef?.slug ?? null,
  });

  const detail: PropertyDetailDto = {
    id: row.id,
    slug: row.slug,
    referenceCode: row.referenceCode,
    title: row.title,
    description: row.description,
    status: row.status as ListingStatusValue,
    transactionType,
    category,
    propertyType,
    categoryName: row.categoryDefinition?.name ?? null,
    categorySlug: row.categoryDefinition?.slug ?? null,
    propertyTypeName: row.propertyTypeDefinition?.name ?? null,
    propertyTypeSlug: row.propertyTypeDefinition?.slug ?? null,
    listingPurposeCode: purposeCode,
    fieldSchemaVersion: row.fieldSchemaVersion ?? null,
    price: Number(row.price.toString()),
    pricePerSqft: row.pricePerSqft ? Number(row.pricePerSqft.toString()) : null,
    securityDeposit: row.securityDeposit ? Number(row.securityDeposit.toString()) : null,
    maintenanceMonthly: row.maintenanceMonthly
      ? Number(row.maintenanceMonthly.toString())
      : null,
    isPriceNegotiable: row.isPriceNegotiable,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    balconies: row.balconies,
    carpetAreaSqft,
    builtUpAreaSqft,
    superBuiltUpAreaSqft,
    plotAreaSqft,
    floorNumber: row.floorNumber,
    totalFloors: row.totalFloors,
    coveredParkingCount: row.coveredParkingCount,
    openParkingCount: row.openParkingCount,
    furnishingStatus: row.furnishingStatus as FurnishingStatusValue | null,
    facing: row.facing as FacingDirectionValue | null,
    possessionStatus,
    availableFrom: row.availableFrom?.toISOString().split("T")[0] ?? null,
    propertyAgeYears: row.propertyAgeYears,
    reraRegistrationNo: row.reraRegistrationNo,
    isVerified: row.isVerified,
    isFeatured: row.isFeatured,
    isExclusive: row.isExclusive,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    updatedAt: row.updatedAt.toISOString(),
    isPreviewMode,
    isDemoPreview: false,
    listerName: advertiser.displayName,
    listerType: advertiser.roleType,
    location: {
      city: row.location.city,
      citySlug: row.location.cityRef?.slug ?? null,
      state: row.location.state,
      locality: row.location.locality,
      localitySlug: row.location.localityRef?.slug ?? null,
      subLocality: row.location.subLocality ?? null,
      subLocalitySlug: row.location.subLocalityRef?.slug ?? null,
      pincode: row.location.pincode ?? null,
      latitude,
      longitude,
      hasCoordinates: latitude !== null && longitude !== null,
    },
    project:
      row.project && row.project.deletedAt === null
        ? {
            id: row.project.id,
            slug: row.project.slug,
            name: row.project.name,
            description: row.project.description ?? null,
            coverImageUrl: row.project.coverImageUrl ?? null,
            reraRegistrationNo: row.project.reraRegistrationNo,
            possessionStatus: row.project.possessionStatus as PossessionStatusValue,
            totalAreaAcres: resolveNumericDecimal(row.project.totalAreaAcres),
            totalTowers: row.project.totalTowers,
            totalUnits: row.project.totalUnits,
            priceRangeMin: resolveNumericDecimal(row.project.priceRangeMin),
            priceRangeMax: resolveNumericDecimal(row.project.priceRangeMax),
            launchDate: row.project.launchDate
              ? new Date(row.project.launchDate).toISOString()
              : null,
            possessionDate: row.project.possessionDate
              ? new Date(row.project.possessionDate).toISOString()
              : null,
            bhkConfigs: Array.isArray(row.project.units)
              ? Array.from(
                  new Set<number>(
                    (row.project.units as Array<{ bhkConfig?: number | null }>)
                      .map((u) => u.bhkConfig)
                      .filter(
                        (v): v is number =>
                          typeof v === "number" && v > 0
                      )
                  )
                ).sort((a, b) => a - b)
              : [],
            developerName: row.project.organization?.name ?? null,
            developerSlug: row.project.organization?.slug ?? null,
            developerLogoUrl: row.project.organization?.logoUrl ?? null,
            developerEstablishedYear: row.project.organization?.establishedYear ?? null,
            developerHeadquartersCity:
              row.project.organization?.headquartersCity ?? null,
            developerDescription: row.project.organization?.description ?? null,
            developerIsVerified: row.project.organization?.status === "VERIFIED",
            isVerified: row.project.isVerified,
          }
        : null,
    media: mediaItems,
    categorizedMedia,
    publicSpecs,
    highlights,
    dynamicAttributeSections,
    amenities: row.amenities,
    advertiser,
    breadcrumbs,
    initialIsSaved: Boolean(savedRecord),
  };
  return restrictPropertyDetail(detail, options?.actor, row.privateAddress);
}

async function fetchRelatedPropertiesForDetailUncached(
  propertyId: string,
  category: string | undefined,
  transactionType: string,
  price: number,
  city: string,
  cappedLimit: number
): Promise<PropertySummary[]> {
  if (!isDatabaseConfigured()) return [];

  const minBand = price > 0 ? Math.floor(price * 0.6) : 0;
  const maxBand = price > 0 ? Math.ceil(price * 1.4) : 0;

  try {
    const candidates = await prisma.property.findMany({
      where: buildPublicActivePropertyWhere({
        id: { not: propertyId },
        ...(category ? { category: category as PropertyCategoryValue } : {}),
        transactionType: transactionType as TransactionTypeValue,
      }),
      include: PUBLIC_PROPERTY_INCLUDE,
      orderBy: [
        { isFeatured: "desc" },
        { isVerified: "desc" },
        { publishedAt: "desc" },
        { createdAt: "desc" },
      ],
      take: Math.max(cappedLimit * 4, 24),
    });

    const targetCity = city.trim().toLowerCase();
    const ranked = candidates
      .map((row, idx) => {
        const sameCity = row.location.city.trim().toLowerCase() === targetCity;
        const priceNum = Number(row.price);
        const inPriceBand =
          maxBand > 0 && Number.isFinite(priceNum) && priceNum >= minBand && priceNum <= maxBand;
        const tier = sameCity && inPriceBand ? 0 : sameCity ? 1 : 2;
        return { row, tier, idx };
      })
      .sort((a, b) => (a.tier !== b.tier ? a.tier - b.tier : a.idx - b.idx))
      .slice(0, cappedLimit)
      .map((entry) => mapPropertyToSummary(entry.row));

    return ranked;
  } catch {
    return [];
  }
}

const getCachedRelatedPropertiesForDetail = createPublicCachedLoader(
  fetchRelatedPropertiesForDetailUncached,
  ["property-related-detail-v1"],
  {
    tags: [PUBLIC_CACHE_TAGS.PUBLIC_PROPERTIES],
    revalidateSeconds: 60,
  }
);

export async function getRelatedPropertiesForDetail(
  detail: Pick<
    PropertyDetailDto,
    "id" | "category" | "transactionType" | "propertyType" | "price" | "location"
  >,
  limit = 4
): Promise<PropertySummary[]> {
  if (!isDatabaseConfigured()) return [];
  const cappedLimit = Math.max(1, Math.min(limit, 8));
  return getCachedRelatedPropertiesForDetail(
    detail.id,
    detail.category,
    detail.transactionType,
    detail.price,
    detail.location.city,
    cappedLimit
  );
}

/**
 * Lightweight, truthful locality snapshot derived strictly from active published
 * properties & canonical Locality records for the Property Details Locality section.
 * Never invents statistics, boundaries, or transaction prices.
 */
async function fetchPropertyLocalityContextSummaryUncached(
  city: string,
  citySlugInput: string | null,
  locality: string,
  localitySlugInput: string | null,
  state: string,
  pincodeInput: string | null
): Promise<PropertyLocalityContextSummary | null> {
  if (!isDatabaseConfigured() || !city || !locality) {
    return null;
  }

  try {
    const citySlug =
      citySlugInput ?? city.trim().toLowerCase().replace(/\s+/g, "-");
    const [activeRows, localityRecord, projectsCount] = await Promise.all([
      prisma.property.findMany({
        where: buildPublicActivePropertyWhere({
          location: {
            city: { equals: city, mode: "insensitive" },
            locality: { equals: locality, mode: "insensitive" },
          },
        }),
        include: PUBLIC_PROPERTY_INCLUDE,
        orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
        take: 60,
      }),
      prisma.locality.findFirst({
        where: {
          isActive: true,
          name: { equals: locality, mode: "insensitive" },
        },
        select: {
          slug: true,
          district: true,
          pincode: true,
        },
      }),
      prisma.project
        .count({
          where: {
            status: { in: ["ACTIVE", "UPCOMING"] },
            deletedAt: null,
            location: {
              city: { equals: city, mode: "insensitive" },
              locality: { equals: locality, mode: "insensitive" },
            },
          },
        })
        .catch(() => 0),
    ]);

    const mapped = activeRows.map(mapPropertyToSummary);
    const market = buildLocalityMarketIntelligence(mapped, {
      cityName: city,
      localityName: locality,
    });

    const primarySale = market.saleInsights[0] ?? null;
    const primaryAreaRate = primarySale?.areaBasisRates[0] ?? null;
    const primaryRent = market.rentalInsights[0] ?? null;

    if (mapped.length === 0 && projectsCount === 0 && !localityRecord) {
      return null;
    }

    return {
      localityName: locality,
      cityName: city,
      citySlug,
      localitySlug: localitySlugInput ?? localityRecord?.slug ?? null,
      stateName: state,
      district: localityRecord?.district ?? null,
      pincode: pincodeInput ?? localityRecord?.pincode ?? null,
      editorialIntro: null,
      activePropertyCount: market.inventory.totalActive,
      forSaleCount: market.inventory.forSaleCount,
      forRentCount: market.inventory.forRentCount,
      projectsCount,
      saleMedianPricePerSqft: primaryAreaRate?.medianPricePerSqft ?? null,
      saleMinPricePerSqft: primaryAreaRate?.minPricePerSqft ?? null,
      saleMaxPricePerSqft: primaryAreaRate?.maxPricePerSqft ?? null,
      saleAreaBasisLabel: primaryAreaRate?.basisLabel ?? null,
      saleSampleCount: primaryAreaRate?.sampleCount ?? primarySale?.sampleCount ?? 0,
      saleConfidenceStatus: primarySale?.status ?? "INSUFFICIENT_DATA",
      rentMedianMonthly: primaryRent?.medianMonthlyRent ?? null,
      rentMinMonthly: primaryRent?.minMonthlyRent ?? null,
      rentMaxMonthly: primaryRent?.maxMonthlyRent ?? null,
      rentSampleCount: primaryRent?.sampleCount ?? 0,
      lastUpdatedAt: market.dataTransparency.lastUpdatedAt,
      dataSourceLabel: market.dataTransparency.sourceName,
    };
  } catch {
    return null;
  }
}

const getCachedPropertyLocalityContextSummary = createPublicCachedLoader(
  fetchPropertyLocalityContextSummaryUncached,
  ["property-locality-context-v1"],
  {
    tags: [PUBLIC_CACHE_TAGS.PUBLIC_PROPERTIES, PUBLIC_CACHE_TAGS.LOCATIONS],
    revalidateSeconds: 60,
  }
);

export async function getPropertyLocalityContextSummary(
  location: Pick<
    PropertyDetailDto["location"],
    "city" | "citySlug" | "locality" | "localitySlug" | "state" | "pincode"
  >
): Promise<PropertyLocalityContextSummary | null> {
  if (!isDatabaseConfigured() || !location.city || !location.locality) {
    return null;
  }
  return getCachedPropertyLocalityContextSummary(
    location.city,
    location.citySlug ?? null,
    location.locality,
    location.localitySlug ?? null,
    location.state,
    location.pincode ?? null
  );
}
