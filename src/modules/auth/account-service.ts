import { Prisma, type PlatformRole } from "@/lib/db/types";
import { prisma } from "@/lib/db/client";
import { hashOpaqueToken, verifyPassword } from "@/lib/auth/crypto";
import { assertFutureModuleAvailable } from "@/lib/config/launch-mode";
import { normalizePhoneNumber } from "@/validations/auth";
import type { AuthorizationActor } from "@/lib/auth/rbac";
import type { profileUpdateSchema, notificationPreferenceSchema } from "@/validations/auth";
import { AuthServiceError } from "./auth-errors";
import {approveDefaultBrokerAccess} from "./broker-access";

type ProfileInput = typeof profileUpdateSchema._output;
type NotificationInput = typeof notificationPreferenceSchema._output;

const asJson = (value: unknown): Prisma.InputJsonValue => JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;

async function audit(tx: Prisma.TransactionClient, actorId: string, action: string, entityId: string, previous: unknown, next: unknown) {
  await tx.auditLog.create({ data: {
    actorId, action, entityType: "User", entityId,
    previousState: previous === null ? Prisma.DbNull : asJson(previous),
    nextState: next === null ? Prisma.DbNull : asJson(next),
  } });
}

function requireUserId(actor: AuthorizationActor) {
  if (!actor.userId) throw new AuthServiceError("UNAUTHENTICATED", "Sign in to continue.", 401);
  return actor.userId;
}

export async function getOwnAccount(actor: AuthorizationActor) {
  const userId = requireUserId(actor);
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: {
      id: true, email: true, phone: true, fullName: true, avatarUrl: true, status: true,
      emailVerifiedAt: true, phoneVerifiedAt: true, createdAt: true, lastLoginAt: true,
      profile: true, ownerProfile: true, brokerProfile: true, builderProfile: true,
      roleAssignments: { where: { status: { not: "REVOKED" } }, select: { role: true, status: true } },
      businessVerification: { select: { type: true, status: true, submittedAt: true, reviewedAt: true, decisionReason: true } },
      notificationPreferences: true,
    },
  });
  if (!user) throw new AuthServiceError("ACCOUNT_UNAVAILABLE", "This account is not available.", 404);
  return user;
}

export async function updateOwnProfile(actor: AuthorizationActor, input: ProfileInput) {
  const userId = requireUserId(actor);
  await prisma.$transaction(async (tx) => {
    const previous = await tx.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { fullName: true, profile: true, ownerProfile: true, brokerProfile: true, builderProfile: true },
    });
    if (!previous) throw new AuthServiceError("ACCOUNT_UNAVAILABLE", "This account is not available.", 404);
    const accountType = (await tx.userProfile.findUnique({ where: { userId }, select: { accountType: true } }))?.accountType ?? "BUYER";
    const businessDetailsChanged = accountType === "BROKER"
      ? Boolean(previous.brokerProfile && [
          previous.brokerProfile.agencyName !== (input.agencyName || null),
          previous.brokerProfile.businessEmail !== (input.businessEmail || null),
          previous.brokerProfile.businessPhone !== (input.businessPhone ? normalizePhoneNumber(input.businessPhone) : null),
          previous.brokerProfile.city !== (input.brokerCity || null),
          previous.brokerProfile.reraRegistrationNo !== (input.reraRegistrationNo || null),
        ].some(Boolean))
      : accountType === "BUILDER" && Boolean(previous.builderProfile && [
          previous.builderProfile.companyName !== (input.companyName || null),
          previous.builderProfile.authorizedRepresentative !== (input.authorizedRepresentative || null),
          previous.builderProfile.companyEmail !== (input.businessEmail || null),
          previous.builderProfile.contactPhone !== (input.businessPhone ? normalizePhoneNumber(input.businessPhone) : null),
          previous.builderProfile.registeredBusinessName !== (input.registeredBusinessName || null),
          JSON.stringify(previous.builderProfile.operatingCities ?? []) !== JSON.stringify(input.operatingCities ?? []),
          previous.builderProfile.reraRegistrationNo !== (input.reraRegistrationNo || null),
        ].some(Boolean));
    await tx.user.update({ where: { id: userId }, data: { fullName: input.fullName } });
    await tx.userProfile.upsert({
      where: { userId }, create: { userId, accountType, preferredCity: input.preferredCity || null },
      update: { preferredCity: input.preferredCity || null },
    });
    if (accountType === "OWNER") {
      await tx.ownerProfile.upsert({ where: { userId }, create: { userId, preferredCity: input.preferredCity || null, ownershipType: input.ownershipType || null }, update: { preferredCity: input.preferredCity || null, ownershipType: input.ownershipType || null } });
    }
    if (accountType === "BROKER") {
      await tx.brokerProfile.upsert({ where: { userId }, create: { userId, agencyName: input.agencyName || null, businessEmail: input.businessEmail || null, businessPhone: input.businessPhone ? normalizePhoneNumber(input.businessPhone) : null, city: input.brokerCity || null, reraRegistrationNo: input.reraRegistrationNo || null }, update: { agencyName: input.agencyName || null, businessEmail: input.businessEmail || null, businessPhone: input.businessPhone ? normalizePhoneNumber(input.businessPhone) : null, city: input.brokerCity || null, reraRegistrationNo: input.reraRegistrationNo || null } });
    }
    if (accountType === "BUILDER") {
      await tx.builderProfile.upsert({ where: { userId }, create: { userId, companyName: input.companyName || null, authorizedRepresentative: input.authorizedRepresentative || null, companyEmail: input.businessEmail || null, contactPhone: input.businessPhone ? normalizePhoneNumber(input.businessPhone) : null, registeredBusinessName: input.registeredBusinessName || null, operatingCities: input.operatingCities ? asJson(input.operatingCities) : Prisma.JsonNull, reraRegistrationNo: input.reraRegistrationNo || null }, update: { companyName: input.companyName || null, authorizedRepresentative: input.authorizedRepresentative || null, companyEmail: input.businessEmail || null, contactPhone: input.businessPhone ? normalizePhoneNumber(input.businessPhone) : null, registeredBusinessName: input.registeredBusinessName || null, operatingCities: input.operatingCities ? asJson(input.operatingCities) : Prisma.JsonNull, reraRegistrationNo: input.reraRegistrationNo || null } });
    }
    if(businessDetailsChanged&&accountType==="BROKER")await approveDefaultBrokerAccess(tx,userId,"account_profile_update");
    if (businessDetailsChanged && accountType === "BUILDER") {
      const now = new Date();
      await tx.businessVerification.updateMany({ where: { userId, type: accountType }, data: { status: "NOT_SUBMITTED", submittedAt: null, reviewedAt: null, reviewedById: null, decisionReason: null } });
      await tx.roleAssignment.updateMany({ where: { userId, role: accountType, status: "ACTIVE" }, data: { status: "REVOKED", revokedAt: now } });
      await tx.authenticationSession.updateMany({ where: { userId, activeRole: accountType, revokedAt: null }, data: { revokedAt: now } });
      const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { roles: true } });
      await tx.user.update({ where: { id: userId }, data: { roles: user.roles.filter((role) => role !== accountType) } });
    }
    await audit(tx, userId, "account.profile.update", userId, null, { changedFields: Object.keys(input), businessReviewReset: businessDetailsChanged && accountType === "BUILDER" });
  });
}

export async function updateNotificationPreferences(actor: AuthorizationActor, input: NotificationInput) {
  const userId = requireUserId(actor);
  return prisma.userNotificationPreference.upsert({
    where: { userId }, create: { userId, ...input }, update: input,
    select: { emailEnquiries: true, emailSavedSearches: true, productUpdates: true, securityAlerts: true },
  });
}

export async function listOwnSessions(actor: AuthorizationActor, currentToken: string | null) {
  const userId = requireUserId(actor);
  const currentHash = currentToken ? hashOpaqueToken(currentToken) : null;
  const sessions = await prisma.authenticationSession.findMany({
    where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { lastSeenAt: "desc" },
    select: { id: true, activeRole: true, persistent: true, createdAt: true, lastSeenAt: true, expiresAt: true, userAgent: true, tokenHash: true },
  });
  return sessions.map(({ tokenHash, ...session }) => ({ ...session, current: tokenHash === currentHash }));
}

export async function revokeOwnSession(actor: AuthorizationActor, sessionId: string) {
  const userId = requireUserId(actor);
  const result = await prisma.authenticationSession.updateMany({ where: { id: sessionId, userId, revokedAt: null }, data: { revokedAt: new Date() } });
  if (!result.count) throw new AuthServiceError("SESSION_NOT_FOUND", "That session is no longer active.", 404);
  await prisma.auditLog.create({ data: { actorId: userId, action: "auth.session.revoke", entityType: "AuthenticationSession", entityId: sessionId, nextState: { revoked: true } } });
}

export async function selectActiveRole(actor: AuthorizationActor, currentToken: string | null, role: PlatformRole) {
  const userId = requireUserId(actor);
  if ((role === "OWNER" || role === "BROKER" || role === "AGENCY_ADMIN") && (actor.roles.includes("OWNER") && (actor.roles.includes("BROKER") || actor.roles.includes("AGENCY_ADMIN")))) throw new AuthServiceError("ACCOUNT_TYPE_CONFLICT","Your listing roles require administrator review. Switching listing identities is disabled.",409);
  if (!(actor.roles as readonly string[]).includes(role)) throw new AuthServiceError("ROLE_NOT_ASSIGNED", "That role is not active on this account.", 403);
  if (!currentToken) throw new AuthServiceError("UNAUTHENTICATED", "Sign in to continue.", 401);
  const tokenHash = hashOpaqueToken(currentToken);
  await prisma.$transaction(async (tx) => {
    const updated = await tx.authenticationSession.updateMany({ where: { tokenHash, userId, revokedAt: null, expiresAt: { gt: new Date() } }, data: { activeRole: role } });
    if (updated.count !== 1) throw new AuthServiceError("SESSION_NOT_FOUND", "This session has expired.", 401);
    await audit(tx, userId, "auth.role.select", userId, { activeRole: actor.activeRole ?? null }, { activeRole: role });
  });
}

export async function submitBusinessVerification(actor: AuthorizationActor) {
  const userId = requireUserId(actor);
  const profile = await prisma.userProfile.findUnique({ where: { userId }, select: { accountType: true } });
  if (!profile || (profile.accountType !== "BROKER" && profile.accountType !== "BUILDER")) {
    throw new AuthServiceError("NOT_A_BUSINESS_ACCOUNT", "Business verification is only available for broker and builder accounts.", 400);
  }
  const type = profile.accountType;
  return prisma.$transaction(async (tx) => {
    const details = type === "BROKER"
      ? await tx.brokerProfile.findUnique({ where: { userId }, select: { agencyName: true, businessEmail: true, businessPhone: true, city: true, reraRegistrationNo: true } })
      : await tx.builderProfile.findUnique({ where: { userId }, select: { companyName: true, authorizedRepresentative: true, companyEmail: true, contactPhone: true, registeredBusinessName: true, operatingCities: true, reraRegistrationNo: true } });
    const valid = type === "BROKER"
      ? Boolean(details && "city" in details && details.city && details.businessPhone)
      : Boolean(details && "companyName" in details && details.companyName && details.authorizedRepresentative && details.companyEmail && details.contactPhone && details.registeredBusinessName && Array.isArray(details.operatingCities) && details.operatingCities.length > 0);
    if (!valid) throw new AuthServiceError("PROFILE_INCOMPLETE", "Complete the required business profile details before submitting for review.", 400);
    if(type==="BROKER"){
      const result=await approveDefaultBrokerAccess(tx,userId,"business_profile_submission");
      if(!result.approved)throw new AuthServiceError(result.reason??"BROKER_ACCESS_RESTRICTED","Broker access is restricted on this account. Contact support.",403);
      return tx.businessVerification.findUniqueOrThrow({where:{userId_type:{userId,type:"BROKER"}},select:{id:true,status:true,submittedAt:true,type:true}});
    }
    const verification = await tx.businessVerification.upsert({
      where: { userId_type: { userId, type } },
      create: { userId, type, status: "PENDING_REVIEW", details: asJson(details), submittedAt: new Date() },
      update: { status: "PENDING_REVIEW", details: asJson(details), submittedAt: new Date(), reviewedAt: null, reviewedById: null, decisionReason: null },
      select: { id: true, status: true, submittedAt: true, type: true },
    });
    await audit(tx, userId, "business.verification.submit", verification.id, null, { type, status: verification.status });
    return verification;
  });
}

export interface AccountPrivacySummaryDto {
  userId: string;
  email: string;
  emailVerified: boolean;
  phoneMasked: string | null;
  phoneVerified: boolean;
  status: string;
  accountType: string;
  activeRoles: string[];
  createdAt: string;
  lastLoginAt: string | null;
  termsAcceptedAt: string | null;
  preferences: {
    emailEnquiries: boolean;
    emailSavedSearches: boolean;
    productUpdates: boolean;
    securityAlerts: boolean;
  };
  dataFootprint: {
    activeSessions: number;
    savedProperties: number;
    savedSearches: number;
    submittedEnquiries: number;
    ownedProperties: number;
    consentRecords: number;
  };
  privacyPolicyNote: string;
}

function maskPhoneForSummary(phone: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "****";
  return `${"*".repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

/**
 * Returns a strict user-scoped privacy & data transparency overview (BE-07 Phase 39).
 * Never leaks other users' data or private CRM notes.
 */
export async function getAccountPrivacySummary(
  actor: AuthorizationActor
): Promise<AccountPrivacySummaryDto> {
  const userId = requireUserId(actor);
  assertFutureModuleAvailable(actor, "Account Privacy & Data Controls");

  const [
    user,
    activeSessions,
    savedProperties,
    savedSearches,
    submittedEnquiries,
    ownedProperties,
    consentRecords,
  ] = await Promise.all([
    prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: {
        id: true,
        email: true,
        phone: true,
        status: true,
        emailVerifiedAt: true,
        phoneVerifiedAt: true,
        createdAt: true,
        lastLoginAt: true,
        profile: { select: { accountType: true, termsAcceptedAt: true } },
        roleAssignments: { where: { status: "ACTIVE" }, select: { role: true } },
        notificationPreferences: {
          select: {
            emailEnquiries: true,
            emailSavedSearches: true,
            productUpdates: true,
            securityAlerts: true,
          },
        },
      },
    }),
    prisma.authenticationSession.count({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    }),
    prisma.savedProperty.count({ where: { userId } }),
    prisma.savedSearch.count({ where: { userId, isActive: true } }),
    prisma.enquiry.count({ where: { senderId: userId } }),
    prisma.property.count({
      where: { OR: [{ ownerId: userId }, { listedById: userId }], deletedAt: null },
    }),
    prisma.contactConsentRecord.count({ where: { userId } }),
  ]);

  if (!user) {
    throw new AuthServiceError("ACCOUNT_UNAVAILABLE", "This account is not available.", 404);
  }

  return {
    userId: user.id,
    email: user.email,
    emailVerified: Boolean(user.emailVerifiedAt),
    phoneMasked: maskPhoneForSummary(user.phone),
    phoneVerified: Boolean(user.phoneVerifiedAt),
    status: user.status,
    accountType: user.profile?.accountType ?? "BUYER",
    activeRoles: user.roleAssignments.map((r) => r.role),
    createdAt: user.createdAt.toISOString(),
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    termsAcceptedAt: user.profile?.termsAcceptedAt?.toISOString() ?? null,
    preferences: user.notificationPreferences ?? {
      emailEnquiries: true,
      emailSavedSearches: true,
      productUpdates: false,
      securityAlerts: true,
    },
    dataFootprint: {
      activeSessions,
      savedProperties,
      savedSearches,
      submittedEnquiries,
      ownedProperties,
      consentRecords,
    },
    privacyPolicyNote:
      "property25 stores only account records, saved resources, and enquiry consents necessary to operate platform features. Phone numbers remain unverified unless confirmed through an authorized verification provider. Security audit records and historical listing logs are retained in accordance with platform retention policies.",
  };
}

/**
 * Self-service Account Deactivation (BE-07 Phase 40).
 * - Requires password re-authentication.
 * - Blocks Super Admin/Admin self-lockout through customer settings.
 * - Sets status to DEACTIVATED and revokes all active sessions & pending auth tokens immediately.
 * - Preserves owned property listings and audit logs intact without destructive deletion.
 */
export async function deactivateOwnAccount(
  actor: AuthorizationActor,
  input: { currentPassword: string; reason?: string | null }
): Promise<{ deactivated: true; sessionsRevoked: number; preservedPropertiesCount: number }> {
  const userId = requireUserId(actor);
  assertFutureModuleAvailable(actor, "Account Lifecycle & Deactivation");

  if (actor.roles.includes("SUPER_ADMIN") || actor.roles.includes("ADMIN")) {
    throw new AuthServiceError(
      "FORBIDDEN",
      "Administrator accounts cannot be self-deactivated through customer account settings.",
      403
    );
  }

  const user = await prisma.user.findFirst({
    where: { id: userId, status: "ACTIVE", deletedAt: null },
    select: { id: true, passwordHash: true, status: true },
  });
  if (!user || !(await verifyPassword(input.currentPassword, user.passwordHash))) {
    throw new AuthServiceError(
      "REAUTHENTICATION_FAILED",
      "Current password is incorrect. Account was not deactivated.",
      403
    );
  }

  return prisma.$transaction(async (tx) => {
    const now = new Date();
    await tx.user.update({
      where: { id: user.id },
      data: { status: "DEACTIVATED" },
    });

    const revoked = await tx.authenticationSession.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: now },
    });

    await tx.authToken.updateMany({
      where: { userId: user.id, consumedAt: null },
      data: { consumedAt: now },
    });

    // Preserve owned listings intact — never hard-delete live property inventory on deactivation
    const preservedPropertiesCount = await tx.property.count({
      where: { OR: [{ ownerId: user.id }, { listedById: user.id }], deletedAt: null },
    });

    await audit(tx, user.id, "account.deactivate", user.id, { status: user.status }, {
      status: "DEACTIVATED",
      sessionsRevoked: revoked.count,
      preservedPropertiesCount,
      reason: input.reason?.trim().slice(0, 240) || null,
    });

    return {
      deactivated: true as const,
      sessionsRevoked: revoked.count,
      preservedPropertiesCount,
    };
  });
}

