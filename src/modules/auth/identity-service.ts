import { verifiedPhoneSchema } from "@/modules/accounts/phone";
import { capturePotentialLead } from "@/modules/accounts/leads";
import { isPublicLaunchMode } from "@/lib/config/launch-mode";
import { Prisma, type PlatformRole } from "@/lib/db/types";
import { prisma } from "@/lib/db/client";
import { isAdminConsoleRoleList } from "@/lib/config/launch-mode";
import { createOpaqueToken, getAuthSecret, hashOpaqueToken, hashPassword, verifyPassword } from "@/lib/auth/crypto";
import { deliverAuthEmail, getAuthBaseUrl, getEmailConfigurationStatus } from "@/modules/auth/email";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import { isFeatureEnabledServer } from "@/modules/features/service";
import { safeRedirectPath, normalizePhoneNumber, type RegistrationInput } from "@/validations/auth";
import type { AuthorizationActor } from "@/lib/auth/rbac";
import {defaultBrokerVerification,approveDefaultBrokerAccess} from "./broker-access";

const json = (value: unknown): Prisma.InputJsonValue => JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
const VERIFY_EXPIRY_MS = 24 * 60 * 60 * 1000;
const RESET_EXPIRY_MS = 60 * 60 * 1000;

function rolesForAccount(accountType: RegistrationInput["accountType"]): PlatformRole[] {
  switch (accountType) {
    case "TENANT": return ["BUYER", "TENANT"];
    case "OWNER": return ["BUYER", "OWNER"];
    case "BROKER": return ["BUYER", "BROKER"];
    case "BUILDER": return ["BUYER"];
    default: return ["BUYER"];
  }
}

function assignmentCreates(accountType: RegistrationInput["accountType"]) {
  const assignments: Array<{ role: PlatformRole; status: "ACTIVE" | "PENDING_REVIEW" }> = [
    { role: "BUYER", status: "ACTIVE" },
  ];
  if (accountType === "TENANT") assignments.push({ role: "TENANT", status: "ACTIVE" });
  if (accountType === "OWNER") assignments.push({ role: "OWNER", status: "ACTIVE" });
  if (accountType === "BROKER") assignments.push({ role: "BROKER", status: "ACTIVE" });
  if (accountType === "BUILDER") assignments.push({ role: "BUILDER", status: "PENDING_REVIEW" });
  return assignments;
}

async function writeAuthAudit(
  tx: Prisma.TransactionClient,
  action: string,
  entityType: string,
  entityId: string,
  actorId: string | null,
  previousState: unknown,
  nextState: unknown,
  userAgent?: string | null
) {
  await tx.auditLog.create({
    data: {
      action,
      entityType,
      entityId,
      actorId,
      previousState: previousState === null ? Prisma.DbNull : json(previousState),
      nextState: nextState === null ? Prisma.DbNull : json(nextState),
      userAgent: userAgent?.slice(0, 500) ?? null,
    },
  });
}

async function replaceToken(
  tx: Prisma.TransactionClient,
  userId: string,
  purpose: "VERIFY_EMAIL" | "RESET_PASSWORD" | "CHANGE_EMAIL",
  tokenHash: string,
  expiresAt: Date,
  targetValue?: string
) {
  const now = new Date();
  await tx.authToken.updateMany({
    where: { userId, purpose, consumedAt: null },
    data: { consumedAt: now },
  });
  return tx.authToken.create({ data: { userId, purpose, tokenHash, expiresAt, targetValue: targetValue ?? null } });
}

async function sendVerifyEmail(user: { id: string; email: string; fullName: string }, token: string, origin?: string) {
  const actionUrl = `${getAuthBaseUrl(origin)}/verify-email#token=${encodeURIComponent(token)}`;
  return deliverAuthEmail({
    to: user.email,
    displayName: user.fullName,
    subject: "Verify your property25 email",
    actionLabel: "Verify email address",
    actionUrl,
    purpose: "verify",
  });
}

export async function registerAccount(input: RegistrationInput, options: { origin?: string; userAgent?: string | null } = {}) {
  if (isPublicLaunchMode()) {
    throw new AuthServiceError(
      "PUBLIC_LAUNCH_ADMIN_ONLY",
      "Public account registration is paused. Register for launch updates instead.",
      403
    );
  }
  if (!(await isFeatureEnabledServer("public_account_registration"))) {
    throw new AuthServiceError(
      "PUBLIC_REGISTRATION_DISABLED",
      "Public account registration is not enabled in this release. You can browse properties and submit enquiries without an account.",
      403
    );
  }
  const secret = getAuthSecret();
  const passwordHash = await hashPassword(input.password);
  const email = input.email.trim().toLowerCase();
  const phone = normalizePhoneNumber(input.phone);
  const token = createOpaqueToken();
  const tokenHash = hashOpaqueToken(token, secret);
  const expiresAt = new Date(Date.now() + VERIFY_EXPIRY_MS);
  const roles = rolesForAccount(input.accountType);
  const assignments = assignmentCreates(input.accountType);

  let user: { id: string; email: string; fullName: string };
  try {
    user = await prisma.$transaction(async (tx) => {
      const existingEmail = await tx.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } }, select: { id: true } });
      if (existingEmail) throw new AuthServiceError("ACCOUNT_EXISTS", "An account with those details may already exist. Try signing in.", 409);
      const existingPhone = await tx.user.findFirst({ where: { phone }, select: { id: true } });
      if (existingPhone) throw new AuthServiceError("ACCOUNT_EXISTS", "An account with those details may already exist. Try signing in.", 409);

      const created = await tx.user.create({
        data: {
          email,
          phone,
          fullName: input.fullName,
          passwordHash,
          roles,
          status: "PENDING_VERIFICATION",
          profile: { create: { accountType: input.accountType, preferredCity: input.preferredCity || null, termsAcceptedAt: new Date() } },
          roleAssignments: { create: assignments },
          notificationPreferences: { create: {} },
          ...(input.accountType === "OWNER" ? { ownerProfile: { create: { preferredCity: input.preferredCity || null } } } : {}),
          ...(input.accountType === "BROKER" ? {
            brokerProfile: {
              create: {
                agencyName: input.agencyName || null,
                businessEmail: input.businessEmail || null,
                businessPhone: input.businessPhone ? normalizePhoneNumber(input.businessPhone) : phone,
                city: input.brokerCity,
                reraRegistrationNo: input.reraRegistrationNo || null,
              }
            },
            businessVerification: { create: defaultBrokerVerification({ agencyName: input.agencyName, city: input.brokerCity, businessPhone: input.businessPhone ? normalizePhoneNumber(input.businessPhone) : phone, reraRegistrationNo: input.reraRegistrationNo }) },
          } : {}),
          ...(input.accountType === "BUILDER" ? {
            builderProfile: {
              create: {
                companyName: input.companyName,
                authorizedRepresentative: input.authorizedRepresentative,
                companyEmail: input.businessEmail,
                contactPhone: normalizePhoneNumber(input.businessPhone!),
                registeredBusinessName: input.registeredBusinessName,
                operatingCities: json(input.operatingCities),
                reraRegistrationNo: input.reraRegistrationNo || null,
              }
            },
            businessVerification: { create: { type: "BUILDER", status: "NOT_SUBMITTED" } },
          } : {}),
        },
        select: { id: true, email: true, fullName: true },
      });
      await capturePotentialLead(created.id, "password");
      await replaceToken(tx, created.id, "VERIFY_EMAIL", tokenHash, expiresAt, safeRedirectPath(input.redirectTo));
      await writeAuthAudit(tx, "auth.register", "User", created.id, null, null, {
        accountType: input.accountType,
        roles,
        status: "PENDING_VERIFICATION",
      }, options.userAgent);
      return created;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (error instanceof AuthServiceError) throw error;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AuthServiceError("ACCOUNT_EXISTS", "An account with those details may already exist. Try signing in.", 409);
    }
    throw error;
  }

  const emailDelivery = await sendVerifyEmail(user, token, options.origin);
  return { id: user.id, email: user.email, accountType: input.accountType, emailDelivery };
}

export async function verifyEmailOrContactToken(token: string) {
  const tokenHash = hashOpaqueToken(token);
  const now = new Date();
  const record = await prisma.authToken.findUnique({
    where: { tokenHash },
    select: { id: true, userId: true, purpose: true, targetValue: true, expiresAt: true, consumedAt: true, user: { select: { id: true, email: true, fullName: true, status: true, emailVerifiedAt: true } } },
  });
  if (!record || record.consumedAt || record.expiresAt <= now) throw new AuthServiceError("INVALID_OR_EXPIRED_TOKEN", "This link is invalid or has expired.", 410);

  if (record.purpose === "CHANGE_EMAIL") {
    const targetEmail = record.targetValue?.trim().toLowerCase();
    if (!targetEmail) throw new AuthServiceError("INVALID_OR_EXPIRED_TOKEN", "This link is invalid or has expired.", 410);
    return prisma.$transaction(async (tx) => {
      const collision = await tx.user.findFirst({ where: { email: { equals: targetEmail, mode: "insensitive" }, id: { not: record.userId }, deletedAt: null }, select: { id: true } });
      if (collision) throw new AuthServiceError("EMAIL_ALREADY_USED", "That email address is already associated with an account.", 409);
      const consumed = await tx.authToken.updateMany({ where: { id: record.id, consumedAt: null, expiresAt: { gt: now } }, data: { consumedAt: now } });
      if (consumed.count !== 1) throw new AuthServiceError("INVALID_OR_EXPIRED_TOKEN", "This link is invalid or has expired.", 410);
      const changed = await tx.user.updateMany({ where: { id: record.userId, status: "ACTIVE", deletedAt: null }, data: { email: targetEmail, emailVerifiedAt: now } });
      if (changed.count !== 1) throw new AuthServiceError("ACCOUNT_UNAVAILABLE", "This account is not currently available.", 403);
      await tx.authenticationSession.updateMany({ where: { userId: record.userId, revokedAt: null }, data: { revokedAt: now } });
      await tx.authToken.updateMany({ where: { userId: record.userId, purpose: "CHANGE_EMAIL", consumedAt: null }, data: { consumedAt: now } });
      await writeAuthAudit(tx, "auth.email.change", "User", record.userId, record.userId, { email: record.user.email }, { email: targetEmail });
      return { purpose: "CHANGE_EMAIL" as const, email: targetEmail, requiresLogin: true };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  if (record.purpose !== "VERIFY_EMAIL") throw new AuthServiceError("INVALID_OR_EXPIRED_TOKEN", "This link is invalid or has expired.", 410);
  return prisma.$transaction(async (tx) => {
    const consumed = await tx.authToken.updateMany({ where: { id: record.id, consumedAt: null, expiresAt: { gt: now } }, data: { consumedAt: now } });
    if (consumed.count !== 1) throw new AuthServiceError("INVALID_OR_EXPIRED_TOKEN", "This link is invalid or has expired.", 410);
    const updated = await tx.user.updateMany({
      where: { id: record.userId, status: { in: ["PENDING_VERIFICATION", "ACTIVE"] }, emailVerifiedAt: null, deletedAt: null },
      data: { emailVerifiedAt: now, status: "ACTIVE" },
    });
    if (updated.count !== 1) throw new AuthServiceError("ACCOUNT_UNAVAILABLE", "This account is not currently available for verification.", 403);
    await tx.authToken.updateMany({ where: { userId: record.userId, purpose: "VERIFY_EMAIL", consumedAt: null }, data: { consumedAt: now } });
    await writeAuthAudit(tx, "auth.email.verify", "User", record.userId, record.userId, { emailVerifiedAt: null }, { emailVerifiedAt: now });
    return { purpose: "VERIFY_EMAIL" as const, email: record.user.email, requiresLogin: false, redirectTo: safeRedirectPath(record.targetValue ?? undefined) };
  });
}

let dummyPasswordHash: Promise<string> | null = null;
function getDummyPasswordHash() {
  dummyPasswordHash ??= hashPassword(createOpaqueToken());
  return dummyPasswordHash;
}

async function ensureViewerLoginPhone(user: {id:string;phone:string|null}, raw?: string) {
  if (!raw) throw new AuthServiceError("PHONE_REQUIRED","Add your mobile number to sign in as Property Viewer.",400);
  const phone = verifiedPhoneSchema.parse(raw);
  if (user.phone && verifiedPhoneSchema.parse(user.phone) !== phone) throw new AuthServiceError("PHONE_MISMATCH","Use the mobile number linked to this account. You can update it through phone verification.",403);
  if (!user.phone) {
    if (await prisma.user.findFirst({where:{phone,id:{not:user.id}},select:{id:true}})) throw new AuthServiceError("PHONE_IN_USE","This mobile number is already linked to another account.",409);
    const updated = await prisma.user.updateMany({where:{id:user.id,phone:null,phoneVerifiedAt:null},data:{phone,phoneVerifiedAt:null}});
    if (!updated.count) {
      const current = await prisma.user.findUnique({where:{id:user.id},select:{phone:true}});
      if (!current?.phone || verifiedPhoneSchema.parse(current.phone) !== phone) throw new AuthServiceError("PHONE_CHANGED","The account phone changed. Sign in again with the linked number.",409);
    }
  }
}
export async function authenticateAccount(input: {
  accountIntent?: "VIEWER" | "LISTER";
  phone?: string;
  requiredBroker?: boolean;
  email: string; password: string; rememberMe: boolean;
  userAgent?: string | null; currentToken?: string | null;
}) {
  const secret = getAuthSecret();
  const email = input.email.trim().toLowerCase();
  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" }, deletedAt: null },
    include: {
      profile: { select: { accountType: true } },
      roleAssignments: { where: { status: "ACTIVE" }, select: { role: true } },
    },
  });
  const encodedHash = user?.passwordHash ?? await getDummyPasswordHash();
  const passwordMatches = await verifyPassword(input.password, encodedHash);
  if (!user || !passwordMatches) throw new AuthServiceError("INVALID_CREDENTIALS", "Email or password is incorrect.", 401);
  if (user.status === "PENDING_VERIFICATION" || !user.emailVerifiedAt) {
    throw new AuthServiceError("EMAIL_NOT_VERIFIED", "Verify your email before signing in.", 403);
  }
  if (user.status !== "ACTIVE") throw new AuthServiceError("ACCOUNT_UNAVAILABLE", "This account is not currently available. Contact support.", 403);

  const roles = user.roleAssignments
    .map((item) => item.role)
    .filter((role): role is Exclude<PlatformRole, "GUEST"> => role !== "GUEST");
  if(user.profile?.accountType==="BROKER"&&!roles.includes("BROKER")){const result=await prisma.$transaction(tx=>approveDefaultBrokerAccess(tx,user.id,"password_login"));if(result.approved)roles.push("BROKER");}
  if (!roles.length) throw new AuthServiceError("ACCOUNT_UNAVAILABLE", "This account has no active roles. Contact support.", 403);
  if (isPublicLaunchMode() && !isAdminConsoleRoleList(roles)) {
    throw new AuthServiceError(
      "PUBLIC_LAUNCH_ADMIN_ONLY",
      "Public user accounts are not enabled in this release. Only authorized administrators may sign in.",
      403
    );
  }
  const preferredRole: Record<RegistrationInput["accountType"], Exclude<PlatformRole, "GUEST">> = {
    BUYER: "BUYER", TENANT: "TENANT", OWNER: "OWNER", BROKER: "BROKER", BUILDER: "BUILDER",
  };
  const requested = roles.includes("SUPER_ADMIN") ? "SUPER_ADMIN" : roles.includes("ADMIN") ? "ADMIN" : user.profile?.accountType ? preferredRole[user.profile.accountType] : "BUYER";
  let activeRole = roles.includes(requested) ? requested : roles.includes("BUYER") ? "BUYER" : roles[0]!;
  if (input.requiredBroker) {
    if (!roles.includes("BROKER") && !roles.includes("AGENCY_ADMIN") && user.profile?.accountType !== "BROKER") throw new AuthServiceError("BROKER_ACCESS_REQUIRED", "This account is not registered as a Broker. Register as Broker or activate broker access through onboarding.", 403);
    activeRole = roles.includes("BROKER") ? "BROKER" : roles.includes("AGENCY_ADMIN") ? "AGENCY_ADMIN" : activeRole;
  }
  if (input.accountIntent === "VIEWER" && roles.includes("BUYER") && !isAdminConsoleRoleList(roles)) activeRole = "BUYER";
  if (input.accountIntent === "LISTER" && !roles.some(role => ["BROKER","AGENCY_ADMIN","OWNER","BUILDER","ADMIN","SUPER_ADMIN"].includes(role))) throw new AuthServiceError("LISTER_ACCESS_REQUIRED", "This is a Property Viewer account. Choose Property Viewer to sign in, or register a Broker or Self Owner account to list property.",403);
  if (input.accountIntent === "VIEWER" || (!input.accountIntent && ["BUYER","TENANT"].includes(user.profile?.accountType ?? ""))) await ensureViewerLoginPhone(user,input.phone);
  const rawSessionToken = createOpaqueToken();
  const tokenHash = hashOpaqueToken(rawSessionToken, secret);
  const lifetimeMs = input.rememberMe ? 30 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + lifetimeMs);
  const previousHash = input.currentToken ? hashOpaqueToken(input.currentToken, secret) : null;

  await prisma.$transaction(async (tx) => {
    const now = new Date();
    if (previousHash) await tx.authenticationSession.updateMany({ where: { tokenHash: previousHash, revokedAt: null }, data: { revokedAt: now } });
    await tx.user.update({ where: { id: user.id }, data: { lastLoginAt: now } });
    await tx.authenticationSession.create({
      data: {
        userId: user.id,
        tokenHash,
        activeRole,
        persistent: input.rememberMe,
        expiresAt,
        lastSeenAt: now,
        userAgent: input.userAgent?.slice(0, 500) ?? null,
      },
    });
    await capturePotentialLead(user.id, "password", true);
    await writeAuthAudit(tx, "auth.login", "User", user.id, user.id, null, { activeRole, persistent: input.rememberMe }, input.userAgent);
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  return {
    userId: user.id,
    token: rawSessionToken,
    expiresAt,
    persistent: input.rememberMe,
    activeRole,
    roles,
  };
}

export async function authenticateWithFirebaseGoogle(input: {
  termsAccepted?:boolean;
  accountIntent?: "VIEWER" | "LISTER";
  phone?: string;
  requiredBroker?: boolean;
  accountType?: "BUYER" | "BROKER" | "OWNER";
  email: string;
  fullName?: string | null;
  rememberMe: boolean;
  userAgent?: string | null;
  currentToken?: string | null;
}) {
  const secret = getAuthSecret();
  const email = input.email.trim().toLowerCase();
  const publicRegistrationEnabled = await isFeatureEnabledServer("public_account_registration");

  let user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" }, deletedAt: null },
    include: {
      profile: { select: { accountType: true } },
      roleAssignments: { where: { status: "ACTIVE" }, select: { role: true } },
    },
  });

  if (!user) {
    if (!publicRegistrationEnabled || isPublicLaunchMode()) {
      throw new AuthServiceError(
        "PUBLIC_LAUNCH_ADMIN_ONLY",
        "Public user accounts are not enabled in this release. Only authorized administrators may sign in.",
        403
      );
    }
    if (!input.accountType || (input.accountType === "BUYER" && input.accountIntent !== "VIEWER") || (input.accountType !== "BUYER" && input.accountIntent === "VIEWER")) throw new AuthServiceError("ACCOUNT_TYPE_REQUIRED", "Choose Property Viewer, or Property Lister with Broker or Self Owner to create your account.", 400);
    if (input.accountIntent === "VIEWER" && !input.phone) throw new AuthServiceError("PHONE_REQUIRED","Add your mobile number to sign in with Google.",400);
    if (!input.termsAccepted) throw new AuthServiceError("TERMS_REQUIRED", "Register and accept the account terms before creating a new account with Google.", 400);

    const displayName =
      input.fullName?.trim().slice(0, 120) ||
      email.split("@")[0]?.slice(0, 80) ||
      "property25 Member";
    const randomPasswordHash = await hashPassword(createOpaqueToken());
    const now = new Date();

    user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          fullName: displayName,
          passwordHash: randomPasswordHash,
          ...(input.accountIntent === "VIEWER" ? {phone:verifiedPhoneSchema.parse(input.phone)} : {}),
          roles: rolesForAccount(input.accountType!),
          status: "ACTIVE",
          emailVerifiedAt: now,
          profile: { create: { accountType: input.accountType, termsAcceptedAt:now } },
          roleAssignments: { create: input.accountType ? assignmentCreates(input.accountType) : [{ role: "BUYER", status: "ACTIVE" }] },
          ...(input.accountType === "OWNER" ? { ownerProfile: { create: {} } } : {}),
          ...(input.accountType === "BROKER" ? { brokerProfile: { create: {} }, businessVerification: { create: defaultBrokerVerification() } } : {}),
          notificationPreferences: { create: {} },
        },
        include: {
          profile: { select: { accountType: true } },
          roleAssignments: { where: { status: "ACTIVE" }, select: { role: true } },
        },
      });
      await writeAuthAudit(tx, "auth.register.google", "User", created.id, created.id, null, {
        email,
        provider: "firebase_google",
      });
      return created;
    });
  }

  if(!["ACTIVE","PENDING_VERIFICATION"].includes(user.status))throw new AuthServiceError("ACCOUNT_UNAVAILABLE","This account is not currently available. Contact support.",403);
  if (user.status === "PENDING_VERIFICATION" || !user.emailVerifiedAt) {
    await prisma.user.update({
      where: { id: user.id },
      data: { status: "ACTIVE", emailVerifiedAt: new Date() },
    });
  } else if (user.status !== "ACTIVE") {
    throw new AuthServiceError(
      "ACCOUNT_UNAVAILABLE",
      "This account is not currently available. Contact support.",
      403
    );
  }

  const roles = user.roleAssignments
    .map((item) => item.role)
    .filter((role): role is Exclude<PlatformRole, "GUEST"> => role !== "GUEST");
  if(user.profile?.accountType==="BROKER"&&!roles.includes("BROKER")){const result=await prisma.$transaction(tx=>approveDefaultBrokerAccess(tx,user.id,"google_login"));if(result.approved)roles.push("BROKER");}
  if (!roles.length) {
    throw new AuthServiceError(
      "ACCOUNT_UNAVAILABLE",
      "This account has no active roles. Contact support.",
      403
    );
  }

  if (isPublicLaunchMode() && !isAdminConsoleRoleList(roles)) {
    throw new AuthServiceError(
      "PUBLIC_LAUNCH_ADMIN_ONLY",
      "Public user accounts are not enabled in this release. Only authorized administrators may sign in.",
      403
    );
  }

  const preferredRole: Record<RegistrationInput["accountType"], Exclude<PlatformRole, "GUEST">> = {
    BUYER: "BUYER",
    TENANT: "TENANT",
    OWNER: "OWNER",
    BROKER: "BROKER",
    BUILDER: "BUILDER",
  };
  const requested = roles.includes("SUPER_ADMIN")
    ? "SUPER_ADMIN"
    : roles.includes("ADMIN")
      ? "ADMIN"
      : user.profile?.accountType
        ? preferredRole[user.profile.accountType]
        : "BUYER";
  let activeRole = roles.includes(requested)
    ? requested
    : roles.includes("BUYER")
      ? "BUYER"
      : roles[0]!;

  if (input.requiredBroker) {
    if (!roles.includes("BROKER") && !roles.includes("AGENCY_ADMIN") && user.profile?.accountType !== "BROKER") throw new AuthServiceError("BROKER_ACCESS_REQUIRED", "This account is not registered as a Broker. Register as Broker or activate broker access through onboarding.", 403);
    activeRole = roles.includes("BROKER") ? "BROKER" : roles.includes("AGENCY_ADMIN") ? "AGENCY_ADMIN" : activeRole;
  }
  if (input.accountIntent === "VIEWER" && roles.includes("BUYER") && !isAdminConsoleRoleList(roles)) activeRole = "BUYER";
  if (input.accountIntent === "LISTER" && !roles.some(role => ["BROKER","AGENCY_ADMIN","OWNER","BUILDER","ADMIN","SUPER_ADMIN"].includes(role))) throw new AuthServiceError("LISTER_ACCESS_REQUIRED", "This is a Property Viewer account. Choose Property Viewer to sign in, or register a Broker or Self Owner account to list property.",403);
  if (input.accountIntent === "VIEWER" || (!input.accountIntent && ["BUYER","TENANT"].includes(user.profile?.accountType ?? ""))) await ensureViewerLoginPhone(user,input.phone);
  const rawSessionToken = createOpaqueToken();
  const tokenHash = hashOpaqueToken(rawSessionToken, secret);
  const lifetimeMs = input.rememberMe ? 30 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + lifetimeMs);
  const previousHash = input.currentToken ? hashOpaqueToken(input.currentToken, secret) : null;

  await prisma.$transaction(async (tx) => {
    const now = new Date();
    if (previousHash) {
      await tx.authenticationSession.updateMany({
        where: { tokenHash: previousHash, revokedAt: null },
        data: { revokedAt: now },
      });
    }
    await tx.user.update({ where: { id: user.id }, data: { lastLoginAt: now } });
    await tx.authenticationSession.create({
      data: {
        userId: user.id,
        tokenHash,
        activeRole,
        persistent: input.rememberMe,
        expiresAt,
        lastSeenAt: now,
        userAgent: input.userAgent?.slice(0, 500) ?? null,
      },
    });
    await capturePotentialLead(user.id, "google", true);
    await writeAuthAudit(
      tx,
      "auth.login.google",
      "User",
      user.id,
      user.id,
      null,
      { activeRole, persistent: input.rememberMe, provider: "firebase_google" },
      input.userAgent
    );
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  return {
    userId: user.id,
    token: rawSessionToken,
    expiresAt,
    persistent: input.rememberMe,
    activeRole,
    roles,
  };
}

export async function logoutCurrentSession(rawToken: string | null) {
  if (!rawToken || !/^[A-Za-z0-9_-]{40,60}$/.test(rawToken)) return;
  const tokenHash = hashOpaqueToken(rawToken);
  await prisma.$transaction(async (tx) => {
    const session = await tx.authenticationSession.findFirst({ where: { tokenHash, revokedAt: null }, select: { id: true, userId: true } });
    if (!session) return;
    await tx.authenticationSession.updateMany({ where: { id: session.id, revokedAt: null }, data: { revokedAt: new Date() } });
    await writeAuthAudit(tx, "auth.logout", "User", session.userId, session.userId, null, { sessionId: session.id });
  });
}

export async function resendVerificationEmail(emailValue: string, origin?: string) {
  const email = emailValue.trim().toLowerCase();
  const configured = getEmailConfigurationStatus().configured;
  if (!configured) return;
  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" }, status: { in: ["PENDING_VERIFICATION", "ACTIVE"] }, emailVerifiedAt: null, deletedAt: null },
    select: { id: true, email: true, fullName: true },
  });
  if (!user) return;
  const rawToken = createOpaqueToken();
  await prisma.$transaction(async (tx) => {
    await replaceToken(tx, user.id, "VERIFY_EMAIL", hashOpaqueToken(rawToken), new Date(Date.now() + VERIFY_EXPIRY_MS));
  });
  await sendVerifyEmail(user, rawToken, origin);
}

export async function requestPasswordReset(emailValue: string, origin?: string) {
  const email = emailValue.trim().toLowerCase();
  if (!getEmailConfigurationStatus().configured) return;
  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" }, status: "ACTIVE", emailVerifiedAt: { not: null }, deletedAt: null },
    select: { id: true, email: true, fullName: true },
  });
  if (!user) return;
  const rawToken = createOpaqueToken();
  await prisma.$transaction(async (tx) => {
    await replaceToken(tx, user.id, "RESET_PASSWORD", hashOpaqueToken(rawToken), new Date(Date.now() + RESET_EXPIRY_MS));
  });
  const actionUrl = `${getAuthBaseUrl(origin)}/reset-password#token=${encodeURIComponent(rawToken)}`;
  const status = await deliverAuthEmail({
    to: user.email,
    displayName: user.fullName,
    subject: "Reset your property25 password",
    actionLabel: "Choose a new password",
    actionUrl,
    purpose: "reset",
  });
  if (status === "failed") {
    await prisma.authToken.updateMany({ where: { userId: user.id, purpose: "RESET_PASSWORD", tokenHash: hashOpaqueToken(rawToken), consumedAt: null }, data: { consumedAt: new Date() } });
  }
}

export async function resetAccountPassword(token: string, newPassword: string) {
  const tokenHash = hashOpaqueToken(token);
  const now = new Date();
  const record = await prisma.authToken.findUnique({ where: { tokenHash }, select: { id: true, userId: true, purpose: true, expiresAt: true, consumedAt: true } });
  if (!record || record.purpose !== "RESET_PASSWORD" || record.consumedAt || record.expiresAt <= now) {
    throw new AuthServiceError("INVALID_OR_EXPIRED_TOKEN", "This link is invalid or has expired.", 410);
  }
  const passwordHash = await hashPassword(newPassword);
  await prisma.$transaction(async (tx) => {
    const consumed = await tx.authToken.updateMany({ where: { id: record.id, consumedAt: null, expiresAt: { gt: now } }, data: { consumedAt: now } });
    if (consumed.count !== 1) throw new AuthServiceError("INVALID_OR_EXPIRED_TOKEN", "This link is invalid or has expired.", 410);
    const user = await tx.user.findFirst({ where: { id: record.userId, status: "ACTIVE", emailVerifiedAt: { not: null }, deletedAt: null }, select: { id: true } });
    if (!user) throw new AuthServiceError("ACCOUNT_UNAVAILABLE", "This account is not currently available.", 403);
    await tx.user.update({ where: { id: user.id }, data: { passwordHash } });
    await tx.authenticationSession.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: now } });
    await tx.authToken.updateMany({ where: { userId: user.id, purpose: "RESET_PASSWORD", consumedAt: null }, data: { consumedAt: now } });
    await writeAuthAudit(tx, "auth.password.reset", "User", user.id, user.id, null, { sessionsRevoked: true });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function changeAccountPassword(actor: AuthorizationActor, input: { currentPassword: string; newPassword: string }) {
  if (!actor.userId) throw new AuthServiceError("UNAUTHENTICATED", "Sign in to continue.", 401);
  const user = await prisma.user.findFirst({ where: { id: actor.userId, status: "ACTIVE", deletedAt: null }, select: { id: true, passwordHash: true } });
  if (!user || !(await verifyPassword(input.currentPassword, user.passwordHash))) {
    throw new AuthServiceError("REAUTHENTICATION_FAILED", "Current password is incorrect.", 403);
  }
  const passwordHash = await hashPassword(input.newPassword);
  await prisma.$transaction(async (tx) => {
    const changedAt = new Date();
    await tx.user.update({ where: { id: actor.userId! }, data: { passwordHash } });
    await tx.authenticationSession.updateMany({ where: { userId: actor.userId!, revokedAt: null }, data: { revokedAt: changedAt } });
    await tx.authToken.updateMany({ where: { userId: actor.userId!, purpose: "RESET_PASSWORD", consumedAt: null }, data: { consumedAt: changedAt } });
    await writeAuthAudit(tx, "auth.password.change", "User", actor.userId!, actor.userId!, null, { changedAt, sessionsRevoked: true });
  });
}

export async function requestEmailChange(actor: AuthorizationActor, newEmailValue: string, origin?: string) {
  if (!actor.userId) throw new AuthServiceError("UNAUTHENTICATED", "Sign in to continue.", 401);
  if (!getEmailConfigurationStatus().configured) throw new AuthServiceError("EMAIL_NOT_CONFIGURED", "Email delivery is not configured, so the address was not changed.", 503);
  const email = newEmailValue.trim().toLowerCase();
  const user = await prisma.user.findFirst({ where: { id: actor.userId, status: "ACTIVE", deletedAt: null }, select: { id: true, email: true, fullName: true } });
  if (!user) throw new AuthServiceError("ACCOUNT_UNAVAILABLE", "This account is not currently available.", 403);
  if (user.email.toLowerCase() === email) throw new AuthServiceError("EMAIL_UNCHANGED", "That is already your account email.", 400);
  const collision = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" }, id: { not: actor.userId }, deletedAt: null }, select: { id: true } });
  if (collision) throw new AuthServiceError("EMAIL_ALREADY_USED", "That email address is already associated with an account.", 409);
  const token = createOpaqueToken();
  await prisma.$transaction(async (tx) => {
    await replaceToken(tx, user.id, "CHANGE_EMAIL", hashOpaqueToken(token), new Date(Date.now() + VERIFY_EXPIRY_MS), email);
  });
  const actionUrl = `${getAuthBaseUrl(origin)}/verify-email#token=${encodeURIComponent(token)}`;
  const deliveryStatus = await deliverAuthEmail({ to: email, displayName: user.fullName, subject: "Confirm your new property25 email", actionLabel: "Confirm new email", actionUrl, purpose: "change-email" });
  if (deliveryStatus === "failed" || deliveryStatus === "not_configured") {
    await prisma.authToken.updateMany({ where: { userId: user.id, purpose: "CHANGE_EMAIL", tokenHash: hashOpaqueToken(token), consumedAt: null }, data: { consumedAt: new Date() } });
    throw new AuthServiceError("EMAIL_DELIVERY_FAILED", "The verification message was not delivered, so your email was not changed.", 503);
  }
  return { deliveryStatus };
}
