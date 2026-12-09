import { restrictPropertyDetail } from "@/modules/property-access/service";
import type { Prisma } from "@/lib/db/types";
import { hasPermission } from "@/lib/auth/rbac";
import type { AuthorizationActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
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
import type { PropertyDetailDto, PropertyDetailMediaItem } from "@/types/property-detail";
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
      reraRegistrationNo: true,
      possessionStatus: true,
      totalTowers: true,
      totalUnits: true,
      isVerified: true,
      deletedAt: true,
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
            reraRegistrationNo: row.project.reraRegistrationNo,
            possessionStatus: row.project.possessionStatus as PossessionStatusValue,
            totalTowers: row.project.totalTowers,
            totalUnits: row.project.totalUnits,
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

export async function getRelatedPropertiesForDetail(
  detail: Pick<
    PropertyDetailDto,
    "id" | "category" | "transactionType" | "propertyType" | "price" | "location"
  >,
  limit = 4
): Promise<PropertySummary[]> {
  if (!isDatabaseConfigured()) return [];

  const cappedLimit = Math.max(1, Math.min(limit, 8));
  const minBand = detail.price > 0 ? Math.floor(detail.price * 0.6) : 0;
  const maxBand = detail.price > 0 ? Math.ceil(detail.price * 1.4) : 0;

  try {
    // 1. Strict match: same city, category, transactionType, and compatible price band
    const primaryMatches = await prisma.property.findMany({
      where: buildPublicActivePropertyWhere({
        id: { not: detail.id },
        category: detail.category,
        transactionType: detail.transactionType,
        location: {
          city: { equals: detail.location.city, mode: "insensitive" },
        },
        ...(maxBand > 0 ? { price: { gte: minBand, lte: maxBand } } : {}),
      }),
      include: PUBLIC_PROPERTY_INCLUDE,
      orderBy: [
        { isFeatured: "desc" },
        { isVerified: "desc" },
        { publishedAt: "desc" },
        { createdAt: "desc" },
      ],
      take: cappedLimit,
    });

    const mapped = primaryMatches.map(mapPropertyToSummary);
    if (mapped.length >= cappedLimit) {
      return mapped;
    }

    // 2. Broad fallback within same city & category (dropping narrow price band)
    const excludedIds = [detail.id, ...mapped.map((item) => item.id)];
    const cityFallback = await prisma.property.findMany({
      where: buildPublicActivePropertyWhere({
        id: { notIn: excludedIds },
        category: detail.category,
        transactionType: detail.transactionType,
        location: {
          city: { equals: detail.location.city, mode: "insensitive" },
        },
      }),
      include: PUBLIC_PROPERTY_INCLUDE,
      orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
      take: cappedLimit - mapped.length,
    });

    const combined = [...mapped, ...cityFallback.map(mapPropertyToSummary)];
    if (combined.length >= cappedLimit) {
      return combined;
    }

    // 3. Final fallback across same category & transaction type nationally
    const finalExcluded = [detail.id, ...combined.map((item) => item.id)];
    const categoryFallback = await prisma.property.findMany({
      where: buildPublicActivePropertyWhere({
        id: { notIn: finalExcluded },
        category: detail.category,
        transactionType: detail.transactionType,
      }),
      include: PUBLIC_PROPERTY_INCLUDE,
      orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
      take: cappedLimit - combined.length,
    });

    return [...combined, ...categoryFallback.map(mapPropertyToSummary)];
  } catch {
    return [];
  }
}
