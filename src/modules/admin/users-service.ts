import { Prisma, type PlatformRole, type BusinessVerificationStatus } from "@/lib/db/types";
import { prisma } from "@/lib/db/client";
import { assertPermission, type AuthorizationActor } from "@/lib/auth/session";
import type { AdminUserQueryInput } from "@/validations/auth";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import { createUserNotification } from "@/modules/notifications/service";

const asJson = (value: unknown): Prisma.InputJsonValue => JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;

function requireActor(actor: AuthorizationActor, permission: "admin:view_users" | "admin:suspend_users" | "admin:manage_roles" | "admin:review_business_verifications") {
  assertPermission(actor, permission);
  if (!actor.userId) throw new AuthServiceError("UNAUTHENTICATED", "Sign in to continue.", 401);
  return actor.userId;
}

export async function listAdminUsers(actor: AuthorizationActor, query: AdminUserQueryInput) {
  requireActor(actor, "admin:view_users");
  const where: Prisma.UserWhereInput = {
    deletedAt: null,
    ...(query.status ? { status: query.status } : {}),
    ...(query.role ? { roleAssignments: { some: { role: query.role, status: "ACTIVE" } } } : {}),
    ...(query.verificationStatus ? { businessVerification: { some: { status: query.verificationStatus as BusinessVerificationStatus } } } : {}),
    ...(query.query ? { OR: [
      { fullName: { contains: query.query, mode: "insensitive" } },
      { email: { contains: query.query, mode: "insensitive" } },
      { phone: { contains: query.query } },
      { id: { contains: query.query, mode: "insensitive" } },
    ] } : {}),
  };
  const [total, users] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where, orderBy: { createdAt: "desc" }, skip: (query.page - 1) * query.pageSize, take: query.pageSize,
      select: {
        id: true, fullName: true, email: true, phone: true, status: true, emailVerifiedAt: true, createdAt: true, lastLoginAt: true,
        roleAssignments: { select: { role: true, status: true } },
        businessVerification: { select: { type: true, status: true, submittedAt: true, reviewedAt: true } },
      },
    }),
  ]);
  return { users, total, page: query.page, pageSize: query.pageSize, totalPages: Math.ceil(total / query.pageSize) };
}

export async function getAdminUser(actor: AuthorizationActor, id: string) {
  requireActor(actor, "admin:view_users");
  const user = await prisma.user.findFirst({
    where: { id, deletedAt: null },
    select: {
      id: true, fullName: true, email: true, phone: true, status: true, emailVerifiedAt: true, phoneVerifiedAt: true, createdAt: true, lastLoginAt: true,
      profile: true, ownerProfile: true, brokerProfile: true, builderProfile: true,
      roleAssignments: { orderBy: { assignedAt: "asc" }, select: { id: true, role: true, status: true, assignedAt: true, revokedAt: true } },
      businessVerification: { select: { id: true, type: true, status: true, details: true, submittedAt: true, reviewedAt: true, decisionReason: true, reviewedBy: { select: { id: true, fullName: true, email: true } } } },
      authSessions: { where: { revokedAt: null, expiresAt: { gt: new Date() } }, orderBy: { lastSeenAt: "desc" }, select: { id: true, activeRole: true, createdAt: true, lastSeenAt: true, expiresAt: true, userAgent: true } },
    },
  });
  if (!user) throw new AuthServiceError("USER_NOT_FOUND", "That account was not found.", 404);
  return user;
}

async function keepSuperAdminAccess(tx: Prisma.TransactionClient, targetUserId: string, action: "suspend" | "revoke") {
  const targetHasSuperAdmin = await tx.roleAssignment.findFirst({ where: { userId: targetUserId, role: "SUPER_ADMIN", status: "ACTIVE" }, select: { id: true } });
  if (!targetHasSuperAdmin) return;
  const activeCount = await tx.roleAssignment.count({ where: { role: "SUPER_ADMIN", status: "ACTIVE", user: { status: "ACTIVE", deletedAt: null } } });
  if (activeCount <= 1) throw new AuthServiceError("LAST_SUPER_ADMIN", `The last active super administrator cannot be ${action}d.`, 409);
}

export async function setAdminUserStatus(actor: AuthorizationActor, targetUserId: string, status: "ACTIVE" | "SUSPENDED") {
  const actorId = requireActor(actor, "admin:suspend_users");
  if (actorId === targetUserId) throw new AuthServiceError("SELF_ADMIN_ACTION", "You cannot change your own account status here.", 400);
  await prisma.$transaction(async (tx) => {
    const user = await tx.user.findFirst({ where: { id: targetUserId, deletedAt: null }, select: { id: true, status: true, emailVerifiedAt: true } });
    if (!user) throw new AuthServiceError("USER_NOT_FOUND", "That account was not found.", 404);
    if (status === "ACTIVE" && !user.emailVerifiedAt) throw new AuthServiceError("EMAIL_NOT_VERIFIED", "The user's email must be verified before activation.", 409);
    if (status === "SUSPENDED") await keepSuperAdminAccess(tx, targetUserId, "suspend");
    await tx.user.update({ where: { id: targetUserId }, data: { status } });
    if (status === "SUSPENDED") {
      const now = new Date();
      await tx.authenticationSession.updateMany({ where: { userId: targetUserId, revokedAt: null }, data: { revokedAt: now } });
      await tx.authToken.updateMany({ where: { userId: targetUserId, consumedAt: null }, data: { consumedAt: now } });
    }
    await tx.auditLog.create({ data: { actorId, action: `admin.user.${status.toLowerCase()}`, entityType: "User", entityId: targetUserId, previousState: { status: user.status }, nextState: { status } } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function setAdminUserRole(actor: AuthorizationActor, targetUserId: string, role: Exclude<PlatformRole, "GUEST">, assigned: boolean) {
  const actorId = requireActor(actor, "admin:manage_roles");
  if (actorId === targetUserId) throw new AuthServiceError("SELF_ADMIN_ACTION", "You cannot change your own roles here.", 400);
  await prisma.$transaction(async (tx) => {
    const user = await tx.user.findFirst({ where: { id: targetUserId, deletedAt: null }, select: { id: true, roles: true, status: true, emailVerifiedAt: true } });
    if (!user) throw new AuthServiceError("USER_NOT_FOUND", "That account was not found.", 404);
    if (assigned && (user.status !== "ACTIVE" || !user.emailVerifiedAt)) throw new AuthServiceError("ACCOUNT_NOT_ACTIVE", "Only active, email-verified accounts can receive a platform role.", 409);
    if ((role === "BROKER" || role === "BUILDER") && assigned) {
      const verification = await tx.businessVerification.findUnique({ where: { userId_type: { userId: targetUserId, type: role } }, select: { status: true } });
      if (verification?.status !== "VERIFIED") throw new AuthServiceError("BUSINESS_ROLE_REQUIRES_APPROVAL", "Broker and builder access can only be granted after business verification is approved.", 409);
    }
    if (role === "SUPER_ADMIN" && !assigned) await keepSuperAdminAccess(tx, targetUserId, "revoke");
    const now = new Date();
    await tx.roleAssignment.upsert({
      where: { userId_role: { userId: targetUserId, role } },
      create: { userId: targetUserId, role, status: assigned ? "ACTIVE" : "REVOKED", assignedById: assigned ? actorId : null, ...(assigned ? {} : { revokedAt: now }) },
      update: assigned ? { status: "ACTIVE", assignedById: actorId, assignedAt: now, revokedAt: null } : { status: "REVOKED", revokedAt: now },
    });
    const legacyRoles = new Set<Exclude<PlatformRole, "GUEST">>(user.roles.filter((item): item is Exclude<PlatformRole, "GUEST"> => item !== "GUEST"));
    if (assigned) legacyRoles.add(role);
    else legacyRoles.delete(role);
    await tx.user.update({ where: { id: targetUserId }, data: { roles: [...legacyRoles] } });
    if (!assigned) await tx.authenticationSession.updateMany({ where: { userId: targetUserId, activeRole: role, revokedAt: null }, data: { revokedAt: now } });
    await tx.auditLog.create({ data: { actorId, action: assigned ? "admin.user.role.assign" : "admin.user.role.revoke", entityType: "User", entityId: targetUserId, previousState: asJson(user.roles), nextState: asJson([...legacyRoles]) } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function decideBusinessVerification(actor: AuthorizationActor, verificationId: string, decision: "VERIFIED" | "REJECTED" | "SUSPENDED", reason: string) {
  const actorId = requireActor(actor, "admin:review_business_verifications");
  const verification = await prisma.businessVerification.findUnique({ where: { id: verificationId }, select: { id: true, userId: true, type: true, status: true } });
  if (!verification) throw new AuthServiceError("VERIFICATION_NOT_FOUND", "That verification request was not found.", 404);
  if (verification.userId === actorId) throw new AuthServiceError("SELF_ADMIN_ACTION", "You cannot review your own business verification.", 400);
  if (verification.status !== "PENDING_REVIEW") throw new AuthServiceError("VERIFICATION_NOT_PENDING", "Only pending verification requests can be reviewed.", 409);
  await prisma.$transaction(async (tx) => {
    const now = new Date();
    const result = await tx.businessVerification.updateMany({ where: { id: verificationId, status: "PENDING_REVIEW" }, data: { status: decision, reviewedAt: now, reviewedById: actorId, decisionReason: reason || null } });
    if (result.count !== 1) throw new AuthServiceError("VERIFICATION_NOT_PENDING", "This request has already been reviewed.", 409);
    const assignmentStatus = decision === "VERIFIED" ? "ACTIVE" : "REVOKED";
    await tx.roleAssignment.upsert({
      where: { userId_role: { userId: verification.userId, role: verification.type } },
      create: { userId: verification.userId, role: verification.type, status: assignmentStatus, assignedById: decision === "VERIFIED" ? actorId : null, ...(decision === "VERIFIED" ? {} : { revokedAt: now }) },
      update: decision === "VERIFIED" ? { status: "ACTIVE", assignedById: actorId, assignedAt: now, revokedAt: null } : { status: "REVOKED", revokedAt: now },
    });
    const user = await tx.user.findUniqueOrThrow({ where: { id: verification.userId }, select: { roles: true } });
    const roles = new Set<Exclude<PlatformRole, "GUEST">>(user.roles.filter((role): role is Exclude<PlatformRole, "GUEST"> => role !== "GUEST"));
    if (decision === "VERIFIED") roles.add(verification.type);
    else roles.delete(verification.type);
    await tx.user.update({ where: { id: verification.userId }, data: { roles: [...roles] } });
    if (decision === "VERIFIED") await tx.authenticationSession.updateMany({ where: { userId: verification.userId, revokedAt: null }, data: { activeRole: verification.type } });
    await tx.auditLog.create({ data: { actorId, action: `admin.business_verification.${decision.toLowerCase()}`, entityType: "BusinessVerification", entityId: verificationId, previousState: { status: verification.status }, nextState: { status: decision, reason: reason || null } } });
    await createUserNotification({
      userId: verification.userId,
      type: "SYSTEM_ANNOUNCEMENT",
      title:
        decision === "VERIFIED"
          ? `${verification.type} Verification Approved`
          : `${verification.type} Verification ${decision.replaceAll("_", " ")}`,
      body:
        decision === "VERIFIED"
          ? `Your ${verification.type.toLowerCase()} account verification has been approved on property25.`
          : `Your ${verification.type.toLowerCase()} verification status changed to ${decision}${reason ? `: ${reason}` : "."}`,
      actionUrl: verification.type === "BROKER" ? "/dashboard/broker" : "/dashboard/builder",
      metadata: { verificationId, type: verification.type, decision },
      tx,
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function listBusinessVerifications(actor: AuthorizationActor) {
  requireActor(actor, "admin:review_business_verifications");
  return prisma.businessVerification.findMany({
    where: { status: "PENDING_REVIEW" }, orderBy: { submittedAt: "asc" }, take: 200,
    select: { id: true, type: true, status: true, submittedAt: true, details: true, user: { select: { id: true, fullName: true, email: true, phone: true } } },
  });
}

