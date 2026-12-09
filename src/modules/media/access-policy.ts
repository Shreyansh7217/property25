import { createHmac, timingSafeEqual } from "node:crypto";
import type { Prisma } from "@/lib/db/types";
import { hasPermission } from "@/lib/auth/rbac";
import { AuthorizationError, type AuthorizationActor } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import type {
  MediaUploadPurposeValue,
  MediaVisibilityValue,
} from "@/validations/media";

const DEV_MEDIA_SECRET_FALLBACK = "bhumisetu-dev-private-media-signing-key-2026";

function getPrivateTokenSigningSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    DEV_MEDIA_SECRET_FALLBACK
  );
}

export function resolvePermittedVisibilityForPurpose(
  purpose: MediaUploadPurposeValue,
  requestedVisibility?: MediaVisibilityValue | null
): MediaVisibilityValue {
  if (["PROPERTY_PHOTO", "FLOOR_PLAN", "PROPERTY_VIDEO", "BROCHURE", "SITE_PLAN", "VIRTUAL_TOUR", "PRIVATE_VERIFICATION_DOC"].includes(purpose)) {
    return "PRIVATE";
  }
  if (
    purpose === "HOMEPAGE_BANNER" ||
    purpose === "CATEGORY_IMAGE" ||
    purpose === "CITY_IMAGE" ||
    purpose === "BLOG_COVER" ||
    purpose === "GUIDE_IMAGE" ||
    purpose === "CMS_CONTENT_IMAGE" ||
    purpose === "BRAND_LOGO" ||
    purpose === "FAVICON"
  ) {
    return "PUBLIC";
  }
  if (purpose === "AGENCY_LOGO" || purpose === "BUILDER_LOGO") {
    return requestedVisibility === "ORGANIZATION" ? "ORGANIZATION" : "PUBLIC";
  }
  if (purpose === "OTHER_DOCUMENT") {
    return requestedVisibility ?? "PRIVATE";
  }
  return requestedVisibility === "PRIVATE" || requestedVisibility === "ORGANIZATION"
    ? requestedVisibility
    : "PUBLIC";
}

export function assertCanUploadForPurpose(
  actor: AuthorizationActor | null,
  purpose: MediaUploadPurposeValue,
  agencyId?: string | null
): AuthorizationActor {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError(
      "Authentication is required before uploading media.",
      401,
      "UNAUTHENTICATED"
    );
  }

  if (purpose === "BRAND_LOGO" || purpose === "FAVICON") {
    if (!hasPermission(actor, "admin:manage_cms_settings")) {
      throw new AuthorizationError(
        "Only super administrators may upload website branding or favicon assets.",
        403,
        "FORBIDDEN"
      );
    }
    return actor;
  }

  if (
    purpose === "HOMEPAGE_BANNER" ||
    purpose === "CATEGORY_IMAGE" ||
    purpose === "CITY_IMAGE" ||
    purpose === "BLOG_COVER" ||
    purpose === "GUIDE_IMAGE" ||
    purpose === "CMS_CONTENT_IMAGE"
  ) {
    if (
      !hasPermission(actor, "admin:manage_cms_media") &&
      !hasPermission(actor, "admin:manage_cms_content")
    ) {
      throw new AuthorizationError(
        "CMS media management permission is required for website and editorial assets.",
        403,
        "FORBIDDEN"
      );
    }
    return actor;
  }

  if (purpose === "AGENCY_LOGO" || purpose === "BUILDER_LOGO") {
    if (hasPermission(actor, "admin:manage_cms_media")) {
      return actor;
    }
    const matchingOrg = agencyId
      ? actor.organizations.find(
          (org) =>
            org.organizationId === agencyId &&
            org.isActive &&
            (org.role === "OWNER" || org.role === "ADMIN")
        )
      : actor.organizations.find(
          (org) => org.isActive && (org.role === "OWNER" || org.role === "ADMIN")
        );
    if (!matchingOrg) {
      throw new AuthorizationError(
        "Only agency owners/admins or authorized platform administrators can upload agency branding assets.",
        403,
        "FORBIDDEN"
      );
    }
    return actor;
  }

  if (
    purpose === "PROPERTY_PHOTO" ||
    purpose === "PROPERTY_VIDEO" ||
    purpose === "FLOOR_PLAN" ||
    purpose === "BROCHURE" ||
    purpose === "SITE_PLAN"
  ) {
    const hasOrgPosting = actor.organizations.some(
      (org) => org.isActive && org.role !== "STAFF"
    );
    if (
      !hasPermission(actor, "property:create_draft") &&
      !hasPermission(actor, "admin:manage_cms_media") &&
      !hasOrgPosting
    ) {
      throw new AuthorizationError(
        "Property posting permissions are required to upload listing media.",
        403,
        "FORBIDDEN"
      );
    }
    if (
      agencyId &&
      !actor.roles.includes("SUPER_ADMIN") &&
      !actor.organizations.some((org) => org.organizationId === agencyId && org.isActive)
    ) {
      throw new AuthorizationError(
        "You do not belong to the requested organization workspace.",
        403,
        "FORBIDDEN"
      );
    }
    return actor;
  }

  if (purpose === "PRIVATE_VERIFICATION_DOC" || purpose === "OTHER_DOCUMENT") {
    const eligibleDocUploader =
      actor.roles.includes("SUPER_ADMIN") ||
      actor.roles.includes("OWNER") ||
      actor.roles.includes("BROKER") ||
      actor.roles.includes("AGENCY_ADMIN") ||
      actor.roles.includes("BUILDER") ||
      actor.organizations.some((org) => org.isActive);
    if (!eligibleDocUploader) {
      throw new AuthorizationError(
        "Only verified business/owner accounts or administrators may upload verification documents.",
        403,
        "FORBIDDEN"
      );
    }
    if (
      agencyId &&
      !actor.roles.includes("SUPER_ADMIN") &&
      !actor.organizations.some((org) => org.organizationId === agencyId && org.isActive)
    ) {
      throw new AuthorizationError(
        "You cannot upload verification documents to another organization.",
        403,
        "FORBIDDEN"
      );
    }
    return actor;
  }

  // USER_AVATAR: any authenticated user may upload their own profile image
  return actor;
}

export async function buildAuthorizedAssetWhere(
  actor: AuthorizationActor | null,
  scopeMode: "ADMIN_LIBRARY" | "CMS_PICKER" | "MY_ASSETS"
): Promise<Prisma.CmsAssetWhereInput> {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }

  if (scopeMode === "CMS_PICKER") {
    if (
      !hasPermission(actor, "admin:manage_cms_content") &&
      !hasPermission(actor, "admin:manage_cms_media")
    ) {
      throw new AuthorizationError(
        "CMS permission required to browse the Global CMS Media Picker.",
        403,
        "FORBIDDEN"
      );
    }
    // Strictly exclude PRIVATE verification documents, quarantined, archived, and deleted items
    return {
      deletedAt: null,
      archivedAt: null,
      status: "AVAILABLE",
      visibility: "PUBLIC",
      purpose: { not: "PRIVATE_VERIFICATION_DOC" },
    };
  }

  if (scopeMode === "ADMIN_LIBRARY") {
    if (!hasPermission(actor, "admin:manage_cms_media")) {
      throw new AuthorizationError(
        "Admin Media Library access requires admin:manage_cms_media permission.",
        403,
        "FORBIDDEN"
      );
    }
    const canViewPrivateVerification =
      actor.roles.includes("SUPER_ADMIN") ||
      hasPermission(actor, "admin:review_business_verifications");

    if (!canViewPrivateVerification) {
      return {
        deletedAt: null,
        visibility: "PUBLIC",
        purpose: { not: "PRIVATE_VERIFICATION_DOC" },
      };
    }

    return {
      deletedAt: null,
    };
  }

  // scopeMode === "MY_ASSETS": strict owner + organization boundary (read-only/agent scoping)
  const activeOrgIds = actor.organizations
    .filter((o) => o.isActive && o.role !== "STAFF")
    .map((o) => o.organizationId);

  const managerOrgIds = actor.organizations
    .filter(
      (o) =>
        o.isActive &&
        (o.role === "OWNER" || o.role === "ADMIN" || o.role === "MANAGER")
    )
    .map((o) => o.organizationId);

  const orConditions: Prisma.CmsAssetWhereInput[] = [
    { ownerUserId: actor.userId },
    { uploadedById: actor.userId },
  ];

  if (managerOrgIds.length > 0) {
    orConditions.push({
      agencyId: { in: managerOrgIds },
      purpose: { not: "PRIVATE_VERIFICATION_DOC" },
    });
  } else if (activeOrgIds.length > 0 && typeof prisma.propertyAssignment?.findMany === "function") {
    // AGENT: only agency assets linked to actively assigned properties
    const assignedProps = await prisma.propertyAssignment.findMany({
      where: {
        organizationId: { in: activeOrgIds },
        assignedToUserId: actor.userId,
        isActive: true,
      },
      select: { propertyId: true },
      take: 100,
    });
    const assignedPropIds = assignedProps.map((p) => p.propertyId);
    if (assignedPropIds.length > 0) {
      orConditions.push({
        propertyMedia: {
          some: { propertyId: { in: assignedPropIds } },
        },
      });
    }
  }

  return {
    deletedAt: null,
    archivedAt: null,
    status: "AVAILABLE",
    OR: orConditions,
  };
}

export async function assertCanManageAsset(
  actor: AuthorizationActor | null,
  asset: {
    id: string;
    uploadedById: string | null;
    ownerUserId: string | null;
    agencyId: string | null;
    purpose: string;
    visibility: string;
  },
  action: "READ" | "UPDATE" | "ARCHIVE" | "REPLACE" | "DELETE_PERMANENT"
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }

  if (action === "DELETE_PERMANENT") {
    if (!actor.roles.includes("SUPER_ADMIN") && !hasPermission(actor, "admin:manage_system_settings")) {
      throw new AuthorizationError(
        "Permanent media deletion requires SUPER_ADMIN privileges.",
        403,
        "FORBIDDEN"
      );
    }
    return;
  }

  const isGlobalMediaAdmin = hasPermission(actor, "admin:manage_cms_media");
  const isVerificationReviewer =
    actor.roles.includes("SUPER_ADMIN") ||
    hasPermission(actor, "admin:review_business_verifications");

  if (asset.purpose === "PRIVATE_VERIFICATION_DOC" || asset.visibility === "PRIVATE") {
    if (isVerificationReviewer) return;
    if (asset.ownerUserId === actor.userId || asset.uploadedById === actor.userId) return;
    if (
      asset.agencyId &&
      actor.organizations.some(
        (org) =>
          org.organizationId === asset.agencyId &&
          org.isActive &&
          (org.role === "OWNER" || org.role === "ADMIN")
      )
    ) {
      return;
    }
    throw new AuthorizationError(
      "You do not have permission to access this private verification asset.",
      403,
      "FORBIDDEN"
    );
  }

  if (isGlobalMediaAdmin) return;
  if (asset.ownerUserId === actor.userId || asset.uploadedById === actor.userId) return;
  if (
    asset.agencyId &&
    actor.organizations.some(
      (org) =>
        org.organizationId === asset.agencyId &&
        org.isActive &&
        (org.role === "OWNER" || org.role === "ADMIN" || org.role === "MANAGER")
    )
  ) {
    return;
  }

  throw new AuthorizationError(
    "You do not have permission to access or modify this media asset.",
    403,
    "FORBIDDEN"
  );
}

export async function assertCanReadPrivateAsset(
  actor: AuthorizationActor | null,
  asset: {
    id: string;
    uploadedById: string | null;
    ownerUserId: string | null;
    agencyId: string | null;
    purpose: string;
    visibility: string;
    status: string;
    deletedAt: Date | null;
  }
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError(
      "Authentication required to access restricted documents.",
      401,
      "UNAUTHENTICATED"
    );
  }
  if (asset.deletedAt || asset.status === "QUARANTINED") {
    throw new AuthorizationError("Requested asset is unavailable.", 403, "FORBIDDEN");
  }
  await assertCanManageAsset(actor, asset, "READ");
}

export interface PrivateMediaAccessTokenPayload {
  assetId: string;
  userId: string;
  disposition: "inline" | "attachment";
  exp: number;
}

export function createPrivateMediaAccessToken(params: {
  assetId: string;
  userId: string;
  disposition?: "inline" | "attachment";
  ttlSeconds?: number;
}): { token: string; expiresAt: number } {
  const ttl = Math.min(900, Math.max(30, params.ttlSeconds ?? 300));
  const exp = Math.floor(Date.now() / 1000) + ttl;
  const payload: PrivateMediaAccessTokenPayload = {
    assetId: params.assetId,
    userId: params.userId,
    disposition: params.disposition ?? "inline",
    exp,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", getPrivateTokenSigningSecret())
    .update(encoded)
    .digest("base64url");
  return { token: `${encoded}.${sig}`, expiresAt: exp };
}

export function verifyPrivateMediaAccessToken(
  token: string,
  expectedAssetId: string,
  expectedUserId: string
): PrivateMediaAccessTokenPayload {
  const parts = token.split(".");
  if (parts.length !== 2) {
    throw new AuthorizationError("Malformed private media access token.", 403, "FORBIDDEN");
  }
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) {
    throw new AuthorizationError("Malformed private media access token.", 403, "FORBIDDEN");
  }

  const expectedSig = createHmac("sha256", getPrivateTokenSigningSecret())
    .update(encoded)
    .digest("base64url");

  const bufProvided = Buffer.from(providedSig);
  const bufExpected = Buffer.from(expectedSig);
  if (
    bufProvided.length !== bufExpected.length ||
    !timingSafeEqual(bufProvided, bufExpected)
  ) {
    throw new AuthorizationError("Invalid private media access signature.", 403, "FORBIDDEN");
  }

  let parsed: PrivateMediaAccessTokenPayload;
  try {
    parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as PrivateMediaAccessTokenPayload;
  } catch {
    throw new AuthorizationError("Corrupted private media access payload.", 403, "FORBIDDEN");
  }

  const now = Math.floor(Date.now() / 1000);
  if (!parsed.exp || parsed.exp < now) {
    throw new AuthorizationError(
      "Private media access link has expired. Request a fresh token.",
      403,
      "FORBIDDEN"
    );
  }
  if (parsed.assetId !== expectedAssetId || parsed.userId !== expectedUserId) {
    throw new AuthorizationError(
      "Private media access token does not match the current user or asset.",
      403,
      "FORBIDDEN"
    );
  }

  return parsed;
}
