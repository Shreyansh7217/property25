import { randomBytes } from "node:crypto";
import { Prisma, type OrganizationRole } from "@/lib/db/types";
import { hashOpaqueToken } from "@/lib/auth/crypto";
import {
  AuthorizationError,
  type AuthorizationActor,
} from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { assertFeatureEnabledServer } from "@/modules/features/service";
import {
  deliverAgencyInvitationEmail,
  getAuthBaseUrl,
  getEmailConfigurationStatus,
} from "@/modules/auth/email";
import { createUserNotification } from "@/modules/notifications/service";
import {
  PropertyConflictError,
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import { getPropertyPostingSettings } from "@/modules/properties/posting-service";
import {
  AGENCY_ROLE_LABELS,
  agencyCreateSchema,
  agencyInviteAcceptSchema,
  agencyInviteCreateSchema,
  agencyMemberUpdateSchema,
  agencyProfileUpdateSchema,
  propertyAssignmentMutationSchema,
  type AgencyRoleValue,
} from "@/validations/broker-dashboard";

export function isAgencyManagerRole(role: string | null | undefined): boolean {
  return role === "OWNER" || role === "ADMIN" || role === "MANAGER";
}

export function isAgencyOwnerOrAdminRole(role: string | null | undefined): boolean {
  return role === "OWNER" || role === "ADMIN";
}

function slugifyAgencyName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const token = randomBytes(3).toString("hex");
  return `${base || "agency"}-${token}`;
}

export interface BrokerAgencyContextDto {
  id: string;
  name: string;
  slug: string;
  publicIdentifier: string | null;
  legalName: string | null;
  description: string | null;
  logoUrl: string | null;
  websiteUrl: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  reraRegistrationNo: string | null;
  gstin: string | null;
  headquartersCity: string | null;
  address: string | null;
  establishedYear: number | null;
  status: string;
  verificationReason: string | null;
  verifiedAt: string | null;
  version: number;
  memberCount: number;
  propertyCount: number;
  callerMembership: {
    id: string;
    role: AgencyRoleValue;
    roleLabel: string;
    canManageAgencyProfile: boolean;
    canManageTeam: boolean;
    canAssignProperties: boolean;
    canEditAssignedProperties: boolean;
    isReadOnlyViewer: boolean;
  };
}

export async function requireVerifiedBrokerOrOnboardingUser(
  actor: AuthorizationActor | null
) {
  await assertFeatureEnabledServer("broker_agency_dashboard", actor, {
    allowAdminBypass: true,
    customLabel: "The Broker & Agency Dashboard",
  });
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Please sign in to access Brokerage Operations.", 401, "UNAUTHENTICATED");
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
      memberships: {
        where: {
          status: "ACTIVE",
          organization: { type: "BROKER_AGENCY", deletedAt: null },
        },
        include: {
          organization: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!user || user.status !== "ACTIVE") {
    throw new AuthorizationError("Your account must be active to access broker tools.", 403, "FORBIDDEN");
  }
  if(!actor.roles.some(r=>["ADMIN","SUPER_ADMIN","MODERATOR"].includes(r))&&(actor.roles.includes("OWNER")||user.profile?.accountType==="OWNER"))throw new AuthorizationError("Self Owner accounts cannot operate a Broker workspace. Contact support for account review.");

  const isEligible =
    actor.roles.includes("BROKER") ||
    actor.roles.includes("AGENCY_ADMIN") ||
    actor.roles.includes("SUPER_ADMIN") ||
    user.profile?.accountType === "BROKER" ||
    user.memberships.length > 0;

  if (!isEligible) {
    throw new AuthorizationError(
      "This workspace is restricted to Broker and Real Estate Agency accounts.",
      403,
      "FORBIDDEN"
    );
  }

  return user;
}

export async function requireAgencyMembership(
  actor: AuthorizationActor | null,
  requestedOrganizationId?: string | null,
  options?: { allowSuspendedRead?: boolean; minRoles?: readonly AgencyRoleValue[] }
) {
  const user = await requireVerifiedBrokerOrOnboardingUser(actor);

  const membership = requestedOrganizationId
    ? user.memberships.find((m) => m.organizationId === requestedOrganizationId)
    : user.memberships[0];

  if (!membership || membership.organization.deletedAt !== null) {
    throw new AuthorizationError(
      "You do not hold an active membership in this real estate agency.",
      403,
      "FORBIDDEN"
    );
  }

  if (
    !options?.allowSuspendedRead &&
    membership.organization.status === "SUSPENDED"
  ) {
    throw new AuthorizationError(
      "This agency organization is currently suspended by platform administration.",
      403,
      "FORBIDDEN"
    );
  }

  const role = membership.role as AgencyRoleValue;
  if (options?.minRoles && !options.minRoles.includes(role)) {
    throw new AuthorizationError(
      "Your agency role does not permit this operation.",
      403,
      "FORBIDDEN"
    );
  }

  return { user, membership, organization: membership.organization, role };
}

export async function getBrokerAgencyContext(
  actor: AuthorizationActor | null,
  requestedOrganizationId?: string
): Promise<BrokerAgencyContextDto | null> {
  if (!isDatabaseConfigured()) return null;
  const user = await requireVerifiedBrokerOrOnboardingUser(actor);

  const membership = requestedOrganizationId
    ? user.memberships.find((m) => m.organizationId === requestedOrganizationId)
    : user.memberships[0];

  if (!membership) return null;

  const [memberCount, propertyCount] = await Promise.all([
    prisma.organizationMembership.count({
      where: { organizationId: membership.organizationId, status: "ACTIVE" },
    }),
    prisma.property.count({
      where: { organizationId: membership.organizationId, deletedAt: null },
    }),
  ]);

  const role = membership.role as AgencyRoleValue;
  const org = membership.organization;

  return {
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
    version: org.version,
    memberCount,
    propertyCount,
    callerMembership: {
      id: membership.id,
      role,
      roleLabel: AGENCY_ROLE_LABELS[role].label,
      canManageAgencyProfile: isAgencyOwnerOrAdminRole(role) && org.status !== "SUSPENDED",
      canManageTeam: isAgencyManagerRole(role) && org.status !== "SUSPENDED",
      canAssignProperties: isAgencyManagerRole(role) && org.status !== "SUSPENDED",
      canEditAssignedProperties: role !== "STAFF" && org.status !== "SUSPENDED",
      isReadOnlyViewer: role === "STAFF",
    },
  };
}

export async function createBrokerAgency(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  const user = await requireVerifiedBrokerOrOnboardingUser(actor);
  if (
    !actor?.roles.includes("BROKER") &&
    !actor?.roles.includes("AGENCY_ADMIN") &&
    !actor?.roles.includes("SUPER_ADMIN") &&
    user.profile?.accountType !== "BROKER"
  ) {
    throw new AuthorizationError(
      "Only registered broker accounts may establish an agency organization.",
      403,
      "FORBIDDEN"
    );
  }

  const settings = await getPropertyPostingSettings();
  if (settings.allowAgencyCreation === false) {
    throw new PropertyValidationError(
      "New agency creation is currently disabled by administrator settings."
    );
  }

  const input = agencyCreateSchema.parse(rawInput);

  if (user.memberships.length > 0) {
    throw new PropertyConflictError(
      "Your account already belongs to an active real estate agency."
    );
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const slug = slugifyAgencyName(input.name);
      const org = await tx.organization.create({
        data: {
          name: input.name,
          slug,
          publicIdentifier: input.publicIdentifier ?? slug,
          legalName: input.legalName ?? null,
          type: "BROKER_AGENCY",
          status: "PENDING_VERIFICATION",
          description: input.description ?? null,
          headquartersCity: input.headquartersCity,
          address: input.address ?? null,
          contactEmail: input.contactEmail,
          contactPhone: input.contactPhone,
          websiteUrl: input.websiteUrl ?? null,
          reraRegistrationNo: input.reraRegistrationNo ?? null,
          gstin: input.gstin ?? null,
          establishedYear: input.establishedYear ?? null,
          createdByUserId: user.id,
        },
      });

      await tx.organizationMembership.create({
        data: {
          userId: user.id,
          organizationId: org.id,
          role: "OWNER",
          status: "ACTIVE",
          title: "Principal Agency Owner",
          joinedAt: new Date(),
        },
      });

      await tx.brokerProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          agencyName: org.name,
          businessEmail: input.contactEmail,
          businessPhone: input.contactPhone,
          city: input.headquartersCity,
          reraRegistrationNo: input.reraRegistrationNo ?? null,
        },
        update: {
          agencyName: org.name,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          organizationId: org.id,
          action: "agency.create",
          entityType: "Organization",
          entityId: org.id,
          nextState: {
            name: org.name,
            status: org.status,
            city: org.headquartersCity,
          },
        },
      });

      await createUserNotification({
        userId: user.id,
        type: "SYSTEM_ANNOUNCEMENT",
        title: "Real Estate Agency Created",
        body: `Your agency "${org.name}" was created and is pending platform verification before publishing verified agency listings.`,
        actionUrl: "/dashboard/broker/agency",
        metadata: { organizationId: org.id, status: org.status },
        tx,
      });

      return { id: org.id, slug: org.slug, status: org.status };
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new PropertyConflictError(
        "That agency slug or public profile handle is already taken. Choose another handle."
      );
    }
    throw error;
  }
}

export async function updateAgencyProfile(
  actor: AuthorizationActor | null,
  agencyId: string,
  rawInput: unknown
) {
  const { user, organization } = await requireAgencyMembership(actor, agencyId, {
    minRoles: ["OWNER", "ADMIN"],
  });
  const input = agencyProfileUpdateSchema.parse(rawInput);

  if (organization.version !== input.expectedVersion) {
    throw new PropertyConflictError(
      "Agency profile was modified in another session. Refresh before saving."
    );
  }

  const complianceChanged =
    organization.status === "VERIFIED" &&
    (organization.legalName !== (input.legalName ?? null) ||
      organization.reraRegistrationNo !== (input.reraRegistrationNo ?? null) ||
      organization.gstin !== (input.gstin ?? null));

  try {
    return await prisma.$transaction(async (tx) => {
      const updated = await tx.organization.update({
        where: { id: organization.id },
        data: {
          name: input.name,
          legalName: input.legalName ?? null,
          description: input.description ?? null,
          headquartersCity: input.headquartersCity,
          address: input.address ?? null,
          contactEmail: input.contactEmail,
          contactPhone: input.contactPhone,
          websiteUrl: input.websiteUrl ?? null,
          reraRegistrationNo: input.reraRegistrationNo ?? null,
          gstin: input.gstin ?? null,
          establishedYear: input.establishedYear ?? null,
          publicIdentifier: input.publicIdentifier ?? organization.publicIdentifier,
          logoUrl: input.logoUrl ?? organization.logoUrl,
          logoAssetId: input.logoAssetId ?? organization.logoAssetId,
          version: { increment: 1 },
          ...(complianceChanged
            ? {
              status: "PENDING_VERIFICATION",
              verifiedAt: null,
              verificationReason:
                "Re-verification triggered following legal or RERA credential edit.",
            }
            : {}),
        },
        select: {
          id: true,
          status: true,
          version: true,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          organizationId: organization.id,
          action: "agency.profile.update",
          entityType: "Organization",
          entityId: organization.id,
          previousState: {
            name: organization.name,
            status: organization.status,
            version: organization.version,
          },
          nextState: {
            name: input.name,
            status: updated.status,
            version: updated.version,
            complianceReReviewTriggered: complianceChanged,
          },
        },
      });

      return { ...updated, complianceReReviewTriggered: complianceChanged };
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new PropertyConflictError(
        "That public profile handle is already used by another agency."
      );
    }
    throw error;
  }
}

export async function listAgencyTeamAndInvitations(
  actor: AuthorizationActor | null,
  agencyId?: string
) {
  const { organization, role } = await requireAgencyMembership(actor, agencyId, {
    allowSuspendedRead: true,
  });

  const canInspectInvites = isAgencyManagerRole(role);

  const [members, assignmentGroups, invitations] = await Promise.all([
    prisma.organizationMembership.findMany({
      where: { organizationId: organization.id },
      orderBy: [{ createdAt: "asc" }],
      select: {
        id: true,
        userId: true,
        role: true,
        status: true,
        title: true,
        reraAgentNo: true,
        joinedAt: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            status: true,
          },
        },
      },
    }),
    prisma.propertyAssignment.groupBy({
      by: ["assignedToUserId"],
      where: { organizationId: organization.id, isActive: true },
      _count: { _all: true },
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

  const assignmentCounts = new Map<string, number>();
  for (const g of assignmentGroups) {
    assignmentCounts.set(g.assignedToUserId, g._count._all);
  }

  return {
    agencyId: organization.id,
    agencyName: organization.name,
    agencyStatus: organization.status,
    callerRole: role,
    members: members.map((m) => ({
      id: m.id,
      userId: m.userId,
      fullName: m.user.fullName,
      email: m.user.email,
      accountStatus: m.user.status,
      role: m.role as AgencyRoleValue,
      roleLabel: AGENCY_ROLE_LABELS[m.role as AgencyRoleValue].label,
      status: m.status,
      title: m.title,
      reraAgentNo: m.reraAgentNo,
      joinedAt: m.joinedAt?.toISOString() ?? m.createdAt.toISOString(),
      assignedPropertyCount: assignmentCounts.get(m.userId) ?? 0,
    })),
    invitations: invitations.map((inv) => ({
      id: inv.id,
      inviteeEmail: inv.inviteeEmail,
      intendedRole: inv.intendedRole as AgencyRoleValue,
      intendedRoleLabel: AGENCY_ROLE_LABELS[inv.intendedRole as AgencyRoleValue].label,
      expiresAt: inv.expiresAt.toISOString(),
      isExpired: inv.expiresAt <= new Date(),
      deliveryStatus: inv.deliveryStatus ?? "not_configured",
      invitedByName: inv.invitedBy.fullName,
      createdAt: inv.createdAt.toISOString(),
    })),
  };
}

export async function inviteAgencyMember(
  actor: AuthorizationActor | null,
  agencyId: string,
  rawInput: unknown,
  requestOrigin?: string
) {
  const { user, organization, role } = await requireAgencyMembership(actor, agencyId, {
    minRoles: ["OWNER", "ADMIN", "MANAGER"],
  });
  const input = agencyInviteCreateSchema.parse(rawInput);

  if (role === "MANAGER" && input.intendedRole === "ADMIN") {
    throw new AuthorizationError(
      "Agency managers may only invite Agents or Viewer staff roles.",
      403,
      "FORBIDDEN"
    );
  }

  const settings = await getPropertyPostingSettings();
  const maxMembers = settings.maxAgencyMembers ?? 50;
  const expiryDays = settings.agencyInvitationExpiryDays ?? 7;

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
      "That email address is already an active member of this agency."
    );
  }

  const activeCount = await prisma.organizationMembership.count({
    where: { organizationId: organization.id, status: "ACTIVE" },
  });
  if (activeCount >= maxMembers) {
    throw new PropertyValidationError(
      `Agency membership limit (${maxMembers}) reached under current platform settings.`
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
  const expiresAt = new Date(Date.now() + expiryDays * 86400 * 1000);
  const acceptUrl = `${getAuthBaseUrl(requestOrigin)}/dashboard/broker/agency/invitations?token=${encodeURIComponent(rawToken)}`;

  const deliveryStatus = await deliverAgencyInvitationEmail({
    to: input.inviteeEmail,
    agencyName: organization.name,
    inviterName: user.fullName,
    roleLabel: AGENCY_ROLE_LABELS[input.intendedRole].label,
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

    const targetUser = await tx.user.findFirst({
      where: {
        email: { equals: input.inviteeEmail, mode: "insensitive" },
        deletedAt: null,
      },
      select: { id: true, deletedAt: true },
    });
    if (targetUser) {
      await createUserNotification({
        userId: targetUser.id,
        type: "SYSTEM_ANNOUNCEMENT",
        title: `Invitation to Join ${organization.name}`,
        body: `${user.fullName} invited you to join ${organization.name} as ${AGENCY_ROLE_LABELS[input.intendedRole].label}. Open Invitations to review and accept.`,
        actionUrl: `/dashboard/broker/agency/invitations?token=${encodeURIComponent(rawToken)}`,
        metadata: { organizationId: organization.id, invitationId: created.id },
        tx,
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        organizationId: organization.id,
        action: "agency.invitation.create",
        entityType: "OrganizationInvitation",
        entityId: created.id,
        nextState: {
          inviteeEmail: created.inviteeEmail,
          intendedRole: created.intendedRole,
          deliveryStatus,
          mailConfigured: mailStatus.configured,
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

export async function revokeAgencyInvitation(
  actor: AuthorizationActor | null,
  agencyId: string,
  invitationId: string
) {
  const { user, organization } = await requireAgencyMembership(actor, agencyId, {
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
    throw new PropertyNotFoundError("Active pending invitation was not found.");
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
        action: "agency.invitation.revoke",
        entityType: "OrganizationInvitation",
        entityId: existing.id,
        nextState: { inviteeEmail: existing.inviteeEmail },
      },
    });
  });

  return { revoked: true };
}

export async function listIncomingInvitationsForActor(
  actor: AuthorizationActor | null
) {
  await assertFeatureEnabledServer("broker_agency_dashboard", actor, {
    allowAdminBypass: true,
    customLabel: "The Broker & Agency Dashboard",
  });
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Please sign in to view agency invitations.", 401, "UNAUTHENTICATED");
  }
  if (!isDatabaseConfigured()) return [];

  const user = await prisma.user.findFirst({
    where: { id: actor.userId, deletedAt: null },
    select: { email: true },
  });
  if (!user) return [];

  const rows = await prisma.organizationInvitation.findMany({
    where: {
      inviteeEmail: user.email.toLowerCase(),
      acceptedAt: null,
      revokedAt: null,
      expiresAt: { gt: new Date() },
      organization: { type: "BROKER_AGENCY", deletedAt: null, status: { not: "SUSPENDED" } },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      intendedRole: true,
      expiresAt: true,
      createdAt: true,
      organization: {
        select: { id: true, name: true, slug: true, headquartersCity: true, status: true },
      },
      invitedBy: { select: { fullName: true } },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    organizationId: row.organization.id,
    organizationName: row.organization.name,
    organizationCity: row.organization.headquartersCity,
    organizationStatus: row.organization.status,
    intendedRole: row.intendedRole as AgencyRoleValue,
    intendedRoleLabel: AGENCY_ROLE_LABELS[row.intendedRole as AgencyRoleValue].label,
    invitedByName: row.invitedBy.fullName,
    expiresAt: row.expiresAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function acceptAgencyInvitation(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  await assertFeatureEnabledServer("broker_agency_dashboard", actor, {
    allowAdminBypass: true,
    customLabel: "The Broker & Agency Dashboard",
  });
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Sign in with the invited email address to accept this invitation.", 401, "UNAUTHENTICATED");
  }
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection is required.");
  }

  const parsed = agencyInviteAcceptSchema.parse(rawInput);
  const tokenHash = hashOpaqueToken(parsed.token);
  const now = new Date();

  return prisma.$transaction(
    async (tx) => {
      const user = await tx.user.findFirst({
        where: { id: actor.userId!, deletedAt: null },
        select: { id: true, email: true, fullName: true, status: true, emailVerifiedAt: true },
      });

      if (!user || user.status !== "ACTIVE" || !user.emailVerifiedAt) {
        throw new AuthorizationError(
          "Your account must be active and email-verified before joining an agency.",
          403,
          "FORBIDDEN"
        );
      }

      const inv = await tx.organizationInvitation.findUnique({
        where: { tokenHash },
        include: { organization: true },
      });

      if (!inv || inv.organization.deletedAt !== null) {
        throw new PropertyNotFoundError("Invitation link was not found.");
      }
      if (inv.organization.type && inv.organization.type !== "BROKER_AGENCY") {
        throw new AuthorizationError(
          "This invitation belongs to a non-brokerage organization and cannot be accepted here.",
          403,
          "FORBIDDEN"
        );
      }
      if (inv.revokedAt) {
        throw new PropertyValidationError("This agency invitation has been revoked.");
      }
      if (inv.acceptedAt) {
        throw new PropertyConflictError("This agency invitation has already been accepted.");
      }
      if (inv.expiresAt <= now) {
        throw new PropertyValidationError("This agency invitation has expired.");
      }
      if (inv.organization.status === "SUSPENDED") {
        throw new AuthorizationError(
          "Cannot accept invitation for a suspended organization.",
          403,
          "FORBIDDEN"
        );
      }
      if (inv.inviteeEmail.toLowerCase() !== user.email.toLowerCase()) {
        throw new AuthorizationError(
          "This invitation was issued for a different email address.",
          403,
          "FORBIDDEN"
        );
      }

      const claimed = await tx.organizationInvitation.updateMany({
        where: {
          id: inv.id,
          acceptedAt: null,
          revokedAt: null,
          expiresAt: { gt: now },
        },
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
        title: "Agency Invitation Accepted",
        body: `${user.fullName} (${user.email}) accepted your invitation and joined ${inv.organization.name} as ${AGENCY_ROLE_LABELS[inv.intendedRole as AgencyRoleValue].label}.`,
        actionUrl: "/dashboard/broker/agency/team",
        metadata: { organizationId: inv.organizationId, memberUserId: user.id },
        tx,
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          organizationId: inv.organizationId,
          action: "agency.invitation.accept",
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
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );
}

export async function updateAgencyMember(
  actor: AuthorizationActor | null,
  agencyId: string,
  memberId: string,
  rawInput: unknown
) {
  const { user, organization, role: callerRole } = await requireAgencyMembership(
    actor,
    agencyId,
    { minRoles: ["OWNER", "ADMIN", "MANAGER"] }
  );
  const input = agencyMemberUpdateSchema.parse(rawInput);

  return prisma.$transaction(
    async (tx) => {
      const target = await tx.organizationMembership.findFirst({
        where: { id: memberId, organizationId: organization.id },
        include: { user: { select: { id: true, fullName: true } } },
      });
      if (!target) {
        throw new PropertyNotFoundError("Agency team member was not found.");
      }

      if (target.role === "OWNER") {
        throw new AuthorizationError(
          "The Principal Agency Owner cannot be demoted or removed through member controls.",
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
        (target.role === "ADMIN" || target.role === "MANAGER" || input.role === "ADMIN")
      ) {
        throw new AuthorizationError(
          "Agency managers may only update Agents and Viewer staff.",
          403,
          "FORBIDDEN"
        );
      }

      const nextStatus = input.status ?? target.status;
      const updated = await tx.organizationMembership.update({
        where: { id: target.id },
        data: {
          ...(input.role ? { role: input.role as OrganizationRole } : {}),
          ...(input.status ? { status: input.status } : {}),
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.reraAgentNo !== undefined ? { reraAgentNo: input.reraAgentNo } : {}),
        },
        select: { id: true, role: true, status: true, userId: true },
      });

      let revokedAssignments = 0;
      let transferredToUserId: string | null = null;
      if (nextStatus === "SUSPENDED" || nextStatus === "REVOKED") {
        const now = new Date();
        if (input.transferToUserId) {
          if (input.transferToUserId === target.userId) {
            throw new PropertyValidationError(
              "Cannot transfer assignments to the member being suspended or removed."
            );
          }
          const replacement = await tx.organizationMembership.findFirst({
            where: {
              organizationId: organization.id,
              userId: input.transferToUserId,
              status: "ACTIVE",
              role: { in: ["OWNER", "ADMIN", "MANAGER", "AGENT"] },
            },
            select: { userId: true },
          });
          if (!replacement) {
            throw new AuthorizationError(
              "Transfer target must hold an active non-viewer membership inside this agency.",
              403,
              "FORBIDDEN"
            );
          }
          transferredToUserId = replacement.userId;
        }

        const activePropAssignments =
          transferredToUserId && typeof tx.propertyAssignment.findMany === "function"
            ? await tx.propertyAssignment.findMany({
                where: {
                  organizationId: organization.id,
                  assignedToUserId: target.userId,
                  isActive: true,
                },
                select: { propertyId: true },
              })
            : [];
        const activeEnqAssignments =
          transferredToUserId && typeof tx.enquiryAssignment.findMany === "function"
            ? await tx.enquiryAssignment.findMany({
                where: {
                  organizationId: organization.id,
                  assignedToUserId: target.userId,
                  isActive: true,
                },
                select: { enquiryId: true },
              })
            : [];

        const pa = await tx.propertyAssignment.updateMany({
          where: {
            organizationId: organization.id,
            assignedToUserId: target.userId,
            isActive: true,
          },
          data: { isActive: false, unassignedAt: now, unassignedById: user.id },
        });
        const ea = await tx.enquiryAssignment.updateMany({
          where: {
            organizationId: organization.id,
            assignedToUserId: target.userId,
            isActive: true,
          },
          data: { isActive: false, unassignedAt: now },
        });

        if (transferredToUserId) {
          for (const row of activePropAssignments) {
            await tx.propertyAssignment.create({
              data: {
                propertyId: row.propertyId,
                organizationId: organization.id,
                assignedToUserId: transferredToUserId,
                assignedByUserId: user.id,
                isActive: true,
                note: `Transferred following membership ${nextStatus.toLowerCase()}.`,
              },
            });
          }
          for (const row of activeEnqAssignments) {
            await tx.enquiryAssignment.create({
              data: {
                enquiryId: row.enquiryId,
                organizationId: organization.id,
                assignedToUserId: transferredToUserId,
                assignedByUserId: user.id,
                isActive: true,
                note: `Transferred following membership ${nextStatus.toLowerCase()}.`,
              },
            });
          }
        }

        if (tx.lead && typeof tx.lead.updateMany === "function") {
          await tx.lead.updateMany({
            where: {
              organizationId: organization.id,
              assignedAgentId: target.userId,
            },
            data: {
              assignedAgentId: transferredToUserId,
              lastActivityAt: now,
            },
          });
        }

        revokedAssignments = pa.count + ea.count;
      }

      await createUserNotification({
        userId: target.userId,
        type: "SYSTEM_ANNOUNCEMENT",
        title: `Agency Membership Updated — ${organization.name}`,
        body:
          nextStatus !== target.status
            ? `Your membership status in ${organization.name} is now ${nextStatus.replaceAll("_", " ")}.`
            : `Your agency role in ${organization.name} is now ${AGENCY_ROLE_LABELS[updated.role as AgencyRoleValue].label}.`,
        actionUrl: "/dashboard/broker",
        metadata: { organizationId: organization.id, status: updated.status, role: updated.role },
        tx,
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          organizationId: organization.id,
          action: "agency.member.update",
          entityType: "OrganizationMembership",
          entityId: target.id,
          previousState: { role: target.role, status: target.status },
          nextState: {
            role: updated.role,
            status: updated.status,
            revokedAssignments,
            transferredToUserId,
          },
        },
      });

      return { ...updated, revokedAssignments, transferredToUserId };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );
}

export async function listAgencyPropertyAssignments(
  actor: AuthorizationActor | null,
  agencyId?: string
) {
  const { organization, role } = await requireAgencyMembership(actor, agencyId, {
    allowSuspendedRead: true,
  });

  if (!isAgencyManagerRole(role) && role !== "AGENT") {
    throw new AuthorizationError(
      "Assignment workspace is restricted to Owners, Managers, and Agents.",
      403,
      "FORBIDDEN"
    );
  }

  const [properties, agents, history] = await Promise.all([
    prisma.property.findMany({
      where: {
        organizationId: organization.id,
        deletedAt: null,
        ...(role === "AGENT"
          ? {
            assignments: {
              some: { assignedToUserId: actor!.userId!, isActive: true },
            },
          }
          : {}),
      },
      orderBy: [{ updatedAt: "desc" }],
      take: 100,
      select: {
        id: true,
        slug: true,
        referenceCode: true,
        title: true,
        status: true,
        price: true,
        location: { select: { city: true, locality: true } },
        media: {
          where: { mediaType: { in: ["IMAGE", "SITE_PLAN"] } },
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
          take: 1,
          select: { url: true },
        },
        assignments: {
          where: { isActive: true },
          take: 1,
          select: {
            id: true,
            assignedToUserId: true,
            note: true,
            createdAt: true,
            assignedTo: { select: { id: true, fullName: true, email: true } },
          },
        },
      },
    }),
    prisma.organizationMembership.findMany({
      where: {
        organizationId: organization.id,
        status: "ACTIVE",
        role: { in: ["OWNER", "ADMIN", "MANAGER", "AGENT"] },
      },
      select: {
        userId: true,
        role: true,
        user: { select: { fullName: true, email: true } },
      },
    }),
    prisma.propertyAssignment.findMany({
      where: { organizationId: organization.id },
      orderBy: [{ createdAt: "desc" }],
      take: 25,
      select: {
        id: true,
        isActive: true,
        note: true,
        createdAt: true,
        unassignedAt: true,
        property: { select: { id: true, referenceCode: true, title: true } },
        assignedTo: { select: { fullName: true } },
        assignedBy: { select: { fullName: true } },
      },
    }),
  ]);

  return {
    agencyId: organization.id,
    agencyName: organization.name,
    canAssign: isAgencyManagerRole(role) && organization.status !== "SUSPENDED",
    properties: properties.map((p) => ({
      id: p.id,
      slug: p.slug,
      referenceCode: p.referenceCode,
      title: p.title,
      status: p.status,
      price: Number(p.price.toString()),
      city: p.location.city,
      locality: p.location.locality,
      coverImageUrl: p.media[0]?.url ?? null,
      activeAssignment: p.assignments[0]
        ? {
          id: p.assignments[0].id,
          assignedToUserId: p.assignments[0].assignedToUserId,
          assignedToName: p.assignments[0].assignedTo.fullName,
          assignedToEmail: p.assignments[0].assignedTo.email,
          note: p.assignments[0].note,
          assignedAt: p.assignments[0].createdAt.toISOString(),
        }
        : null,
    })),
    eligibleAgents: agents.map((a) => ({
      userId: a.userId,
      fullName: a.user.fullName,
      email: a.user.email,
      role: a.role as AgencyRoleValue,
      roleLabel: AGENCY_ROLE_LABELS[a.role as AgencyRoleValue].label,
    })),
    history: history.map((h) => ({
      id: h.id,
      propertyId: h.property.id,
      referenceCode: h.property.referenceCode,
      propertyTitle: h.property.title,
      assignedToName: h.assignedTo.fullName,
      assignedByName: h.assignedBy.fullName,
      isActive: h.isActive,
      note: h.note,
      createdAt: h.createdAt.toISOString(),
      unassignedAt: h.unassignedAt?.toISOString() ?? null,
    })),
  };
}

export async function assignAgencyPropertyToAgent(
  actor: AuthorizationActor | null,
  agencyId: string,
  rawInput: unknown
) {
  const { user, organization } = await requireAgencyMembership(actor, agencyId, {
    minRoles: ["OWNER", "ADMIN", "MANAGER"],
  });
  const input = propertyAssignmentMutationSchema.parse(rawInput);

  return prisma.$transaction(
    async (tx) => {
      const property = await tx.property.findFirst({
        where: { id: input.propertyId, deletedAt: null },
        select: { id: true, title: true, referenceCode: true, organizationId: true, status: true },
      });

      if (!property || property.organizationId !== organization.id) {
        throw new AuthorizationError(
          "Only properties managed inside your agency can be assigned here.",
          403,
          "FORBIDDEN"
        );
      }

      if (property.status === "ARCHIVED") {
        throw new PropertyValidationError("Cannot assign an archived listing.");
      }

      let assigneeName: string | null = null;
      if (input.assignedToUserId) {
        const assigneeMembership = await tx.organizationMembership.findFirst({
          where: {
            organizationId: organization.id,
            userId: input.assignedToUserId,
            status: "ACTIVE",
            role: { in: ["OWNER", "ADMIN", "MANAGER", "AGENT"] },
          },
          include: { user: { select: { id: true, fullName: true, status: true } } },
        });
        if (!assigneeMembership || assigneeMembership.user.status !== "ACTIVE") {
          throw new AuthorizationError(
            "Selected user is not an active eligible member of this agency.",
            403,
            "FORBIDDEN"
          );
        }
        assigneeName = assigneeMembership.user.fullName;
      }

      const now = new Date();
      await tx.propertyAssignment.updateMany({
        where: { propertyId: property.id, isActive: true },
        data: { isActive: false, unassignedAt: now, unassignedById: user.id },
      });

      let newAssignmentId: string | null = null;
      if (input.assignedToUserId) {
        const created = await tx.propertyAssignment.create({
          data: {
            propertyId: property.id,
            organizationId: organization.id,
            assignedToUserId: input.assignedToUserId,
            assignedByUserId: user.id,
            isActive: true,
            note: input.note ?? null,
          },
          select: { id: true },
        });
        newAssignmentId = created.id;

        await createUserNotification({
          userId: input.assignedToUserId,
          type: "SYSTEM_ANNOUNCEMENT",
          title: "Property Assigned to You",
          body: `${user.fullName} assigned "${property.title}" (${property.referenceCode}) under ${organization.name} to your portfolio.`,
          actionUrl: `/dashboard/broker/properties/${property.id}`,
          metadata: {
            propertyId: property.id,
            organizationId: organization.id,
            assignmentId: created.id,
          },
          tx,
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          organizationId: organization.id,
          action: input.assignedToUserId
            ? "agency.property.assign"
            : "agency.property.unassign",
          entityType: "Property",
          entityId: property.id,
          nextState: {
            assignedToUserId: input.assignedToUserId,
            assigneeName,
            assignmentId: newAssignmentId,
            note: input.note ?? null,
          },
        },
      });

      return {
        propertyId: property.id,
        assignedToUserId: input.assignedToUserId,
        assigneeName,
        assignmentId: newAssignmentId,
      };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );
}

export interface PublicAgencyProfileDto {
  id: string;
  name: string;
  slug: string;
  publicIdentifier: string;
  description: string | null;
  logoUrl: string | null;
  websiteUrl: string | null;
  headquartersCity: string | null;
  establishedYear: number | null;
  isVerifiedAgency: boolean;
  verifiedAt: string | null;
  activeListingsCount: number;
  listings: Array<{
    id: string;
    slug: string;
    title: string;
    price: number;
    priceFrequency: string | null;
    city: string;
    locality: string;
    propertyTypeName: string;
    coverImageUrl: string | null;
  }>;
}

export async function getPublicAgencyProfile(
  slugOrIdentifier: string
): Promise<PublicAgencyProfileDto | null> {
  if (!isDatabaseConfigured() || !slugOrIdentifier.trim()) return null;
  const key = slugOrIdentifier.trim().toLowerCase();

  const org = await prisma.organization.findFirst({
    where: {
      deletedAt: null,
      type: "BROKER_AGENCY",
      status: "VERIFIED",
      OR: [{ slug: key }, { publicIdentifier: key }],
    },
    select: {
      id: true,
      name: true,
      slug: true,
      publicIdentifier: true,
      description: true,
      logoUrl: true,
      websiteUrl: true,
      headquartersCity: true,
      establishedYear: true,
      verifiedAt: true,
    },
  });

  if (!org) return null;

  const listings = await prisma.property.findMany({
    where: { organizationId: org.id, status: "ACTIVE", deletedAt: null },
    orderBy: [{ publishedAt: "desc" }],
    take: 12,
    select: {
      id: true,
      slug: true,
      title: true,
      price: true,
      priceFrequency: true,
      location: { select: { city: true, locality: true } },
      propertyTypeDefinition: { select: { name: true } },
      propertyType: true,
      media: {
        where: { mediaType: { in: ["IMAGE", "SITE_PLAN"] } },
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        take: 1,
        select: { url: true },
      },
    },
  });

  return {
    id: org.id,
    name: org.name,
    slug: org.slug,
    publicIdentifier: org.publicIdentifier ?? org.slug,
    description: org.description,
    logoUrl: org.logoUrl,
    websiteUrl: org.websiteUrl,
    headquartersCity: org.headquartersCity,
    establishedYear: org.establishedYear,
    isVerifiedAgency: true,
    verifiedAt: org.verifiedAt?.toISOString() ?? null,
    activeListingsCount: listings.length,
    listings: listings.map((item) => ({
      id: item.id,
      slug: item.slug,
      title: item.title,
      price: Number(item.price.toString()),
      priceFrequency: item.priceFrequency,
      city: item.location.city,
      locality: item.location.locality,
      propertyTypeName: item.propertyTypeDefinition?.name ?? item.propertyType,
      coverImageUrl: item.media[0]?.url ?? null,
    })),
  };
}
