import { randomUUID } from "node:crypto";
import { z } from "zod";
import { hashOpaqueToken } from "@/lib/auth/crypto";
import { GUEST_ACTOR, type AuthorizationActor } from "@/lib/auth/session";
import { isAdminConsoleRoleList, isPublicLaunchMode } from "@/lib/config/launch-mode";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { connectToMongoDB } from "@/lib/db/mongodb";
import {
  MobileDeviceTokenModel,
  type MobilePlatform,
  type PushPermissionState,
} from "@/models/MobileDeviceToken";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import { authenticateAccount } from "@/modules/auth/identity-service";
import { isFeatureEnabledServer } from "@/modules/features/service";
import type { PlatformRoleType } from "@/types";

/**
 * property25 — BE-14 Mobile Backend Adapter & Secure Session Service
 *
 * - Reuses existing AuthenticationSession + hashOpaqueToken + User + RBAC + Feature Registry.
 * - Never weakens browser CSRF protections (uses explicit Authorization: Bearer for native clients).
 * - Never unlocks locked customer dashboards during PUBLIC_LAUNCH_MODE=true.
 * - Never dispatches live push notifications (`pushDeliveryLive: false`).
 */

const OPAQUE_TOKEN_REGEX = /^[A-Za-z0-9_-]{40,60}$/;

export const MOBILE_MIN_SUPPORTED_VERSION = "1.0.0";
export const MOBILE_RECOMMENDED_VERSION = "1.0.0";

export const registerMobileDeviceSchema = z
  .object({
    deviceInstallationId: z.string().trim().min(8).max(128),
    pushToken: z.string().trim().min(16).max(512),
    platform: z.enum(["ios", "android"]),
    permissionState: z.enum(["GRANTED", "DENIED", "UNDETERMINED"]),
    appVersion: z.string().trim().min(3).max(32).default("1.0.0"),
  })
  .strict();

export const revokeMobileDeviceSchema = z
  .object({
    deviceInstallationId: z.string().trim().min(8).max(128),
  })
  .strict();

export function extractBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header) return null;
  const match = /^Bearer\s+([A-Za-z0-9_-]{40,60})$/.exec(header.trim());
  return match?.[1] ?? null;
}

export function isValidMobileNativeHeader(request: Request): boolean {
  const client = request.headers.get("x-lsf-client")?.trim().toLowerCase();
  return client === "mobile-native-ios" || client === "mobile-native-android" || client === "mobile-native";
}

/**
 * Resolves a mobile actor strictly from an `Authorization: Bearer <opaqueToken>` header
 * against the existing `AuthenticationSession` collection in MongoDB Atlas.
 * Rechecks expiry, revocation, account status, email verification, and launch locks on every call.
 */
export async function resolveMobileActorFromRequest(
  request: Request
): Promise<{ actor: AuthorizationActor; sessionId: string | null; tokenHash: string | null }> {
  const token = extractBearerToken(request);
  if (!token || !OPAQUE_TOKEN_REGEX.test(token) || !isDatabaseConfigured()) {
    return { actor: GUEST_ACTOR, sessionId: null, tokenHash: null };
  }

  try {
    const tokenHash = hashOpaqueToken(token);
    const session = await prisma.authenticationSession.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { is: { status: "ACTIVE", emailVerifiedAt: { not: null }, deletedAt: null } },
      },
      include: {
        user: {
          select: {
            id: true,
            roleAssignments: { where: { status: "ACTIVE" }, select: { role: true } },
            memberships: {
              where: { status: "ACTIVE", organization: { status: "VERIFIED", deletedAt: null } },
              select: { organizationId: true, role: true },
            },
          },
        },
      },
    });

    if (!session) {
      return { actor: GUEST_ACTOR, sessionId: null, tokenHash: null };
    }

    const roles = session.user.roleAssignments
      .map((a) => a.role)
      .filter((r): r is Exclude<PlatformRoleType, "GUEST"> => r !== "GUEST");

    if (!roles.length) {
      return { actor: GUEST_ACTOR, sessionId: null, tokenHash: null };
    }

    // Preserve strict Public Launch Mode parity with web session.ts
    if (isPublicLaunchMode() && !isAdminConsoleRoleList(roles)) {
      return { actor: GUEST_ACTOR, sessionId: null, tokenHash: null };
    }

    const activeRole = roles.find((r) => r === session.activeRole) ?? roles[0]!;
    if (Date.now() - session.lastSeenAt.getTime() > 5 * 60 * 1000) {
      await prisma.authenticationSession.updateMany({
        where: { id: session.id, revokedAt: null, expiresAt: { gt: new Date() } },
        data: { lastSeenAt: new Date() },
      });
    }

    return {
      sessionId: session.id,
      tokenHash,
      actor: {
        userId: session.user.id,
        roles,
        organizations: session.user.memberships.map((m) => ({
          organizationId: m.organizationId,
          role: m.role,
          isActive: true,
        })),
        isAuthenticated: true,
        activeRole,
      },
    };
  } catch {
    return { actor: GUEST_ACTOR, sessionId: null, tokenHash: null };
  }
}

/**
 * Public Safe Mobile Bootstrap Payload (Phases 10, 12, 50, 51)
 * - Strictly exposes ONLY approved public feature availability & app version compatibility.
 * - Never exposes database URIs, secrets, internal admin feature tables, or private records.
 */
export async function getMobilePublicBootstrap() {
  const publicLaunchMode = isPublicLaunchMode();
  const [
    buyerDashboard,
    tenantDashboard,
    ownerDashboard,
    brokerDashboard,
    builderDashboard,
    publicRegistration,
    whatsappAutomation,
    aiChatbot,
    aiPropertyMatching,
    payments,
  ] = await Promise.all([
    isFeatureEnabledServer("buyer_dashboard"),
    isFeatureEnabledServer("tenant_dashboard"),
    isFeatureEnabledServer("owner_dashboard"),
    isFeatureEnabledServer("broker_agency_dashboard"),
    isFeatureEnabledServer("builder_dashboard"),
    isFeatureEnabledServer("public_account_registration"),
    isFeatureEnabledServer("whatsapp_automation"),
    isFeatureEnabledServer("ai_chatbot"),
    isFeatureEnabledServer("ai_property_matching"),
    isFeatureEnabledServer("payments_and_checkout"),
  ]);

  const customerAuthUnlocked =
    !publicLaunchMode && (buyerDashboard || tenantDashboard || ownerDashboard || publicRegistration);

  return {
    brandName: "property25",
    apiVersion: "2026.1",
    minSupportedAppVersion: MOBILE_MIN_SUPPORTED_VERSION,
    recommendedAppVersion: MOBILE_RECOMMENDED_VERSION,
    publicLaunchMode,
    generatedAtIso: new Date().toISOString(),
    capabilities: {
      guestDiscovery: true,
      propertySearch: true,
      dynamicFilters: true,
      propertyDetail: true,
      propertyComparison: true,
      maxCompareItems: 4,
      interactiveMap: true,
      projectsDirectory: true,
      developersDirectory: true,
      localityIntelligence: true,
      financialCalculators: true,
      publicPropertyEnquiry: true,
      // Strictly server-governed locked modules — NEVER unlocked unilaterally on mobile
      customerAuthUnlocked,
      buyerDashboard: !publicLaunchMode && buyerDashboard,
      tenantDashboard: !publicLaunchMode && tenantDashboard,
      ownerDashboard: !publicLaunchMode && ownerDashboard,
      brokerDashboard: !publicLaunchMode && brokerDashboard,
      builderDashboard: !publicLaunchMode && builderDashboard,
      savedProperties: !publicLaunchMode && (buyerDashboard || tenantDashboard),
      savedSearches: !publicLaunchMode && (buyerDashboard || tenantDashboard),
      paymentsAndSubscriptions: !publicLaunchMode && payments,
      whatsappAutomation: !publicLaunchMode && whatsappAutomation,
      aiChatbot: !publicLaunchMode && aiChatbot,
      aiPropertyMatching: !publicLaunchMode && aiPropertyMatching,
      pushDeliveryLive: false,
    },
    deepLinks: {
      scheme: "landspacefinder",
      allowedPublicPaths: [
        "/property/",
        "/projects/",
        "/developers/",
        "/search",
        "/localities/",
        "/resources/",
      ],
      universalLinksConfigured: Boolean(process.env.APPLE_TEAM_ID?.trim()),
      androidAppLinksConfigured: Boolean(process.env.ANDROID_SHA256_CERT_FINGERPRINTS?.trim()),
    },
    mapProvider: {
      providerType: process.env.NEXT_PUBLIC_MAP_PROVIDER?.trim() || "NATIVE_PLATFORM_DEFAULT",
      approximateCoordinatesOnly: true,
      privacyNotice:
        "Published listings display locality-level or approximate coordinates to protect homeowner privacy.",
    },
  };
}

/**
 * Authenticates a mobile user through existing `authenticateAccount` while strictly honoring
 * Public Launch Mode locks (prevents unlocking locked customer dashboards via mobile API).
 */
export async function authenticateMobileClient(input: {
  email: string;
  password: string;
  rememberMe?: boolean;
  userAgent?: string | null;
}) {
  if (isPublicLaunchMode()) {
    throw new AuthServiceError(
      "FEATURE_LOCKED",
      "Customer mobile accounts and dashboards remain locked during Public Launch Mode. Guest property discovery is available without sign-in.",
      403
    );
  }

  const session = await authenticateAccount({
    email: input.email,
    password: input.password,
    rememberMe: input.rememberMe ?? true,
    userAgent: input.userAgent ?? "LandSpaceFinder-Mobile",
    currentToken: null,
  });

  return {
    authenticated: true,
    sessionToken: session.token,
    expiresAt: session.expiresAt.toISOString(),
    activeRole: session.activeRole,
    storageGuidance: "STORE_IN_EXPO_SECURE_STORE_ONLY",
  };
}

/**
 * Revokes an active mobile Bearer session immediately in MongoDB and revokes any linked
 * device push token for the same installation.
 */
export async function revokeMobileSession(request: Request, deviceInstallationId?: string | null) {
  const resolved = await resolveMobileActorFromRequest(request);
  if (!resolved.tokenHash || !resolved.actor.userId) {
    return { revoked: false, deviceRevoked: false };
  }

  const now = new Date();
  await prisma.authenticationSession.updateMany({
    where: { tokenHash: resolved.tokenHash, revokedAt: null },
    data: { revokedAt: now },
  });

  let deviceRevoked = false;
  if (deviceInstallationId && isDatabaseConfigured()) {
    await connectToMongoDB();
    const res = await MobileDeviceTokenModel.updateMany(
      {
        userId: resolved.actor.userId,
        deviceInstallationId: deviceInstallationId.trim(),
        revokedAt: null,
      },
      { $set: { revokedAt: now } }
    );
    deviceRevoked = res.modifiedCount > 0;
  }

  return { revoked: true, deviceRevoked };
}

/**
 * Phase 35 — Device Token Registration (authenticated user ownership enforced;
 * live push delivery strictly remains DISABLED / NOT_LIVE).
 */
export async function upsertMobileDeviceToken(
  actor: AuthorizationActor,
  rawInput: unknown
) {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthServiceError(
      "UNAUTHENTICATED",
      "Authentication is required to register a mobile device token.",
      401
    );
  }

  if (isPublicLaunchMode()) {
    throw new AuthServiceError(
      "FEATURE_LOCKED",
      "Mobile push device registration is locked while customer dashboards and push delivery remain inactive.",
      403
    );
  }

  const parsed = registerMobileDeviceSchema.parse(rawInput);
  await connectToMongoDB();
  const now = new Date();

  // Remove stale mapping if this pushToken was previously bound to another installation
  await MobileDeviceTokenModel.deleteMany({
    pushToken: parsed.pushToken,
    $or: [
      { userId: { $ne: actor.userId } },
      { deviceInstallationId: { $ne: parsed.deviceInstallationId } },
    ],
  });

  const existing = await MobileDeviceTokenModel.findOne({
    userId: actor.userId,
    deviceInstallationId: parsed.deviceInstallationId,
  });

  if (existing) {
    existing.pushToken = parsed.pushToken;
    existing.platform = parsed.platform as MobilePlatform;
    existing.permissionState = parsed.permissionState as PushPermissionState;
    existing.appVersion = parsed.appVersion;
    existing.lastVerifiedAt = now;
    existing.revokedAt = null;
    await existing.save();

    return {
      tokenId: existing.tokenId,
      platform: existing.platform,
      permissionState: existing.permissionState,
      pushDeliveryLive: false,
      notice:
        "Device token recorded securely. Live push delivery remains intentionally disabled until release approval.",
    };
  }

  const created = await MobileDeviceTokenModel.create({
    tokenId: `mdev_${randomUUID()}`,
    userId: actor.userId,
    deviceInstallationId: parsed.deviceInstallationId,
    pushToken: parsed.pushToken,
    platform: parsed.platform,
    permissionState: parsed.permissionState,
    appVersion: parsed.appVersion,
    lastVerifiedAt: now,
    revokedAt: null,
  });

  return {
    tokenId: created.tokenId,
    platform: created.platform,
    permissionState: created.permissionState,
    pushDeliveryLive: false,
    notice:
      "Device token recorded securely. Live push delivery remains intentionally disabled until release approval.",
  };
}

export async function listOwnedMobileDeviceTokens(actor: AuthorizationActor) {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthServiceError(
      "UNAUTHENTICATED",
      "Authentication is required to inspect registered devices.",
      401
    );
  }
  await connectToMongoDB();
  const docs = await MobileDeviceTokenModel.find({
    userId: actor.userId,
    revokedAt: null,
  })
    .sort({ updatedAt: -1 })
    .lean();

  return {
    pushDeliveryLive: false,
    devices: docs.map((d) => ({
      tokenId: d.tokenId,
      deviceInstallationId: d.deviceInstallationId,
      platform: d.platform,
      permissionState: d.permissionState,
      appVersion: d.appVersion,
      lastVerifiedAt: d.lastVerifiedAt,
    })),
  };
}

export async function revokeOwnedMobileDeviceToken(
  actor: AuthorizationActor,
  rawInput: unknown
) {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthServiceError(
      "UNAUTHENTICATED",
      "Authentication is required to revoke a device token.",
      401
    );
  }
  const parsed = revokeMobileDeviceSchema.parse(rawInput);
  await connectToMongoDB();
  const res = await MobileDeviceTokenModel.updateMany(
    {
      userId: actor.userId,
      deviceInstallationId: parsed.deviceInstallationId,
      revokedAt: null,
    },
    { $set: { revokedAt: new Date() } }
  );
  return { revokedCount: res.modifiedCount, pushDeliveryLive: false };
}
