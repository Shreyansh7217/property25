import { randomBytes } from "node:crypto";
import { connectToMongoDB, isMongoConfigured } from "@/lib/db/mongodb";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import type { AuthorizationActor } from "@/lib/auth/session";
import { getMongooseModel } from "@/models/registry";
import { ProjectModel, PropertyModel } from "@/models/Property";
import {
  SocietyModel,
  type SocietyAmenityEntry,
  type SocietyCommunityType,
  type SocietyDoc,
  type SocietyGalleryEntry,
  type SocietyPublicationStatus,
} from "@/models/Society";
import {
  buildCanonicalSocietySlug,
  detectSocietyDuplicates,
  matchPropertyToSocieties,
  normalizeSocietyMatchName,
  slugifySocietySegment,
  societyCreateSchema,
  societyStatusTransitionSchema,
  societyUpdateSchema,
  validateSocietyForPublication,
  type SocietyCreateInput,
  type SocietyUpdateInput,
} from "@/lib/societies/domain-validation";
import {
  assertAdminSocietyManagementAccess,
  assertPublicSocietyRolloutEnabled,
} from "@/lib/societies/rollout-gate";
import { toGeoJsonPoint, isValidLatLng } from "@/lib/maps/geo-validation";
import {
  buildPublicActivePropertyWhere,
  mapPropertyToSummary,
  PUBLIC_PROPERTY_INCLUDE,
} from "@/modules/properties/service";
import {
  PropertyConflictError,
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import type { PropertySummary } from "@/types";

const OrganizationModel = getMongooseModel("Organization");

function generateSocietyId(): string {
  const ts = Date.now().toString(36);
  const rand = randomBytes(8).toString("hex").slice(0, 12);
  return `soc_${ts}${rand}`;
}

async function writeSocietyAuditLog(params: {
  actorId: string;
  action: string;
  entityId: string;
  previousState?: unknown;
  nextState?: unknown;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: params.actorId,
      action: params.action,
      entityType: "Society",
      entityId: params.entityId,
      previousState:
        params.previousState === undefined
          ? undefined
          : (JSON.parse(JSON.stringify(params.previousState)) as never),
      nextState:
        params.nextState === undefined
          ? undefined
          : (JSON.parse(JSON.stringify(params.nextState)) as never),
    },
  });
}

export interface SocietyInventoryCounts {
  totalActive: number;
  forSaleCount: number;
  forRentCount: number;
  categories: string[];
  configurations: string[];
}

export interface PublicSocietySummaryDto {
  id: string;
  slug: string;
  name: string;
  communityType: SocietyCommunityType;
  cityName: string;
  citySlug: string;
  localityName: string;
  localitySlug: string;
  stateName: string;
  pincode: string | null;
  coverImageUrl: string | null;
  buildingsCount: number | null;
  isVerified: boolean;
  operationalAmenitiesCount: number;
  inventory: SocietyInventoryCounts;
  projectSummary: { id: string; slug: string; name: string } | null;
  developerSummary: { id: string; slug: string; name: string } | null;
}

export interface PublicSocietyDetailDto extends PublicSocietySummaryDto {
  description: string;
  alternateNames: string[];
  legalRegistrationClaimStatus: "NOT_VERIFIED" | "DOCUMENTED_BY_SOURCE";
  publicAddressContext: string | null;
  latitude: number | null;
  longitude: number | null;
  developerRelationshipNote: string | null;
  galleryItems: SocietyGalleryEntry[];
  amenities: SocietyAmenityEntry[];
  sourceName: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string | null;
  properties: PropertySummary[];
  relatedSocieties: PublicSocietySummaryDto[];
}

export interface AdminSocietyDto {
  id: string;
  name: string;
  slug: string;
  alternateNames: string[];
  communityType: SocietyCommunityType;
  legalRegistrationClaimStatus: "NOT_VERIFIED" | "DOCUMENTED_BY_SOURCE";
  description: string;
  stateName: string;
  cityName: string;
  citySlug: string;
  localityName: string;
  localitySlug: string;
  subLocalityName: string | null;
  pincode: string | null;
  publicAddressContext: string | null;
  latitude: number | null;
  longitude: number | null;
  projectId: string | null;
  developerId: string | null;
  developerRelationshipNote: string | null;
  buildingsCount: number | null;
  coverImageUrl: string | null;
  coverAssetId: string | null;
  galleryItems: SocietyGalleryEntry[];
  amenities: SocietyAmenityEntry[];
  status: SocietyPublicationStatus;
  isVerified: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  sourceName: string | null;
  sourceReference: string | null;
  version: number;
  activePropertyCount: number;
  totalLinkedPropertyCount: number;
  publicationEligibility: { eligible: boolean; errors: string[]; warnings: string[] };
  updatedAt: string;
}

function summarizeActiveProperties(props: readonly PropertySummary[]): SocietyInventoryCounts {
  const active = props.filter((p) => p.status === "ACTIVE");
  let forSaleCount = 0;
  let forRentCount = 0;
  const categories = new Set<string>();
  const configs = new Set<string>();

  for (const p of active) {
    const purpose = p.listingPurposeCode?.toUpperCase() ?? p.transactionType;
    if (purpose === "RENT" || purpose === "LEASE" || p.transactionType === "PG") {
      forRentCount += 1;
    } else {
      forSaleCount += 1;
    }
    if (p.category) categories.add(p.category);
    if (p.bedrooms && p.bedrooms > 0) configs.add(`${p.bedrooms} BHK`);
  }

  return {
    totalActive: active.length,
    forSaleCount,
    forRentCount,
    categories: Array.from(categories),
    configurations: Array.from(configs).sort(),
  };
}

/**
 * Validates optional canonical city/locality, project, and developer links before saving.
 */
async function validateSocietyRelations(input: {
  cityName: string;
  localityName: string;
  projectId?: string | null;
  developerId?: string | null;
}) {
  let cityId: string | null = null;
  let stateId: string | null = null;
  let districtId: string | null = null;
  let localityId: string | null = null;

  if (isDatabaseConfigured()) {
    const cityRow = await prisma.city.findFirst({
      where: {
        isActive: true,
        OR: [
          { name: { equals: input.cityName, mode: "insensitive" } },
          { slug: { equals: slugifySocietySegment(input.cityName), mode: "insensitive" } },
        ],
      },
      select: { id: true, stateId: true, districtId: true, name: true, slug: true },
    });
    if (!cityRow) {
      throw new PropertyValidationError(
        `City "${input.cityName}" was not found in the active India location directory.`
      );
    }
    cityId = cityRow.id;
    stateId = cityRow.stateId ?? null;
    districtId = cityRow.districtId ?? null;

    const locRow = await prisma.locality.findFirst({
      where: {
        cityId: cityRow.id,
        isActive: true,
        OR: [
          { name: { equals: input.localityName, mode: "insensitive" } },
          { slug: { equals: slugifySocietySegment(input.localityName), mode: "insensitive" } },
        ],
      },
      select: { id: true },
    });
    localityId = locRow?.id ?? null;
  }

  if (input.projectId) {
    const proj = await ProjectModel.findOne({
      id: input.projectId,
      deletedAt: null,
    }).lean();
    if (!proj) {
      throw new PropertyValidationError(
        `Referenced project "${input.projectId}" does not exist.`
      );
    }
  }

  if (input.developerId) {
    const dev = await OrganizationModel.findOne({
      id: input.developerId,
      type: "BUILDER_DEVELOPER",
      deletedAt: null,
    }).lean();
    if (!dev) {
      throw new PropertyValidationError(
        `Referenced developer "${input.developerId}" was not found or is not a Builder/Developer organization.`
      );
    }
  }

  return { cityId, stateId, districtId, localityId };
}

function mapDocToAdminDto(
  doc: SocietyDoc,
  counts: { active: number; total: number }
): AdminSocietyDto {
  const eligibility = validateSocietyForPublication({
    name: doc.name,
    slug: doc.slug,
    description: doc.description,
    cityName: doc.cityName,
    localityName: doc.localityName,
    communityType: doc.communityType,
    amenities: doc.amenities ?? [],
    sourceName: doc.sourceName,
    status: doc.status,
  });

  return {
    id: doc.id,
    name: doc.name,
    slug: doc.slug,
    alternateNames: doc.alternateNames ?? [],
    communityType: doc.communityType,
    legalRegistrationClaimStatus: doc.legalRegistrationClaimStatus ?? "NOT_VERIFIED",
    description: doc.description ?? "",
    stateName: doc.stateName,
    cityName: doc.cityName,
    citySlug: doc.citySlug,
    localityName: doc.localityName,
    localitySlug: doc.localitySlug,
    subLocalityName: doc.subLocalityName ?? null,
    pincode: doc.pincode ?? null,
    publicAddressContext: doc.publicAddressContext ?? null,
    latitude: doc.latitude ?? null,
    longitude: doc.longitude ?? null,
    projectId: doc.projectId ?? null,
    developerId: doc.developerId ?? null,
    developerRelationshipNote: doc.developerRelationshipNote ?? null,
    buildingsCount: doc.buildingsCount ?? null,
    coverImageUrl: doc.coverImageUrl ?? null,
    coverAssetId: doc.coverAssetId ?? null,
    galleryItems: doc.galleryItems ?? [],
    amenities: doc.amenities ?? [],
    status: doc.status,
    isVerified: Boolean(doc.isVerified),
    seoTitle: doc.seoTitle ?? null,
    seoDescription: doc.seoDescription ?? null,
    sourceName: doc.sourceName ?? null,
    sourceReference: doc.sourceReference ?? null,
    version: doc.version ?? 1,
    activePropertyCount: counts.active,
    totalLinkedPropertyCount: counts.total,
    publicationEligibility: eligibility,
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
}

// ============================================================================
// A. SUPER ADMIN GATED SOCIETY CRUD SERVICES (Phases 22–25)
// ============================================================================

export async function listAdminSocieties(
  actor: AuthorizationActor,
  filters?: {
    q?: string;
    city?: string;
    status?: SocietyPublicationStatus;
    page?: number;
    pageSize?: number;
  }
) {
  assertAdminSocietyManagementAccess(actor);
  await connectToMongoDB();

  const page = Math.max(1, filters?.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, filters?.pageSize ?? 20));

  const query: Record<string, unknown> = { deletedAt: null };
  if (filters?.status) query.status = filters.status;
  if (filters?.city?.trim()) {
    query.citySlug = slugifySocietySegment(filters.city);
  }
  if (filters?.q?.trim()) {
    const safeRx = filters.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$or = [
      { name: { $regex: safeRx, $options: "i" } },
      { alternateNames: { $regex: safeRx, $options: "i" } },
      { localityName: { $regex: safeRx, $options: "i" } },
      { cityName: { $regex: safeRx, $options: "i" } },
      { slug: { $regex: safeRx, $options: "i" } },
    ];
  }

  const [rows, totalCount, statusAgg] = await Promise.all([
    SocietyModel.find(query)
      .sort({ updatedAt: -1, name: 1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    SocietyModel.countDocuments(query),
    SocietyModel.aggregate([
      { $match: { deletedAt: null } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);

  const ids = rows.map((r) => r.id);
  const propAgg =
    ids.length > 0
      ? await PropertyModel.aggregate([
          { $match: { societyId: { $in: ids }, deletedAt: null } },
          {
            $group: {
              _id: "$societyId",
              total: { $sum: 1 },
              active: {
                $sum: { $cond: [{ $eq: ["$status", "ACTIVE"] }, 1, 0] },
              },
            },
          },
        ])
      : [];

  const countsMap = new Map<string, { active: number; total: number }>(
    propAgg.map((r) => [
      String(r._id),
      { active: Number(r.active ?? 0), total: Number(r.total ?? 0) },
    ])
  );

  const statusCounts: Record<string, number> = {};
  for (const row of statusAgg) {
    statusCounts[String(row._id)] = Number(row.count);
  }

  return {
    items: rows.map((doc) =>
      mapDocToAdminDto(doc, countsMap.get(doc.id) ?? { active: 0, total: 0 })
    ),
    totalCount,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
    statusCounts,
  };
}

export async function getAdminSocietyById(
  actor: AuthorizationActor,
  societyId: string
): Promise<AdminSocietyDto> {
  assertAdminSocietyManagementAccess(actor);
  await connectToMongoDB();

  const doc = await SocietyModel.findOne({ id: societyId, deletedAt: null }).lean();
  if (!doc) {
    throw new PropertyNotFoundError("Housing Society was not found.");
  }

  const [active, total] = await Promise.all([
    PropertyModel.countDocuments({ societyId, status: "ACTIVE", deletedAt: null }),
    PropertyModel.countDocuments({ societyId, deletedAt: null }),
  ]);

  return mapDocToAdminDto(doc, { active, total });
}

export async function createAdminSociety(
  actor: AuthorizationActor,
  rawInput: SocietyCreateInput
): Promise<AdminSocietyDto> {
  assertAdminSocietyManagementAccess(actor);
  const input = societyCreateSchema.parse(rawInput);
  await connectToMongoDB();

  const relations = await validateSocietyRelations({
    cityName: input.cityName,
    localityName: input.localityName,
    projectId: input.projectId,
    developerId: input.developerId,
  });

  const citySlug = slugifySocietySegment(input.cityName);
  const localitySlug = slugifySocietySegment(input.localityName);
  const slug =
    input.slug ??
    buildCanonicalSocietySlug(input.name, input.localityName, input.cityName);

  const existing = await SocietyModel.find({ deletedAt: null })
    .select("id name slug cityName citySlug localityName localitySlug projectId alternateNames")
    .lean();

  const dup = detectSocietyDuplicates(
    {
      name: input.name,
      slug,
      citySlug,
      localitySlug,
      projectId: input.projectId,
      alternateNames: input.alternateNames,
    },
    existing
  );

  if (dup.exactConflict) {
    throw new PropertyConflictError(dup.exactConflict.reason);
  }
  if (dup.similarCandidates.length > 0 && !input.confirmDistinctFromSimilar) {
    throw new PropertyConflictError(
      `Potential duplicate society detected: ${dup.similarCandidates[0]!.reason} Pass confirmDistinctFromSimilar=true only after manual review.`
    );
  }

  const id = generateSocietyId();
  const now = new Date();
  const geoPoint =
    input.latitude != null && input.longitude != null
      ? toGeoJsonPoint(input.latitude, input.longitude)
      : null;

  const created = await SocietyModel.create({
    _id: id,
    id,
    name: input.name,
    normalizedName: normalizeSocietyMatchName(input.name) || input.name.toLowerCase(),
    slug,
    previousSlugs: [],
    alternateNames: input.alternateNames,
    communityType: input.communityType,
    legalRegistrationClaimStatus: input.legalRegistrationClaimStatus,
    description: input.description,
    stateId: relations.stateId,
    districtId: relations.districtId,
    cityId: relations.cityId,
    localityId: relations.localityId,
    subLocalityId: null,
    locationId: null,
    stateName: input.stateName,
    cityName: input.cityName,
    citySlug,
    localityName: input.localityName,
    localitySlug,
    subLocalityName: input.subLocalityName ?? null,
    pincode: input.pincode ?? null,
    publicAddressContext: input.publicAddressContext ?? null,
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    ...(geoPoint ? { locationPoint: geoPoint } : {}),
    projectId: input.projectId ?? null,
    developerId: input.developerId ?? null,
    developerRelationshipNote: input.developerRelationshipNote ?? null,
    buildingsCount: input.buildingsCount ?? null,
    coverImageUrl: input.coverImageUrl ?? null,
    coverAssetId: input.coverAssetId ?? null,
    galleryItems: input.galleryItems.map((g, idx) => ({
      ...g,
      id: g.id ?? `sg_${idx + 1}_${randomBytes(4).toString("hex")}`,
      assetId: g.assetId ?? null,
      caption: g.caption ?? null,
      sourceAttribution: g.sourceAttribution ?? null,
    })),
    amenities: input.amenities,
    publicOfficeNote: null,
    status: "DRAFT", // Always created as private DRAFT
    isVerified: false,
    seoTitle: input.seoTitle ?? null,
    seoDescription: input.seoDescription ?? null,
    sourceName: input.sourceName ?? null,
    sourceReference: input.sourceReference ?? null,
    version: 1,
    publishedAt: null,
    deletedAt: null,
    createdById: actor.userId,
    updatedById: actor.userId,
    createdAt: now,
    updatedAt: now,
  });

  await writeSocietyAuditLog({
    actorId: actor.userId!,
    action: "SOCIETY_CREATED",
    entityId: id,
    nextState: { id, name: input.name, slug, status: "DRAFT" },
  });

  return mapDocToAdminDto(created.toObject(), { active: 0, total: 0 });
}

export async function updateAdminSociety(
  actor: AuthorizationActor,
  societyId: string,
  rawInput: SocietyUpdateInput
): Promise<AdminSocietyDto> {
  assertAdminSocietyManagementAccess(actor);
  const input = societyUpdateSchema.parse(rawInput);
  await connectToMongoDB();

  const existing = await SocietyModel.findOne({ id: societyId, deletedAt: null }).lean();
  if (!existing) {
    throw new PropertyNotFoundError("Housing Society was not found.");
  }

  // Optimistic concurrency protection (Phase 23)
  if ((existing.version ?? 1) !== input.expectedVersion) {
    throw new PropertyConflictError(
      `Society record was updated by another session (expected version ${input.expectedVersion}, current version ${existing.version ?? 1}). Reload before saving.`
    );
  }

  const nextCity = input.cityName ?? existing.cityName;
  const nextLoc = input.localityName ?? existing.localityName;
  const nextProjectId =
    input.projectId !== undefined ? input.projectId : existing.projectId;
  const nextDeveloperId =
    input.developerId !== undefined ? input.developerId : existing.developerId;

  const relations = await validateSocietyRelations({
    cityName: nextCity,
    localityName: nextLoc,
    projectId: nextProjectId,
    developerId: nextDeveloperId,
  });

  const nextSlug = input.slug ?? existing.slug;
  if (nextSlug !== existing.slug) {
    const slugConflict = await SocietyModel.findOne({
      slug: nextSlug,
      id: { $ne: societyId },
      deletedAt: null,
    }).lean();
    if (slugConflict) {
      throw new PropertyConflictError(`Slug "${nextSlug}" is already in use.`);
    }
  }

  const previousSlugs =
    nextSlug !== existing.slug && !existing.previousSlugs.includes(existing.slug)
      ? [...existing.previousSlugs, existing.slug]
      : existing.previousSlugs;

  const nextLat = input.latitude !== undefined ? input.latitude : existing.latitude;
  const nextLng = input.longitude !== undefined ? input.longitude : existing.longitude;
  const geoPoint =
    nextLat != null && nextLng != null && isValidLatLng(nextLat, nextLng)
      ? toGeoJsonPoint(nextLat, nextLng)
      : undefined;

  const nextName = input.name ?? existing.name;
  const updated = await SocietyModel.findOneAndUpdate(
    { id: societyId, version: input.expectedVersion, deletedAt: null },
    {
      $set: {
        name: nextName,
        normalizedName: normalizeSocietyMatchName(nextName) || nextName.toLowerCase(),
        slug: nextSlug,
        previousSlugs,
        ...(input.alternateNames !== undefined ? { alternateNames: input.alternateNames } : {}),
        ...(input.communityType !== undefined ? { communityType: input.communityType } : {}),
        ...(input.legalRegistrationClaimStatus !== undefined
          ? { legalRegistrationClaimStatus: input.legalRegistrationClaimStatus }
          : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        stateId: relations.stateId,
        districtId: relations.districtId,
        cityId: relations.cityId,
        localityId: relations.localityId,
        stateName: input.stateName ?? existing.stateName,
        cityName: nextCity,
        citySlug: slugifySocietySegment(nextCity),
        localityName: nextLoc,
        localitySlug: slugifySocietySegment(nextLoc),
        ...(input.subLocalityName !== undefined ? { subLocalityName: input.subLocalityName } : {}),
        ...(input.pincode !== undefined ? { pincode: input.pincode } : {}),
        ...(input.publicAddressContext !== undefined
          ? { publicAddressContext: input.publicAddressContext }
          : {}),
        latitude: nextLat,
        longitude: nextLng,
        ...(geoPoint ? { locationPoint: geoPoint } : {}),
        projectId: nextProjectId,
        developerId: nextDeveloperId,
        ...(input.developerRelationshipNote !== undefined
          ? { developerRelationshipNote: input.developerRelationshipNote }
          : {}),
        ...(input.buildingsCount !== undefined ? { buildingsCount: input.buildingsCount } : {}),
        ...(input.coverImageUrl !== undefined ? { coverImageUrl: input.coverImageUrl } : {}),
        ...(input.coverAssetId !== undefined ? { coverAssetId: input.coverAssetId } : {}),
        ...(input.galleryItems !== undefined
          ? {
              galleryItems: input.galleryItems.map((g, idx) => ({
                ...g,
                id: g.id ?? `sg_${idx + 1}_${randomBytes(4).toString("hex")}`,
                assetId: g.assetId ?? null,
                caption: g.caption ?? null,
                sourceAttribution: g.sourceAttribution ?? null,
              })),
            }
          : {}),
        ...(input.amenities !== undefined ? { amenities: input.amenities } : {}),
        ...(input.seoTitle !== undefined ? { seoTitle: input.seoTitle } : {}),
        ...(input.seoDescription !== undefined ? { seoDescription: input.seoDescription } : {}),
        ...(input.sourceName !== undefined ? { sourceName: input.sourceName } : {}),
        ...(input.sourceReference !== undefined ? { sourceReference: input.sourceReference } : {}),
        version: (existing.version ?? 1) + 1,
        updatedById: actor.userId,
        updatedAt: new Date(),
      },
    },
    { new: true }
  ).lean();

  if (!updated) {
    throw new PropertyConflictError("Concurrent society modification detected.");
  }

  await writeSocietyAuditLog({
    actorId: actor.userId!,
    action: "SOCIETY_UPDATED",
    entityId: societyId,
    previousState: { name: existing.name, slug: existing.slug, version: existing.version },
    nextState: { name: updated.name, slug: updated.slug, version: updated.version },
  });

  const [active, total] = await Promise.all([
    PropertyModel.countDocuments({ societyId, status: "ACTIVE", deletedAt: null }),
    PropertyModel.countDocuments({ societyId, deletedAt: null }),
  ]);
  return mapDocToAdminDto(updated, { active, total });
}

export async function transitionAdminSocietyStatus(
  actor: AuthorizationActor,
  societyId: string,
  rawInput: { status: SocietyPublicationStatus; reason?: string }
): Promise<AdminSocietyDto> {
  assertAdminSocietyManagementAccess(actor);
  const input = societyStatusTransitionSchema.parse(rawInput);
  await connectToMongoDB();

  const existing = await SocietyModel.findOne({ id: societyId, deletedAt: null }).lean();
  if (!existing) {
    throw new PropertyNotFoundError("Housing Society was not found.");
  }

  if (input.status === "ACTIVE") {
    const check = validateSocietyForPublication({
      name: existing.name,
      slug: existing.slug,
      description: existing.description,
      cityName: existing.cityName,
      localityName: existing.localityName,
      communityType: existing.communityType,
      amenities: existing.amenities ?? [],
      sourceName: existing.sourceName,
      status: input.status,
    });
    if (!check.eligible) {
      throw new PropertyValidationError(
        `Society cannot be published yet: ${check.errors.join(" ")}`
      );
    }
  }

  const updated = await SocietyModel.findOneAndUpdate(
    { id: societyId, deletedAt: null },
    {
      $set: {
        status: input.status,
        publishedAt:
          input.status === "ACTIVE" ? existing.publishedAt ?? new Date() : existing.publishedAt,
        version: (existing.version ?? 1) + 1,
        updatedById: actor.userId,
        updatedAt: new Date(),
      },
    },
    { new: true }
  ).lean();

  if (!updated) throw new PropertyNotFoundError("Housing Society was not found.");

  await writeSocietyAuditLog({
    actorId: actor.userId!,
    action: "SOCIETY_STATUS_CHANGED",
    entityId: societyId,
    previousState: { status: existing.status },
    nextState: { status: updated.status, reason: input.reason ?? null },
  });

  const [active, total] = await Promise.all([
    PropertyModel.countDocuments({ societyId, status: "ACTIVE", deletedAt: null }),
    PropertyModel.countDocuments({ societyId, deletedAt: null }),
  ]);
  return mapDocToAdminDto(updated, { active, total });
}

/**
 * Safely links a property to a canonical Society while strictly preserving `Property.societyName`.
 */
export async function associatePropertyWithSociety(
  actor: AuthorizationActor,
  societyId: string,
  propertyId: string
): Promise<{ societyId: string; propertyId: string; preservedLegacySocietyName: string | null }> {
  assertAdminSocietyManagementAccess(actor);
  await connectToMongoDB();

  const [society, property] = await Promise.all([
    SocietyModel.findOne({ id: societyId, deletedAt: null }).lean(),
    PropertyModel.findOne({ id: propertyId, deletedAt: null }).lean(),
  ]);
  if (!society) throw new PropertyNotFoundError("Housing Society was not found.");
  if (!property) throw new PropertyNotFoundError("Property was not found.");

  const legacyName = property.societyName ? String(property.societyName) : null;
  await PropertyModel.updateOne(
    { id: propertyId, deletedAt: null },
    { $set: { societyId, updatedAt: new Date() } }
  );

  await writeSocietyAuditLog({
    actorId: actor.userId!,
    action: "SOCIETY_PROPERTY_ASSOCIATED",
    entityId: societyId,
    nextState: { propertyId, preservedLegacySocietyName: legacyName },
  });

  return { societyId, propertyId, preservedLegacySocietyName: legacyName };
}

export async function disassociatePropertyFromSociety(
  actor: AuthorizationActor,
  societyId: string,
  propertyId: string
): Promise<{ societyId: string; propertyId: string; detached: boolean }> {
  assertAdminSocietyManagementAccess(actor);
  await connectToMongoDB();

  const res = await PropertyModel.updateOne(
    { id: propertyId, societyId, deletedAt: null },
    { $set: { societyId: null, updatedAt: new Date() } }
  );

  await writeSocietyAuditLog({
    actorId: actor.userId!,
    action: "SOCIETY_PROPERTY_DISASSOCIATED",
    entityId: societyId,
    nextState: { propertyId, detached: res.modifiedCount > 0 },
  });

  return { societyId, propertyId, detached: res.modifiedCount > 0 };
}

// ============================================================================
// B. PUBLIC GATED SOCIETY SEARCH & DETAIL SERVICES (Phases 19–21)
// ============================================================================

export async function searchPublicSocieties(filters?: {
  q?: string;
  city?: string;
  locality?: string;
  communityType?: SocietyCommunityType;
  page?: number;
  pageSize?: number;
  bypassRolloutGateForAdminPreview?: boolean;
}): Promise<{
  items: PublicSocietySummaryDto[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  if (!filters?.bypassRolloutGateForAdminPreview) {
    assertPublicSocietyRolloutEnabled();
  }
  if (!isMongoConfigured()) {
    return { items: [], totalCount: 0, page: 1, pageSize: 12, totalPages: 1 };
  }
  await connectToMongoDB();

  const page = Math.max(1, filters?.page ?? 1);
  const pageSize = Math.min(36, Math.max(1, filters?.pageSize ?? 12));

  const query: Record<string, unknown> = { status: "ACTIVE", deletedAt: null };
  if (filters?.city?.trim()) {
    query.citySlug = slugifySocietySegment(filters.city);
  }
  if (filters?.locality?.trim()) {
    query.localitySlug = slugifySocietySegment(filters.locality);
  }
  if (filters?.communityType) {
    query.communityType = filters.communityType;
  }
  if (filters?.q?.trim()) {
    const safeRx = filters.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$or = [
      { name: { $regex: safeRx, $options: "i" } },
      { alternateNames: { $regex: safeRx, $options: "i" } },
      { localityName: { $regex: safeRx, $options: "i" } },
      { cityName: { $regex: safeRx, $options: "i" } },
    ];
  }

  const [docs, totalCount] = await Promise.all([
    SocietyModel.find(query)
      .sort({ isVerified: -1, name: 1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    SocietyModel.countDocuments(query),
  ]);

  const societyIds = docs.map((d) => d.id);
  const projectIds = docs.map((d) => d.projectId).filter((v): v is string => Boolean(v));
  const devIds = docs.map((d) => d.developerId).filter((v): v is string => Boolean(v));

  const [activeProps, projects, devs] = await Promise.all([
    societyIds.length > 0
      ? prisma.property.findMany({
          where: buildPublicActivePropertyWhere({
            societyId: { in: societyIds } as never,
          }),
          include: PUBLIC_PROPERTY_INCLUDE,
          take: 250,
        })
      : Promise.resolve([]),
    projectIds.length > 0
      ? ProjectModel.find({ id: { $in: projectIds }, deletedAt: null })
          .select("id slug name")
          .lean()
      : Promise.resolve([]),
    devIds.length > 0
      ? OrganizationModel.find({ id: { $in: devIds }, deletedAt: null })
          .select("id slug name")
          .lean()
      : Promise.resolve([]),
  ]);

  const propsBySoc = new Map<string, PropertySummary[]>();
  for (const row of activeProps) {
    const sid = (row as unknown as { societyId?: string | null }).societyId;
    if (!sid) continue;
    const list = propsBySoc.get(sid) ?? [];
    list.push(mapPropertyToSummary(row));
    propsBySoc.set(sid, list);
  }

  const projMap = new Map(projects.map((p) => [String(p.id), { id: String(p.id), slug: String(p.slug), name: String(p.name) }]));
  const devMap = new Map(devs.map((d) => [String(d.id), { id: String(d.id), slug: String(d.slug), name: String(d.name) }]));

  return {
    items: docs.map((d) => ({
      id: d.id,
      slug: d.slug,
      name: d.name,
      communityType: d.communityType,
      cityName: d.cityName,
      citySlug: d.citySlug,
      localityName: d.localityName,
      localitySlug: d.localitySlug,
      stateName: d.stateName,
      pincode: d.pincode ?? null,
      coverImageUrl: d.coverImageUrl ?? null,
      buildingsCount: d.buildingsCount ?? null,
      isVerified: Boolean(d.isVerified),
      operationalAmenitiesCount: (d.amenities ?? []).filter(
        (a) => a.approvedForPublic && a.status === "OPERATIONAL"
      ).length,
      inventory: summarizeActiveProperties(propsBySoc.get(d.id) ?? []),
      projectSummary: d.projectId ? projMap.get(d.projectId) ?? null : null,
      developerSummary: d.developerId ? devMap.get(d.developerId) ?? null : null,
    })),
    totalCount,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
  };
}

export async function getPublicSocietyBySlug(
  slug: string,
  options?: { allowDraftPreviewForAdmin?: boolean }
): Promise<PublicSocietyDetailDto | null> {
  if (!options?.allowDraftPreviewForAdmin) {
    assertPublicSocietyRolloutEnabled();
  }
  if (!isMongoConfigured()) return null;
  await connectToMongoDB();

  const cleanSlug = slugifySocietySegment(slug);
  const query: Record<string, unknown> = {
    $or: [{ slug: cleanSlug }, { previousSlugs: cleanSlug }],
    deletedAt: null,
  };
  if (!options?.allowDraftPreviewForAdmin) {
    query.status = "ACTIVE";
  }

  const doc = await SocietyModel.findOne(query).lean();
  if (!doc) return null;

  const [rawProps, projectDoc, devDoc, relatedDocs] = await Promise.all([
    prisma.property.findMany({
      where: buildPublicActivePropertyWhere({
        societyId: doc.id as never,
      }),
      include: PUBLIC_PROPERTY_INCLUDE,
      orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
      take: 24,
    }),
    doc.projectId
      ? ProjectModel.findOne({ id: doc.projectId, deletedAt: null })
          .select("id slug name")
          .lean()
      : Promise.resolve(null),
    doc.developerId
      ? OrganizationModel.findOne({ id: doc.developerId, deletedAt: null })
          .select("id slug name")
          .lean()
      : Promise.resolve(null),
    SocietyModel.find({
      status: "ACTIVE",
      deletedAt: null,
      citySlug: doc.citySlug,
      id: { $ne: doc.id },
    })
      .sort({ isVerified: -1, name: 1 })
      .limit(4)
      .lean(),
  ]);

  const mappedProps = rawProps.map(mapPropertyToSummary);
  const publicAmenities = (doc.amenities ?? []).filter((a) => a.approvedForPublic);

  return {
    id: doc.id,
    slug: doc.slug,
    name: doc.name,
    alternateNames: doc.alternateNames ?? [],
    communityType: doc.communityType,
    legalRegistrationClaimStatus: doc.legalRegistrationClaimStatus ?? "NOT_VERIFIED",
    description: doc.description ?? "",
    cityName: doc.cityName,
    citySlug: doc.citySlug,
    localityName: doc.localityName,
    localitySlug: doc.localitySlug,
    stateName: doc.stateName,
    pincode: doc.pincode ?? null,
    publicAddressContext: doc.publicAddressContext ?? null,
    latitude: doc.latitude ?? null,
    longitude: doc.longitude ?? null,
    coverImageUrl: doc.coverImageUrl ?? null,
    buildingsCount: doc.buildingsCount ?? null,
    isVerified: Boolean(doc.isVerified),
    operationalAmenitiesCount: publicAmenities.filter((a) => a.status === "OPERATIONAL").length,
    inventory: summarizeActiveProperties(mappedProps),
    projectSummary: projectDoc
      ? { id: String(projectDoc.id), slug: String(projectDoc.slug), name: String(projectDoc.name) }
      : null,
    developerSummary: devDoc
      ? { id: String(devDoc.id), slug: String(devDoc.slug), name: String(devDoc.name) }
      : null,
    developerRelationshipNote: doc.developerRelationshipNote ?? null,
    galleryItems: [...(doc.galleryItems ?? [])].sort((a, b) => a.displayOrder - b.displayOrder),
    amenities: publicAmenities,
    sourceName: doc.sourceName ?? null,
    seoTitle: doc.seoTitle ?? null,
    seoDescription: doc.seoDescription ?? null,
    publishedAt: doc.publishedAt ? new Date(doc.publishedAt).toISOString() : null,
    properties: mappedProps,
    relatedSocieties: relatedDocs.map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      communityType: r.communityType,
      cityName: r.cityName,
      citySlug: r.citySlug,
      localityName: r.localityName,
      localitySlug: r.localitySlug,
      stateName: r.stateName,
      pincode: r.pincode ?? null,
      coverImageUrl: r.coverImageUrl ?? null,
      buildingsCount: r.buildingsCount ?? null,
      isVerified: Boolean(r.isVerified),
      operationalAmenitiesCount: (r.amenities ?? []).filter(
        (a) => a.approvedForPublic && a.status === "OPERATIONAL"
      ).length,
      inventory: {
        totalActive: 0,
        forSaleCount: 0,
        forRentCount: 0,
        categories: [],
        configurations: [],
      },
      projectSummary: null,
      developerSummary: null,
    })),
  };
}

/**
 * Dry-run read-only diagnostic report matching existing free-text `Property.societyName` values
 * against canonical `societies` records without mutating any production documents (Phases 13 & 14).
 */
export async function runDryRunSocietyMatchingReport() {
  await connectToMongoDB();

  const [props, locs, societies] = await Promise.all([
    PropertyModel.find({ deletedAt: null })
      .select("id slug title status projectId locationId societyName societyId")
      .lean(),
    prisma.location.findMany({}),
    SocietyModel.find({ deletedAt: null })
      .select("id name alternateNames cityName localityName projectId")
      .lean(),
  ]);

  const locMap = new Map(locs.map((l) => [l.id, l]));
  const rows = props.map((p) => {
    const loc = locMap.get(String(p.locationId));
    const match = matchPropertyToSocieties(
      {
        societyName: p.societyName ? String(p.societyName) : null,
        city: loc?.city ?? "",
        locality: loc?.locality ?? "",
        projectId: p.projectId ? String(p.projectId) : null,
      },
      societies
    );
    return {
      propertyId: String(p.id),
      slug: String(p.slug),
      status: String(p.status),
      legacySocietyName: p.societyName ? String(p.societyName) : null,
      existingSocietyId: p.societyId ? String(p.societyId) : null,
      city: loc?.city ?? "",
      locality: loc?.locality ?? "",
      match,
    };
  });

  const summary = {
    totalProperties: rows.length,
    propertiesWithLegacySocietyName: rows.filter((r) => Boolean(r.legacySocietyName)).length,
    canonicalSocietiesInDb: societies.length,
    confirmedMatches: rows.filter((r) => r.match.state === "CONFIRMED_MATCH").length,
    probableMatches: rows.filter((r) => r.match.state === "PROBABLE_MATCH").length,
    ambiguousMatches: rows.filter((r) => r.match.state === "AMBIGUOUS").length,
    noMatches: rows.filter((r) => r.match.state === "NO_MATCH").length,
    dryRunOnlyZeroWrites: true,
  };

  return { generatedAt: new Date().toISOString(), summary, rows };
}
