import { randomBytes } from "node:crypto";
import type { Prisma, OrganizationRole } from "@/lib/db/types";
import { hashOpaqueToken } from "@/lib/auth/crypto";
import {
  AuthorizationError,
  type AuthorizationActor,
} from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { connectToMongoDB } from "@/lib/db/mongodb";
import { buildGeoJsonPoint } from "@/models/registry";
import { ProjectModel, TowerModel, UnitModel } from "@/models/Property";
import {
  ProjectConstructionUpdateModel,
  ProjectMediaItemModel,
  ProjectPhaseModel,
  UnitConfigurationModel,
} from "@/models/ProjectEngine";
import {
  constructionUpdateCreateSchema,
  projectMediaCreateSchema,
  projectPhaseCreateSchema,
  projectPhaseUpdateSchema,
  projectReraRecordSchema,
  projectTowerCreateSchema,
  projectTowerUpdateSchema,
  projectTypeSupportsTowers,
  projectUnitCreateSchema,
  slugifyProjectSegment,
  unitConfigurationCreateSchema,
  unitConfigurationUpdateSchema,
  validateProjectForPublication,
  type ProjectReraRecordInput,
  type ProjectStatusValue,
} from "@/lib/projects/domain-validation";
import {
  deliverAgencyInvitationEmail,
  getAuthBaseUrl,
  getEmailConfigurationStatus,
} from "@/modules/auth/email";
import { assertFeatureEnabledServer } from "@/modules/features/service";
import { createUserNotification } from "@/modules/notifications/service";
import {
  PropertyConflictError,
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import {
  BUILDER_ROLE_LABELS,
  builderLeadsFilterSchema,
  builderProfileUpdateSchema,
  builderProjectCreateSchema,
  builderProjectReviewSubmissionSchema,
  builderProjectUpdateSchema,
  builderTeamInviteAcceptSchema,
  builderTeamInviteSchema,
  builderTeamMemberUpdateSchema,
  builderUnitUpdateSchema,
  type BuilderTeamRoleValue,
} from "@/validations/builder-dashboard";

function generateId(): string {
  const ts = Date.now().toString(36);
  const rand = randomBytes(8).toString("hex").slice(0, 12);
  return `cm${ts}${rand}`;
}

export function isBuilderManagerRole(role: string | null | undefined): boolean {
  return role === "OWNER" || role === "ADMIN" || role === "MANAGER";
}

export function isBuilderOwnerOrAdminRole(role: string | null | undefined): boolean {
  return role === "OWNER" || role === "ADMIN";
}

async function writeBuilderAuditLog(params: {
  actorId: string;
  organizationId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  previousState?: unknown;
  nextState?: unknown;
}) {
  if (!prisma.auditLog || typeof prisma.auditLog.create !== "function") return;
  await prisma.auditLog.create({
    data: {
      actorId: params.actorId,
      organizationId: params.organizationId,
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
// 1. AUTHENTICATION, FEATURE GATE & DEVELOPER ORGANIZATION TENANCY (Phase 26)
// ============================================================================

export async function requireVerifiedBuilderOrOnboardingUser(
  actor: AuthorizationActor | null
) {
  await assertFeatureEnabledServer("builder_dashboard", actor, {
    allowAdminBypass: true,
    customLabel: "The Builder & Developer Portal",
  });
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError(
      "Please sign in to access Builder & Developer Operations.",
      401,
      "UNAUTHENTICATED"
    );
  }
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection is required.");
  }

  const user = await prisma.user.findFirst({
    where: { id: actor.userId, deletedAt: null },
    select: {
      id: true,
      email: true,
      fullName: true,
      status: true,
      emailVerifiedAt: true,
      roles: true,
      profile: { select: { accountType: true } },
      builderProfile: true,
      memberships: {
        where: {
          status: "ACTIVE",
          organization: { type: "BUILDER_DEVELOPER", deletedAt: null },
        },
        include: { organization: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!user || user.status !== "ACTIVE") {
    throw new AuthorizationError(
      "Your account must be active to access Builder & Developer tools.",
      403,
      "FORBIDDEN"
    );
  }

  const isEligible =
    actor.roles.includes("BUILDER") ||
    actor.roles.includes("BUILDER_STAFF") ||
    actor.roles.includes("SUPER_ADMIN") ||
    user.profile?.accountType === "BUILDER" ||
    Boolean(user.builderProfile) ||
    user.memberships.length > 0;

  if (!isEligible) {
    throw new AuthorizationError(
      "This portal is restricted to authorized Real Estate Builder & Developer accounts.",
      403,
      "FORBIDDEN"
    );
  }

  return user;
}

export async function requireBuilderOrganizationMembership(
  actor: AuthorizationActor | null,
  requestedOrganizationId?: string | null,
  options?: { allowSuspendedRead?: boolean; minRoles?: readonly BuilderTeamRoleValue[] }
) {
  const user = await requireVerifiedBuilderOrOnboardingUser(actor);
  const membership = requestedOrganizationId
    ? user.memberships.find((m) => m.organizationId === requestedOrganizationId)
    : user.memberships[0];

  if (!membership || membership.organization.deletedAt !== null) {
    throw new AuthorizationError(
      "You do not hold an active membership in an authorized Developer organization.",
      403,
      "FORBIDDEN"
    );
  }

  if (!options?.allowSuspendedRead && membership.organization.status === "SUSPENDED") {
    throw new AuthorizationError(
      "This developer organization is currently suspended from mutations by platform administration.",
      403,
      "FORBIDDEN"
    );
  }

  const role = membership.role as BuilderTeamRoleValue;
  if (options?.minRoles && !options.minRoles.includes(role)) {
    throw new AuthorizationError(
      "Your developer organization role does not permit this operation.",
      403,
      "FORBIDDEN"
    );
  }

  return { user, membership, organization: membership.organization, role };
}

export interface BuilderOrgContextDto {
  id: string;
  name: string;
  slug: string;
  legalName: string | null;
  status: string;
  headquartersCity: string | null;
  address: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  websiteUrl: string | null;
  description: string | null;
  reraRegistrationNo: string | null;
  establishedYear: number | null;
  verifiedAt: string | null;
  version: number;
  memberCount: number;
  projectCount: number;
  callerMembership: {
    id: string;
    role: BuilderTeamRoleValue;
    roleLabel: string;
    canManageProfile: boolean;
    canManageTeam: boolean;
    canEditProjects: boolean;
    canEditInventory: boolean;
    isReadOnlyViewer: boolean;
  };
}

export async function getBuilderOrganizationContext(
  actor: AuthorizationActor | null,
  requestedOrganizationId?: string
): Promise<BuilderOrgContextDto | null> {
  if (!isDatabaseConfigured()) return null;
  const user = await requireVerifiedBuilderOrOnboardingUser(actor);
  const membership = requestedOrganizationId
    ? user.memberships.find((m) => m.organizationId === requestedOrganizationId)
    : user.memberships[0];

  if (!membership) return null;

  await connectToMongoDB();
  const [memberCount, projectCount] = await Promise.all([
    prisma.organizationMembership.count({
      where: { organizationId: membership.organizationId, status: "ACTIVE" },
    }),
    ProjectModel.countDocuments({
      organizationId: membership.organizationId,
      deletedAt: null,
    }),
  ]);

  const role = membership.role as BuilderTeamRoleValue;
  const org = membership.organization;

  return {
    id: org.id,
    name: org.name,
    slug: org.slug,
    legalName: org.legalName,
    status: org.status,
    headquartersCity: org.headquartersCity,
    address: org.address,
    contactEmail: org.contactEmail,
    contactPhone: org.contactPhone,
    websiteUrl: org.websiteUrl,
    description: org.description,
    reraRegistrationNo: org.reraRegistrationNo,
    establishedYear: org.establishedYear,
    verifiedAt: org.verifiedAt?.toISOString() ?? null,
    version: org.version,
    memberCount,
    projectCount,
    callerMembership: {
      id: membership.id,
      role,
      roleLabel: BUILDER_ROLE_LABELS[role].label,
      canManageProfile: isBuilderOwnerOrAdminRole(role) && org.status !== "SUSPENDED",
      canManageTeam: isBuilderManagerRole(role) && org.status !== "SUSPENDED",
      canEditProjects: isBuilderManagerRole(role) && org.status !== "SUSPENDED",
      canEditInventory: role !== "STAFF" && org.status !== "SUSPENDED",
      isReadOnlyViewer: role === "STAFF",
    },
  };
}

// ============================================================================
// 2. BUILDER OVERVIEW & PROFILE MANAGEMENT (Phases 27 & 28)
// ============================================================================

export async function getBuilderDashboardOverview(actor: AuthorizationActor | null) {
  const user = await requireVerifiedBuilderOrOnboardingUser(actor);
  const orgContext = await getBuilderOrganizationContext(actor);

  const verification = await prisma.businessVerification.findUnique({
    where: { userId_type: { userId: user.id, type: "BUILDER" } },
    select: { status: true, submittedAt: true, reviewedAt: true, decisionReason: true },
  });

  if (!orgContext) {
    return {
      builder: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        companyName: user.builderProfile?.companyName ?? null,
        reraRegistrationNo: user.builderProfile?.reraRegistrationNo ?? null,
        verificationStatus: verification?.status ?? "NOT_SUBMITTED",
        verificationReason: verification?.decisionReason ?? null,
        isVerifiedDeveloper: false,
      },
      organization: null,
      summary: {
        totalProjects: 0,
        activeProjects: 0,
        draftProjects: 0,
        pendingReviewProjects: 0,
        totalTowers: 0,
        totalConfigurations: 0,
        trackedUnits: 0,
        availableUnits: 0,
        reservedOrBookedUnits: 0,
        soldUnits: 0,
        projectLeadsCount: 0,
        linkedPropertiesCount: 0,
      },
      recentProjects: [],
      recentActivity: [],
    };
  }

  await connectToMongoDB();
  const projects = await ProjectModel.find({
    organizationId: orgContext.id,
    deletedAt: null,
  })
    .sort({ updatedAt: -1 })
    .lean();

  const projectIds = projects.map((p) => String(p.id));
  const locIds = Array.from(new Set(projects.map((p) => String(p.locationId))));

  const [locations, towersCount, configsCount, units, leadsCount, linkedPropsCount, recentAuditLogs] =
    await Promise.all([
      locIds.length > 0
        ? prisma.location.findMany({ where: { id: { in: locIds } } })
        : Promise.resolve([]),
      projectIds.length > 0
        ? TowerModel.countDocuments({ projectId: { $in: projectIds }, deletedAt: null })
        : Promise.resolve(0),
      projectIds.length > 0
        ? UnitConfigurationModel.countDocuments({
            projectId: { $in: projectIds },
            deletedAt: null,
          })
        : Promise.resolve(0),
      projectIds.length > 0
        ? UnitModel.find({ projectId: { $in: projectIds } })
            .select("projectId availabilityStatus")
            .lean()
        : Promise.resolve([]),
      prisma.enquiry.count({
        where: {
          OR: [
            { organizationId: orgContext.id },
            ...(projectIds.length > 0 ? [{ projectId: { in: projectIds } }] : []),
            { property: { organizationId: orgContext.id, deletedAt: null } },
          ],
        },
      }),
      prisma.property.count({
        where: {
          deletedAt: null,
          OR: [
            { organizationId: orgContext.id },
            ...(projectIds.length > 0 ? [{ projectId: { in: projectIds } }] : []),
          ],
        },
      }),
      prisma.auditLog.findMany({
        where: { organizationId: orgContext.id },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { actor: { select: { fullName: true } } },
      }),
    ]);

  const locMap = new Map(locations.map((l) => [l.id, l]));
  let availableUnits = 0;
  let reservedOrBookedUnits = 0;
  let soldUnits = 0;
  for (const u of units) {
    if (u.availabilityStatus === "AVAILABLE") availableUnits += 1;
    else if (u.availabilityStatus === "RESERVED" || u.availabilityStatus === "BOOKED")
      reservedOrBookedUnits += 1;
    else if (u.availabilityStatus === "SOLD") soldUnits += 1;
  }

  return {
    builder: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      companyName: user.builderProfile?.companyName ?? orgContext.name,
      reraRegistrationNo:
        orgContext.reraRegistrationNo ?? user.builderProfile?.reraRegistrationNo ?? null,
      verificationStatus: verification?.status ?? (orgContext.status === "VERIFIED" ? "VERIFIED" : "NOT_SUBMITTED"),
      verificationReason: verification?.decisionReason ?? null,
      isVerifiedDeveloper: orgContext.status === "VERIFIED" && Boolean(orgContext.verifiedAt),
    },
    organization: orgContext,
    summary: {
      totalProjects: projects.length,
      activeProjects: projects.filter((p) => p.status === "ACTIVE" || p.status === "UPCOMING").length,
      draftProjects: projects.filter((p) => p.status === "DRAFT").length,
      pendingReviewProjects: projects.filter(
        (p) => (p as Record<string, unknown>).reviewStatus === "PENDING_REVIEW"
      ).length,
      totalTowers: towersCount,
      totalConfigurations: configsCount,
      trackedUnits: units.length,
      availableUnits,
      reservedOrBookedUnits,
      soldUnits,
      projectLeadsCount: leadsCount,
      linkedPropertiesCount: linkedPropsCount,
    },
    recentProjects: projects.slice(0, 6).map((p) => {
      const loc = locMap.get(String(p.locationId));
      return {
        id: String(p.id),
        slug: String(p.slug),
        name: String(p.name),
        status: String(p.status) as ProjectStatusValue,
        reviewStatus: ((p as Record<string, unknown>).reviewStatus as string | null) ?? null,
        projectType: p.projectType ? String(p.projectType) : "RESIDENTIAL_APARTMENT",
        possessionStatus: String(p.possessionStatus),
        city: loc?.city ?? "",
        locality: loc?.locality ?? "",
        reraRegistrationNo: p.reraRegistrationNo ? String(p.reraRegistrationNo) : null,
        coverImageUrl: p.coverImageUrl ? String(p.coverImageUrl) : null,
        priceRangeMin: p.priceRangeMin != null ? Number(p.priceRangeMin) : null,
        priceRangeMax: p.priceRangeMax != null ? Number(p.priceRangeMax) : null,
        version: typeof p.version === "number" ? p.version : 1,
        updatedAt: new Date(p.updatedAt as string | Date).toISOString(),
      };
    }),
    recentActivity: recentAuditLogs.map((log) => ({
      id: log.id,
      action: log.action,
      entityType: log.entityType,
      actorName: log.actor?.fullName ?? "System",
      createdAt: log.createdAt.toISOString(),
    })),
  };
}

export async function getBuilderProfileAndOrganization(actor: AuthorizationActor | null) {
  const user = await requireVerifiedBuilderOrOnboardingUser(actor);
  const organization = await getBuilderOrganizationContext(actor);
  const verification = await prisma.businessVerification.findUnique({
    where: { userId_type: { userId: user.id, type: "BUILDER" } },
    select: { status: true, submittedAt: true, reviewedAt: true, decisionReason: true },
  });

  return {
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
      roles: user.roles,
    },
    builderProfile: {
      companyName: user.builderProfile?.companyName ?? organization?.name ?? "",
      authorizedRepresentative:
        user.builderProfile?.authorizedRepresentative ?? user.fullName,
      companyEmail:
        user.builderProfile?.companyEmail ?? organization?.contactEmail ?? user.email,
      contactPhone:
        user.builderProfile?.contactPhone ?? organization?.contactPhone ?? "",
      registeredBusinessName:
        user.builderProfile?.registeredBusinessName ?? organization?.legalName ?? null,
      operatingCities: user.builderProfile?.operatingCities ?? [],
      reraRegistrationNo:
        user.builderProfile?.reraRegistrationNo ?? organization?.reraRegistrationNo ?? null,
      verifiedAt: user.builderProfile?.verifiedAt?.toISOString() ?? null,
    },
    organization,
    verification,
  };
}

export async function updateBuilderProfile(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  const { user, organization } = await requireBuilderOrganizationMembership(actor, undefined, {
    minRoles: ["OWNER", "ADMIN"],
  });
  const input = builderProfileUpdateSchema.parse(rawInput);

  if (input.expectedVersion !== undefined && organization.version !== input.expectedVersion) {
    throw new PropertyConflictError(
      "Developer profile was modified in another session. Refresh before saving."
    );
  }

  // Phase 27: Never self-approve developer verification; legal/RERA credential change triggers re-review.
  const complianceChanged =
    organization.status === "VERIFIED" &&
    (organization.legalName !== (input.registeredBusinessName ?? null) ||
      organization.reraRegistrationNo !== (input.reraRegistrationNo ?? null));

  return prisma.$transaction(async (tx) => {
    const updatedOrg = await tx.organization.update({
      where: { id: organization.id },
      data: {
        name: input.companyName,
        legalName: input.registeredBusinessName ?? null,
        contactEmail: input.companyEmail,
        contactPhone: input.contactPhone,
        headquartersCity: input.headquartersCity ?? organization.headquartersCity,
        address: input.address ?? null,
        websiteUrl: input.websiteUrl ?? null,
        description: input.description ?? null,
        establishedYear: input.establishedYear ?? null,
        reraRegistrationNo: input.reraRegistrationNo ?? null,
        version: { increment: 1 },
        ...(complianceChanged
          ? {
              status: "PENDING_VERIFICATION",
              verifiedAt: null,
              verificationReason:
                "Re-verification triggered following legal name or RERA credential edit.",
            }
          : {}),
      },
      select: { id: true, status: true, version: true },
    });

    await tx.builderProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        companyName: input.companyName,
        authorizedRepresentative: input.authorizedRepresentative,
        companyEmail: input.companyEmail,
        contactPhone: input.contactPhone,
        registeredBusinessName: input.registeredBusinessName ?? null,
        operatingCities: input.operatingCities,
        reraRegistrationNo: input.reraRegistrationNo ?? null,
        verifiedAt: null,
      },
      update: {
        companyName: input.companyName,
        authorizedRepresentative: input.authorizedRepresentative,
        companyEmail: input.companyEmail,
        contactPhone: input.contactPhone,
        registeredBusinessName: input.registeredBusinessName ?? null,
        operatingCities: input.operatingCities,
        reraRegistrationNo: input.reraRegistrationNo ?? null,
        ...(complianceChanged ? { verifiedAt: null } : {}),
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        organizationId: organization.id,
        action: "builder.profile.update",
        entityType: "Organization",
        entityId: organization.id,
        previousState: {
          name: organization.name,
          status: organization.status,
          version: organization.version,
        },
        nextState: {
          name: input.companyName,
          status: updatedOrg.status,
          version: updatedOrg.version,
          complianceReReviewTriggered: complianceChanged,
        },
      },
    });

    return { ...updatedOrg, complianceReReviewTriggered: complianceChanged };
  });
}

// ============================================================================
// 3. BUILDER PROJECTS CRUD (STRICTLY ORG-SCOPED, REUSING BE-04 MODELS)
// ============================================================================

async function requireOrgScopedProject(
  actor: AuthorizationActor | null,
  projectId: string,
  options?: { requireEdit?: boolean; allowInventoryRole?: boolean }
) {
  const minRoles: readonly BuilderTeamRoleValue[] | undefined = options?.requireEdit
    ? options.allowInventoryRole
      ? ["OWNER", "ADMIN", "MANAGER", "AGENT"]
      : ["OWNER", "ADMIN", "MANAGER"]
    : undefined;

  const { user, organization, role } = await requireBuilderOrganizationMembership(
    actor,
    undefined,
    {
      allowSuspendedRead: !options?.requireEdit,
      minRoles,
    }
  );

  await connectToMongoDB();
  const project = await ProjectModel.findOne({ id: projectId, deletedAt: null }).lean();
  if (!project) {
    throw new PropertyNotFoundError("Project was not found.");
  }

  // Phase 26 CRITICAL: Multi-tenant organization isolation
  if (String(project.organizationId) !== organization.id) {
    throw new AuthorizationError(
      "You do not have permission to access or modify projects belonging to another developer organization.",
      403,
      "FORBIDDEN"
    );
  }

  return { user, organization, role, project };
}

async function resolveCanonicalBridgeLocation(params: {
  cityId: string;
  localityId: string;
  subLocality?: string | null;
  pincode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}) {
  const [cityRow, localityRow] = await Promise.all([
    prisma.city.findUnique({ where: { id: params.cityId }, include: { state: true } }),
    prisma.locality.findUnique({ where: { id: params.localityId } }),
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

export async function listBuilderProjects(
  actor: AuthorizationActor | null,
  filters?: { q?: string; status?: string; page?: number; pageSize?: number }
) {
  const { organization, role } = await requireBuilderOrganizationMembership(actor, undefined, {
    allowSuspendedRead: true,
  });
  await connectToMongoDB();

  const page = Math.max(1, filters?.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, filters?.pageSize ?? 20));
  const query: Record<string, unknown> = {
    organizationId: organization.id,
    deletedAt: null,
  };
  if (filters?.status && filters.status !== "ALL") query.status = filters.status;
  if (filters?.q?.trim()) {
    const rx = new RegExp(
      filters.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i"
    );
    query.$or = [{ name: rx }, { slug: rx }, { reraRegistrationNo: rx }];
  }

  const [rows, totalCount] = await Promise.all([
    ProjectModel.find(query)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    ProjectModel.countDocuments(query),
  ]);

  const projectIds = rows.map((r) => String(r.id));
  const locIds = Array.from(new Set(rows.map((r) => String(r.locationId))));

  const [locs, towerAgg, configAgg, phaseAgg, unitAgg] = await Promise.all([
    locIds.length > 0
      ? prisma.location.findMany({ where: { id: { in: locIds } } })
      : Promise.resolve([]),
    projectIds.length > 0
      ? TowerModel.aggregate([
          { $match: { projectId: { $in: projectIds }, deletedAt: null } },
          { $group: { _id: "$projectId", count: { $sum: 1 } } },
        ])
      : [],
    projectIds.length > 0
      ? UnitConfigurationModel.aggregate([
          { $match: { projectId: { $in: projectIds }, deletedAt: null } },
          { $group: { _id: "$projectId", count: { $sum: 1 } } },
        ])
      : [],
    projectIds.length > 0
      ? ProjectPhaseModel.aggregate([
          { $match: { projectId: { $in: projectIds }, deletedAt: null } },
          { $group: { _id: "$projectId", count: { $sum: 1 } } },
        ])
      : [],
    projectIds.length > 0
      ? UnitModel.aggregate([
          { $match: { projectId: { $in: projectIds } } },
          {
            $group: {
              _id: "$projectId",
              total: { $sum: 1 },
              available: {
                $sum: { $cond: [{ $eq: ["$availabilityStatus", "AVAILABLE"] }, 1, 0] },
              },
            },
          },
        ])
      : [],
  ]);

  const locMap = new Map(locs.map((l) => [l.id, l]));
  const towerMap = new Map(towerAgg.map((r) => [String(r._id), Number(r.count)]));
  const configMap = new Map(configAgg.map((r) => [String(r._id), Number(r.count)]));
  const phaseMap = new Map(phaseAgg.map((r) => [String(r._id), Number(r.count)]));
  const unitMap = new Map(
    unitAgg.map((r) => [
      String(r._id),
      { total: Number(r.total), available: Number(r.available) },
    ])
  );

  return {
    organizationId: organization.id,
    organizationName: organization.name,
    organizationStatus: organization.status,
    canCreateProject: isBuilderManagerRole(role) && organization.status !== "SUSPENDED",
    items: rows.map((p) => {
      const pid = String(p.id);
      const loc = locMap.get(String(p.locationId));
      const unitInfo = unitMap.get(pid) ?? { total: 0, available: 0 };
      return {
        id: pid,
        slug: String(p.slug),
        name: String(p.name),
        status: String(p.status) as ProjectStatusValue,
        reviewStatus: ((p as Record<string, unknown>).reviewStatus as string | null) ?? null,
        projectType: p.projectType ? String(p.projectType) : "RESIDENTIAL_APARTMENT",
        possessionStatus: String(p.possessionStatus),
        city: loc?.city ?? "",
        locality: loc?.locality ?? "",
        state: loc?.state ?? "",
        reraRegistrationNo: p.reraRegistrationNo ? String(p.reraRegistrationNo) : null,
        priceRangeMin: p.priceRangeMin != null ? Number(p.priceRangeMin) : null,
        priceRangeMax: p.priceRangeMax != null ? Number(p.priceRangeMax) : null,
        coverImageUrl: p.coverImageUrl ? String(p.coverImageUrl) : null,
        phasesCount: phaseMap.get(pid) ?? 0,
        towersCount: towerMap.get(pid) ?? 0,
        configurationsCount: configMap.get(pid) ?? 0,
        trackedUnitsCount: unitInfo.total,
        availableUnitsCount: unitInfo.available,
        version: typeof p.version === "number" ? p.version : 1,
        updatedAt: new Date(p.updatedAt as string | Date).toISOString(),
      };
    }),
    totalCount,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
  };
}

export async function getBuilderProjectDetail(
  actor: AuthorizationActor | null,
  projectId: string
) {
  const { organization, role, project } = await requireOrgScopedProject(actor, projectId);

  const [location, phases, towers, configurations, units, mediaItems, constructionUpdates, linkedPropsCount, leadsCount] =
    await Promise.all([
      prisma.location.findUnique({ where: { id: String(project.locationId) } }),
      ProjectPhaseModel.find({ projectId, deletedAt: null })
        .sort({ displayOrder: 1, phaseNumber: 1 })
        .lean(),
      TowerModel.find({ projectId, deletedAt: null }).sort({ name: 1 }).lean(),
      UnitConfigurationModel.find({ projectId, deletedAt: null })
        .sort({ displayOrder: 1, bhkConfig: 1 })
        .lean(),
      UnitModel.find({ projectId }).sort({ unitNumber: 1 }).limit(300).lean(),
      ProjectMediaItemModel.find({ projectId, deletedAt: null })
        .sort({ displayOrder: 1, createdAt: 1 })
        .lean(),
      ProjectConstructionUpdateModel.find({ projectId, deletedAt: null })
        .sort({ observationDate: -1 })
        .lean(),
      prisma.property.count({ where: { projectId, deletedAt: null } }),
      prisma.enquiry.count({ where: { projectId } }),
    ]);

  const reraRecords = Array.isArray(project.reraRecords)
    ? (project.reraRecords as ProjectReraRecordInput[])
    : [];
  const publicMediaCount = mediaItems.filter(
    (m) => m.visibility === "PUBLIC_APPROVED" && m.mediaKind === "GALLERY"
  ).length;

  const publicationEligibility = validateProjectForPublication({
    name: String(project.name),
    slug: String(project.slug),
    description: String(project.description ?? ""),
    developerStatus: organization.status,
    hasValidLocation: Boolean(location?.city && location?.locality),
    coverImageUrl: project.coverImageUrl ? String(project.coverImageUrl) : null,
    publicMediaCount,
    pricingMode: project.pricingMode ? String(project.pricingMode) : null,
    priceRangeMin: project.priceRangeMin != null ? Number(project.priceRangeMin) : null,
    priceRangeMax: project.priceRangeMax != null ? Number(project.priceRangeMax) : null,
    reraRegistrationNo: project.reraRegistrationNo ? String(project.reraRegistrationNo) : null,
    reraRecords,
  });

  // Phase 31: Compute real inventory summary strictly from tracked records — never fabricate!
  const inventorySummary = {
    trackedUnitsTotal: units.length,
    available: units.filter((u) => u.availabilityStatus === "AVAILABLE").length,
    reserved: units.filter((u) => u.availabilityStatus === "RESERVED").length,
    booked: units.filter((u) => u.availabilityStatus === "BOOKED").length,
    sold: units.filter((u) => u.availabilityStatus === "SOLD").length,
    blocked: units.filter((u) => u.availabilityStatus === "BLOCKED").length,
    declaredTotalUnits: project.totalUnits != null ? Number(project.totalUnits) : null,
    lastUpdatedAt:
      units.length > 0
        ? units
            .map((u) => new Date(u.updatedAt as string | Date).getTime())
            .reduce((max, t) => Math.max(max, t), 0)
        : null,
  };

  return {
    permissions: {
      role,
      canEditProject: isBuilderManagerRole(role) && organization.status !== "SUSPENDED",
      canEditInventory: role !== "STAFF" && organization.status !== "SUSPENDED",
      canPublishDirectly: false, // Builders ALWAYS submit for Super Admin / RERA publication review
    },
    project: {
      id: String(project.id),
      slug: String(project.slug),
      name: String(project.name),
      organizationId: organization.id,
      organizationName: organization.name,
      organizationStatus: organization.status,
      locationId: String(project.locationId),
      status: String(project.status) as ProjectStatusValue,
      reviewStatus: ((project as Record<string, unknown>).reviewStatus as string | null) ?? null,
      submittedForReviewAt: (project as Record<string, unknown>).submittedForReviewAt
        ? new Date(
            (project as Record<string, unknown>).submittedForReviewAt as string | Date
          ).toISOString()
        : null,
      projectType: project.projectType ? String(project.projectType) : "RESIDENTIAL_APARTMENT",
      supportsTowers: projectTypeSupportsTowers(
        project.projectType ? String(project.projectType) : "RESIDENTIAL_APARTMENT"
      ),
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
      launchDate: project.launchDate
        ? new Date(project.launchDate as string | Date).toISOString()
        : null,
      possessionDate: project.possessionDate
        ? new Date(project.possessionDate as string | Date).toISOString()
        : null,
      coverImageUrl: project.coverImageUrl ? String(project.coverImageUrl) : null,
      brochureUrl: project.brochureUrl ? String(project.brochureUrl) : null,
      reraRegistrationNo: project.reraRegistrationNo ? String(project.reraRegistrationNo) : null,
      reraRecords,
      amenityCodes: Array.isArray(project.amenityCodes) ? project.amenityCodes.map(String) : [],
      isVerified: Boolean(project.isVerified),
      version: typeof project.version === "number" ? project.version : 1,
      updatedAt: new Date(project.updatedAt as string | Date).toISOString(),
    },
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
        }
      : null,
    phases: phases.map((ph) => ({
      id: String(ph.id),
      phaseName: String(ph.phaseName),
      phaseNumber: Number(ph.phaseNumber),
      phaseStatus: String(ph.phaseStatus),
      isReraRegisteredSeparately: Boolean(ph.isReraRegisteredSeparately),
      reraRegistrationNo: ph.reraRegistrationNo ? String(ph.reraRegistrationNo) : null,
      reraAuthority: ph.reraAuthority ? String(ph.reraAuthority) : null,
      reraVerificationStatus: String(ph.reraVerificationStatus),
      possessionDate: ph.possessionDate ? new Date(ph.possessionDate).toISOString() : null,
      notes: ph.notes ? String(ph.notes) : null,
    })),
    towers: towers.map((t) => ({
      id: String(t.id),
      phaseId: t.phaseId ? String(t.phaseId) : null,
      name: String(t.name),
      totalFloors: Number(t.totalFloors ?? 1),
      totalUnits: t.totalUnits != null ? Number(t.totalUnits) : null,
      towerType: t.towerType ? String(t.towerType) : "HIGH_RISE",
      possessionStatus: String(t.possessionStatus),
      possessionDate: t.possessionDate ? new Date(t.possessionDate as string | Date).toISOString() : null,
    })),
    configurations: configurations.map((c) => ({
      id: String(c.id),
      phaseId: c.phaseId ? String(c.phaseId) : null,
      towerId: c.towerId ? String(c.towerId) : null,
      configurationLabel: String(c.configurationLabel),
      propertyCategory: String(c.propertyCategory),
      propertyType: String(c.propertyType),
      bhkConfig: c.bhkConfig != null ? Number(c.bhkConfig) : null,
      bathrooms: c.bathrooms != null ? Number(c.bathrooms) : null,
      carpetAreaSqft: c.carpetAreaSqft != null ? Number(c.carpetAreaSqft) : null,
      builtUpAreaSqft: c.builtUpAreaSqft != null ? Number(c.builtUpAreaSqft) : null,
      superBuiltUpAreaSqft: c.superBuiltUpAreaSqft != null ? Number(c.superBuiltUpAreaSqft) : null,
      plotAreaSqft: c.plotAreaSqft != null ? Number(c.plotAreaSqft) : null,
      areaUnit: String(c.areaUnit),
      pricingMode: String(c.pricingMode),
      priceMin: c.priceMin != null ? Number(c.priceMin) : null,
      priceMax: c.priceMax != null ? Number(c.priceMax) : null,
      floorPlanUrl: c.floorPlanUrl ? String(c.floorPlanUrl) : null,
      floorPlanLabel: c.floorPlanLabel ? String(c.floorPlanLabel) : null,
      availableUnitsCount: c.availableUnitsCount != null ? Number(c.availableUnitsCount) : null,
    })),
    units: units.map((u) => ({
      id: String(u.id),
      towerId: u.towerId ? String(u.towerId) : null,
      unitNumber: String(u.unitNumber),
      bhkConfig: u.bhkConfig != null ? Number(u.bhkConfig) : null,
      carpetAreaSqft: Number(u.carpetAreaSqft ?? 0),
      builtUpAreaSqft: u.builtUpAreaSqft != null ? Number(u.builtUpAreaSqft) : null,
      superBuiltUpAreaSqft: u.superBuiltUpSqft != null ? Number(u.superBuiltUpSqft) : null,
      basePrice: Number(u.basePrice ?? 0),
      floorNumber: u.floorNumber != null ? Number(u.floorNumber) : null,
      facing: u.facing ? String(u.facing) : null,
      availabilityStatus: String(u.availabilityStatus),
      floorPlanUrl: u.floorPlanUrl ? String(u.floorPlanUrl) : null,
      inventorySource: ((u as Record<string, unknown>).inventorySource as string | null) ?? null,
      updatedAt: new Date(u.updatedAt as string | Date).toISOString(),
    })),
    mediaItems: mediaItems.map((m) => ({
      id: String(m.id),
      configurationId: m.configurationId ? String(m.configurationId) : null,
      assetId: m.assetId ? String(m.assetId) : null,
      url: String(m.url),
      title: String(m.title),
      caption: m.caption ? String(m.caption) : null,
      mediaKind: String(m.mediaKind),
      galleryCategory: m.galleryCategory ? String(m.galleryCategory) : null,
      mediaAuthenticity: String(m.mediaAuthenticity),
      visibility: String(m.visibility),
      sourceAttribution: m.sourceAttribution ? String(m.sourceAttribution) : null,
      isPrimary: Boolean(m.isPrimary),
    })),
    constructionUpdates: constructionUpdates.map((cu) => ({
      id: String(cu.id),
      phaseId: cu.phaseId ? String(cu.phaseId) : null,
      towerId: cu.towerId ? String(cu.towerId) : null,
      observationDate: new Date(cu.observationDate).toISOString(),
      title: String(cu.title),
      statusDescription: String(cu.statusDescription),
      milestoneStage: String(cu.milestoneStage),
      informationKind: String(cu.informationKind),
      mediaUrls: cu.mediaUrls ?? [],
      source: String(cu.source),
      publicationStatus: String(cu.publicationStatus),
      createdAt: new Date(cu.createdAt).toISOString(),
    })),
    inventorySummary: {
      ...inventorySummary,
      lastUpdatedAt: inventorySummary.lastUpdatedAt
        ? new Date(inventorySummary.lastUpdatedAt).toISOString()
        : null,
    },
    linkedPropertiesCount: linkedPropsCount,
    leadsCount,
    publicationEligibility,
  };
}

export async function createBuilderProjectDraft(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  const { user, organization } = await requireBuilderOrganizationMembership(actor, undefined, {
    minRoles: ["OWNER", "ADMIN", "MANAGER"],
  });

  // Reject any attempt to spoof organizationId, status, or isVerified via strict schema
  const input = builderProjectCreateSchema.parse(rawInput);

  // Phase 33 STRICT: Builders can NEVER self-verify RERA registrations!
  if (input.reraRecords.some((r) => r.verificationStatus === "VERIFIED")) {
    throw new AuthorizationError(
      "Builders cannot self-verify RERA registrations. Submit records as NOT_CHECKED for platform compliance review.",
      403,
      "FORBIDDEN"
    );
  }

  await connectToMongoDB();
  const { bridge, cityRow, localityRow, lat, lng } = await resolveCanonicalBridgeLocation({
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
      `Project slug "${slug}" is already in use. Choose a distinct project slug.`
    );
  }

  const now = new Date();
  const id = generateId();
  const geoPoint = buildGeoJsonPoint(lng, lat);
  const sanitizedRera = input.reraRecords.map((r) => ({
    ...r,
    id: r.id || generateId(),
    verificationStatus: "NOT_CHECKED" as const,
  }));
  const primaryRera = input.reraRegistrationNo || sanitizedRera[0]?.registrationNumber || null;

  await ProjectModel.create({
    _id: id,
    id,
    slug,
    name: input.name,
    organizationId: organization.id,
    locationId: bridge.id,
    status: "DRAFT",
    reviewStatus: "DRAFT",
    projectType: input.projectType,
    propertyCategories: input.propertyCategories,
    possessionStatus: input.possessionStatus,
    reraRegistrationNo: primaryRera,
    reraRecords: sanitizedRera,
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
    previousSlugs: [],
    isFeatured: false,
    isVerified: false,
    version: 1,
    updatedById: user.id,
    ...(geoPoint ? { locationPoint: geoPoint } : {}),
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  } as never);

  await writeBuilderAuditLog({
    actorId: user.id,
    organizationId: organization.id,
    action: "builder.project.create_draft",
    entityType: "Project",
    entityId: id,
    nextState: {
      name: input.name,
      slug,
      organizationId: organization.id,
      status: "DRAFT",
    },
  });

  return { id, slug, status: "DRAFT" as const, reviewStatus: "DRAFT" as const, version: 1 };
}

export async function updateBuilderProject(
  actor: AuthorizationActor | null,
  projectId: string,
  rawInput: unknown
) {
  const { user, organization, project } = await requireOrgScopedProject(actor, projectId, {
    requireEdit: true,
  });
  const input = builderProjectUpdateSchema.parse(rawInput);

  const currentVersion = typeof project.version === "number" ? project.version : 1;
  if (input.expectedVersion !== undefined && input.expectedVersion !== currentVersion) {
    throw new PropertyConflictError(
      `Concurrent edit conflict: project is now at version ${currentVersion}. Refresh before saving.`
    );
  }

  const now = new Date();
  const updateFields: Record<string, unknown> = {
    updatedAt: now,
    updatedById: user.id,
    version: currentVersion + 1,
  };

  if (input.cityId && input.localityId) {
    const { bridge, lat, lng } = await resolveCanonicalBridgeLocation({
      cityId: input.cityId,
      localityId: input.localityId,
      subLocality: input.subLocality,
      pincode: input.pincode,
      latitude: input.latitude,
      longitude: input.longitude,
    });
    updateFields.locationId = bridge.id;
    const geoPoint = buildGeoJsonPoint(lng, lat);
    if (geoPoint) updateFields.locationPoint = geoPoint;
  }

  const copyKeys = [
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
    "amenityCodes",
  ] as const;

  for (const key of copyKeys) {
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

  await writeBuilderAuditLog({
    actorId: user.id,
    organizationId: organization.id,
    action: "builder.project.update",
    entityType: "Project",
    entityId: projectId,
    previousState: { name: project.name, version: currentVersion },
    nextState: {
      name: updateFields.name ?? project.name,
      version: currentVersion + 1,
    },
  });

  return { id: projectId, version: currentVersion + 1, updated: true };
}

export async function submitBuilderProjectForReview(
  actor: AuthorizationActor | null,
  projectId: string,
  rawInput: unknown
) {
  const { user, organization, project } = await requireOrgScopedProject(actor, projectId, {
    requireEdit: true,
  });
  const input = builderProjectReviewSubmissionSchema.parse(rawInput ?? {});

  // Phase 29 CRITICAL: Builders NEVER directly publish projects!
  if (input.action === "PUBLISH_DIRECT") {
    throw new AuthorizationError(
      "Builders cannot directly publish projects. Submit your project for Super Admin & RERA publication review.",
      403,
      "FORBIDDEN"
    );
  }

  const currentVersion = typeof project.version === "number" ? project.version : 1;
  if (input.expectedVersion !== undefined && input.expectedVersion !== currentVersion) {
    throw new PropertyConflictError(
      `Concurrent submission conflict: project is now at version ${currentVersion}.`
    );
  }

  const now = new Date();
  await ProjectModel.updateOne(
    { id: projectId },
    {
      $set: {
        reviewStatus: "PENDING_REVIEW",
        submittedForReviewAt: now,
        reviewSubmissionNotes: input.notes ?? null,
        version: currentVersion + 1,
        updatedAt: now,
        updatedById: user.id,
      },
    }
  );

  await writeBuilderAuditLog({
    actorId: user.id,
    organizationId: organization.id,
    action: "builder.project.submit_for_review",
    entityType: "Project",
    entityId: projectId,
    previousState: {
      status: project.status,
      reviewStatus: (project as Record<string, unknown>).reviewStatus ?? "DRAFT",
    },
    nextState: {
      status: project.status,
      reviewStatus: "PENDING_REVIEW",
      notes: input.notes ?? null,
      version: currentVersion + 1,
    },
  });

  return {
    id: projectId,
    status: String(project.status),
    reviewStatus: "PENDING_REVIEW" as const,
    submittedForReviewAt: now.toISOString(),
    version: currentVersion + 1,
  };
}

// ============================================================================
// 4. PHASES, TOWERS, CONFIGURATIONS, UNITS, MEDIA, RERA & CONSTRUCTION UPDATES
// ============================================================================

export async function createBuilderProjectPhase(
  actor: AuthorizationActor | null,
  projectId: string,
  rawInput: unknown
) {
  const { user, organization } = await requireOrgScopedProject(actor, projectId, {
    requireEdit: true,
  });
  const input = projectPhaseCreateSchema.parse(rawInput);

  if (input.reraVerificationStatus === "VERIFIED") {
    throw new AuthorizationError(
      "Builders cannot self-verify phase RERA compliance. Leave verification status as NOT_CHECKED.",
      403,
      "FORBIDDEN"
    );
  }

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
    reraVerificationStatus: "NOT_CHECKED",
    reraPortalUrl: input.reraPortalUrl ?? null,
    reraLastCheckedAt: null,
    startDate: input.startDate ? new Date(input.startDate) : null,
    possessionDate: input.possessionDate ? new Date(input.possessionDate) : null,
    notes: input.notes ?? null,
    displayOrder: input.displayOrder,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  await writeBuilderAuditLog({
    actorId: user.id,
    organizationId: organization.id,
    action: "builder.project_phase.create",
    entityType: "ProjectPhase",
    entityId: id,
    nextState: { projectId, phaseName: input.phaseName, phaseNumber: input.phaseNumber },
  });

  return doc.toObject();
}

export async function updateBuilderProjectPhase(
  actor: AuthorizationActor | null,
  projectId: string,
  phaseId: string,
  rawInput: unknown
) {
  const { user, organization } = await requireOrgScopedProject(actor, projectId, {
    requireEdit: true,
  });
  const input = projectPhaseUpdateSchema.parse(rawInput);

  if (input.reraVerificationStatus === "VERIFIED") {
    throw new AuthorizationError(
      "Builders cannot self-verify phase RERA compliance.",
      403,
      "FORBIDDEN"
    );
  }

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
  await writeBuilderAuditLog({
    actorId: user.id,
    organizationId: organization.id,
    action: "builder.project_phase.update",
    entityType: "ProjectPhase",
    entityId: phaseId,
    previousState: { phaseName: existing.phaseName, phaseStatus: existing.phaseStatus },
    nextState: updateFields,
  });

  return { id: phaseId, updated: true };
}

export async function createBuilderProjectTower(
  actor: AuthorizationActor | null,
  projectId: string,
  rawInput: unknown
) {
  const { user, organization, project } = await requireOrgScopedProject(actor, projectId, {
    requireEdit: true,
  });
  const input = projectTowerCreateSchema.parse(rawInput);

  if (!projectTypeSupportsTowers(project.projectType ? String(project.projectType) : null)) {
    throw new PropertyValidationError(
      `Project type "${project.projectType}" does not support vertical tower hierarchy.`
    );
  }

  if (input.phaseId) {
    const phase = await ProjectPhaseModel.findOne({
      id: input.phaseId,
      projectId,
      deletedAt: null,
    }).lean();
    if (!phase) {
      throw new PropertyValidationError("Selected phase does not belong to this project.");
    }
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

  await writeBuilderAuditLog({
    actorId: user.id,
    organizationId: organization.id,
    action: "builder.project_tower.create",
    entityType: "Tower",
    entityId: id,
    nextState: { projectId, name: input.name, totalFloors: input.totalFloors },
  });

  return { id, projectId, name: input.name, totalFloors: input.totalFloors };
}

export async function updateBuilderProjectTower(
  actor: AuthorizationActor | null,
  projectId: string,
  towerId: string,
  rawInput: unknown
) {
  const { user, organization } = await requireOrgScopedProject(actor, projectId, {
    requireEdit: true,
  });
  const input = projectTowerUpdateSchema.parse(rawInput);

  const existing = await TowerModel.findOne({
    id: towerId,
    projectId,
    deletedAt: null,
  }).lean();
  if (!existing) throw new PropertyNotFoundError("Tower was not found in this project.");

  const updateFields: Record<string, unknown> = { updatedAt: new Date() };
  for (const [k, v] of Object.entries(input)) {
    if (v === undefined) continue;
    updateFields[k] = k === "possessionDate" && v ? new Date(String(v)) : v;
  }

  await TowerModel.updateOne({ id: towerId }, { $set: updateFields });
  await writeBuilderAuditLog({
    actorId: user.id,
    organizationId: organization.id,
    action: "builder.project_tower.update",
    entityType: "Tower",
    entityId: towerId,
    previousState: { name: existing.name, totalFloors: existing.totalFloors },
    nextState: updateFields,
  });

  return { id: towerId, updated: true };
}

export async function createBuilderUnitConfiguration(
  actor: AuthorizationActor | null,
  projectId: string,
  rawInput: unknown
) {
  const { user, organization } = await requireOrgScopedProject(actor, projectId, {
    requireEdit: true,
  });
  const input = unitConfigurationCreateSchema.parse(rawInput);

  if (input.phaseId) {
    const phase = await ProjectPhaseModel.findOne({
      id: input.phaseId,
      projectId,
      deletedAt: null,
    }).lean();
    if (!phase) {
      throw new PropertyValidationError("Selected phase does not belong to this project.");
    }
  }
  if (input.towerId) {
    const tower = await TowerModel.findOne({
      id: input.towerId,
      projectId,
      deletedAt: null,
    }).lean();
    if (!tower) {
      throw new PropertyValidationError("Selected tower does not belong to this project.");
    }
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
    isPublished: false, // Builder configurations await publication approval
    displayOrder: input.displayOrder,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  await writeBuilderAuditLog({
    actorId: user.id,
    organizationId: organization.id,
    action: "builder.project_configuration.create",
    entityType: "UnitConfiguration",
    entityId: id,
    nextState: {
      projectId,
      configurationLabel: input.configurationLabel,
      propertyType: input.propertyType,
    },
  });

  return doc.toObject();
}

export async function updateBuilderUnitConfiguration(
  actor: AuthorizationActor | null,
  projectId: string,
  configurationId: string,
  rawInput: unknown
) {
  const { user, organization } = await requireOrgScopedProject(actor, projectId, {
    requireEdit: true,
  });
  const input = unitConfigurationUpdateSchema.parse(rawInput);

  const existing = await UnitConfigurationModel.findOne({
    id: configurationId,
    projectId,
    deletedAt: null,
  }).lean();
  if (!existing) throw new PropertyNotFoundError("Unit configuration was not found.");

  const now = new Date();
  const updateFields: Record<string, unknown> = { updatedAt: now };
  for (const [k, v] of Object.entries(input)) {
    if (v === undefined || k === "isPublished") continue;
    updateFields[k] = v;
  }
  if (input.priceMin !== undefined || input.priceMax !== undefined) {
    updateFields.priceUpdatedAt = now;
  }

  await UnitConfigurationModel.updateOne({ id: configurationId }, { $set: updateFields });
  await writeBuilderAuditLog({
    actorId: user.id,
    organizationId: organization.id,
    action: "builder.project_configuration.update",
    entityType: "UnitConfiguration",
    entityId: configurationId,
    previousState: { configurationLabel: existing.configurationLabel, priceMin: existing.priceMin },
    nextState: updateFields,
  });

  return { id: configurationId, updated: true };
}

export async function createBuilderProjectUnit(
  actor: AuthorizationActor | null,
  projectId: string,
  rawInput: unknown
) {
  const { user, organization } = await requireOrgScopedProject(actor, projectId, {
    requireEdit: true,
    allowInventoryRole: true,
  });
  const input = projectUnitCreateSchema.parse(rawInput);

  if (input.towerId) {
    const tower = await TowerModel.findOne({
      id: input.towerId,
      projectId,
      deletedAt: null,
    }).lean();
    if (!tower) {
      throw new PropertyValidationError("Selected tower does not belong to this project.");
    }
  }

  const dup = await UnitModel.findOne({
    projectId,
    towerId: input.towerId ?? null,
    unitNumber: input.unitNumber,
  }).lean();
  if (dup) {
    throw new PropertyConflictError(
      `Unit "${input.unitNumber}" already exists in this tower/project.`
    );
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
    inventorySource: `Developer Portal (${user.fullName})`,
    createdAt: now,
    updatedAt: now,
  } as never);

  await writeBuilderAuditLog({
    actorId: user.id,
    organizationId: organization.id,
    action: "builder.project_unit.create",
    entityType: "Unit",
    entityId: id,
    nextState: {
      projectId,
      unitNumber: input.unitNumber,
      availabilityStatus: input.availabilityStatus,
    },
  });

  return {
    id,
    projectId,
    unitNumber: input.unitNumber,
    availabilityStatus: input.availabilityStatus,
  };
}

export async function updateBuilderProjectUnitAvailability(
  actor: AuthorizationActor | null,
  projectId: string,
  rawInput: unknown
) {
  const { user, organization } = await requireOrgScopedProject(actor, projectId, {
    requireEdit: true,
    allowInventoryRole: true,
  });
  const input = builderUnitUpdateSchema.parse(rawInput);

  const existing = await UnitModel.findOne({
    id: input.unitId,
    projectId,
  }).lean();
  if (!existing) {
    throw new PropertyNotFoundError("Unit record was not found in this project.");
  }

  const now = new Date();
  const updateFields: Record<string, unknown> = {
    updatedAt: now,
    ...(input.availabilityStatus ? { availabilityStatus: input.availabilityStatus } : {}),
    ...(input.basePrice !== undefined ? { basePrice: input.basePrice } : {}),
    ...(input.floorNumber !== undefined ? { floorNumber: input.floorNumber } : {}),
    ...(input.facing !== undefined ? { facing: input.facing } : {}),
    ...(input.floorPlanUrl !== undefined ? { floorPlanUrl: input.floorPlanUrl } : {}),
    ...(input.inventorySource ? { inventorySource: input.inventorySource } : {}),
  };

  await UnitModel.updateOne({ id: input.unitId, projectId }, { $set: updateFields });

  await writeBuilderAuditLog({
    actorId: user.id,
    organizationId: organization.id,
    action: "builder.project_unit.inventory_update",
    entityType: "Unit",
    entityId: input.unitId,
    previousState: {
      availabilityStatus: existing.availabilityStatus,
      basePrice: existing.basePrice,
    },
    nextState: {
      availabilityStatus: input.availabilityStatus ?? existing.availabilityStatus,
      basePrice: input.basePrice ?? existing.basePrice,
      inventorySource: input.inventorySource ?? null,
    },
  });

  return {
    id: input.unitId,
    availabilityStatus: input.availabilityStatus ?? String(existing.availabilityStatus),
    updatedAt: now.toISOString(),
  };
}

export async function attachBuilderProjectMedia(
  actor: AuthorizationActor | null,
  projectId: string,
  rawInput: unknown
) {
  const { user, organization } = await requireOrgScopedProject(actor, projectId, {
    requireEdit: true,
  });
  const input = projectMediaCreateSchema.parse(rawInput);

  if (input.assetId) {
    const asset = await prisma.cmsAsset.findUnique({
      where: { id: input.assetId },
      select: { id: true, deletedAt: true },
    });
    if (!asset || asset.deletedAt) {
      throw new PropertyValidationError(
        "Referenced Media Library asset does not exist or was deleted."
      );
    }
  }
  if (input.configurationId) {
    const cfg = await UnitConfigurationModel.findOne({
      id: input.configurationId,
      projectId,
      deletedAt: null,
    }).lean();
    if (!cfg) {
      throw new PropertyValidationError(
        "Selected unit configuration does not belong to this project."
      );
    }
  }

  // Phase 32: Builder uploads default to INTERNAL_PRIVATE pending publication moderation
  // so unapproved documents/brochures never expose publicly.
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
    visibility: "INTERNAL_PRIVATE",
    sourceAttribution: input.sourceAttribution ?? organization.name,
    isPrimary: input.isPrimary,
    displayOrder: input.displayOrder,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  if (input.mediaKind === "FLOOR_PLAN" && input.configurationId) {
    await UnitConfigurationModel.updateOne(
      { id: input.configurationId, projectId },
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

  await writeBuilderAuditLog({
    actorId: user.id,
    organizationId: organization.id,
    action: "builder.project_media.attach",
    entityType: "ProjectMediaItem",
    entityId: id,
    nextState: {
      projectId,
      mediaKind: input.mediaKind,
      configurationId: input.configurationId ?? null,
      visibility: "INTERNAL_PRIVATE",
    },
  });

  return doc.toObject();
}

export async function unlinkBuilderProjectMedia(
  actor: AuthorizationActor | null,
  projectId: string,
  mediaItemId: string
) {
  const { user, organization } = await requireOrgScopedProject(actor, projectId, {
    requireEdit: true,
  });

  const existing = await ProjectMediaItemModel.findOne({
    id: mediaItemId,
    projectId,
    deletedAt: null,
  }).lean();
  if (!existing) {
    throw new PropertyNotFoundError("Project media association was not found.");
  }

  // Phase 32: Soft-unlink ONLY — NEVER delete shared underlying CmsAsset!
  const now = new Date();
  await ProjectMediaItemModel.updateOne(
    { id: mediaItemId, projectId },
    { $set: { deletedAt: now, updatedAt: now } }
  );

  await writeBuilderAuditLog({
    actorId: user.id,
    organizationId: organization.id,
    action: "builder.project_media.unlink",
    entityType: "ProjectMediaItem",
    entityId: mediaItemId,
    previousState: { mediaKind: existing.mediaKind, assetId: existing.assetId },
    nextState: { unlinkedAt: now.toISOString(), sharedAssetPreserved: true },
  });

  return { id: mediaItemId, unlinked: true, sharedAssetPreserved: true };
}

export async function submitBuilderProjectRera(
  actor: AuthorizationActor | null,
  projectId: string,
  rawRecords: unknown
) {
  const { user, organization, project } = await requireOrgScopedProject(actor, projectId, {
    requireEdit: true,
  });
  const records = projectReraRecordSchema.array().max(20).parse(rawRecords);

  // Phase 33 STRICT: Builders can NEVER self-approve official RERA verification!
  if (records.some((r) => r.verificationStatus === "VERIFIED")) {
    throw new AuthorizationError(
      "Builders cannot self-approve RERA verification status. Records must be submitted for platform compliance verification.",
      403,
      "FORBIDDEN"
    );
  }

  const now = new Date();
  const normalized = records.map((r) => ({
    ...r,
    id: r.id || generateId(),
    verificationStatus:
      r.verificationStatus === "NOT_APPLICABLE"
        ? ("NOT_APPLICABLE" as const)
        : ("NEEDS_REVIEW" as const),
  }));
  const primaryReraNo = normalized[0]?.registrationNumber ?? null;

  await ProjectModel.updateOne(
    { id: projectId },
    {
      $set: {
        reraRecords: normalized,
        reraRegistrationNo: primaryReraNo,
        updatedAt: now,
        updatedById: user.id,
      },
    }
  );

  await writeBuilderAuditLog({
    actorId: user.id,
    organizationId: organization.id,
    action: "builder.project_rera.submit",
    entityType: "Project",
    entityId: projectId,
    previousState: { reraRegistrationNo: project.reraRegistrationNo ?? null },
    nextState: { reraRegistrationNo: primaryReraNo, recordCount: normalized.length },
  });

  return { projectId, reraRegistrationNo: primaryReraNo, reraRecords: normalized };
}

export async function createBuilderConstructionUpdate(
  actor: AuthorizationActor | null,
  projectId: string,
  rawInput: unknown
) {
  const { user, organization } = await requireOrgScopedProject(actor, projectId, {
    requireEdit: true,
  });
  const input = constructionUpdateCreateSchema.parse(rawInput);

  // Phase 34 STRICT: Builders create DRAFT updates for publication review — never auto-PUBLISHED!
  if (input.publicationStatus === "PUBLISHED") {
    throw new AuthorizationError(
      "Builder construction updates must be submitted as DRAFT for publication review.",
      403,
      "FORBIDDEN"
    );
  }

  if (input.phaseId) {
    const ph = await ProjectPhaseModel.findOne({
      id: input.phaseId,
      projectId,
      deletedAt: null,
    }).lean();
    if (!ph) throw new PropertyValidationError("Selected phase does not belong to this project.");
  }
  if (input.towerId) {
    const tw = await TowerModel.findOne({
      id: input.towerId,
      projectId,
      deletedAt: null,
    }).lean();
    if (!tw) throw new PropertyValidationError("Selected tower does not belong to this project.");
  }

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
    submittedByUserId: user.id,
    publicationStatus: "DRAFT",
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  await writeBuilderAuditLog({
    actorId: user.id,
    organizationId: organization.id,
    action: "builder.project_construction_update.create_draft",
    entityType: "ProjectConstructionUpdate",
    entityId: id,
    nextState: {
      projectId,
      title: input.title,
      informationKind: input.informationKind,
      publicationStatus: "DRAFT",
    },
  });

  return doc.toObject();
}

// ============================================================================
// 5. BUILDER LEAD VISIBILITY (PHASE 35 — STRICTLY PROJECT & ORG SCOPED)
// ============================================================================

export async function listBuilderProjectLeads(
  actor: AuthorizationActor | null,
  rawQuery?: unknown
) {
  const { organization, role } = await requireBuilderOrganizationMembership(actor, undefined, {
    allowSuspendedRead: true,
  });
  const query = builderLeadsFilterSchema.parse(rawQuery ?? {});
  await connectToMongoDB();

  const orgProjects = await ProjectModel.find({
    organizationId: organization.id,
    deletedAt: null,
  })
    .select("id name slug")
    .lean();

  const orgProjectIds = orgProjects.map((p) => String(p.id));
  const projectMap = new Map(
    orgProjects.map((p) => [String(p.id), { name: String(p.name), slug: String(p.slug) }])
  );

  if (query.projectId && query.projectId !== "ALL" && !projectMap.has(query.projectId)) {
    throw new AuthorizationError(
      "You cannot view enquiries for projects outside your developer organization.",
      403,
      "FORBIDDEN"
    );
  }

  const isReadOnlyViewer = role === "STAFF";
  const scopeOr: Prisma.EnquiryWhereInput[] = [
    { organizationId: organization.id },
    { property: { organizationId: organization.id, deletedAt: null } },
  ];
  if (orgProjectIds.length > 0) {
    scopeOr.push({ projectId: { in: orgProjectIds } });
  }

  const where: Prisma.EnquiryWhereInput = {
    OR: scopeOr,
    ...(query.projectId && query.projectId !== "ALL" ? { projectId: query.projectId } : {}),
    ...(query.status !== "ALL" ? { status: query.status as never } : {}),
    ...(query.q?.trim()
      ? {
          AND: [
            {
              OR: [
                { guestName: { contains: query.q.trim(), mode: "insensitive" } },
                { message: { contains: query.q.trim(), mode: "insensitive" } },
              ],
            },
          ],
        }
      : {}),
  };

  const skip = (query.page - 1) * query.pageSize;
  const [rows, totalCount] = await Promise.all([
    prisma.enquiry.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: query.pageSize,
      include: {
        property: { select: { id: true, title: true, slug: true, referenceCode: true } },
        sender: { select: { fullName: true, email: true, phone: true } },
      },
    }),
    prisma.enquiry.count({ where }),
  ]);

  return {
    organizationId: organization.id,
    organizationName: organization.name,
    isReadOnlyViewer,
    projects: orgProjects.map((p) => ({ id: String(p.id), name: String(p.name) })),
    items: rows.map((row) => {
      const proj = row.projectId ? projectMap.get(row.projectId) : null;
      const canShowContact = !isReadOnlyViewer && Boolean(row.consentAccepted);
      return {
        id: row.id,
        projectId: row.projectId ?? null,
        projectName: proj?.name ?? null,
        projectSlug: proj?.slug ?? null,
        propertyId: row.property?.id ?? row.propertyId ?? null,
        propertyTitle: row.property?.title ?? null,
        propertyReferenceCode: row.property?.referenceCode ?? null,
        contactName: row.sender?.fullName ?? row.guestName ?? "Home Seeker",
        contactEmail: canShowContact ? (row.guestEmail ?? row.sender?.email ?? null) : null,
        contactPhone: canShowContact ? (row.guestPhone ?? row.sender?.phone ?? null) : null,
        consentAccepted: Boolean(row.consentAccepted),
        intent: row.intent,
        status: row.status,
        source: row.source,
        message: row.message ?? "",
        createdAt: row.createdAt.toISOString(),
      };
    }),
    totalCount,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(totalCount / query.pageSize)),
  };
}

// ============================================================================
// 6. BUILDER TEAM MANAGEMENT (PHASE 36)
// ============================================================================

export async function listBuilderTeamAndInvitations(actor: AuthorizationActor | null) {
  const { organization, role } = await requireBuilderOrganizationMembership(actor, undefined, {
    allowSuspendedRead: true,
  });
  const canInspectInvites = isBuilderManagerRole(role);

  const [members, invitations] = await Promise.all([
    prisma.organizationMembership.findMany({
      where: { organizationId: organization.id },
      orderBy: [{ createdAt: "asc" }],
      select: {
        id: true,
        userId: true,
        role: true,
        status: true,
        title: true,
        joinedAt: true,
        createdAt: true,
        user: { select: { id: true, fullName: true, email: true, status: true } },
      },
    }),
    canInspectInvites
      ? prisma.organizationInvitation.findMany({
          where: {
            organizationId: organization.id,
            acceptedAt: null,
            revokedAt: null,
          },
          orderBy: [{ createdAt: "desc" }],
          take: 50,
          select: {
            id: true,
            inviteeEmail: true,
            intendedRole: true,
            expiresAt: true,
            deliveryStatus: true,
            createdAt: true,
            invitedBy: { select: { fullName: true } },
          },
        })
      : Promise.resolve([]),
  ]);

  return {
    organizationId: organization.id,
    organizationName: organization.name,
    organizationStatus: organization.status,
    callerRole: role,
    canManageTeam: isBuilderManagerRole(role) && organization.status !== "SUSPENDED",
    members: members.map((m) => ({
      id: m.id,
      userId: m.userId,
      fullName: m.user.fullName,
      email: m.user.email,
      accountStatus: m.user.status,
      role: m.role as BuilderTeamRoleValue,
      roleLabel: BUILDER_ROLE_LABELS[m.role as BuilderTeamRoleValue].label,
      status: m.status,
      title: m.title,
      joinedAt: m.joinedAt?.toISOString() ?? m.createdAt.toISOString(),
    })),
    invitations: invitations.map((inv) => ({
      id: inv.id,
      inviteeEmail: inv.inviteeEmail,
      intendedRole: inv.intendedRole as BuilderTeamRoleValue,
      intendedRoleLabel: BUILDER_ROLE_LABELS[inv.intendedRole as BuilderTeamRoleValue].label,
      expiresAt: inv.expiresAt.toISOString(),
      isExpired: inv.expiresAt <= new Date(),
      deliveryStatus: inv.deliveryStatus ?? "not_configured",
      invitedByName: inv.invitedBy.fullName,
      createdAt: inv.createdAt.toISOString(),
    })),
  };
}

export async function inviteBuilderTeamMember(
  actor: AuthorizationActor | null,
  rawInput: unknown,
  requestOrigin?: string
) {
  const { user, organization, role } = await requireBuilderOrganizationMembership(actor, undefined, {
    minRoles: ["OWNER", "ADMIN", "MANAGER"],
  });
  const input = builderTeamInviteSchema.parse(rawInput);

  if (role === "MANAGER" && (input.intendedRole === "ADMIN" || input.intendedRole === "MANAGER")) {
    throw new AuthorizationError(
      "Project Managers may only invite Sales Executives or Read-Only Viewers.",
      403,
      "FORBIDDEN"
    );
  }

  const existingMember = await prisma.organizationMembership.findFirst({
    where: {
      organizationId: organization.id,
      status: "ACTIVE",
      user: { email: input.inviteeEmail },
    },
    select: { id: true },
  });
  if (existingMember) {
    throw new PropertyConflictError(
      "That email address is already an active member of this developer organization."
    );
  }

  const existingPending = await prisma.organizationInvitation.findFirst({
    where: {
      organizationId: organization.id,
      inviteeEmail: input.inviteeEmail,
      acceptedAt: null,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    select: { id: true },
  });
  if (existingPending) {
    throw new PropertyConflictError(
      "An active pending invitation already exists for this email address."
    );
  }

  const rawToken = randomBytes(24).toString("base64url");
  const tokenHash = hashOpaqueToken(rawToken);
  const expiresAt = new Date(Date.now() + 7 * 86400 * 1000);
  const acceptUrl = `${getAuthBaseUrl(requestOrigin)}/dashboard/builder/team?token=${encodeURIComponent(rawToken)}`;

  const deliveryStatus = await deliverAgencyInvitationEmail({
    to: input.inviteeEmail,
    agencyName: organization.name,
    inviterName: user.fullName,
    roleLabel: BUILDER_ROLE_LABELS[input.intendedRole].label,
    acceptUrl,
  });
  const mailStatus = getEmailConfigurationStatus();

  const invitation = await prisma.$transaction(async (tx) => {
    const created = await tx.organizationInvitation.create({
      data: {
        organizationId: organization.id,
        inviteeEmail: input.inviteeEmail,
        invitedByUserId: user.id,
        intendedRole: input.intendedRole,
        tokenHash,
        expiresAt,
        deliveryStatus,
      },
      select: {
        id: true,
        inviteeEmail: true,
        intendedRole: true,
        expiresAt: true,
        deliveryStatus: true,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        organizationId: organization.id,
        action: "builder.team.invite",
        entityType: "OrganizationInvitation",
        entityId: created.id,
        nextState: {
          inviteeEmail: created.inviteeEmail,
          intendedRole: created.intendedRole,
          deliveryStatus,
        },
      },
    });

    return created;
  });

  return {
    ...invitation,
    expiresAt: invitation.expiresAt.toISOString(),
    mailConfigured: mailStatus.configured,
  };
}

export async function updateBuilderTeamMember(
  actor: AuthorizationActor | null,
  memberId: string,
  rawInput: unknown
) {
  const { user, organization, role: callerRole } = await requireBuilderOrganizationMembership(
    actor,
    undefined,
    { minRoles: ["OWNER", "ADMIN", "MANAGER"] }
  );
  const input = builderTeamMemberUpdateSchema.parse(rawInput);

  return prisma.$transaction(async (tx) => {
    const target = await tx.organizationMembership.findFirst({
      where: { id: memberId, organizationId: organization.id },
      select: { id: true, userId: true, role: true, status: true },
    });
    if (!target) {
      throw new PropertyNotFoundError("Developer team member was not found.");
    }
    if (target.role === "OWNER") {
      throw new AuthorizationError(
        "The Principal Developer Owner cannot be demoted or removed through member controls.",
        403,
        "FORBIDDEN"
      );
    }
    if (target.userId === user.id && (input.role || input.status)) {
      throw new AuthorizationError(
        "Members cannot self-promote roles or alter their own membership status.",
        403,
        "FORBIDDEN"
      );
    }
    if (
      callerRole === "MANAGER" &&
      (target.role === "ADMIN" ||
        target.role === "MANAGER" ||
        input.role === "ADMIN" ||
        input.role === "MANAGER")
    ) {
      throw new AuthorizationError(
        "Project Managers may only update Sales Executives and Viewers.",
        403,
        "FORBIDDEN"
      );
    }

    const updated = await tx.organizationMembership.update({
      where: { id: target.id },
      data: {
        ...(input.role ? { role: input.role as OrganizationRole } : {}),
        ...(input.status ? { status: input.status } : {}),
        ...(input.title !== undefined ? { title: input.title } : {}),
      },
      select: { id: true, userId: true, role: true, status: true },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        organizationId: organization.id,
        action: "builder.team.member_update",
        entityType: "OrganizationMembership",
        entityId: target.id,
        previousState: { role: target.role, status: target.status },
        nextState: { role: updated.role, status: updated.status },
      },
    });

    return updated;
  });
}

export async function revokeBuilderTeamInvitation(
  actor: AuthorizationActor | null,
  invitationId: string
) {
  const { user, organization } = await requireBuilderOrganizationMembership(actor, undefined, {
    minRoles: ["OWNER", "ADMIN", "MANAGER"],
  });

  const existing = await prisma.organizationInvitation.findFirst({
    where: {
      id: invitationId,
      organizationId: organization.id,
      acceptedAt: null,
      revokedAt: null,
    },
    select: { id: true, inviteeEmail: true },
  });
  if (!existing) {
    throw new PropertyNotFoundError("Active pending developer team invitation was not found.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.organizationInvitation.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    });
    await tx.auditLog.create({
      data: {
        actorId: user.id,
        organizationId: organization.id,
        action: "builder.team.invitation_revoke",
        entityType: "OrganizationInvitation",
        entityId: existing.id,
        nextState: { inviteeEmail: existing.inviteeEmail },
      },
    });
  });

  return { revoked: true };
}

export async function acceptBuilderTeamInvitation(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  await assertFeatureEnabledServer("builder_dashboard", actor, {
    allowAdminBypass: true,
    customLabel: "The Builder & Developer Portal",
  });
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError(
      "Sign in with the invited email address to accept this developer invitation.",
      401,
      "UNAUTHENTICATED"
    );
  }

  const parsed = builderTeamInviteAcceptSchema.parse(rawInput);
  const tokenHash = hashOpaqueToken(parsed.token);
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findFirst({
      where: { id: actor.userId!, deletedAt: null },
      select: { id: true, email: true, fullName: true, status: true, emailVerifiedAt: true },
    });
    if (!user || user.status !== "ACTIVE" || !user.emailVerifiedAt) {
      throw new AuthorizationError(
        "Your account must be active and email-verified before joining a developer organization.",
        403,
        "FORBIDDEN"
      );
    }

    const inv = await tx.organizationInvitation.findUnique({
      where: { tokenHash },
      include: { organization: true },
    });
    if (!inv || inv.organization.deletedAt !== null) {
      throw new PropertyNotFoundError("Developer invitation link was not found.");
    }
    if (inv.organization.type !== "BUILDER_DEVELOPER") {
      throw new AuthorizationError(
        "This invitation is not for a Builder/Developer organization.",
        403,
        "FORBIDDEN"
      );
    }
    if (inv.revokedAt) throw new PropertyValidationError("This invitation has been revoked.");
    if (inv.acceptedAt) throw new PropertyConflictError("This invitation was already accepted.");
    if (inv.expiresAt <= now) throw new PropertyValidationError("This invitation has expired.");
    if (inv.organization.status === "SUSPENDED") {
      throw new AuthorizationError("Cannot join a suspended developer organization.", 403, "FORBIDDEN");
    }
    if (inv.inviteeEmail.toLowerCase() !== user.email.toLowerCase()) {
      throw new AuthorizationError(
        "This invitation was issued for a different email address.",
        403,
        "FORBIDDEN"
      );
    }

    const claimed = await tx.organizationInvitation.updateMany({
      where: { id: inv.id, acceptedAt: null, revokedAt: null, expiresAt: { gt: now } },
      data: { acceptedAt: now },
    });
    if (claimed.count !== 1) {
      throw new PropertyConflictError("Invitation could not be claimed concurrently.");
    }

    const membership = await tx.organizationMembership.upsert({
      where: {
        userId_organizationId: {
          userId: user.id,
          organizationId: inv.organizationId,
        },
      },
      create: {
        userId: user.id,
        organizationId: inv.organizationId,
        role: inv.intendedRole,
        status: "ACTIVE",
        joinedAt: now,
      },
      update: {
        role: inv.intendedRole,
        status: "ACTIVE",
        joinedAt: now,
      },
      select: { id: true, organizationId: true, role: true, status: true },
    });

    await createUserNotification({
      userId: inv.invitedByUserId,
      type: "SYSTEM_ANNOUNCEMENT",
      title: "Developer Team Invitation Accepted",
      body: `${user.fullName} joined ${inv.organization.name} as ${BUILDER_ROLE_LABELS[inv.intendedRole as BuilderTeamRoleValue].label}.`,
      actionUrl: "/dashboard/builder/team",
      metadata: { organizationId: inv.organizationId, memberUserId: user.id },
      tx,
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        organizationId: inv.organizationId,
        action: "builder.team.invitation_accept",
        entityType: "OrganizationMembership",
        entityId: membership.id,
        nextState: { role: membership.role, status: membership.status },
      },
    });

    return {
      organizationId: inv.organizationId,
      organizationName: inv.organization.name,
      role: membership.role,
      status: membership.status,
    };
  });
}
