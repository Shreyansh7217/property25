import { Prisma } from "@/lib/db/types";
import { assertPermission, type AuthorizationActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import {
  invalidatePublicMarketplaceCache,
  PUBLIC_CACHE_TAGS,
} from "@/lib/cache/public-cache";
import {
  buildAreaBreakdown,
  buildDynamicAttributeSections,
  buildPropertyHighlights,
  categorizePropertyMedia,
} from "@/lib/property/detail-helpers";
import {
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import { DETAIL_PROPERTY_INCLUDE } from "@/modules/properties/detail-service";
import { createUserNotification } from "@/modules/notifications/service";
import { getPropertyFieldSchema } from "@/modules/taxonomy/service";
import { adminPendingRevisionDecisionSchema } from "@/validations/owner-dashboard";
import {
  ALLOWED_PROPERTY_TRANSITIONS,
  adminPropertyMetadataUpdateSchema,
  type ListingStatusValue,
} from "@/validations/property-admin";
import type { FacingDirectionValue } from "@/validations/property";
import type { ListingPurposeCodeValue } from "@/validations/taxonomy";
import type {
  FurnishingStatusValue,
  PossessionStatusValue,
  PropertyCategoryValue,
  PropertyTypeValue,
  TransactionTypeValue,
} from "@/validations/search";

export interface AdminPropertyInspectorDto {
  id: string;
  slug: string;
  referenceCode: string;
  title: string;
  description: string;
  status: ListingStatusValue;
  transactionType: TransactionTypeValue;
  category: PropertyCategoryValue;
  propertyType: PropertyTypeValue;
  categoryName: string | null;
  propertyTypeName: string | null;
  listingPurposeCode: string | null;
  fieldSchemaVersion: number | null;
  price: number;
  pricePerSqft: number | null;
  securityDeposit: number | null;
  maintenanceMonthly: number | null;
  isPriceNegotiable: boolean;
  bedrooms: number | null;
  bathrooms: number | null;
  balconies: number | null;
  carpetAreaSqft: number | null;
  builtUpAreaSqft: number | null;
  superBuiltUpAreaSqft: number | null;
  plotAreaSqft: number | null;
  floorNumber: number | null;
  totalFloors: number | null;
  coveredParkingCount: number;
  openParkingCount: number;
  furnishingStatus: FurnishingStatusValue | null;
  facing: FacingDirectionValue | null;
  possessionStatus: PossessionStatusValue;
  propertyAgeYears: number | null;
  reraRegistrationNo: string | null;
  isVerified: boolean;
  isFeatured: boolean;
  isExclusive: boolean;
  publishedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
  moderationReason: string | null;
  moderatedAt: string | null;
  pendingRevision?: {
    submittedAt: string;
    note: string | null;
    candidate: Record<string, unknown>;
  } | null;
  analytics?: {
    viewsTotal: number;
    uniqueViewsTotal: number;
  };
  societyName?: string | null;
  privateAddress?: string | null;
  moderationHistory?: Array<{
    id: string;
    action: string;
    fromStatus: string | null;
    toStatus: string;
    reason: string | null;
    actorEmail: string | null;
    createdAt: string;
  }>;
  location: {
    city: string;
    state: string;
    locality: string;
    subLocality: string | null;
    pincode: string | null;
    latitude: number | null;
    longitude: number | null;
  };
  owner: {
    id: string;
    fullName: string;
    email: string;
    roles: string[];
  };
  listedBy: {
    id: string;
    fullName: string;
    email: string;
    roles: string[];
  } | null;
  organization: {
    id: string;
    name: string;
    type: string;
    status: string;
    reraRegistrationNo: string | null;
  } | null;
  project: {
    id: string;
    name: string;
    slug: string;
    reraRegistrationNo: string | null;
  } | null;
  categorizedMedia: ReturnType<typeof categorizePropertyMedia>;
  mediaModerationItems: Array<{
    id: string;
    url: string;
    mediaType: string;
    mediaCategory: string | null;
    caption: string | null;
    altText: string;
    isPrimary: boolean;
    moderationStatus: string;
    moderationNote: string | null;
    floorPlanTitle: string | null;
    floorPlanAreaSqft: number | null;
  }>;
  highlights: ReturnType<typeof buildPropertyHighlights>;
  areaBreakdown: ReturnType<typeof buildAreaBreakdown>;
  dynamicAttributeSections: ReturnType<typeof buildDynamicAttributeSections>;
  rawDynamicAttributes: Record<string, unknown>;
  amenities: Array<{
    id: string;
    code: string;
    name: string;
    category: string;
  }>;
  allowedNextStatuses: readonly ListingStatusValue[];
  auditLogs: Array<{
    id: string;
    action: string;
    actorId: string | null;
    actorEmail: string | null;
    createdAt: string;
    metadata: unknown;
  }>;
}

export async function getAdminPropertyInspectorDetail(
  actor: AuthorizationActor,
  id: string
): Promise<AdminPropertyInspectorDto> {
  assertPermission(actor, "property:moderate");

  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection string is not configured.");
  }

  const row = await prisma.property.findUnique({
    where: { id },
    include: {
      ...DETAIL_PROPERTY_INCLUDE,
      media: {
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
          moderationStatus: true,
          moderationNote: true,
        },
      },
      owner: {
        select: {
          id: true,
          fullName: true,
          email: true,
          roles: true,
        },
      },
      listedBy: {
        select: {
          id: true,
          fullName: true,
          email: true,
          roles: true,
        },
      },
      moderationHistory: {
        orderBy: { createdAt: "desc" },
        take: 25,
        include: {
          actor: { select: { email: true } },
        },
      },
    },
  });

  if (!row || row.deletedAt !== null) {
    throw new PropertyNotFoundError("Property record was not found.");
  }

  const rawAttrs =
    row.dynamicAttributes &&
    typeof row.dynamicAttributes === "object" &&
    !Array.isArray(row.dynamicAttributes)
      ? (row.dynamicAttributes as Record<string, unknown>)
      : {};

  const purposeCode: ListingPurposeCodeValue =
    row.listingPurposeCode === "RENT" || row.transactionType === "RENT" || row.transactionType === "PG"
      ? "RENT"
      : row.listingPurposeCode === "LEASE" || row.transactionType === "COMMERCIAL"
        ? "LEASE"
        : "BUY";

  const [schemaResult, auditLogs] = await Promise.all([
    getPropertyFieldSchema(
      row.propertyTypeDefinitionId ?? row.propertyType,
      purposeCode,
      rawAttrs,
      { includeInactive: true }
    ),
    prisma.auditLog.findMany({
      where: {
        entityType: "Property",
        entityId: row.id,
      },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        actor: { select: { email: true } },
      },
    }),
  ]);

  const mediaItems = row.media.map((m) => ({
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

  const price = Number(row.price.toString());
  const pricePerSqft = row.pricePerSqft ? Number(row.pricePerSqft.toString()) : null;
  const securityDeposit = row.securityDeposit
    ? Number(row.securityDeposit.toString())
    : null;
  const maintenanceMonthly = row.maintenanceMonthly
    ? Number(row.maintenanceMonthly.toString())
    : null;
  const carpetAreaSqft = row.carpetAreaSqft ? Number(row.carpetAreaSqft.toString()) : null;
  const builtUpAreaSqft = row.builtUpAreaSqft ? Number(row.builtUpAreaSqft.toString()) : null;
  const superBuiltUpAreaSqft = row.superBuiltUpAreaSqft
    ? Number(row.superBuiltUpAreaSqft.toString())
    : null;
  const plotAreaSqft = row.plotAreaSqft ? Number(row.plotAreaSqft.toString()) : null;

  const status = row.status as ListingStatusValue;
  const transactionType = row.transactionType as TransactionTypeValue;
  const category = row.category as PropertyCategoryValue;
  const propertyType = row.propertyType as PropertyTypeValue;
  const possessionStatus = row.possessionStatus as PossessionStatusValue;

  return {
    id: row.id,
    slug: row.slug,
    referenceCode: row.referenceCode,
    title: row.title,
    description: row.description,
    status,
    transactionType,
    category,
    propertyType,
    categoryName: row.categoryDefinition?.name ?? null,
    propertyTypeName: row.propertyTypeDefinition?.name ?? null,
    listingPurposeCode: row.listingPurposeCode,
    fieldSchemaVersion: row.fieldSchemaVersion,
    price,
    pricePerSqft,
    securityDeposit,
    maintenanceMonthly,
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
    propertyAgeYears: row.propertyAgeYears,
    reraRegistrationNo: row.reraRegistrationNo,
    isVerified: row.isVerified,
    isFeatured: row.isFeatured,
    isExclusive: row.isExclusive,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    moderationReason: row.moderationReason ?? null,
    moderatedAt: row.moderatedAt?.toISOString() ?? null,
    pendingRevision:
      row.pendingRevision &&
      row.pendingRevisionSubmittedAt &&
      typeof row.pendingRevision === "object" &&
      !Array.isArray(row.pendingRevision)
        ? {
            submittedAt: row.pendingRevisionSubmittedAt.toISOString(),
            note: row.pendingRevisionNote ?? null,
            candidate: row.pendingRevision as Record<string, unknown>,
          }
        : null,
    analytics: {
      viewsTotal: row.viewsTotal ?? 0,
      uniqueViewsTotal: row.uniqueViewsTotal ?? 0,
    },
    societyName: row.societyName ?? null,
    privateAddress: row.privateAddress ?? null,
    moderationHistory: row.moderationHistory.map((h) => ({
      id: h.id,
      action: h.action,
      fromStatus: h.fromStatus ?? null,
      toStatus: h.toStatus,
      reason: h.reason ?? null,
      actorEmail: h.actor?.email ?? null,
      createdAt: h.createdAt.toISOString(),
    })),
    location: {
      city: row.location.city,
      state: row.location.state,
      locality: row.location.locality,
      subLocality: row.location.subLocality ?? null,
      pincode: row.location.pincode ?? null,
      latitude: row.location.latitude ? Number(row.location.latitude.toString()) : null,
      longitude: row.location.longitude
        ? Number(row.location.longitude.toString())
        : null,
    },
    owner: {
      id: row.owner.id,
      fullName: row.owner.fullName,
      email: row.owner.email,
      roles: row.owner.roles,
    },
    listedBy: row.listedBy
      ? {
          id: row.listedBy.id,
          fullName: row.listedBy.fullName,
          email: row.listedBy.email,
          roles: row.listedBy.roles,
        }
      : null,
    organization: row.organization
      ? {
          id: row.organization.id,
          name: row.organization.name,
          type: row.organization.type,
          status: row.organization.status,
          reraRegistrationNo: row.organization.reraRegistrationNo,
        }
      : null,
    project: row.project
      ? {
          id: row.project.id,
          name: row.project.name,
          slug: row.project.slug,
          reraRegistrationNo: row.project.reraRegistrationNo,
        }
      : null,
    categorizedMedia: categorizePropertyMedia(mediaItems),
    mediaModerationItems: row.media.map((m) => ({
      id: m.id,
      url: m.url,
      mediaType: m.mediaType,
      mediaCategory: m.mediaCategory ?? null,
      caption: m.caption ?? null,
      altText: m.altText ?? row.title,
      isPrimary: m.isPrimary,
      moderationStatus: m.moderationStatus,
      moderationNote: m.moderationNote ?? null,
      floorPlanTitle: m.floorPlanTitle ?? null,
      floorPlanAreaSqft: m.floorPlanAreaSqft ?? null,
    })),
    highlights: buildPropertyHighlights({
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
      reraRegistrationNo: row.reraRegistrationNo,
    }),
    areaBreakdown: buildAreaBreakdown({
      price,
      pricePerSqft,
      transactionType,
      carpetAreaSqft,
      builtUpAreaSqft,
      superBuiltUpAreaSqft,
      plotAreaSqft,
    }),
    dynamicAttributeSections: buildDynamicAttributeSections(
      schemaResult.fields,
      rawAttrs
    ),
    rawDynamicAttributes: rawAttrs,
    amenities: row.amenities.map((a) => ({
      id: a.id,
      code: a.code,
      name: a.name,
      category: a.category,
    })),
    allowedNextStatuses: ALLOWED_PROPERTY_TRANSITIONS[status] ?? [],
    auditLogs: auditLogs.map((a) => ({
      id: a.id,
      action: a.action,
      actorId: a.actorId,
      actorEmail: a.actor?.email ?? null,
      createdAt: a.createdAt.toISOString(),
      metadata: a.nextState ?? a.previousState ?? null,
    })),
  };
}

export async function updateAdminPropertyMetadata(
  actor: AuthorizationActor,
  id: string,
  rawInput: unknown
) {
  assertPermission(actor, "property:moderate");

  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection string is not configured.");
  }

  const input = adminPropertyMetadataUpdateSchema.parse(rawInput);

  const metadataResult = await prisma.$transaction(async (tx) => {
    const existing = await tx.property.findUnique({
      where: { id },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        price: true,
        isPriceNegotiable: true,
        isVerified: true,
        isFeatured: true,
        reraRegistrationNo: true,
        carpetAreaSqft: true,
        builtUpAreaSqft: true,
        superBuiltUpAreaSqft: true,
        plotAreaSqft: true,
        transactionType: true,
        deletedAt: true,
      },
    });

    if (!existing || existing.deletedAt !== null) {
      throw new PropertyNotFoundError("Property listing was not found.");
    }

    let nextPricePerSqft: number | undefined;
    if (
      input.price !== undefined &&
      existing.transactionType !== "RENT" &&
      existing.transactionType !== "PG"
    ) {
      const denomAreaDecimal =
        existing.carpetAreaSqft ??
        existing.superBuiltUpAreaSqft ??
        existing.builtUpAreaSqft ??
        existing.plotAreaSqft;
      const denomArea = denomAreaDecimal ? Number(denomAreaDecimal.toString()) : 0;
      if (denomArea > 0) {
        nextPricePerSqft = Math.round(input.price / denomArea);
      }
    }

    const updated = await tx.property.update({
      where: { id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.price !== undefined
          ? {
              price: input.price,
              ...(nextPricePerSqft !== undefined
                ? { pricePerSqft: nextPricePerSqft }
                : {}),
            }
          : {}),
        ...(input.isPriceNegotiable !== undefined
          ? { isPriceNegotiable: input.isPriceNegotiable }
          : {}),
        ...(input.isVerified !== undefined ? { isVerified: input.isVerified } : {}),
        ...(input.isFeatured !== undefined ? { isFeatured: input.isFeatured } : {}),
        ...(input.reraRegistrationNo !== undefined
          ? { reraRegistrationNo: input.reraRegistrationNo || null }
          : {}),
        ...(input.reason ? { moderationReason: input.reason } : {}),
        moderatedAt: new Date(),
      },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        price: true,
        pricePerSqft: true,
        isPriceNegotiable: true,
        isVerified: true,
        isFeatured: true,
        reraRegistrationNo: true,
        moderationReason: true,
        moderatedAt: true,
        updatedAt: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.userId,
        action: "PROPERTY_ADMIN_METADATA_UPDATED",
        entityType: "Property",
        entityId: id,
        previousState: {
          title: existing.title,
          price: Number(existing.price.toString()),
          isVerified: existing.isVerified,
          isFeatured: existing.isFeatured,
          reraRegistrationNo: existing.reraRegistrationNo,
          isPriceNegotiable: existing.isPriceNegotiable,
        } as Prisma.InputJsonValue,
        nextState: {
          reason: input.reason ?? null,
          title: updated.title,
          price: Number(updated.price.toString()),
          isVerified: updated.isVerified,
          isFeatured: updated.isFeatured,
          reraRegistrationNo: updated.reraRegistrationNo,
          isPriceNegotiable: updated.isPriceNegotiable,
          descriptionUpdated: input.description !== undefined,
        } as Prisma.InputJsonValue,
      },
    });

    return {
      property: {
        ...updated,
        price: Number(updated.price.toString()),
        pricePerSqft: updated.pricePerSqft
          ? Number(updated.pricePerSqft.toString())
          : null,
        moderatedAt: updated.moderatedAt?.toISOString() ?? null,
        updatedAt: updated.updatedAt.toISOString(),
      },
    };
  });
  invalidatePublicMarketplaceCache({
    tags: [PUBLIC_CACHE_TAGS.PUBLIC_PROPERTIES],
  });
  return metadataResult;
}

const REVISION_TEXT_FIELDS = [
  "transactionType",
  "category",
  "propertyType",
  "categoryDefinitionId",
  "propertyTypeDefinitionId",
  "listingPurposeCode",
  "possessionStatus",
  "contactPreference",
  "advertiserDisplayName",
] as const;
const REVISION_OPTIONAL_TEXT_FIELDS = [
  "priceFrequency",
  "furnishingStatus",
  "facing",
  "societyName",
  "privateAddress",
] as const;
const REVISION_NUMBER_FIELDS = ["coveredParkingCount", "openParkingCount", "fieldSchemaVersion"] as const;

/** The rest of what the advertiser changed. Without these an approved edit would silently lose them. */
export function pickRevisionFields(candidate: Record<string, unknown>): Prisma.PropertyUpdateInput {
  const picked: Record<string, unknown> = {};
  for (const key of REVISION_TEXT_FIELDS) {
    if (typeof candidate[key] === "string") picked[key] = candidate[key];
  }
  for (const key of REVISION_OPTIONAL_TEXT_FIELDS) {
    if (candidate[key] === null || typeof candidate[key] === "string") picked[key] = candidate[key];
  }
  for (const key of REVISION_NUMBER_FIELDS) {
    if (typeof candidate[key] === "number") picked[key] = candidate[key];
  }
  if (candidate.propertyAgeYears === null || typeof candidate.propertyAgeYears === "number") {
    picked.propertyAgeYears = candidate.propertyAgeYears;
  }
  if (candidate.availableFrom === null) picked.availableFrom = null;
  if (typeof candidate.availableFrom === "string" && !Number.isNaN(Date.parse(candidate.availableFrom))) {
    picked.availableFrom = new Date(candidate.availableFrom);
  }
  return picked as Prisma.PropertyUpdateInput;
}

export async function decideAdminPropertyRevision(
  actor: AuthorizationActor,
  id: string,
  rawInput: unknown
) {
  assertPermission(actor, "property:moderate");
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection string is not configured.");
  }

  const input = adminPendingRevisionDecisionSchema.parse(rawInput);

  const revisionResult = await prisma.$transaction(async (tx) => {
    const existing = await tx.property.findUnique({
      where: { id },
      select: {
        id: true,
        ownerId: true,
        slug: true,
        referenceCode: true,
        title: true,
        status: true,
        version: true,
        pendingRevision: true,
        pendingRevisionSubmittedAt: true,
        deletedAt: true,
      },
    });

    if (!existing || existing.deletedAt !== null) {
      throw new PropertyNotFoundError("Property listing was not found.");
    }
    if (
      !existing.pendingRevision ||
      !existing.pendingRevisionSubmittedAt ||
      typeof existing.pendingRevision !== "object" ||
      Array.isArray(existing.pendingRevision)
    ) {
      throw new PropertyValidationError("This property does not have a pending moderation revision.");
    }

    const candidate = existing.pendingRevision as Record<string, unknown>;

    if (input.decision === "APPROVE") {
      const candidateMedia = Array.isArray(candidate.media)
        ? (candidate.media as Array<Record<string, unknown>>)
        : null;
      const candidateAmenityIds = Array.isArray(candidate.amenityIds)
        ? candidate.amenityIds.filter((val): val is string => typeof val === "string")
        : null;

      await tx.property.update({
        where: { id: existing.id },
        data: {
          ...(typeof candidate.title === "string" ? { title: candidate.title } : {}),
          ...(typeof candidate.description === "string" ? { description: candidate.description } : {}),
          ...(typeof candidate.price === "number" ? { price: candidate.price } : {}),
          ...(candidate.pricePerSqft === null || typeof candidate.pricePerSqft === "number"
            ? { pricePerSqft: candidate.pricePerSqft as number | null }
            : {}),
          ...(candidate.securityDeposit === null || typeof candidate.securityDeposit === "number"
            ? { securityDeposit: candidate.securityDeposit as number | null }
            : {}),
          ...(candidate.maintenanceMonthly === null || typeof candidate.maintenanceMonthly === "number"
            ? { maintenanceMonthly: candidate.maintenanceMonthly as number | null }
            : {}),
          ...(typeof candidate.isPriceNegotiable === "boolean"
            ? { isPriceNegotiable: candidate.isPriceNegotiable }
            : {}),
          ...(candidate.bedrooms === null || typeof candidate.bedrooms === "number"
            ? { bedrooms: candidate.bedrooms as number | null }
            : {}),
          ...(candidate.bathrooms === null || typeof candidate.bathrooms === "number"
            ? { bathrooms: candidate.bathrooms as number | null }
            : {}),
          ...(candidate.balconies === null || typeof candidate.balconies === "number"
            ? { balconies: candidate.balconies as number | null }
            : {}),
          ...(candidate.carpetAreaSqft === null || typeof candidate.carpetAreaSqft === "number"
            ? { carpetAreaSqft: candidate.carpetAreaSqft as number | null }
            : {}),
          ...(candidate.builtUpAreaSqft === null || typeof candidate.builtUpAreaSqft === "number"
            ? { builtUpAreaSqft: candidate.builtUpAreaSqft as number | null }
            : {}),
          ...(candidate.superBuiltUpAreaSqft === null || typeof candidate.superBuiltUpAreaSqft === "number"
            ? { superBuiltUpAreaSqft: candidate.superBuiltUpAreaSqft as number | null }
            : {}),
          ...(candidate.plotAreaSqft === null || typeof candidate.plotAreaSqft === "number"
            ? { plotAreaSqft: candidate.plotAreaSqft as number | null }
            : {}),
          ...(candidate.floorNumber === null || typeof candidate.floorNumber === "number"
            ? { floorNumber: candidate.floorNumber as number | null }
            : {}),
          ...(candidate.totalFloors === null || typeof candidate.totalFloors === "number"
            ? { totalFloors: candidate.totalFloors as number | null }
            : {}),
          ...(typeof candidate.locationId === "string" ? { locationId: candidate.locationId } : {}),
          ...pickRevisionFields(candidate),
          ...(typeof candidate.publicLocationSummary === "string"
            ? { publicLocationSummary: candidate.publicLocationSummary }
            : {}),
          ...(candidate.reraRegistrationNo === null || typeof candidate.reraRegistrationNo === "string"
            ? { reraRegistrationNo: candidate.reraRegistrationNo as string | null }
            : {}),
          ...(Array.isArray(candidate.highlightsText)
            ? {
                highlightsText: candidate.highlightsText.filter(
                  (h): h is string => typeof h === "string"
                ),
              }
            : {}),
          ...(candidate.dynamicAttributes &&
          typeof candidate.dynamicAttributes === "object"
            ? { dynamicAttributes: candidate.dynamicAttributes as Prisma.InputJsonValue }
            : {}),
          pendingRevision: Prisma.DbNull,
          pendingRevisionSubmittedAt: null,
          pendingRevisionNote: null,
          moderatedAt: new Date(),
          moderationReason: input.reason ?? "Pending revision approved",
          version: { increment: 1 },
          ...(candidateAmenityIds
            ? { amenities: { set: candidateAmenityIds.map((amenityId) => ({ id: amenityId })) } }
            : {}),
          ...(candidateMedia
            ? {
                media: {
                  deleteMany: {},
                  create: candidateMedia.map((m, idx) => ({
                    assetId: typeof m.assetId === "string" ? m.assetId : null,
                    url: String(m.url ?? ""),
                    altText:
                      typeof m.altText === "string"
                        ? m.altText
                        : String(candidate.title ?? existing.title),
                    caption: typeof m.caption === "string" ? m.caption : null,
                    mediaType:
                      (typeof m.mediaType === "string" ? m.mediaType : "IMAGE") as
                        | "IMAGE"
                        | "VIDEO"
                        | "FLOOR_PLAN"
                        | "SITE_PLAN"
                        | "BROCHURE"
                        | "VIRTUAL_TOUR",
                    mimeType: typeof m.mimeType === "string" ? m.mimeType : null,
                    sizeBytes: typeof m.sizeBytes === "number" ? m.sizeBytes : null,
                    sortOrder: typeof m.sortOrder === "number" ? m.sortOrder : idx,
                    isPrimary: Boolean(m.isPrimary),
                    width: typeof m.width === "number" ? m.width : null,
                    height: typeof m.height === "number" ? m.height : null,
                    mediaCategory: typeof m.mediaCategory === "string" ? m.mediaCategory : null,
                    floorPlanTitle: typeof m.floorPlanTitle === "string" ? m.floorPlanTitle : null,
                    floorPlanAreaSqft:
                      typeof m.floorPlanAreaSqft === "number" ? m.floorPlanAreaSqft : null,
                  })),
                },
              }
            : {}),
        },
      });
    } else {
      await tx.property.update({
        where: { id: existing.id },
        data: {
          pendingRevision: Prisma.DbNull,
          pendingRevisionSubmittedAt: null,
          pendingRevisionNote: null,
          moderatedAt: new Date(),
          moderationReason: input.reason ?? "Pending revision rejected",
        },
      });
    }

    await tx.propertyModerationHistory.create({
      data: {
        propertyId: existing.id,
        actorId: actor.userId,
        action: input.decision === "APPROVE" ? "REVISION_APPROVED" : "REVISION_REJECTED",
        fromStatus: existing.status,
        toStatus: existing.status,
        reason: input.reason ?? null,
      },
    });

    await createUserNotification({
      userId: existing.ownerId,
      type: "LISTING_MODERATION",
      title:
        input.decision === "APPROVE"
          ? "Listing Revision Approved & Published"
          : "Listing Revision Declined",
      body:
        input.decision === "APPROVE"
          ? `Your pending edits for "${existing.title}" (${existing.referenceCode}) have been approved and applied live.`
          : `Your pending revision for "${existing.title}" was declined: ${input.reason ?? "See moderation notes."}. The previous approved listing remains live.`,
      actionUrl: `/dashboard/owner/properties/${existing.id}`,
      metadata: { propertyId: existing.id, decision: input.decision, reason: input.reason ?? null },
      tx,
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.userId,
        action:
          input.decision === "APPROVE"
            ? "admin.property.revision_approve"
            : "admin.property.revision_reject",
        entityType: "Property",
        entityId: existing.id,
        nextState: { decision: input.decision, reason: input.reason ?? null },
      },
    });

    return {
      propertyId: existing.id,
      decision: input.decision,
      appliedLive: input.decision === "APPROVE",
    };
  });
  invalidatePublicMarketplaceCache({
    tags: [PUBLIC_CACHE_TAGS.PUBLIC_PROPERTIES],
  });
  return revisionResult;
}
