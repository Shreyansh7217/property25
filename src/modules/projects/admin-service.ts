import { randomBytes } from "node:crypto";
import { connectToMongoDB } from "@/lib/db/mongodb";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import type { AuthorizationActor } from "@/lib/auth/session";
import { revalidateProjectSurfaces } from "@/lib/cache/project-revalidation";
import { buildGeoJsonPoint, getMongooseModel, type GenericMongoDoc } from "@/models/registry";
import { ProjectModel, TowerModel, UnitModel } from "@/models/Property";

const OrganizationModel = getMongooseModel("Organization");
import {
  ProjectConstructionUpdateModel,
  ProjectMediaItemModel,
  ProjectPhaseModel,
  UnitConfigurationModel,
  type ProjectConstructionUpdateDoc,
  type ProjectMediaItemDoc,
  type ProjectPhaseDoc,
  type UnitConfigurationDoc,
} from "@/models/ProjectEngine";
import {
  constructionUpdateCreateSchema,
  detectDeveloperDuplicates,
  developerCreateSchema,
  developerUpdateSchema,
  projectCreateSchema,
  projectMediaCreateSchema,
  projectPhaseCreateSchema,
  projectPhaseUpdateSchema,
  projectReraRecordSchema,
  projectStatusTransitionSchema,
  projectTowerCreateSchema,
  projectTowerUpdateSchema,
  projectTypeSupportsTowers,
  projectUnitCreateSchema,
  projectUpdateSchema,
  slugifyProjectSegment,
  unitConfigurationCreateSchema,
  unitConfigurationUpdateSchema,
  validateProjectForPublication,
  type ProjectReraRecordInput,
  type ProjectStatusValue,
} from "@/lib/projects/domain-validation";
import { assertAdminProjectManagementAccess } from "@/lib/projects/rollout-gate";
import {
  PropertyConflictError,
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import { getPublishedSeoGlobalConfig } from "@/modules/seo/service";
import { getCrmPlatformSettings } from "@/modules/crm/settings-service";
import { buildPublicActivePropertyWhere } from "@/modules/properties/service";
import type { PublicProjectDetailDto } from "@/modules/discovery/service";
import type { PossessionStatusValue } from "@/validations/search";

/**
 * BE-04 Enterprise Projects, Developers, Phases, Towers, Configurations,
 * Media, RERA & Construction Progress Service Layer (Phases 06–30, 44–45).
 *
 * Strictly enforces:
 * - Server-side Super Admin RBAC + default-deny rollout boundary on every method.
 * - Backward-compatible preservation of existing MongoDB collections and IDs.
 * - Optimistic concurrency (`expectedVersion`) on Project and Developer updates.
 * - Immutable `AuditLog` entries on every mutation.
 * - Safe archive / unlink semantics (never hard-deletes referenced developers or shared CmsAssets).
 */

function generateId(): string {
  const ts = Date.now().toString(36);
  const rand = randomBytes(8).toString("hex").slice(0, 12);
  return `cm${ts}${rand}`;
}

async function writeProjectAuditLog(params: {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  previousState?: unknown;
  nextState?: unknown;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: params.actorId,
      action: params.action,
      entityType: params.entityType,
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

// ============================================================================
// A. DEVELOPER / BUILDER CRUD SERVICE (Phases 06, 07, 30)
// ============================================================================

export interface AdminDeveloperDto {
  id: string;
  name: string;
  legalName: string | null;
  slug: string;
  status: string;
  description: string | null;
  logoUrl: string | null;
  logoAssetId: string | null;
  coverImageUrl: string | null;
  websiteUrl: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  reraRegistrationNo: string | null;
  headquartersCity: string | null;
  address: string | null;
  establishedYear: number | null;
  operatingCities: string[];
  aliases: string[];
  version: number;
  totalProjectsCount: number;
  publishedProjectsCount: number;
  createdAt: string;
  updatedAt: string;
}

export async function listAdminDevelopers(
  actor: AuthorizationActor,
  filters?: { q?: string; status?: string; page?: number; pageSize?: number }
): Promise<{
  items: AdminDeveloperDto[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  assertAdminProjectManagementAccess(actor);
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection is not configured.");
  }

  await connectToMongoDB();
  const page = Math.max(1, filters?.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, filters?.pageSize ?? 20));

  const query: Record<string, unknown> = {
    type: "BUILDER_DEVELOPER",
    deletedAt: null,
  };
  if (filters?.status && filters.status !== "ALL") {
    query.status = filters.status;
  }
  if (filters?.q?.trim()) {
    const rx = new RegExp(
      filters.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i"
    );
    query.$or = [
      { name: rx },
      { legalName: rx },
      { slug: rx },
      { headquartersCity: rx },
      { reraRegistrationNo: rx },
    ];
  }

  const [rows, totalCount] = await Promise.all([
    OrganizationModel.find(query)
      .sort({ updatedAt: -1, name: 1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    OrganizationModel.countDocuments(query),
  ]);

  const orgIds = rows.map((r) => String(r.id));
  const projectDocs =
    orgIds.length > 0
      ? await ProjectModel.find({
          organizationId: { $in: orgIds },
          deletedAt: null,
        })
          .select("organizationId status")
          .lean()
      : [];

  const countsMap = new Map<string, { total: number; published: number }>();
  for (const p of projectDocs) {
    const oid = String(p.organizationId);
    const cur = countsMap.get(oid) ?? { total: 0, published: 0 };
    cur.total += 1;
    if (p.status === "ACTIVE" || p.status === "UPCOMING") cur.published += 1;
    countsMap.set(oid, cur);
  }

  const items: AdminDeveloperDto[] = rows.map((r) => {
    const c = countsMap.get(String(r.id)) ?? { total: 0, published: 0 };
    return {
      id: String(r.id),
      name: String(r.name),
      legalName: r.legalName ? String(r.legalName) : null,
      slug: String(r.slug),
      status: String(r.status),
      description: r.description ? String(r.description) : null,
      logoUrl: r.logoUrl ? String(r.logoUrl) : null,
      logoAssetId: r.logoAssetId ? String(r.logoAssetId) : null,
      coverImageUrl: r.coverImageUrl ? String(r.coverImageUrl) : null,
      websiteUrl: r.websiteUrl ? String(r.websiteUrl) : null,
      contactEmail: r.contactEmail ? String(r.contactEmail) : null,
      contactPhone: r.contactPhone ? String(r.contactPhone) : null,
      reraRegistrationNo: r.reraRegistrationNo ? String(r.reraRegistrationNo) : null,
      headquartersCity: r.headquartersCity ? String(r.headquartersCity) : null,
      address: r.address ? String(r.address) : null,
      establishedYear:
        typeof r.establishedYear === "number" ? r.establishedYear : null,
      operatingCities: Array.isArray(r.operatingCities)
        ? r.operatingCities.map(String)
        : [],
      aliases: Array.isArray(r.aliases) ? r.aliases.map(String) : [],
      version: typeof r.version === "number" ? r.version : 1,
      totalProjectsCount: c.total,
      publishedProjectsCount: c.published,
      createdAt: new Date(r.createdAt as string | Date).toISOString(),
      updatedAt: new Date(r.updatedAt as string | Date).toISOString(),
    };
  });

  return {
    items,
    totalCount,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
  };
}

export async function getAdminDeveloperById(
  actor: AuthorizationActor,
  developerId: string
) {
  assertAdminProjectManagementAccess(actor);
  await connectToMongoDB();

  const dev = await OrganizationModel.findOne({
    id: developerId,
    type: "BUILDER_DEVELOPER",
    deletedAt: null,
  }).lean();
  if (!dev) {
    throw new PropertyNotFoundError("Developer organization was not found.");
  }

  const projects = await ProjectModel.find({
    organizationId: String(dev.id),
    deletedAt: null,
  })
    .select("id name slug status possessionStatus reraRegistrationNo updatedAt")
    .sort({ updatedAt: -1 })
    .lean();

  return {
    developer: {
      id: String(dev.id),
      name: String(dev.name),
      legalName: dev.legalName ? String(dev.legalName) : null,
      slug: String(dev.slug),
      status: String(dev.status),
      description: dev.description ? String(dev.description) : null,
      logoUrl: dev.logoUrl ? String(dev.logoUrl) : null,
      logoAssetId: dev.logoAssetId ? String(dev.logoAssetId) : null,
      coverImageUrl: dev.coverImageUrl ? String(dev.coverImageUrl) : null,
      websiteUrl: dev.websiteUrl ? String(dev.websiteUrl) : null,
      contactEmail: dev.contactEmail ? String(dev.contactEmail) : null,
      contactPhone: dev.contactPhone ? String(dev.contactPhone) : null,
      reraRegistrationNo: dev.reraRegistrationNo ? String(dev.reraRegistrationNo) : null,
      headquartersCity: dev.headquartersCity ? String(dev.headquartersCity) : null,
      address: dev.address ? String(dev.address) : null,
      establishedYear:
        typeof dev.establishedYear === "number" ? dev.establishedYear : null,
      operatingCities: Array.isArray(dev.operatingCities)
        ? dev.operatingCities.map(String)
        : [],
      aliases: Array.isArray(dev.aliases) ? dev.aliases.map(String) : [],
      version: typeof dev.version === "number" ? dev.version : 1,
      createdAt: new Date(dev.createdAt as string | Date).toISOString(),
      updatedAt: new Date(dev.updatedAt as string | Date).toISOString(),
    },
    projects: projects.map((p) => ({
      id: String(p.id),
      name: String(p.name),
      slug: String(p.slug),
      status: String(p.status),
      possessionStatus: String(p.possessionStatus),
      reraRegistrationNo: p.reraRegistrationNo ? String(p.reraRegistrationNo) : null,
      updatedAt: new Date(p.updatedAt as string | Date).toISOString(),
    })),
  };
}

export async function createAdminDeveloper(
  actor: AuthorizationActor,
  rawInput: unknown
) {
  assertAdminProjectManagementAccess(actor);
  const input = developerCreateSchema.parse(rawInput);
  await connectToMongoDB();

  const slug = input.slug || slugifyProjectSegment(input.name);
  const existingDevs = await OrganizationModel.find({
    type: "BUILDER_DEVELOPER",
    deletedAt: null,
  })
    .select("id name legalName slug websiteUrl aliases reraRegistrationNo")
    .lean();

  const dupCheck = detectDeveloperDuplicates(
    {
      name: input.name,
      legalName: input.legalName,
      slug,
      websiteUrl: input.websiteUrl,
    },
    existingDevs.map((d) => ({
      id: String(d.id),
      name: String(d.name),
      legalName: d.legalName ? String(d.legalName) : null,
      slug: String(d.slug),
      websiteUrl: d.websiteUrl ? String(d.websiteUrl) : null,
      aliases: Array.isArray(d.aliases) ? d.aliases.map(String) : [],
      reraRegistrationNo: d.reraRegistrationNo ? String(d.reraRegistrationNo) : null,
    }))
  );

  if (dupCheck.exactConflict) {
    throw new PropertyConflictError(
      `A developer with matching name, legal name, or slug already exists: "${dupCheck.exactConflict.name}" (${dupCheck.exactConflict.slug}).`
    );
  }
  if (dupCheck.similarCandidates.length > 0 && !input.confirmDistinctFromSimilar) {
    const first = dupCheck.similarCandidates[0]!;
    throw new PropertyConflictError(
      `Potential duplicate developer detected: ${first.reason} Pass confirmDistinctFromSimilar=true only after reviewing.`
    );
  }

  const now = new Date();
  const id = generateId();
  await OrganizationModel.create({
    _id: id,
    id,
    name: input.name,
    legalName: input.legalName ?? null,
    slug,
    publicIdentifier: slug,
    type: "BUILDER_DEVELOPER",
    status: input.status,
    description: input.description ?? null,
    logoUrl: input.logoUrl ?? null,
    logoAssetId: input.logoAssetId ?? null,
    coverImageUrl: input.coverImageUrl ?? null,
    websiteUrl: input.websiteUrl ?? null,
    contactEmail: input.contactEmail ?? null,
    contactPhone: input.contactPhone ?? null,
    reraRegistrationNo: input.reraRegistrationNo ?? null,
    headquartersCity: input.headquartersCity ?? null,
    address: input.address ?? null,
    establishedYear: input.establishedYear ?? null,
    operatingCities: input.operatingCities,
    aliases: input.aliases,
    createdByUserId: actor.userId!,
    reviewedById: input.status === "VERIFIED" ? actor.userId! : null,
    reviewedAt: input.status === "VERIFIED" ? now : null,
    verifiedAt: input.status === "VERIFIED" ? now : null,
    version: 1,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  } as never);

  await writeProjectAuditLog({
    actorId: actor.userId!,
    action: "admin.developer.create",
    entityType: "Organization",
    entityId: id,
    nextState: { name: input.name, legalName: input.legalName ?? null, slug, status: input.status },
  });

  revalidateProjectSurfaces({ developerSlug: slug });
  return {
    id,
    slug,
    name: input.name,
    status: input.status,
    version: 1,
    similarReviewNotices: dupCheck.similarCandidates.map((c) => c.reason),
  };
}

export async function updateAdminDeveloper(
  actor: AuthorizationActor,
  developerId: string,
  rawInput: unknown
) {
  assertAdminProjectManagementAccess(actor);
  const input = developerUpdateSchema.parse(rawInput);
  await connectToMongoDB();

  const existing = await OrganizationModel.findOne({
    id: developerId,
    type: "BUILDER_DEVELOPER",
    deletedAt: null,
  }).lean();
  if (!existing) {
    throw new PropertyNotFoundError("Developer organization was not found.");
  }

  const currentVersion = typeof existing.version === "number" ? existing.version : 1;
  if (input.expectedVersion !== undefined && input.expectedVersion !== currentVersion) {
    throw new PropertyConflictError(
      `Concurrent edit conflict: developer was updated to version ${currentVersion} by another session. Refresh before saving.`
    );
  }

  const nextSlug = input.slug ?? String(existing.slug);
  if (input.slug && input.slug !== existing.slug) {
    const slugConflict = await OrganizationModel.findOne({
      slug: input.slug,
      id: { $ne: developerId },
    }).lean();
    if (slugConflict) {
      throw new PropertyConflictError(`Developer slug "${input.slug}" is already in use.`);
    }
  }

  const now = new Date();
  const updateFields: Record<string, unknown> = {
    updatedAt: now,
    version: currentVersion + 1,
  };
  const copyKeys = [
    "name",
    "legalName",
    "slug",
    "description",
    "logoUrl",
    "logoAssetId",
    "coverImageUrl",
    "websiteUrl",
    "contactEmail",
    "contactPhone",
    "reraRegistrationNo",
    "headquartersCity",
    "address",
    "establishedYear",
    "operatingCities",
    "aliases",
    "status",
  ] as const;

  for (const key of copyKeys) {
    if (input[key] !== undefined) {
      updateFields[key] = input[key];
    }
  }
  if (input.status === "VERIFIED" && !existing.verifiedAt) {
    updateFields.verifiedAt = now;
    updateFields.reviewedById = actor.userId!;
    updateFields.reviewedAt = now;
  }

  await OrganizationModel.updateOne({ id: developerId }, { $set: updateFields });

  await writeProjectAuditLog({
    actorId: actor.userId!,
    action: "admin.developer.update",
    entityType: "Organization",
    entityId: developerId,
    previousState: { name: existing.name, status: existing.status, version: currentVersion },
    nextState: { name: updateFields.name ?? existing.name, status: updateFields.status ?? existing.status, version: currentVersion + 1 },
  });

  revalidateProjectSurfaces({ developerSlug: nextSlug });
  return { id: developerId, slug: nextSlug, version: currentVersion + 1 };
}

export async function archiveAdminDeveloper(
  actor: AuthorizationActor,
  developerId: string
) {
  assertAdminProjectManagementAccess(actor);
  await connectToMongoDB();

  const existing = await OrganizationModel.findOne({
    id: developerId,
    type: "BUILDER_DEVELOPER",
    deletedAt: null,
  }).lean();
  if (!existing) {
    throw new PropertyNotFoundError("Developer organization was not found.");
  }

  // Phase 30 Data Safety: Prevent deleting/archiving a developer referenced by non-deleted projects!
  const linkedProjectCount = await ProjectModel.countDocuments({
    organizationId: developerId,
    deletedAt: null,
  });
  if (linkedProjectCount > 0) {
    throw new PropertyConflictError(
      `Cannot archive developer "${existing.name}" because ${linkedProjectCount} project(s) still reference it. Archive or reassign those projects first.`
    );
  }

  const now = new Date();
  await OrganizationModel.updateOne(
    { id: developerId },
    { $set: { deletedAt: now, status: "SUSPENDED", updatedAt: now } }
  );

  await writeProjectAuditLog({
    actorId: actor.userId!,
    action: "admin.developer.archive",
    entityType: "Organization",
    entityId: developerId,
    previousState: { status: existing.status },
    nextState: { status: "SUSPENDED", deletedAt: now.toISOString() },
  });

  revalidateProjectSurfaces({ developerSlug: String(existing.slug) });
  return { id: developerId, archived: true };
}

// ============================================================================
// B. PROJECT CRUD, DRAFT, PREVIEW & PUBLICATION SERVICE (Phases 08–29)
// ============================================================================

async function resolveOrCreateCanonicalBridgeLocation(params: {
  cityId: string;
  localityId: string;
  subLocality?: string | null;
  pincode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}) {
  const [cityRow, localityRow] = await Promise.all([
    prisma.city.findUnique({
      where: { id: params.cityId },
      include: { state: true },
    }),
    prisma.locality.findUnique({
      where: { id: params.localityId },
    }),
  ]);

  if (!cityRow || !cityRow.isActive) {
    throw new PropertyValidationError("Selected city is not active in the India location directory.");
  }
  if (!localityRow || !localityRow.isActive || localityRow.cityId !== cityRow.id) {
    throw new PropertyValidationError(
      "Selected locality is invalid or does not belong to the chosen canonical city."
    );
  }

  let bridge = await prisma.location.findFirst({
    where: {
      cityRefId: cityRow.id,
      localityRefId: localityRow.id,
      subLocality: params.subLocality ?? null,
    },
  });

  const lat =
    params.latitude ??
    (localityRow.latitude != null ? Number(localityRow.latitude) : null) ??
    (cityRow.latitude != null ? Number(cityRow.latitude) : null);
  const lng =
    params.longitude ??
    (localityRow.longitude != null ? Number(localityRow.longitude) : null) ??
    (cityRow.longitude != null ? Number(cityRow.longitude) : null);

  if (!bridge) {
    const locToken = randomBytes(3).toString("hex");
    const locSlug = slugifyProjectSegment(
      `${params.subLocality ?? ""}-${localityRow.name}-${cityRow.name}-${locToken}`
    );
    bridge = await prisma.location.create({
      data: {
        slug: locSlug,
        country: "IN",
        state: cityRow.state.name,
        city: cityRow.name,
        locality: localityRow.name,
        subLocality: params.subLocality ?? null,
        pincode: params.pincode ?? localityRow.pincode ?? null,
        latitude: lat,
        longitude: lng,
        isPopular: Boolean(localityRow.isPopular),
        cityRefId: cityRow.id,
        localityRefId: localityRow.id,
        subLocalityRefId: null,
      },
    });
  }

  return { bridge, cityRow, localityRow, lat, lng };
}

export async function listAdminProjects(
  actor: AuthorizationActor,
  filters?: {
    q?: string;
    status?: string;
    developerId?: string;
    projectType?: string;
    city?: string;
    page?: number;
    pageSize?: number;
  }
) {
  assertAdminProjectManagementAccess(actor);
  await connectToMongoDB();

  const page = Math.max(1, filters?.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, filters?.pageSize ?? 15));

  const query: Record<string, unknown> = { deletedAt: null };
  if (filters?.status && filters.status !== "ALL") query.status = filters.status;
  if (filters?.developerId) query.organizationId = filters.developerId;
  if (filters?.projectType && filters.projectType !== "ALL") {
    query.projectType = filters.projectType;
  }
  if (filters?.q?.trim()) {
    const rx = new RegExp(
      filters.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i"
    );
    query.$or = [{ name: rx }, { slug: rx }, { reraRegistrationNo: rx }];
  }

  const allMatching = await ProjectModel.find(query)
    .sort({ updatedAt: -1 })
    .lean();

  const orgIds = Array.from(new Set(allMatching.map((p) => String(p.organizationId))));
  const locIds = Array.from(new Set(allMatching.map((p) => String(p.locationId))));

  const [orgs, locs, statusAgg] = await Promise.all([
    orgIds.length > 0
      ? OrganizationModel.find({ id: { $in: orgIds } })
          .select("id name slug status")
          .lean()
      : Promise.resolve([] as GenericMongoDoc[]),
    locIds.length > 0
      ? prisma.location.findMany({ where: { id: { in: locIds } } })
      : Promise.resolve([] as Awaited<ReturnType<typeof prisma.location.findMany>>),
    ProjectModel.aggregate([
      { $match: { deletedAt: null } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);

  const orgMap = new Map(orgs.map((o) => [String(o.id), o]));
  const locMap = new Map(locs.map((l) => [l.id, l]));

  let filtered = allMatching;
  if (filters?.city?.trim()) {
    const targetCity = filters.city.trim().toLowerCase();
    filtered = filtered.filter((p) => {
      const l = locMap.get(String(p.locationId));
      return l?.city.toLowerCase() === targetCity;
    });
  }

  const totalCount = filtered.length;
  const pageSlice = filtered.slice((page - 1) * pageSize, page * pageSize);
  const pageProjectIds = pageSlice.map((p) => String(p.id));

  const [towerAgg, configAgg, phaseAgg] = await Promise.all([
    pageProjectIds.length > 0
      ? TowerModel.aggregate([
          { $match: { projectId: { $in: pageProjectIds }, deletedAt: null } },
          { $group: { _id: "$projectId", count: { $sum: 1 } } },
        ])
      : [],
    pageProjectIds.length > 0
      ? UnitConfigurationModel.aggregate([
          { $match: { projectId: { $in: pageProjectIds }, deletedAt: null } },
          { $group: { _id: "$projectId", count: { $sum: 1 } } },
        ])
      : [],
    pageProjectIds.length > 0
      ? ProjectPhaseModel.aggregate([
          { $match: { projectId: { $in: pageProjectIds }, deletedAt: null } },
          { $group: { _id: "$projectId", count: { $sum: 1 } } },
        ])
      : [],
  ]);

  const towerCountMap = new Map(towerAgg.map((r) => [String(r._id), Number(r.count)]));
  const configCountMap = new Map(configAgg.map((r) => [String(r._id), Number(r.count)]));
  const phaseCountMap = new Map(phaseAgg.map((r) => [String(r._id), Number(r.count)]));

  const statusCounts: Record<string, number> = {};
  for (const row of statusAgg) {
    statusCounts[String(row._id)] = Number(row.count);
  }

  return {
    items: pageSlice.map((p) => {
      const org = orgMap.get(String(p.organizationId));
      const loc = locMap.get(String(p.locationId));
      const pid = String(p.id);
      return {
        id: pid,
        slug: String(p.slug),
        name: String(p.name),
        status: String(p.status) as ProjectStatusValue,
        projectType: (p.projectType ? String(p.projectType) : "RESIDENTIAL_APARTMENT"),
        possessionStatus: String(p.possessionStatus),
        developerId: String(p.organizationId),
        developerName: org ? String(org.name) : "Unknown Developer",
        developerStatus: org ? String(org.status) : "UNKNOWN",
        city: loc?.city ?? "",
        locality: loc?.locality ?? "",
        state: loc?.state ?? "",
        reraRegistrationNo: p.reraRegistrationNo ? String(p.reraRegistrationNo) : null,
        priceRangeMin: p.priceRangeMin != null ? Number(p.priceRangeMin) : null,
        priceRangeMax: p.priceRangeMax != null ? Number(p.priceRangeMax) : null,
        coverImageUrl: p.coverImageUrl ? String(p.coverImageUrl) : null,
        towersCount: towerCountMap.get(pid) ?? 0,
        configurationsCount: configCountMap.get(pid) ?? 0,
        phasesCount: phaseCountMap.get(pid) ?? 0,
        version: typeof p.version === "number" ? p.version : 1,
        updatedAt: new Date(p.updatedAt as string | Date).toISOString(),
      };
    }),
    totalCount,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
    statusCounts,
  };
}

export async function getAdminProjectDetail(
  actor: AuthorizationActor,
  projectId: string
) {
  assertAdminProjectManagementAccess(actor);
  await connectToMongoDB();

  const project = await ProjectModel.findOne({ id: projectId, deletedAt: null }).lean();
  if (!project) {
    throw new PropertyNotFoundError("Project was not found.");
  }

  const [developer, location, phases, towers, configurations, units, mediaItems, constructionUpdates, linkedPropsCount] =
    await Promise.all([
      OrganizationModel.findOne({ id: String(project.organizationId) }).lean(),
      prisma.location.findUnique({ where: { id: String(project.locationId) } }),
      ProjectPhaseModel.find({ projectId, deletedAt: null })
        .sort({ displayOrder: 1, phaseNumber: 1 })
        .lean(),
      TowerModel.find({ projectId, deletedAt: null }).sort({ name: 1 }).lean(),
      UnitConfigurationModel.find({ projectId, deletedAt: null })
        .sort({ displayOrder: 1, bhkConfig: 1 })
        .lean(),
      UnitModel.find({ projectId }).sort({ unitNumber: 1 }).limit(200).lean(),
      ProjectMediaItemModel.find({ projectId, deletedAt: null })
        .sort({ displayOrder: 1, createdAt: 1 })
        .lean(),
      ProjectConstructionUpdateModel.find({ projectId, deletedAt: null })
        .sort({ observationDate: -1 })
        .lean(),
      prisma.property.count({ where: { projectId, deletedAt: null } }),
    ]);

  const publicMediaCount = mediaItems.filter(
    (m) => m.visibility === "PUBLIC_APPROVED" && m.mediaKind === "GALLERY"
  ).length;

  const reraRecords = Array.isArray(project.reraRecords)
    ? (project.reraRecords as ProjectReraRecordInput[])
    : [];

  const publicationCheck = validateProjectForPublication({
    name: String(project.name),
    slug: String(project.slug),
    description: String(project.description ?? ""),
    developerStatus: developer ? String(developer.status) : null,
    hasValidLocation: Boolean(location?.city && location?.locality),
    coverImageUrl: project.coverImageUrl ? String(project.coverImageUrl) : null,
    publicMediaCount,
    pricingMode: project.pricingMode ? String(project.pricingMode) : null,
    priceRangeMin: project.priceRangeMin != null ? Number(project.priceRangeMin) : null,
    priceRangeMax: project.priceRangeMax != null ? Number(project.priceRangeMax) : null,
    reraRegistrationNo: project.reraRegistrationNo ? String(project.reraRegistrationNo) : null,
    reraRecords,
  });

  return {
    project: {
      id: String(project.id),
      slug: String(project.slug),
      name: String(project.name),
      organizationId: String(project.organizationId),
      locationId: String(project.locationId),
      status: String(project.status) as ProjectStatusValue,
      projectType: project.projectType ? String(project.projectType) : "RESIDENTIAL_APARTMENT",
      propertyCategories: Array.isArray(project.propertyCategories)
        ? project.propertyCategories.map(String)
        : ["RESIDENTIAL"],
      possessionStatus: String(project.possessionStatus),
      description: String(project.description ?? ""),
      totalAreaAcres: project.totalAreaAcres != null ? Number(project.totalAreaAcres) : null,
      totalTowers: project.totalTowers != null ? Number(project.totalTowers) : null,
      totalUnits: project.totalUnits != null ? Number(project.totalUnits) : null,
      pricingMode: project.pricingMode ? String(project.pricingMode) : "PRICE_ON_REQUEST",
      priceRangeMin: project.priceRangeMin != null ? Number(project.priceRangeMin) : null,
      priceRangeMax: project.priceRangeMax != null ? Number(project.priceRangeMax) : null,
      pricingSource: project.pricingSource ? String(project.pricingSource) : null,
      launchDate: project.launchDate ? new Date(project.launchDate as string | Date).toISOString() : null,
      possessionDate: project.possessionDate ? new Date(project.possessionDate as string | Date).toISOString() : null,
      coverImageUrl: project.coverImageUrl ? String(project.coverImageUrl) : null,
      brochureUrl: project.brochureUrl ? String(project.brochureUrl) : null,
      reraRegistrationNo: project.reraRegistrationNo ? String(project.reraRegistrationNo) : null,
      reraRecords,
      amenityCodes: Array.isArray(project.amenityCodes) ? project.amenityCodes.map(String) : [],
      seoTitle: project.seoTitle ? String(project.seoTitle) : null,
      seoDescription: project.seoDescription ? String(project.seoDescription) : null,
      previousSlugs: Array.isArray(project.previousSlugs) ? project.previousSlugs.map(String) : [],
      isFeatured: Boolean(project.isFeatured),
      isVerified: Boolean(project.isVerified),
      version: typeof project.version === "number" ? project.version : 1,
      updatedAt: new Date(project.updatedAt as string | Date).toISOString(),
    },
    developer: developer
      ? {
          id: String(developer.id),
          name: String(developer.name),
          legalName: developer.legalName ? String(developer.legalName) : null,
          slug: String(developer.slug),
          status: String(developer.status),
        }
      : null,
    location: location
      ? {
          id: location.id,
          cityRefId: location.cityRefId,
          localityRefId: location.localityRefId,
          state: location.state,
          city: location.city,
          locality: location.locality,
          subLocality: location.subLocality,
          pincode: location.pincode,
          latitude: location.latitude != null ? Number(location.latitude) : null,
          longitude: location.longitude != null ? Number(location.longitude) : null,
        }
      : null,
    phases,
    towers,
    configurations,
    units,
    mediaItems,
    constructionUpdates,
    linkedPropertiesCount: linkedPropsCount,
    publicationEligibility: publicationCheck,
  };
}

export async function createAdminProject(
  actor: AuthorizationActor,
  rawInput: unknown
) {
  assertAdminProjectManagementAccess(actor);
  const input = projectCreateSchema.parse(rawInput);
  await connectToMongoDB();

  const developer = await OrganizationModel.findOne({
    id: input.organizationId,
    type: "BUILDER_DEVELOPER",
    deletedAt: null,
  }).lean();
  if (!developer) {
    throw new PropertyValidationError(
      "Referenced Developer organization does not exist or is not a BUILDER_DEVELOPER."
    );
  }

  const { bridge, cityRow, localityRow, lat, lng } =
    await resolveOrCreateCanonicalBridgeLocation({
      cityId: input.cityId,
      localityId: input.localityId,
      subLocality: input.subLocality,
      pincode: input.pincode,
      latitude: input.latitude,
      longitude: input.longitude,
    });

  const slug =
    input.slug ||
    slugifyProjectSegment(`${input.name}-${localityRow.name}-${cityRow.slug}`);
  const slugConflict = await ProjectModel.findOne({ slug }).lean();
  if (slugConflict) {
    throw new PropertyConflictError(
      `Project slug "${slug}" already exists. Provide a distinct slug to preserve canonical URLs.`
    );
  }

  const now = new Date();
  const id = generateId();
  const geoPoint = buildGeoJsonPoint(lng, lat);
  const primaryRera =
    input.reraRegistrationNo || input.reraRecords[0]?.registrationNumber || null;

  await ProjectModel.create({
    _id: id,
    id,
    slug,
    name: input.name,
    organizationId: input.organizationId,
    locationId: bridge.id,
    // MANDATORY Phase 27: Newly created projects ALWAYS start as unpublished DRAFT
    status: "DRAFT",
    projectType: input.projectType,
    propertyCategories: input.propertyCategories,
    possessionStatus: input.possessionStatus,
    reraRegistrationNo: primaryRera,
    reraRecords: input.reraRecords,
    description: input.description,
    locationDescription: input.locationDescription ?? null,
    totalAreaAcres: input.totalAreaAcres ?? null,
    totalTowers: projectTypeSupportsTowers(input.projectType)
      ? (input.totalTowers ?? null)
      : null,
    totalUnits: input.totalUnits ?? null,
    pricingMode: input.pricingMode,
    priceRangeMin: input.priceRangeMin ?? null,
    priceRangeMax: input.priceRangeMax ?? null,
    pricingSource: input.pricingSource ?? null,
    priceUpdatedAt: input.priceRangeMin != null ? now : null,
    launchDate: input.launchDate ? new Date(input.launchDate) : null,
    possessionDate: input.possessionDate ? new Date(input.possessionDate) : null,
    coverImageUrl: input.coverImageUrl ?? null,
    brochureUrl: input.brochureUrl ?? null,
    amenityCodes: input.amenityCodes,
    seoTitle: input.seoTitle ?? null,
    seoDescription: input.seoDescription ?? null,
    previousSlugs: [],
    isFeatured: input.isFeatured,
    isVerified: false,
    version: 1,
    updatedById: actor.userId!,
    ...(geoPoint ? { locationPoint: geoPoint } : {}),
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  } as never);

  await writeProjectAuditLog({
    actorId: actor.userId!,
    action: "admin.project.create",
    entityType: "Project",
    entityId: id,
    nextState: {
      name: input.name,
      slug,
      organizationId: input.organizationId,
      city: cityRow.name,
      locality: localityRow.name,
      status: "DRAFT",
    },
  });

  return { id, slug, status: "DRAFT" as const, version: 1 };
}

export async function updateAdminProject(
  actor: AuthorizationActor,
  projectId: string,
  rawInput: unknown
) {
  assertAdminProjectManagementAccess(actor);
  const input = projectUpdateSchema.parse(rawInput);
  await connectToMongoDB();

  const existing = await ProjectModel.findOne({ id: projectId, deletedAt: null }).lean();
  if (!existing) {
    throw new PropertyNotFoundError("Project was not found.");
  }

  const currentVersion = typeof existing.version === "number" ? existing.version : 1;
  if (input.expectedVersion !== undefined && input.expectedVersion !== currentVersion) {
    throw new PropertyConflictError(
      `Concurrent edit conflict: project "${existing.name}" is now at version ${currentVersion}. Refresh before saving changes.`
    );
  }

  const now = new Date();
  const updateFields: Record<string, unknown> = {
    updatedAt: now,
    updatedById: actor.userId!,
    version: currentVersion + 1,
  };

  if (input.organizationId && input.organizationId !== existing.organizationId) {
    const dev = await OrganizationModel.findOne({
      id: input.organizationId,
      type: "BUILDER_DEVELOPER",
      deletedAt: null,
    }).lean();
    if (!dev) {
      throw new PropertyValidationError("Selected developer organization is invalid.");
    }
    updateFields.organizationId = input.organizationId;
  }

  let nextCitySlug: string | null = null;
  let nextLocalitySlug: string | null = null;
  if (input.cityId && input.localityId) {
    const { bridge, cityRow, localityRow, lat, lng } =
      await resolveOrCreateCanonicalBridgeLocation({
        cityId: input.cityId,
        localityId: input.localityId,
        subLocality: input.subLocality,
        pincode: input.pincode,
        latitude: input.latitude,
        longitude: input.longitude,
      });
    updateFields.locationId = bridge.id;
    nextCitySlug = cityRow.slug;
    nextLocalitySlug = localityRow.slug;
    const geoPoint = buildGeoJsonPoint(lng, lat);
    if (geoPoint) updateFields.locationPoint = geoPoint;
  }

  let previousSlug: string | null = null;
  if (input.slug && input.slug !== existing.slug) {
    const slugConflict = await ProjectModel.findOne({
      slug: input.slug,
      id: { $ne: projectId },
    }).lean();
    if (slugConflict) {
      throw new PropertyConflictError(`Project slug "${input.slug}" is already taken.`);
    }
    previousSlug = String(existing.slug);
    const prevList = Array.isArray(existing.previousSlugs)
      ? existing.previousSlugs.map(String)
      : [];
    updateFields.slug = input.slug;
    updateFields.previousSlugs = Array.from(new Set([...prevList, previousSlug]));
  }

  const directCopyFields = [
    "name",
    "projectType",
    "propertyCategories",
    "possessionStatus",
    "description",
    "locationDescription",
    "totalAreaAcres",
    "totalTowers",
    "totalUnits",
    "pricingMode",
    "priceRangeMin",
    "priceRangeMax",
    "pricingSource",
    "coverImageUrl",
    "brochureUrl",
    "reraRegistrationNo",
    "reraRecords",
    "amenityCodes",
    "seoTitle",
    "seoDescription",
    "isFeatured",
  ] as const;

  for (const key of directCopyFields) {
    if (input[key] !== undefined) {
      updateFields[key] = input[key];
    }
  }
  if (input.launchDate !== undefined) {
    updateFields.launchDate = input.launchDate ? new Date(input.launchDate) : null;
  }
  if (input.possessionDate !== undefined) {
    updateFields.possessionDate = input.possessionDate ? new Date(input.possessionDate) : null;
  }
  if (input.priceRangeMin !== undefined || input.priceRangeMax !== undefined) {
    updateFields.priceUpdatedAt = now;
  }

  await ProjectModel.updateOne({ id: projectId }, { $set: updateFields });

  await writeProjectAuditLog({
    actorId: actor.userId!,
    action: "admin.project.update",
    entityType: "Project",
    entityId: projectId,
    previousState: { name: existing.name, slug: existing.slug, version: currentVersion },
    nextState: {
      name: updateFields.name ?? existing.name,
      slug: updateFields.slug ?? existing.slug,
      version: currentVersion + 1,
    },
  });

  revalidateProjectSurfaces({
    projectId,
    projectSlug: String(updateFields.slug ?? existing.slug),
    previousProjectSlug: previousSlug,
    citySlug: nextCitySlug,
    localitySlug: nextLocalitySlug,
  });

  return {
    id: projectId,
    slug: String(updateFields.slug ?? existing.slug),
    version: currentVersion + 1,
  };
}

export async function transitionAdminProjectStatus(
  actor: AuthorizationActor,
  projectId: string,
  rawInput: unknown
) {
  assertAdminProjectManagementAccess(actor);
  const input = projectStatusTransitionSchema.parse(rawInput);
  await connectToMongoDB();

  const detail = await getAdminProjectDetail(actor, projectId);
  if (
    input.expectedVersion !== undefined &&
    input.expectedVersion !== detail.project.version
  ) {
    throw new PropertyConflictError(
      `Concurrent status conflict: project is at version ${detail.project.version}.`
    );
  }

  if (input.status === "ACTIVE" || input.status === "UPCOMING") {
    if (!detail.publicationEligibility.eligible) {
      throw new PropertyValidationError(
        `Project cannot be published: ${detail.publicationEligibility.errors.join(" ")}`
      );
    }
  }

  const now = new Date();
  const nextVersion = detail.project.version + 1;
  await ProjectModel.updateOne(
    { id: projectId },
    {
      $set: {
        status: input.status,
        version: nextVersion,
        updatedAt: now,
        updatedById: actor.userId!,
        ...(input.status === "ACTIVE" ? { publishedAt: now } : {}),
      },
    }
  );

  await writeProjectAuditLog({
    actorId: actor.userId!,
    action:
      input.status === "ACTIVE" || input.status === "UPCOMING"
        ? "admin.project.publish"
        : "admin.project.unpublish_or_transition",
    entityType: "Project",
    entityId: projectId,
    previousState: { status: detail.project.status, version: detail.project.version },
    nextState: { status: input.status, reason: input.reason ?? null, version: nextVersion },
  });

  revalidateProjectSurfaces({
    projectId,
    projectSlug: detail.project.slug,
    developerSlug: detail.developer?.slug ?? null,
    citySlug: detail.location?.city ? slugifyProjectSegment(detail.location.city) : null,
  });

  return {
    id: projectId,
    status: input.status,
    version: nextVersion,
    warnings: detail.publicationEligibility.warnings,
  };
}

// ============================================================================
// C. PHASES, TOWERS, UNIT CONFIGURATIONS, UNITS, MEDIA, RERA & CONSTRUCTION
// ============================================================================

export async function createProjectPhase(
  actor: AuthorizationActor,
  projectId: string,
  rawInput: unknown
): Promise<ProjectPhaseDoc> {
  assertAdminProjectManagementAccess(actor);
  const input = projectPhaseCreateSchema.parse(rawInput);
  await connectToMongoDB();

  const project = await ProjectModel.findOne({ id: projectId, deletedAt: null }).lean();
  if (!project) throw new PropertyNotFoundError("Parent project not found.");

  const dup = await ProjectPhaseModel.findOne({
    projectId,
    phaseName: new RegExp(`^${input.phaseName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
    deletedAt: null,
  }).lean();
  if (dup) {
    throw new PropertyConflictError(`Phase "${input.phaseName}" already exists in this project.`);
  }

  const now = new Date();
  const id = generateId();
  const doc = await ProjectPhaseModel.create({
    _id: id,
    id,
    projectId,
    phaseName: input.phaseName,
    phaseNumber: input.phaseNumber,
    phaseStatus: input.phaseStatus,
    isReraRegisteredSeparately: input.isReraRegisteredSeparately,
    reraRegistrationNo: input.reraRegistrationNo ?? null,
    reraState: input.reraState ?? null,
    reraAuthority: input.reraAuthority ?? null,
    reraVerificationStatus: input.reraVerificationStatus,
    reraPortalUrl: input.reraPortalUrl ?? null,
    reraLastCheckedAt: input.reraLastCheckedAt ? new Date(input.reraLastCheckedAt) : null,
    startDate: input.startDate ? new Date(input.startDate) : null,
    possessionDate: input.possessionDate ? new Date(input.possessionDate) : null,
    notes: input.notes ?? null,
    displayOrder: input.displayOrder,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  await writeProjectAuditLog({
    actorId: actor.userId!,
    action: "admin.project_phase.create",
    entityType: "ProjectPhase",
    entityId: id,
    nextState: { projectId, phaseName: input.phaseName, phaseNumber: input.phaseNumber },
  });

  revalidateProjectSurfaces({ projectId, projectSlug: String(project.slug) });
  return doc.toObject();
}

export async function updateProjectPhase(
  actor: AuthorizationActor,
  projectId: string,
  phaseId: string,
  rawInput: unknown
) {
  assertAdminProjectManagementAccess(actor);
  const input = projectPhaseUpdateSchema.parse(rawInput);
  await connectToMongoDB();

  const existing = await ProjectPhaseModel.findOne({
    id: phaseId,
    projectId,
    deletedAt: null,
  }).lean();
  if (!existing) throw new PropertyNotFoundError("Project phase was not found.");

  const updateFields: Record<string, unknown> = { updatedAt: new Date() };
  for (const [k, v] of Object.entries(input)) {
    if (v === undefined) continue;
    if ((k === "startDate" || k === "possessionDate" || k === "reraLastCheckedAt") && v) {
      updateFields[k] = new Date(String(v));
    } else {
      updateFields[k] = v;
    }
  }

  await ProjectPhaseModel.updateOne({ id: phaseId }, { $set: updateFields });
  await writeProjectAuditLog({
    actorId: actor.userId!,
    action: "admin.project_phase.update",
    entityType: "ProjectPhase",
    entityId: phaseId,
    previousState: { phaseName: existing.phaseName, phaseStatus: existing.phaseStatus },
    nextState: updateFields,
  });
  revalidateProjectSurfaces({ projectId });
  return { id: phaseId, updated: true };
}

export async function createProjectTower(
  actor: AuthorizationActor,
  projectId: string,
  rawInput: unknown
) {
  assertAdminProjectManagementAccess(actor);
  const input = projectTowerCreateSchema.parse(rawInput);
  await connectToMongoDB();

  const project = await ProjectModel.findOne({ id: projectId, deletedAt: null }).lean();
  if (!project) throw new PropertyNotFoundError("Parent project not found.");

  if (!projectTypeSupportsTowers(project.projectType ? String(project.projectType) : null)) {
    throw new PropertyValidationError(
      `Project type "${project.projectType}" does not use vertical tower/floor hierarchy.`
    );
  }

  if (input.phaseId) {
    const phase = await ProjectPhaseModel.findOne({
      id: input.phaseId,
      projectId,
      deletedAt: null,
    }).lean();
    if (!phase) throw new PropertyValidationError("Selected phase does not belong to this project.");
  }

  const dup = await TowerModel.findOne({
    projectId,
    name: new RegExp(`^${input.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
    deletedAt: null,
  }).lean();
  if (dup) {
    throw new PropertyConflictError(`Tower "${input.name}" already exists in this project.`);
  }

  const now = new Date();
  const id = generateId();
  await TowerModel.create({
    _id: id,
    id,
    projectId,
    phaseId: input.phaseId ?? null,
    name: input.name,
    totalFloors: input.totalFloors,
    totalUnits: input.totalUnits ?? null,
    towerType: input.towerType,
    possessionStatus: input.possessionStatus,
    possessionDate: input.possessionDate ? new Date(input.possessionDate) : null,
    publicationEligible: input.publicationEligible,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  } as never);

  await writeProjectAuditLog({
    actorId: actor.userId!,
    action: "admin.project_tower.create",
    entityType: "Tower",
    entityId: id,
    nextState: { projectId, name: input.name, totalFloors: input.totalFloors },
  });

  revalidateProjectSurfaces({ projectId, projectSlug: String(project.slug) });
  return { id, projectId, name: input.name, totalFloors: input.totalFloors };
}

export async function updateProjectTower(
  actor: AuthorizationActor,
  projectId: string,
  towerId: string,
  rawInput: unknown
) {
  assertAdminProjectManagementAccess(actor);
  const input = projectTowerUpdateSchema.parse(rawInput);
  await connectToMongoDB();

  const existing = await TowerModel.findOne({ id: towerId, projectId, deletedAt: null }).lean();
  if (!existing) throw new PropertyNotFoundError("Tower was not found in this project.");

  // Phase 37: Updating a tower NEVER silently deletes its unit configurations!
  const updateFields: Record<string, unknown> = { updatedAt: new Date() };
  for (const [k, v] of Object.entries(input)) {
    if (v === undefined) continue;
    updateFields[k] = k === "possessionDate" && v ? new Date(String(v)) : v;
  }

  await TowerModel.updateOne({ id: towerId }, { $set: updateFields });
  await writeProjectAuditLog({
    actorId: actor.userId!,
    action: "admin.project_tower.update",
    entityType: "Tower",
    entityId: towerId,
    previousState: { name: existing.name, totalFloors: existing.totalFloors },
    nextState: updateFields,
  });

  revalidateProjectSurfaces({ projectId });
  return { id: towerId, updated: true };
}

export async function createUnitConfiguration(
  actor: AuthorizationActor,
  projectId: string,
  rawInput: unknown
): Promise<UnitConfigurationDoc> {
  assertAdminProjectManagementAccess(actor);
  const input = unitConfigurationCreateSchema.parse(rawInput);
  await connectToMongoDB();

  const project = await ProjectModel.findOne({ id: projectId, deletedAt: null }).lean();
  if (!project) throw new PropertyNotFoundError("Parent project not found.");

  if (input.phaseId) {
    const phase = await ProjectPhaseModel.findOne({
      id: input.phaseId,
      projectId,
      deletedAt: null,
    }).lean();
    if (!phase) throw new PropertyValidationError("Selected phase does not belong to this project.");
  }
  if (input.towerId) {
    const tower = await TowerModel.findOne({
      id: input.towerId,
      projectId,
      deletedAt: null,
    }).lean();
    if (!tower) throw new PropertyValidationError("Selected tower does not belong to this project.");
  }

  const now = new Date();
  const id = generateId();
  const doc = await UnitConfigurationModel.create({
    _id: id,
    id,
    projectId,
    phaseId: input.phaseId ?? null,
    towerId: input.towerId ?? null,
    configurationLabel: input.configurationLabel,
    propertyCategory: input.propertyCategory,
    propertyType: input.propertyType,
    bhkConfig: input.bhkConfig ?? null,
    bathrooms: input.bathrooms ?? null,
    carpetAreaSqft: input.carpetAreaSqft ?? null,
    builtUpAreaSqft: input.builtUpAreaSqft ?? null,
    superBuiltUpAreaSqft: input.superBuiltUpAreaSqft ?? null,
    plotAreaSqft: input.plotAreaSqft ?? null,
    areaUnit: input.areaUnit,
    pricingMode: input.pricingMode,
    priceMin: input.priceMin ?? null,
    priceMax: input.priceMax ?? null,
    priceBasis: input.priceBasis ?? null,
    pricingSource: input.pricingSource ?? null,
    priceUpdatedAt: input.priceMin != null ? now : null,
    floorPlanAssetId: input.floorPlanAssetId ?? null,
    floorPlanUrl: input.floorPlanUrl ?? null,
    floorPlanLabel: input.floorPlanLabel ?? null,
    availableUnitsCount: input.availableUnitsCount ?? null,
    isPublished: input.isPublished,
    displayOrder: input.displayOrder,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  await writeProjectAuditLog({
    actorId: actor.userId!,
    action: "admin.project_configuration.create",
    entityType: "UnitConfiguration",
    entityId: id,
    nextState: {
      projectId,
      configurationLabel: input.configurationLabel,
      propertyType: input.propertyType,
      pricingMode: input.pricingMode,
    },
  });

  revalidateProjectSurfaces({ projectId, projectSlug: String(project.slug) });
  return doc.toObject();
}

export async function updateUnitConfiguration(
  actor: AuthorizationActor,
  projectId: string,
  configurationId: string,
  rawInput: unknown
) {
  assertAdminProjectManagementAccess(actor);
  const input = unitConfigurationUpdateSchema.parse(rawInput);
  await connectToMongoDB();

  const existing = await UnitConfigurationModel.findOne({
    id: configurationId,
    projectId,
    deletedAt: null,
  }).lean();
  if (!existing) throw new PropertyNotFoundError("Unit configuration not found.");

  const now = new Date();
  const updateFields: Record<string, unknown> = { updatedAt: now };
  for (const [k, v] of Object.entries(input)) {
    if (v !== undefined) updateFields[k] = v;
  }
  if (input.priceMin !== undefined || input.priceMax !== undefined) {
    updateFields.priceUpdatedAt = now;
  }

  await UnitConfigurationModel.updateOne({ id: configurationId }, { $set: updateFields });
  await writeProjectAuditLog({
    actorId: actor.userId!,
    action: "admin.project_configuration.update",
    entityType: "UnitConfiguration",
    entityId: configurationId,
    previousState: { configurationLabel: existing.configurationLabel, priceMin: existing.priceMin },
    nextState: updateFields,
  });

  revalidateProjectSurfaces({ projectId });
  return { id: configurationId, updated: true };
}

export async function createProjectIndividualUnit(
  actor: AuthorizationActor,
  projectId: string,
  rawInput: unknown
) {
  assertAdminProjectManagementAccess(actor);
  const input = projectUnitCreateSchema.parse(rawInput);
  await connectToMongoDB();

  const project = await ProjectModel.findOne({ id: projectId, deletedAt: null }).lean();
  if (!project) throw new PropertyNotFoundError("Parent project not found.");

  if (input.towerId) {
    const tower = await TowerModel.findOne({ id: input.towerId, projectId, deletedAt: null }).lean();
    if (!tower) throw new PropertyValidationError("Selected tower does not belong to this project.");
  }

  const dup = await UnitModel.findOne({
    projectId,
    towerId: input.towerId ?? null,
    unitNumber: input.unitNumber,
  }).lean();
  if (dup) {
    throw new PropertyConflictError(`Unit "${input.unitNumber}" already exists in this tower/project.`);
  }

  const now = new Date();
  const id = generateId();
  await UnitModel.create({
    _id: id,
    id,
    projectId,
    towerId: input.towerId ?? null,
    unitNumber: input.unitNumber,
    bhkConfig: input.bhkConfig ?? null,
    carpetAreaSqft: input.carpetAreaSqft,
    builtUpAreaSqft: input.builtUpAreaSqft ?? null,
    superBuiltUpSqft: input.superBuiltUpAreaSqft ?? null,
    basePrice: input.basePrice,
    floorNumber: input.floorNumber ?? null,
    facing: input.facing ?? null,
    availabilityStatus: input.availabilityStatus,
    floorPlanUrl: input.floorPlanUrl ?? null,
    createdAt: now,
    updatedAt: now,
  } as never);

  await writeProjectAuditLog({
    actorId: actor.userId!,
    action: "admin.project_unit.create",
    entityType: "Unit",
    entityId: id,
    nextState: { projectId, towerId: input.towerId ?? null, availabilityStatus: input.availabilityStatus },
  });

  revalidateProjectSurfaces({ projectId, projectSlug: String(project.slug) });
  return { id, projectId, unitNumber: input.unitNumber };
}

export async function attachProjectMediaItem(
  actor: AuthorizationActor,
  projectId: string,
  rawInput: unknown
): Promise<ProjectMediaItemDoc> {
  assertAdminProjectManagementAccess(actor);
  const input = projectMediaCreateSchema.parse(rawInput);
  await connectToMongoDB();

  const project = await ProjectModel.findOne({ id: projectId, deletedAt: null }).lean();
  if (!project) throw new PropertyNotFoundError("Parent project not found.");

  if (input.assetId) {
    const asset = await prisma.cmsAsset.findUnique({
      where: { id: input.assetId },
      select: { id: true, deletedAt: true },
    });
    if (!asset || asset.deletedAt) {
      throw new PropertyValidationError("Referenced Media Library asset does not exist or was deleted.");
    }
  }
  if (input.configurationId) {
    const cfg = await UnitConfigurationModel.findOne({
      id: input.configurationId,
      projectId,
      deletedAt: null,
    }).lean();
    if (!cfg) {
      throw new PropertyValidationError("Selected unit configuration does not belong to this project.");
    }
  }

  const now = new Date();
  const id = generateId();
  const doc = await ProjectMediaItemModel.create({
    _id: id,
    id,
    projectId,
    phaseId: input.phaseId ?? null,
    towerId: input.towerId ?? null,
    configurationId: input.configurationId ?? null,
    assetId: input.assetId ?? null,
    url: input.url,
    title: input.title,
    caption: input.caption ?? null,
    altText: input.altText ?? input.title,
    mediaKind: input.mediaKind,
    galleryCategory: input.galleryCategory ?? null,
    mediaAuthenticity: input.mediaAuthenticity,
    language: input.language ?? "English",
    documentVersion: input.documentVersion ?? null,
    visibility: input.visibility,
    sourceAttribution: input.sourceAttribution ?? null,
    isPrimary: input.isPrimary,
    displayOrder: input.displayOrder,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  // Sync primary cover / public brochure convenience pointers on Project record
  if (input.visibility === "PUBLIC_APPROVED") {
    if (input.mediaKind === "GALLERY" && (input.isPrimary || input.galleryCategory === "COVER")) {
      await ProjectModel.updateOne(
        { id: projectId },
        { $set: { coverImageUrl: input.url, updatedAt: now } }
      );
    } else if (input.mediaKind === "BROCHURE") {
      await ProjectModel.updateOne(
        { id: projectId },
        { $set: { brochureUrl: input.url, updatedAt: now } }
      );
    } else if (input.mediaKind === "FLOOR_PLAN" && input.configurationId) {
      await UnitConfigurationModel.updateOne(
        { id: input.configurationId },
        {
          $set: {
            floorPlanUrl: input.url,
            floorPlanAssetId: input.assetId ?? null,
            floorPlanLabel: input.title,
            updatedAt: now,
          },
        }
      );
    }
  }

  await writeProjectAuditLog({
    actorId: actor.userId!,
    action: "admin.project_media.attach",
    entityType: "ProjectMediaItem",
    entityId: id,
    nextState: {
      projectId,
      mediaKind: input.mediaKind,
      visibility: input.visibility,
      assetId: input.assetId ?? null,
    },
  });

  revalidateProjectSurfaces({ projectId, projectSlug: String(project.slug) });
  return doc.toObject();
}

export async function unlinkProjectMediaItem(
  actor: AuthorizationActor,
  projectId: string,
  mediaItemId: string
) {
  assertAdminProjectManagementAccess(actor);
  await connectToMongoDB();

  const existing = await ProjectMediaItemModel.findOne({
    id: mediaItemId,
    projectId,
    deletedAt: null,
  }).lean();
  if (!existing) throw new PropertyNotFoundError("Project media association not found.");

  // Phase 17: Soft-unlink project association ONLY — NEVER deletes underlying shared CmsAsset!
  const now = new Date();
  await ProjectMediaItemModel.updateOne({ id: mediaItemId }, { $set: { deletedAt: now, updatedAt: now } });

  await writeProjectAuditLog({
    actorId: actor.userId!,
    action: "admin.project_media.unlink",
    entityType: "ProjectMediaItem",
    entityId: mediaItemId,
    previousState: { mediaKind: existing.mediaKind, assetId: existing.assetId },
    nextState: { unlinkedAt: now.toISOString(), sharedAssetPreserved: true },
  });

  revalidateProjectSurfaces({ projectId });
  return { id: mediaItemId, unlinked: true, sharedAssetPreserved: true };
}

export async function createConstructionUpdate(
  actor: AuthorizationActor,
  projectId: string,
  rawInput: unknown
): Promise<ProjectConstructionUpdateDoc> {
  assertAdminProjectManagementAccess(actor);
  const input = constructionUpdateCreateSchema.parse(rawInput);
  await connectToMongoDB();

  const project = await ProjectModel.findOne({ id: projectId, deletedAt: null }).lean();
  if (!project) throw new PropertyNotFoundError("Parent project not found.");

  const now = new Date();
  const id = generateId();
  const doc = await ProjectConstructionUpdateModel.create({
    _id: id,
    id,
    projectId,
    phaseId: input.phaseId ?? null,
    towerId: input.towerId ?? null,
    observationDate: new Date(input.observationDate),
    title: input.title,
    statusDescription: input.statusDescription,
    milestoneStage: input.milestoneStage,
    informationKind: input.informationKind,
    mediaUrls: input.mediaUrls,
    mediaAssetIds: input.mediaAssetIds,
    source: input.source,
    submittedByUserId: actor.userId!,
    publicationStatus: input.publicationStatus,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  await writeProjectAuditLog({
    actorId: actor.userId!,
    action: "admin.project_construction_update.create",
    entityType: "ProjectConstructionUpdate",
    entityId: id,
    nextState: {
      projectId,
      title: input.title,
      informationKind: input.informationKind,
      publicationStatus: input.publicationStatus,
    },
  });

  revalidateProjectSurfaces({ projectId, projectSlug: String(project.slug) });
  return doc.toObject();
}

export async function upsertProjectReraRecords(
  actor: AuthorizationActor,
  projectId: string,
  rawRecords: unknown
) {
  assertAdminProjectManagementAccess(actor);
  const records = projectReraRecordSchema.array().max(20).parse(rawRecords);
  await connectToMongoDB();

  const project = await ProjectModel.findOne({ id: projectId, deletedAt: null }).lean();
  if (!project) throw new PropertyNotFoundError("Parent project not found.");

  const now = new Date();
  const normalized = records.map((r) => ({ ...r, id: r.id || generateId() }));
  const primaryReraNo = normalized[0]?.registrationNumber ?? null;

  await ProjectModel.updateOne(
    { id: projectId },
    {
      $set: {
        reraRecords: normalized,
        reraRegistrationNo: primaryReraNo,
        updatedAt: now,
        updatedById: actor.userId!,
      },
    }
  );

  await writeProjectAuditLog({
    actorId: actor.userId!,
    action: "admin.project_rera.update",
    entityType: "Project",
    entityId: projectId,
    previousState: { reraRegistrationNo: project.reraRegistrationNo ?? null },
    nextState: {
      reraRegistrationNo: primaryReraNo,
      recordCount: normalized.length,
      statuses: normalized.map((r) => r.verificationStatus),
    },
  });

  revalidateProjectSurfaces({ projectId, projectSlug: String(project.slug) });
  return { projectId, reraRegistrationNo: primaryReraNo, reraRecords: normalized };
}

// ============================================================================
// D. PRIVATE DRAFT PREVIEW LOADER (Phase 28)
// ============================================================================

export async function getAdminProjectPreviewDetail(
  actor: AuthorizationActor,
  projectId: string
): Promise<{
  status: ProjectStatusValue;
  publicationEligibility: { eligible: boolean; errors: string[]; warnings: string[] };
  detail: PublicProjectDetailDto;
}> {
  assertAdminProjectManagementAccess(actor);
  const full = await getAdminProjectDetail(actor, projectId);
  const [globalSeo, crmSettings, linkedProps] = await Promise.all([
    getPublishedSeoGlobalConfig(),
    getCrmPlatformSettings(),
    prisma.property.findMany({
      where: buildPublicActivePropertyWhere({ projectId }),
      include: { location: true },
      take: 10,
    }),
  ]);

  const canonicalBaseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain
  ).replace(/\/+$/, "");

  const bhkSet = new Set<number>();
  for (const cfg of full.configurations) {
    if (cfg.bhkConfig && cfg.bhkConfig > 0) bhkSet.add(cfg.bhkConfig);
  }
  for (const u of full.units) {
    if (typeof u.bhkConfig === "number" && u.bhkConfig > 0) bhkSet.add(u.bhkConfig);
  }

  const gallery = full.mediaItems
    .filter((m) => m.mediaKind === "GALLERY" || m.mediaKind === "CONSTRUCTION_PHOTO")
    .map((m) => ({
      id: m.id,
      url: m.url,
      altText: m.altText ?? m.title,
      caption: m.caption ?? m.title,
      category: (m.galleryCategory === "RENDERING" ? "ELEVATION" : "SITE_PHOTO") as
        | "ELEVATION"
        | "SITE_PHOTO",
      mediaOriginLabel: (m.mediaAuthenticity === "ARCHITECTURAL_RENDERING"
        ? "Architectural Rendering / Elevation"
        : "Published Property Photo") as
        | "Architectural Rendering / Elevation"
        | "Published Property Photo",
      isPrimary: m.isPrimary,
    }));

  if (gallery.length === 0 && full.project.coverImageUrl) {
    gallery.push({
      id: `cover-${full.project.id}`,
      url: full.project.coverImageUrl,
      altText: `${full.project.name} cover`,
      caption: full.project.name,
      category: "ELEVATION",
      mediaOriginLabel: "Architectural Rendering / Elevation",
      isPrimary: true,
    });
  }

  const floorPlans = [
    ...full.configurations
      .filter((c) => Boolean(c.floorPlanUrl))
      .map((c) => ({
        id: `cfg-fp-${c.id}`,
        label: c.floorPlanLabel || c.configurationLabel,
        bhkLabel: c.bhkConfig ? `${c.bhkConfig} BHK` : c.propertyType,
        areaLabel: c.carpetAreaSqft
          ? `${c.carpetAreaSqft.toLocaleString("en-IN")} sq.ft. Carpet`
          : c.plotAreaSqft
            ? `${c.plotAreaSqft.toLocaleString("en-IN")} sq.ft. Plot`
            : null,
        priceLabel:
          c.priceMin && c.priceMin > 0
            ? `₹${c.priceMin.toLocaleString("en-IN")}`
            : "Price on Request",
        imageUrl: c.floorPlanUrl!,
        sourceNote: "Draft configuration floor plan preview",
        unitHref: null,
      })),
    ...full.mediaItems
      .filter((m) => m.mediaKind === "FLOOR_PLAN")
      .map((m) => ({
        id: `media-fp-${m.id}`,
        label: m.title,
        bhkLabel: "Floor Plan",
        areaLabel: null,
        priceLabel: null,
        imageUrl: m.url,
        sourceNote: m.sourceAttribution || "Uploaded project floor plan",
        unitHref: null,
      })),
  ];

  const documents = full.mediaItems
    .filter((m) => m.mediaKind === "BROCHURE" || m.mediaKind === "RERA_DOCUMENT" || m.mediaKind === "MASTER_PLAN")
    .map((m) => ({
      id: m.id,
      title: m.title,
      typeLabel: m.mediaKind.replaceAll("_", " "),
      url: m.url,
    }));

  if (full.project.brochureUrl && !documents.some((d) => d.url === full.project.brochureUrl)) {
    documents.unshift({
      id: `brochure-${full.project.id}`,
      title: `${full.project.name} — Brochure`,
      typeLabel: "Project Brochure",
      url: full.project.brochureUrl,
    });
  }

  const detail: PublicProjectDetailDto = {
    project: {
      id: full.project.id,
      slug: full.project.slug,
      name: full.project.name,
      builderName: full.developer?.name ?? "Unassigned Developer",
      builderSlug: full.developer?.slug ?? null,
      reraRegistrationNo: full.project.reraRegistrationNo,
      possessionStatus: full.project.possessionStatus as PossessionStatusValue,
      possessionDate: full.project.possessionDate,
      priceRangeMin: full.project.priceRangeMin,
      priceRangeMax: full.project.priceRangeMax,
      totalTowers: full.project.totalTowers,
      totalUnits: full.project.totalUnits,
      coverImageUrl: full.project.coverImageUrl,
      isVerified: full.project.isVerified,
      isFeatured: full.project.isFeatured,
      description: full.project.description,
      totalAreaAcres: full.project.totalAreaAcres,
      launchDate: full.project.launchDate,
      updatedAt: full.project.updatedAt,
      brochureUrl: full.project.brochureUrl,
      status: full.project.status,
      bhkConfigs: Array.from(bhkSet).sort((a, b) => a - b),
      location: {
        id: full.location?.id ?? "",
        slug: full.project.slug,
        city: full.location?.city ?? "",
        state: full.location?.state ?? "",
        locality: full.location?.locality ?? "",
        subLocality: full.location?.subLocality ?? null,
        pincode: full.location?.pincode ?? null,
        latitude: full.location?.latitude ?? null,
        longitude: full.location?.longitude ?? null,
      },
    },
    developer: {
      id: full.developer?.id ?? full.project.organizationId,
      slug: full.developer?.slug ?? "",
      name: full.developer?.name ?? "Unassigned Developer",
      legalName: full.developer?.legalName ?? null,
      headquartersCity: null,
      reraRegistrationNo: null,
      logoUrl: null,
      description: null,
      websiteUrl: null,
      establishedYear: null,
      publishedProjectCount: 0,
      cities: full.location?.city ? [full.location.city] : [],
      projectsHref: "/projects",
      profileHref: full.developer?.slug ? `/developers/${full.developer.slug}` : undefined,
      otherProjects: [],
    },
    towers: full.towers.map((t) => ({
      id: String(t.id),
      name: String(t.name),
      totalFloors: Number(t.totalFloors ?? 1),
      totalUnits: t.totalUnits != null ? Number(t.totalUnits) : null,
      possessionStatus: String(t.possessionStatus) as PossessionStatusValue,
      possessionDate: t.possessionDate
        ? new Date(t.possessionDate as string | Date).toISOString()
        : null,
      availableUnitCount: 0,
    })),
    units: full.configurations.map((c) => ({
      id: c.id,
      unitNumber: c.configurationLabel,
      towerName:
        c.towerId
          ? String(full.towers.find((t) => String(t.id) === c.towerId)?.name ?? "") || null
          : null,
      bhkConfig: c.bhkConfig,
      carpetAreaSqft: c.carpetAreaSqft ?? c.plotAreaSqft ?? 0,
      builtUpAreaSqft: c.builtUpAreaSqft,
      superBuiltUpAreaSqft: c.superBuiltUpAreaSqft,
      basePrice: c.priceMin ?? 0,
      floorNumber: null,
      facing: null,
      availabilityStatus: "AVAILABLE" as const,
      floorPlanUrl: c.floorPlanUrl,
    })),
    gallery,
    floorPlans,
    videos: [],
    documents,
    amenities: full.project.amenityCodes.map((code) => ({
      code,
      name: code.replaceAll("_", " "),
      category: "PROJECT",
    })),
    linkedProperties: linkedProps.map((p) => ({
      id: p.id,
      slug: p.slug,
      referenceCode: p.referenceCode ?? p.id.slice(0, 8).toUpperCase(),
      title: p.title,
      transactionType: p.transactionType as never,
      category: p.category as never,
      propertyType: p.propertyType as never,
      status: p.status as never,
      price: Number(p.price),
      pricePerSqft: p.pricePerSqft ? Number(p.pricePerSqft) : null,
      isPriceNegotiable: Boolean(p.isPriceNegotiable),
      bedrooms: p.bedrooms,
      bathrooms: p.bathrooms,
      carpetAreaSqft: p.carpetAreaSqft ? Number(p.carpetAreaSqft) : null,
      builtUpAreaSqft: p.builtUpAreaSqft ? Number(p.builtUpAreaSqft) : null,
      superBuiltUpAreaSqft: p.superBuiltUpAreaSqft ? Number(p.superBuiltUpAreaSqft) : null,
      plotAreaSqft: p.plotAreaSqft ? Number(p.plotAreaSqft) : null,
      furnishingStatus: p.furnishingStatus as never,
      possessionStatus: p.possessionStatus as never,
      isVerified: Boolean(p.isVerified),
      isFeatured: Boolean(p.isFeatured),
      isExclusive: Boolean(p.isExclusive),
      reraRegistrationNo: p.reraRegistrationNo ?? null,
      listerName: full.developer?.name ?? "Verified Advertiser",
      listerType: "BUILDER" as const,
      media: [],
      location: {
        id: p.location?.id ?? "",
        slug: p.location?.slug ?? "",
        city: p.location?.city ?? "",
        state: p.location?.state ?? "",
        locality: p.location?.locality ?? "",
        subLocality: p.location?.subLocality ?? null,
        pincode: p.location?.pincode ?? null,
      },
    })),
    similarProjects: [],
    faqs: [],
    guides: [],
    crmSettings: {
      allowGuestEnquiries: crmSettings.allowGuestEnquiries,
      allowGuestSiteVisits: crmSettings.allowGuestSiteVisits,
      consentTextVersion: crmSettings.consentTextVersion,
      consentTextBody: crmSettings.consentTextBody,
    },
    siteName: globalSeo.siteName,
    canonicalBaseUrl,
  };

  return {
    status: full.project.status,
    publicationEligibility: full.publicationEligibility,
    detail,
  };
}

// ============================================================================
// E. READ-ONLY PROJECT & DEVELOPER DATA QUALITY DIAGNOSTICS (Phase 45)
// ============================================================================

export async function runProjectsDataQualityAudit() {
  await connectToMongoDB();

  const [projects, developers, towers, units, phases, configs, mediaItems, locations] =
    await Promise.all([
      ProjectModel.find({ deletedAt: null }).lean(),
      OrganizationModel.find({ type: "BUILDER_DEVELOPER", deletedAt: null }).lean(),
      TowerModel.find({ deletedAt: null }).lean(),
      UnitModel.find({}).lean(),
      ProjectPhaseModel.find({ deletedAt: null }).lean(),
      UnitConfigurationModel.find({ deletedAt: null }).lean(),
      ProjectMediaItemModel.find({ deletedAt: null }).lean(),
      prisma.location.findMany({}),
    ]);

  const projectIds = new Set(projects.map((p) => String(p.id)));
  const devMap = new Map(developers.map((d) => [String(d.id), d]));
  const locMap = new Map(locations.map((l) => [l.id, l]));

  const diagnostics: Array<{ severity: "ERROR" | "WARN"; category: string; entityId: string; message: string }> = [];

  // Duplicate project slugs
  const seenSlugs = new Set<string>();
  for (const p of projects) {
    const pid = String(p.id);
    const slug = String(p.slug).toLowerCase();
    if (seenSlugs.has(slug)) {
      diagnostics.push({ severity: "ERROR", category: "DUPLICATE_PROJECT_SLUG", entityId: pid, message: `Duplicate project slug "${p.slug}".` });
    }
    seenSlugs.add(slug);

    const dev = devMap.get(String(p.organizationId));
    if (!dev) {
      diagnostics.push({ severity: "ERROR", category: "MISSING_DEVELOPER", entityId: pid, message: `Project "${p.name}" references missing developer "${p.organizationId}".` });
    }
    if (!locMap.has(String(p.locationId))) {
      diagnostics.push({ severity: "ERROR", category: "INVALID_LOCATION", entityId: pid, message: `Project "${p.name}" references missing location "${p.locationId}".` });
    }
    if (p.priceRangeMin != null && Number(p.priceRangeMin) <= 0) {
      diagnostics.push({ severity: "ERROR", category: "INVALID_PRICE", entityId: pid, message: `Project "${p.name}" has non-positive priceRangeMin.` });
    }
    if (!p.coverImageUrl && !mediaItems.some((m) => m.projectId === pid)) {
      diagnostics.push({ severity: "WARN", category: "MISSING_MEDIA", entityId: pid, message: `Project "${p.name}" has no cover image or gallery items.` });
    }
    if (
      (p.status === "ACTIVE" || p.status === "UPCOMING") &&
      dev &&
      dev.status !== "VERIFIED"
    ) {
      diagnostics.push({ severity: "ERROR", category: "UNVERIFIED_DEV_PUBLISHED_PROJECT", entityId: pid, message: `Published project "${p.name}" belongs to non-verified developer "${dev.name}".` });
    }
  }

  for (const t of towers) {
    if (!projectIds.has(String(t.projectId))) {
      diagnostics.push({ severity: "ERROR", category: "ORPHAN_TOWER", entityId: String(t.id), message: `Tower "${t.name}" references non-existent project "${t.projectId}".` });
    }
  }
  for (const u of units) {
    if (!projectIds.has(String(u.projectId))) {
      diagnostics.push({ severity: "ERROR", category: "ORPHAN_UNIT", entityId: String(u.id), message: `Unit "${u.unitNumber}" references non-existent project "${u.projectId}".` });
    }
  }

  // Check duplicate developer profiles by normalized name
  const devNames = new Map<string, string>();
  for (const d of developers) {
    const key = String(d.name).trim().toLowerCase();
    if (devNames.has(key)) {
      diagnostics.push({ severity: "WARN", category: "DUPLICATE_DEVELOPER_NAME", entityId: String(d.id), message: `Developer "${d.name}" shares name with "${devNames.get(key)}".` });
    }
    devNames.set(key, String(d.id));
  }

  return {
    generatedAt: new Date().toISOString(),
    counts: {
      projects: projects.length,
      developers: developers.length,
      phases: phases.length,
      towers: towers.length,
      configurations: configs.length,
      units: units.length,
      mediaItems: mediaItems.length,
    },
    errorCount: diagnostics.filter((d) => d.severity === "ERROR").length,
    warningCount: diagnostics.filter((d) => d.severity === "WARN").length,
    diagnostics,
  };
}
