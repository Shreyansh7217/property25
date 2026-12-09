import { Prisma } from "@/lib/db/types";
import {
  AuthorizationError,
  assertPermission,
  type AuthorizationActor,
} from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { createUserNotification } from "@/modules/notifications/service";
import {
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import {
  adminAgencyDecisionSchema,
  adminAgencyListQuerySchema,
  adminBrokerFilterSchema,
} from "@/validations/broker-dashboard";

function requireBrokerAdmin(
  actor: AuthorizationActor | null,
  permission: "admin:view_users" | "admin:suspend_users" | "admin:review_business_verifications" = "admin:view_users"
): AuthorizationActor & { userId: string } {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, permission);
  return actor as AuthorizationActor & { userId: string };
}

export async function listAdminBrokers(
  actor: AuthorizationActor | null,
  rawQuery?: unknown
) {
  requireBrokerAdmin(actor, "admin:view_users");
  const query = adminBrokerFilterSchema.parse(rawQuery ?? {});

  if (!isDatabaseConfigured()) {
    return { items: [], totalCount: 0, page: query.page, pageSize: query.pageSize, totalPages: 0 };
  }

  const where: Prisma.UserWhereInput = {
    deletedAt: null,
    OR: [
      { roles: { hasSome: ["BROKER", "AGENCY_ADMIN"] } },
      { profile: { accountType: "BROKER" } },
      { brokerProfile: { isNot: null } },
      { memberships: { some: { organization: { type: "BROKER_AGENCY" } } } },
    ],
    ...(query.accountStatus !== "ALL" ? { status: query.accountStatus } : {}),
    ...(query.verificationStatus !== "ALL"
      ? {
          businessVerification: {
            some: { type: "BROKER", status: query.verificationStatus },
          },
        }
      : {}),
    ...(query.q
      ? {
          AND: [
            {
              OR: [
                { fullName: { contains: query.q, mode: "insensitive" } },
                { email: { contains: query.q, mode: "insensitive" } },
                { brokerProfile: { agencyName: { contains: query.q, mode: "insensitive" } } },
                { brokerProfile: { reraRegistrationNo: { contains: query.q, mode: "insensitive" } } },
              ],
            },
          ],
        }
      : {}),
  };

  const skip = (query.page - 1) * query.pageSize;
  const [users, totalCount] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: query.pageSize,
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        status: true,
        roles: true,
        createdAt: true,
        brokerProfile: {
          select: { agencyName: true, city: true, reraRegistrationNo: true },
        },
        businessVerification: {
          where: { type: "BROKER" },
          select: { id: true, status: true, submittedAt: true, reviewedAt: true },
        },
        memberships: {
          where: { status: "ACTIVE", organization: { type: "BROKER_AGENCY", deletedAt: null } },
          take: 1,
          select: {
            role: true,
            organization: { select: { id: true, name: true, status: true } },
          },
        },
        listedProperties: {
          where: { deletedAt: null },
          select: { status: true },
        },
      },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    items: users.map((u) => {
      const counts = { total: 0, published: 0, pending: 0, drafts: 0 };
      for (const p of u.listedProperties) {
        counts.total += 1;
        if (p.status === "ACTIVE") counts.published += 1;
        else if (p.status === "PENDING_MODERATION") counts.pending += 1;
        else if (p.status === "DRAFT") counts.drafts += 1;
      }

      return {
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        phone: u.phone,
        status: u.status,
        roles: u.roles,
        city: u.brokerProfile?.city ?? null,
        reraRegistrationNo: u.brokerProfile?.reraRegistrationNo ?? null,
        agencyName:
          u.memberships[0]?.organization.name ?? u.brokerProfile?.agencyName ?? null,
        agencyId: u.memberships[0]?.organization.id ?? null,
        agencyRole: u.memberships[0]?.role ?? null,
        verificationId: u.businessVerification[0]?.id ?? null,
        verificationStatus: u.businessVerification[0]?.status ?? "NOT_SUBMITTED",
        submittedAt: u.businessVerification[0]?.submittedAt?.toISOString() ?? null,
        createdAt: u.createdAt.toISOString(),
        listingCounts: counts,
      };
    }),
    totalCount,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.ceil(totalCount / query.pageSize),
  };
}

export async function listAdminAgencies(
  actor: AuthorizationActor | null,
  rawQuery?: unknown
) {
  requireBrokerAdmin(actor, "admin:view_users");
  const query = adminAgencyListQuerySchema.parse(rawQuery ?? {});

  if (!isDatabaseConfigured()) {
    return { items: [], totalCount: 0, page: query.page, pageSize: query.pageSize, totalPages: 0 };
  }

  const where: Prisma.OrganizationWhereInput = {
    type: "BROKER_AGENCY",
    deletedAt: null,
    ...(query.status !== "ALL" ? { status: query.status } : {}),
    ...(query.q
      ? {
          OR: [
            { name: { contains: query.q, mode: "insensitive" } },
            { slug: { contains: query.q, mode: "insensitive" } },
            { headquartersCity: { contains: query.q, mode: "insensitive" } },
            { reraRegistrationNo: { contains: query.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const skip = (query.page - 1) * query.pageSize;
  const [rows, totalCount] = await Promise.all([
    prisma.organization.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: query.pageSize,
      include: {
        _count: {
          select: {
            memberships: true,
            properties: true,
            enquiries: true,
          },
        },
        createdBy: { select: { id: true, fullName: true, email: true } },
      },
    }),
    prisma.organization.count({ where }),
  ]);

  return {
    items: rows.map((org) => ({
      id: org.id,
      name: org.name,
      slug: org.slug,
      status: org.status,
      headquartersCity: org.headquartersCity,
      reraRegistrationNo: org.reraRegistrationNo,
      contactEmail: org.contactEmail,
      contactPhone: org.contactPhone,
      memberCount: org._count.memberships,
      propertyCount: org._count.properties,
      enquiryCount: org._count.enquiries,
      ownerName: org.createdBy?.fullName ?? null,
      verifiedAt: org.verifiedAt?.toISOString() ?? null,
      createdAt: org.createdAt.toISOString(),
    })),
    totalCount,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.ceil(totalCount / query.pageSize),
  };
}

export async function getAdminAgencyDetail(
  actor: AuthorizationActor | null,
  agencyId: string
) {
  requireBrokerAdmin(actor, "admin:view_users");
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection is required.");
  }

  const org = await prisma.organization.findFirst({
    where: { id: agencyId, type: "BROKER_AGENCY", deletedAt: null },
    include: {
      createdBy: { select: { id: true, fullName: true, email: true } },
      reviewedBy: { select: { id: true, fullName: true, email: true } },
      memberships: {
        orderBy: [{ createdAt: "asc" }],
        include: {
          user: { select: { id: true, fullName: true, email: true, status: true } },
        },
      },
      properties: {
        where: { deletedAt: null },
        orderBy: { updatedAt: "desc" },
        take: 40,
        select: {
          id: true,
          slug: true,
          referenceCode: true,
          title: true,
          status: true,
          price: true,
          location: { select: { city: true, locality: true } },
          assignments: {
            where: { isActive: true },
            take: 1,
            select: { assignedTo: { select: { fullName: true } } },
          },
        },
      },
    },
  });

  if (!org) {
    throw new PropertyNotFoundError("Agency organization was not found.");
  }

  const auditLogs = await prisma.auditLog.findMany({
    where: {
      OR: [
        { organizationId: org.id },
        { entityType: "Organization", entityId: org.id },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 30,
    include: { actor: { select: { fullName: true, email: true } } },
  });

  return {
    agency: {
      id: org.id,
      name: org.name,
      slug: org.slug,
      publicIdentifier: org.publicIdentifier,
      legalName: org.legalName,
      description: org.description,
      logoUrl: org.logoUrl,
      websiteUrl: org.websiteUrl,
      contactEmail: org.contactEmail,
      contactPhone: org.contactPhone,
      reraRegistrationNo: org.reraRegistrationNo,
      gstin: org.gstin,
      headquartersCity: org.headquartersCity,
      address: org.address,
      establishedYear: org.establishedYear,
      status: org.status,
      verificationReason: org.verificationReason,
      verifiedAt: org.verifiedAt?.toISOString() ?? null,
      reviewedAt: org.reviewedAt?.toISOString() ?? null,
      reviewedByName: org.reviewedBy?.fullName ?? null,
      createdBy: org.createdBy,
      createdAt: org.createdAt.toISOString(),
    },
    members: org.memberships.map((m) => ({
      id: m.id,
      userId: m.userId,
      fullName: m.user.fullName,
      email: m.user.email,
      accountStatus: m.user.status,
      role: m.role,
      status: m.status,
      joinedAt: m.joinedAt?.toISOString() ?? m.createdAt.toISOString(),
    })),
    properties: org.properties.map((p) => ({
      id: p.id,
      slug: p.slug,
      referenceCode: p.referenceCode,
      title: p.title,
      status: p.status,
      price: Number(p.price.toString()),
      city: p.location.city,
      locality: p.location.locality,
      assignedAgentName: p.assignments[0]?.assignedTo.fullName ?? null,
    })),
    auditLogs: auditLogs.map((a) => ({
      id: a.id,
      action: a.action,
      entityType: a.entityType,
      actorName: a.actor?.fullName ?? a.actor?.email ?? "System",
      createdAt: a.createdAt.toISOString(),
    })),
  };
}

export async function decideAdminAgencyStatus(
  actor: AuthorizationActor | null,
  agencyId: string,
  rawInput: unknown
) {
  const admin = requireBrokerAdmin(actor, "admin:review_business_verifications");
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection is required.");
  }

  const input = adminAgencyDecisionSchema.parse(rawInput);

  return prisma.$transaction(
    async (tx) => {
      const org = await tx.organization.findFirst({
        where: { id: agencyId, type: "BROKER_AGENCY", deletedAt: null },
        include: {
          memberships: {
            where: { status: "ACTIVE", role: { in: ["OWNER", "ADMIN"] } },
            select: { userId: true },
          },
        },
      });
      if (!org) {
        throw new PropertyNotFoundError("Agency organization was not found.");
      }

      const nextStatus =
        input.decision === "REACTIVATE" ? "VERIFIED" : input.decision;
      const now = new Date();

      const updated = await tx.organization.update({
        where: { id: org.id },
        data: {
          status: nextStatus,
          reviewedById: admin.userId,
          reviewedAt: now,
          verificationReason: input.reason || null,
          ...(nextStatus === "VERIFIED" ? { verifiedAt: org.verifiedAt ?? now } : {}),
        },
        select: { id: true, status: true, verifiedAt: true },
      });

      for (const ownerMember of org.memberships) {
        await createUserNotification({
          userId: ownerMember.userId,
          type: "SYSTEM_ANNOUNCEMENT",
          title: `Agency ${nextStatus.replaceAll("_", " ")} — ${org.name}`,
          body:
            nextStatus === "VERIFIED"
              ? `Your real estate agency "${org.name}" is now verified and approved for agency-scoped inventory management.`
              : `Your agency "${org.name}" status changed to ${nextStatus}${input.reason ? `: ${input.reason}` : "."}`,
          actionUrl: "/dashboard/broker/agency",
          metadata: { organizationId: org.id, status: nextStatus },
          tx,
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: admin.userId,
          organizationId: org.id,
          action: `admin.agency.${input.decision.toLowerCase()}`,
          entityType: "Organization",
          entityId: org.id,
          previousState: { status: org.status },
          nextState: { status: updated.status, reason: input.reason || null },
        },
      });

      return updated;
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );
}
