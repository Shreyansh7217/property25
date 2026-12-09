import { randomUUID } from "node:crypto";
import type { CmsAssetType, CmsStorageProvider, Prisma } from "@/lib/db/types";
import { hasPermission } from "@/lib/auth/rbac";
import {
  AuthorizationError,
  assertPermission,
  type AuthorizationActor,
} from "@/lib/auth/session";
import {
  createPublicCachedLoader,
  invalidatePublicMarketplaceCache,
  PUBLIC_CACHE_TAGS,
} from "@/lib/cache/public-cache";
import { BRAND_ASSETS } from "@/lib/constants/brand";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import { consumeRateLimit } from "@/modules/auth/rate-limit";
import {
  PropertyConflictError,
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import {
  assertCanManageAsset,
  assertCanUploadForPurpose,
  buildAuthorizedAssetWhere,
  resolvePermittedVisibilityForPurpose,
} from "@/modules/media/access-policy";
import {
  createCloudinarySignedUploadParams,
  deleteCloudinaryResource,
  deleteLocalDevFile,
  deleteS3Object,
  getUnifiedMediaStorageStatus,
  readLocalDevFile,
  resolveCloudinaryFolder,
  uploadBufferToCloudinary,
  uploadBufferToS3,
  verifyCloudinaryResource,
  writeLocalDevFile,
} from "@/modules/media/providers";
import { getAssetReferencesDetailed } from "@/modules/media/reference-service";
import { validateMediaBinary } from "@/modules/media/validation-service";
import {
  brandingConfigSchema,
  mediaAssetListQuerySchema,
  mediaBulkMoveSchema,
  mediaFinalizeUploadSchema,
  mediaFolderCreateSchema,
  mediaFolderUpdateSchema,
  mediaMetadataUpdateSchema,
  mediaPlatformSettingsSchema,
  mediaTagInputSchema,
  mediaUploadAuthRequestSchema,
  type BrandingConfigInput,
  type MediaPlatformSettingsInput,
  type MediaUploadPurposeValue,
} from "@/validations/media";

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function slugifyName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "item"
  );
}

const DEFAULT_MEDIA_SETTINGS: MediaPlatformSettingsInput = {
  allowedImageMimes: ["image/jpeg", "image/png", "image/webp"],
  allowedVideoMimes: ["video/mp4", "video/webm"],
  allowedDocMimes: ["application/pdf"],
  maxImageSizeMb: 8,
  maxVideoSizeMb: 50,
  maxDocSizeMb: 10,
  defaultImageQuality: 82,
  thumbnailWidthPx: 400,
  cardWidthPx: 800,
  galleryWidthPx: 1600,
  heroWidthPx: 1920,
  maxConcurrentUploads: 3,
  orphanRetentionDays: 30,
  userUploadQuotaMb: 500,
  agencyUploadQuotaMb: 2048,
  uploadGuidanceText:
    "Upload sharp, landscape architectural photographs without watermarks. Private verification documents are stored strictly offline from public catalogs.",
};

const DEFAULT_BRANDING_CONFIG: BrandingConfigInput = {
  primaryLogoAssetId: null,
  primaryLogoUrl: BRAND_ASSETS.primaryLogo,
  darkLogoAssetId: null,
  darkLogoUrl: BRAND_ASSETS.primaryLogoWhite,
  headerLogoAssetId: null,
  headerLogoUrl: BRAND_ASSETS.primaryLogo,
  footerLogoAssetId: null,
  footerLogoUrl: BRAND_ASSETS.primaryLogo,
  faviconAssetId: null,
  faviconUrl: BRAND_ASSETS.faviconSvg,
  appleTouchIconAssetId: null,
  appleTouchIconUrl: BRAND_ASSETS.appleTouchIcon,
  ogShareImageAssetId: null,
  ogShareImageUrl: BRAND_ASSETS.ogImage,
  defaultPropertyCoverUrl: BRAND_ASSETS.defaultPropertyCover,
  defaultAvatarUrl: null,
};

export async function getMediaPlatformSettings(): Promise<MediaPlatformSettingsInput> {
  if (
    !isDatabaseConfigured() ||
    typeof prisma.mediaPlatformSettings?.findUnique !== "function"
  ) {
    return DEFAULT_MEDIA_SETTINGS;
  }

  try {
    const row = await prisma.mediaPlatformSettings.findUnique({
      where: { id: "default" },
    });
    if (!row) return DEFAULT_MEDIA_SETTINGS;
    return {
      allowedImageMimes: row.allowedImageMimes,
      allowedVideoMimes: row.allowedVideoMimes,
      allowedDocMimes: row.allowedDocMimes,
      maxImageSizeMb: row.maxImageSizeMb,
      maxVideoSizeMb: row.maxVideoSizeMb,
      maxDocSizeMb: row.maxDocSizeMb,
      defaultImageQuality: row.defaultImageQuality,
      thumbnailWidthPx: row.thumbnailWidthPx,
      cardWidthPx: row.cardWidthPx,
      galleryWidthPx: row.galleryWidthPx,
      heroWidthPx: row.heroWidthPx,
      maxConcurrentUploads: row.maxConcurrentUploads,
      orphanRetentionDays: row.orphanRetentionDays,
      userUploadQuotaMb: row.userUploadQuotaMb,
      agencyUploadQuotaMb: row.agencyUploadQuotaMb,
      uploadGuidanceText: row.uploadGuidanceText,
    };
  } catch {
    return DEFAULT_MEDIA_SETTINGS;
  }
}

export async function updateMediaPlatformSettings(
  actor: AuthorizationActor | null,
  rawInput: unknown
): Promise<MediaPlatformSettingsInput> {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "admin:manage_system_settings");
  const input = mediaPlatformSettingsSchema.parse(rawInput);

  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection required.");
  }

  const saved = await prisma.$transaction(async (tx) => {
    const updated = await tx.mediaPlatformSettings.upsert({
      where: { id: "default" },
      create: { id: "default", ...input, updatedById: actor.userId },
      update: { ...input, updatedById: actor.userId },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: "admin.media.settings.update",
        entityType: "MediaPlatformSettings",
        entityId: "default",
        nextState: toJson(input),
      },
    });
    return updated;
  });

  return {
    allowedImageMimes: saved.allowedImageMimes,
    allowedVideoMimes: saved.allowedVideoMimes,
    allowedDocMimes: saved.allowedDocMimes,
    maxImageSizeMb: saved.maxImageSizeMb,
    maxVideoSizeMb: saved.maxVideoSizeMb,
    maxDocSizeMb: saved.maxDocSizeMb,
    defaultImageQuality: saved.defaultImageQuality,
    thumbnailWidthPx: saved.thumbnailWidthPx,
    cardWidthPx: saved.cardWidthPx,
    galleryWidthPx: saved.galleryWidthPx,
    heroWidthPx: saved.heroWidthPx,
    maxConcurrentUploads: saved.maxConcurrentUploads,
    orphanRetentionDays: saved.orphanRetentionDays,
    userUploadQuotaMb: saved.userUploadQuotaMb,
    agencyUploadQuotaMb: saved.agencyUploadQuotaMb,
    uploadGuidanceText: saved.uploadGuidanceText,
  };
}

async function assertWithinUploadQuota(
  userId: string,
  agencyId: string | null | undefined,
  incomingBytes: number,
  settings: MediaPlatformSettingsInput
) {
  if (typeof prisma.cmsAsset?.aggregate !== "function") return;

  const userAgg = await prisma.cmsAsset.aggregate({
    where: {
      ownerUserId: userId,
      deletedAt: null,
      status: { in: ["AVAILABLE", "PROCESSING", "PENDING_UPLOAD"] },
    },
    _sum: { sizeBytes: true },
  });
  const currentUserBytes = Number(userAgg._sum.sizeBytes ?? 0);
  const userCapBytes = settings.userUploadQuotaMb * 1024 * 1024;
  if (currentUserBytes + incomingBytes > userCapBytes) {
    throw new PropertyValidationError(
      `Account media quota exceeded (${settings.userUploadQuotaMb} MB max). Archive or remove unused assets before uploading more.`
    );
  }

  if (agencyId) {
    const agencyAgg = await prisma.cmsAsset.aggregate({
      where: {
        agencyId,
        deletedAt: null,
        status: { in: ["AVAILABLE", "PROCESSING", "PENDING_UPLOAD"] },
      },
      _sum: { sizeBytes: true },
    });
    const currentAgencyBytes = Number(agencyAgg._sum.sizeBytes ?? 0);
    const agencyCapBytes = settings.agencyUploadQuotaMb * 1024 * 1024;
    if (currentAgencyBytes + incomingBytes > agencyCapBytes) {
      throw new PropertyValidationError(
        `Agency storage quota exceeded (${settings.agencyUploadQuotaMb} MB max).`
      );
    }
  }
}

export async function requestUploadAuthorization(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  const input = mediaUploadAuthRequestSchema.parse(rawInput);
  const authActor = assertCanUploadForPurpose(actor, input.purpose, input.agencyId);

  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection is required for upload authorization.");
  }

  const storage = getUnifiedMediaStorageStatus();
  if (!storage.available || !storage.provider) {
    throw new PropertyValidationError(
      storage.reason ?? "Media storage provider is unconfigured."
    );
  }

  const settings = await getMediaPlatformSettings();
  await assertWithinUploadQuota(authActor.userId!, input.agencyId, input.sizeBytes, settings);

  const resolvedVisibility = resolvePermittedVisibilityForPurpose(
    input.purpose,
    input.visibility
  );
  const token = randomUUID().replace(/-/g, "");
  const assetType: CmsAssetType = input.mimeType.startsWith("video/")
    ? "VIDEO"
    : input.mimeType === "application/pdf"
      ? "DOCUMENT"
      : input.purpose === "FAVICON"
        ? "FAVICON"
        : input.purpose === "BRAND_LOGO" || input.purpose === "AGENCY_LOGO" || input.purpose === "BUILDER_LOGO"
          ? "LOGO"
          : "IMAGE";

  if (storage.provider === "CLOUDINARY") {
    const cloudFolder = resolveCloudinaryFolder(input.purpose);
    const publicId = `bhm-${token}`;
    const signed = createCloudinarySignedUploadParams({
      publicId,
      folder: cloudFolder,
      mimeType: input.mimeType,
      visibility: resolvedVisibility,
    });

    const pending = await prisma.cmsAsset.create({
      data: {
        type: assetType,
        provider: "CLOUDINARY",
        storageKey: `${cloudFolder}/${publicId}`,
        providerPublicId: `${cloudFolder}/${publicId}`,
        publicUrl: "pending://cloudinary",
        originalName: input.originalName,
        displayName: input.originalName.replace(/\.[^.]+$/, ""),
        mimeType: input.mimeType,
        sizeBytes: BigInt(input.sizeBytes),
        altText: input.altText ?? null,
        caption: input.caption ?? null,
        purpose: input.purpose,
        visibility: resolvedVisibility,
        status: "PENDING_UPLOAD",
        folderId: input.folderId ?? null,
        uploadedById: authActor.userId,
        ownerUserId: authActor.userId,
        agencyId: input.agencyId ?? null,
      },
    });

    return {
      mode: "DIRECT_CLOUDINARY" as const,
      assetId: pending.id,
      visibility: resolvedVisibility,
      directUpload: signed,
    };
  }

  return {
    mode: "SERVER_MULTIPART" as const,
    uploadEndpoint: "/api/media/assets",
    visibility: resolvedVisibility,
    provider: storage.provider,
  };
}

export async function finalizeDirectUpload(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  const input = mediaFinalizeUploadSchema.parse(rawInput);
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection is required.");
  }

  const pending = await prisma.cmsAsset.findUnique({ where: { id: input.assetId } });
  if (!pending) {
    throw new PropertyNotFoundError("Pending upload asset was not found.");
  }
  if (pending.uploadedById !== actor.userId && !hasPermission(actor, "admin:manage_cms_media")) {
    throw new AuthorizationError("You do not own this pending upload.", 403, "FORBIDDEN");
  }

  // Idempotent return if already finalized
  if (pending.status === "AVAILABLE" && pending.publicUrl.startsWith("https://")) {
    return {
      id: pending.id,
      publicUrl: pending.publicUrl,
      status: pending.status,
      provider: pending.provider,
    };
  }

  const resourceType = pending.type === "VIDEO" ? "video" : pending.type === "DOCUMENT" ? "raw" : "image";
  const deliveryType = pending.visibility === "PRIVATE" ? "authenticated" : "upload";

  const verified = await verifyCloudinaryResource({
    publicId: input.providerPublicId,
    resourceType,
    deliveryType,
  });

  const resolvedPublicUrl =
    pending.visibility === "PRIVATE" ? `/api/media/private/${pending.id}` : verified.publicUrl;

  const finalized = await prisma.$transaction(async (tx) => {
    const updated = await tx.cmsAsset.update({
      where: { id: pending.id },
      data: {
        providerAssetId: verified.providerAssetId ?? input.providerAssetId ?? null,
        providerPublicId: verified.providerPublicId,
        storageKey: verified.providerPublicId,
        publicUrl: resolvedPublicUrl,
        format: verified.format,
        sizeBytes: BigInt(verified.sizeBytes || Number(pending.sizeBytes)),
        width: verified.width,
        height: verified.height,
        durationSec: verified.durationSec,
        status: "AVAILABLE",
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: "media.upload.finalized",
        entityType: "CmsAsset",
        entityId: updated.id,
        nextState: {
          provider: "CLOUDINARY",
          purpose: updated.purpose,
          visibility: updated.visibility,
          sizeBytes: Number(updated.sizeBytes),
        },
      },
    });
    return updated;
  });

  return {
    id: finalized.id,
    publicUrl: finalized.publicUrl,
    status: finalized.status,
    provider: finalized.provider,
    width: finalized.width,
    height: finalized.height,
    sizeBytes: Number(finalized.sizeBytes),
  };
}

export async function uploadMediaBuffer(
  actor: AuthorizationActor | null,
  input: {
    buffer: Buffer;
    declaredMime: string;
    originalName: string;
    purpose: MediaUploadPurposeValue;
    visibility?: "PUBLIC" | "PRIVATE" | "AUTHENTICATED" | "ORGANIZATION";
    folderId?: string | null;
    agencyId?: string | null;
    altText?: string | null;
    caption?: string | null;
    description?: string | null;
  }
) {
  const authActor = assertCanUploadForPurpose(actor, input.purpose, input.agencyId);
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database connection is required.");
  }

  try {
    await consumeRateLimit("media_upload", authActor.userId!, 60, 3600, 120);
  } catch (err) {
    if (err instanceof Error && err.name === "AuthRateLimitError") {
      throw new PropertyValidationError(
        "Media upload rate limit exceeded. Please wait briefly before uploading more files."
      );
    }
  }

  const storage = getUnifiedMediaStorageStatus();
  if (!storage.available || !storage.provider) {
    throw new PropertyValidationError(
      storage.reason ?? "Media storage provider is unavailable."
    );
  }

  const settings = await getMediaPlatformSettings();
  await assertWithinUploadQuota(authActor.userId!, input.agencyId, input.buffer.length, settings);

  const validated = validateMediaBinary({
    buffer: input.buffer,
    declaredMime: input.declaredMime,
    originalName: input.originalName,
    purpose: input.purpose,
    maxImageSizeMb: settings.maxImageSizeMb,
    maxVideoSizeMb: settings.maxVideoSizeMb,
    maxDocumentSizeMb: settings.maxDocSizeMb,
  });

  const resolvedVisibility = resolvePermittedVisibilityForPurpose(
    input.purpose,
    input.visibility
  );
  const token = randomUUID().replace(/-/g, "");
  const displayName = input.originalName.replace(/\.[^.]+$/, "").slice(0, 120) || validated.safeFilename;

  if (storage.provider === "CLOUDINARY") {
    const folder = resolveCloudinaryFolder(input.purpose);
    const cloudRes = await uploadBufferToCloudinary({
      buffer: input.buffer,
      actualMime: validated.actualMime,
      safeFilename: validated.safeFilename,
      publicId: `bhm-${token}`,
      folder,
      visibility: resolvedVisibility,
    });

    const created = await prisma.$transaction(async (tx) => {
      const asset = await tx.cmsAsset.create({
        data: {
          type: validated.cmsAssetType,
          provider: "CLOUDINARY",
          storageKey: cloudRes.storageKey,
          providerAssetId: cloudRes.providerAssetId,
          providerPublicId: cloudRes.providerPublicId,
          publicUrl: cloudRes.publicUrl,
          originalName: validated.safeFilename,
          displayName,
          mimeType: validated.actualMime,
          format: cloudRes.format ?? validated.extension,
          sizeBytes: BigInt(input.buffer.length),
          width: cloudRes.width ?? validated.width,
          height: cloudRes.height ?? validated.height,
          durationSec: cloudRes.durationSec,
          altText: input.altText?.trim() || null,
          caption: input.caption?.trim() || null,
          description: input.description?.trim() || null,
          checksumSha256: validated.checksumSha256,
          purpose: input.purpose,
          visibility: resolvedVisibility,
          status: "AVAILABLE",
          folderId: input.folderId ?? null,
          uploadedById: authActor.userId!,
          ownerUserId: authActor.userId!,
          agencyId: input.agencyId ?? null,
        },
      });
      if (resolvedVisibility === "PRIVATE") {
        await tx.cmsAsset.update({
          where: { id: asset.id },
          data: { publicUrl: `/api/media/private/${asset.id}` },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: authActor.userId!,
          action: "media.asset.uploaded",
          entityType: "CmsAsset",
          entityId: asset.id,
          nextState: {
            provider: "CLOUDINARY",
            purpose: input.purpose,
            visibility: resolvedVisibility,
            sizeBytes: input.buffer.length,
          },
        },
      });
      return asset;
    });

    return serializeMediaAsset(created);
  }

  if (storage.provider === "S3") {
    const folder = resolveCloudinaryFolder(input.purpose);
    const s3Res = await uploadBufferToS3({
      buffer: input.buffer,
      actualMime: validated.actualMime,
      safeFilename: validated.safeFilename,
      publicId: `bhm-${token}`,
      folder,
      visibility: resolvedVisibility,
    });

    const created = await prisma.$transaction(async (tx) => {
      const asset = await tx.cmsAsset.create({
        data: {
          type: validated.cmsAssetType,
          provider: "S3",
          storageKey: s3Res.storageKey,
          providerAssetId: s3Res.providerAssetId,
          providerPublicId: s3Res.providerPublicId,
          publicUrl: s3Res.publicUrl,
          originalName: validated.safeFilename,
          displayName,
          mimeType: validated.actualMime,
          format: s3Res.format ?? validated.extension,
          sizeBytes: BigInt(input.buffer.length),
          width: validated.width,
          height: validated.height,
          altText: input.altText?.trim() || null,
          caption: input.caption?.trim() || null,
          description: input.description?.trim() || null,
          checksumSha256: validated.checksumSha256,
          purpose: input.purpose,
          visibility: resolvedVisibility,
          status: "AVAILABLE",
          folderId: input.folderId ?? null,
          uploadedById: authActor.userId!,
          ownerUserId: authActor.userId!,
          agencyId: input.agencyId ?? null,
        },
      });
      if (resolvedVisibility === "PRIVATE") {
        await tx.cmsAsset.update({
          where: { id: asset.id },
          data: { publicUrl: `/api/media/private/${asset.id}` },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: authActor.userId!,
          action: "media.asset.uploaded",
          entityType: "CmsAsset",
          entityId: asset.id,
          nextState: {
            provider: "S3",
            purpose: input.purpose,
            visibility: resolvedVisibility,
            sizeBytes: input.buffer.length,
          },
        },
      });
      return asset;
    });

    return serializeMediaAsset(created);
  }

  // LOCAL_DEV persistent storage (isolates PRIVATE vs PUBLIC volumes)
  const diskFilename = `${token}-${validated.safeFilename}`;
  await writeLocalDevFile({
    filename: diskFilename,
    buffer: input.buffer,
    visibility: resolvedVisibility,
  });

  try {
    const created = await prisma.$transaction(async (tx) => {
      const asset = await tx.cmsAsset.create({
        data: {
          type: validated.cmsAssetType,
          provider: "LOCAL_DEV",
          storageKey: diskFilename,
          publicUrl: "/api/media/file/pending",
          originalName: validated.safeFilename,
          displayName,
          mimeType: validated.actualMime,
          format: validated.extension,
          sizeBytes: BigInt(input.buffer.length),
          width: validated.width,
          height: validated.height,
          altText: input.altText?.trim() || null,
          caption: input.caption?.trim() || null,
          description: input.description?.trim() || null,
          checksumSha256: validated.checksumSha256,
          purpose: input.purpose,
          visibility: resolvedVisibility,
          status: "AVAILABLE",
          folderId: input.folderId ?? null,
          uploadedById: authActor.userId!,
          ownerUserId: authActor.userId!,
          agencyId: input.agencyId ?? null,
        },
      });
      const resolvedUrl =
        resolvedVisibility === "PUBLIC"
          ? `/api/media/file/${asset.id}`
          : `/api/media/private/${asset.id}`;
      const updated = await tx.cmsAsset.update({
        where: { id: asset.id },
        data: { publicUrl: resolvedUrl },
      });
      await tx.auditLog.create({
        data: {
          actorId: authActor.userId!,
          action: "media.asset.uploaded",
          entityType: "CmsAsset",
          entityId: updated.id,
          nextState: {
            provider: "LOCAL_DEV",
            purpose: input.purpose,
            visibility: resolvedVisibility,
            sizeBytes: input.buffer.length,
          },
        },
      });
      return updated;
    });

    return serializeMediaAsset(created);
  } catch (err) {
    await deleteLocalDevFile({
      storageKey: diskFilename,
      visibility: resolvedVisibility,
    }).catch(() => {});
    throw err;
  }
}

export function serializeMediaAsset(row: {
  id: string;
  type: CmsAssetType;
  provider: CmsStorageProvider;
  storageKey: string;
  providerPublicId?: string | null;
  publicUrl: string;
  thumbnailUrl?: string | null;
  originalName: string;
  displayName?: string | null;
  mimeType: string;
  format?: string | null;
  sizeBytes: bigint;
  width: number | null;
  height: number | null;
  durationSec?: number | null;
  altText: string | null;
  caption?: string | null;
  description?: string | null;
  checksumSha256?: string | null;
  purpose: string;
  visibility: string;
  status: string;
  folderId?: string | null;
  uploadedById?: string | null;
  ownerUserId?: string | null;
  agencyId?: string | null;
  transformations?: Prisma.JsonValue | null;
  licenseSource?: string | null;
  isDemoAsset?: boolean;
  archivedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  folder?: { id: string; name: string; slug: string } | null;
  uploadedBy?: { id: string; fullName: string } | null;
  tags?: Array<{ tag: { id: string; name: string; slug: string } }>;
  _count?: { references?: number; propertyMedia?: number; sections?: number; editorialArticles?: number };
}) {
  const usageCount =
    (row._count?.references ?? 0) +
    (row._count?.propertyMedia ?? 0) +
    (row._count?.sections ?? 0) +
    (row._count?.editorialArticles ?? 0);

  return {
    id: row.id,
    type: row.type,
    provider: row.provider,
    storageKey: row.visibility === "PRIVATE" ? "[restricted]" : row.storageKey,
    publicUrl: row.publicUrl,
    thumbnailUrl: row.thumbnailUrl ?? (row.type === "IMAGE" ? row.publicUrl : null),
    originalName: row.originalName,
    displayName: row.displayName ?? row.originalName,
    mimeType: row.mimeType,
    format: row.format ?? null,
    sizeBytes: Number(row.sizeBytes),
    width: row.width,
    height: row.height,
    durationSec: row.durationSec ?? null,
    altText: row.altText,
    caption: row.caption ?? null,
    description: row.description ?? null,
    purpose: row.purpose,
    visibility: row.visibility,
    status: row.status,
    folderId: row.folderId ?? null,
    folder: row.folder ?? null,
    uploadedById: row.uploadedById ?? null,
    uploadedByName: row.uploadedBy?.fullName ?? null,
    ownerUserId: row.ownerUserId ?? null,
    agencyId: row.agencyId ?? null,
    transformations: row.transformations ?? null,
    licenseSource: row.licenseSource ?? null,
    isDemoAsset: Boolean(row.isDemoAsset),
    tags: (row.tags ?? []).map((t) => t.tag),
    usageCount,
    archivedAt: row.archivedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listMediaAssets(
  actor: AuthorizationActor | null,
  rawQuery?: unknown
) {
  const query = mediaAssetListQuerySchema.parse(rawQuery ?? {});
  const authWhere = await buildAuthorizedAssetWhere(actor, query.scopeMode);

  if (!isDatabaseConfigured()) {
    return {
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: query.pageSize,
      totalPages: 0,
    };
  }

  let createdAtFilter: Date | undefined;
  if (query.dateRange !== "ALL") {
    const days = query.dateRange === "7D" ? 7 : query.dateRange === "30D" ? 30 : 90;
    createdAtFilter = new Date(Date.now() - days * 86400 * 1000);
  }

  const filters: Prisma.CmsAssetWhereInput[] = [authWhere];

  if (query.type !== "ALL") filters.push({ type: query.type });
  if (query.purpose !== "ALL") filters.push({ purpose: query.purpose });
  if (query.visibility !== "ALL") filters.push({ visibility: query.visibility });
  if (query.status !== "ALL") filters.push({ status: query.status });
  if (query.folderId === "ROOT") {
    filters.push({ folderId: null });
  } else if (query.folderId) {
    filters.push({ folderId: query.folderId });
  }
  if (query.tagSlug) {
    filters.push({ tags: { some: { tag: { slug: query.tagSlug } } } });
  }
  if (createdAtFilter) {
    filters.push({ createdAt: { gte: createdAtFilter } });
  }
  if (query.usageFilter === "USED") {
    filters.push({
      OR: [
        { references: { some: {} } },
        { propertyMedia: { some: {} } },
        { sections: { some: {} } },
        { editorialArticles: { some: {} } },
      ],
    });
  } else if (query.usageFilter === "UNUSED") {
    filters.push({
      AND: [
        { references: { none: {} } },
        { propertyMedia: { none: {} } },
        { sections: { none: {} } },
        { editorialArticles: { none: {} } },
      ],
    });
  }
  if (query.q?.trim()) {
    const term = query.q.trim();
    filters.push({
      OR: [
        { id: term },
        { displayName: { contains: term, mode: "insensitive" } },
        { originalName: { contains: term, mode: "insensitive" } },
        { altText: { contains: term, mode: "insensitive" } },
        { description: { contains: term, mode: "insensitive" } },
        { tags: { some: { tag: { name: { contains: term, mode: "insensitive" } } } } },
      ],
    });
  }

  const where: Prisma.CmsAssetWhereInput = { AND: filters };
  const orderBy: Prisma.CmsAssetOrderByWithRelationInput =
    query.sortBy === "oldest"
      ? { createdAt: "asc" }
      : query.sortBy === "name"
        ? { originalName: "asc" }
        : query.sortBy === "size"
          ? { sizeBytes: "desc" }
          : { createdAt: "desc" };

  const skip = (query.page - 1) * query.pageSize;
  const [rows, totalCount] = await Promise.all([
    prisma.cmsAsset.findMany({
      where,
      orderBy,
      skip,
      take: query.pageSize,
      include: {
        folder: { select: { id: true, name: true, slug: true } },
        uploadedBy: { select: { id: true, fullName: true } },
        tags: { include: { tag: { select: { id: true, name: true, slug: true } } } },
        _count: {
          select: {
            references: true,
            propertyMedia: true,
            sections: true,
            editorialArticles: true,
          },
        },
      },
    }),
    prisma.cmsAsset.count({ where }),
  ]);

  const serialized = rows.map(serializeMediaAsset);
  if (query.sortBy === "usage") {
    serialized.sort((a, b) => b.usageCount - a.usageCount);
  }

  return {
    items: serialized,
    totalCount,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.ceil(totalCount / query.pageSize),
  };
}

export async function getMediaAssetDetail(
  actor: AuthorizationActor | null,
  assetId: string
) {
  if (!isDatabaseConfigured()) throw new PropertyNotFoundError("Asset not found.");
  const row = await prisma.cmsAsset.findUnique({
    where: { id: assetId },
    include: {
      folder: { select: { id: true, name: true, slug: true } },
      uploadedBy: { select: { id: true, fullName: true } },
      tags: { include: { tag: { select: { id: true, name: true, slug: true } } } },
      _count: {
        select: {
          references: true,
          propertyMedia: true,
          sections: true,
          editorialArticles: true,
        },
      },
    },
  });

  if (!row || row.deletedAt) {
    throw new PropertyNotFoundError("Media asset not found.");
  }

  await assertCanManageAsset(actor, row, "READ");
  const refDetails = await getAssetReferencesDetailed(row.id);

  return {
    ...serializeMediaAsset(row),
    references: refDetails.references,
    hasRetainedRevisionDependency: refDetails.hasRetainedRevisionDependency,
  };
}

export async function updateMediaAssetMetadata(
  actor: AuthorizationActor | null,
  assetId: string,
  rawInput: unknown
) {
  const input = mediaMetadataUpdateSchema.parse(rawInput);
  if (!isDatabaseConfigured()) throw new PropertyNotFoundError("Asset not found.");

  const asset = await prisma.cmsAsset.findUnique({ where: { id: assetId } });
  if (!asset || asset.deletedAt) throw new PropertyNotFoundError("Media asset not found.");

  await assertCanManageAsset(
    actor,
    asset,
    input.action === "ARCHIVE" || input.action === "RESTORE" ? "ARCHIVE" : "UPDATE"
  );

  // Prevent archiving while actively referenced by published content if archiving
  if (input.action === "ARCHIVE") {
    const refs = await getAssetReferencesDetailed(assetId);
    if (refs.references.some((r) => r.isPublished)) {
      throw new PropertyConflictError(
        `This asset is actively referenced by ${refs.totalCount} published resource(s). Remove published references or replace the asset before archiving.`
      );
    }
  }

  let resolvedTagIds = input.tagIds;
  if (input.tagNames && input.tagNames.length > 0) {
    const upsertedTags = await Promise.all(
      input.tagNames.map((name) => {
        const slug = slugifyName(name);
        return prisma.mediaTag.upsert({
          where: { slug },
          create: { name: name.trim(), slug },
          update: {},
          select: { id: true },
        });
      })
    );
    resolvedTagIds = Array.from(
      new Set([...(resolvedTagIds ?? []), ...upsertedTags.map((t) => t.id)])
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (resolvedTagIds !== undefined) {
      await tx.mediaAssetTag.deleteMany({ where: { assetId } });
      if (resolvedTagIds.length > 0) {
        await tx.mediaAssetTag.createMany({
          data: resolvedTagIds.map((tagId) => ({ assetId, tagId })),
          skipDuplicates: true,
        });
      }
    }

    const row = await tx.cmsAsset.update({
      where: { id: assetId },
      data: {
        ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
        ...(input.altText !== undefined ? { altText: input.altText } : {}),
        ...(input.caption !== undefined ? { caption: input.caption } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.folderId !== undefined ? { folderId: input.folderId } : {}),
        ...(input.transformations !== undefined
          ? { transformations: input.transformations ? toJson(input.transformations) : undefined }
          : {}),
        ...(input.action === "ARCHIVE"
          ? { status: "ARCHIVED", archivedAt: new Date() }
          : input.action === "RESTORE"
            ? { status: "AVAILABLE", archivedAt: null }
            : {}),
      },
      include: {
        folder: { select: { id: true, name: true, slug: true } },
        uploadedBy: { select: { id: true, fullName: true } },
        tags: { include: { tag: { select: { id: true, name: true, slug: true } } } },
        _count: {
          select: {
            references: true,
            propertyMedia: true,
            sections: true,
            editorialArticles: true,
          },
        },
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor!.userId!,
        action: `media.asset.${input.action.toLowerCase()}`,
        entityType: "CmsAsset",
        entityId: assetId,
        nextState: toJson(input),
      },
    });

    return row;
  });

  return serializeMediaAsset(updated);
}

export async function replaceMediaAsset(
  actor: AuthorizationActor | null,
  sourceAssetId: string,
  options: {
    replacementAssetId: string;
    confirmGlobalReplacement: boolean;
    targetReferenceIds?: string[];
  }
) {
  if (!isDatabaseConfigured()) throw new PropertyValidationError("Database connection required.");
  const [source, replacement] = await Promise.all([
    prisma.cmsAsset.findUnique({ where: { id: sourceAssetId } }),
    prisma.cmsAsset.findUnique({ where: { id: options.replacementAssetId } }),
  ]);
  if (!source || source.deletedAt) throw new PropertyNotFoundError("Source asset not found.");
  if (!replacement || replacement.deletedAt || replacement.status !== "AVAILABLE") {
    throw new PropertyValidationError("Replacement asset is invalid or unavailable.");
  }

  await assertCanManageAsset(actor, source, "REPLACE");
  const refs = await getAssetReferencesDetailed(sourceAssetId);

  if (!options.confirmGlobalReplacement && (!options.targetReferenceIds || options.targetReferenceIds.length === 0)) {
    return {
      requiresConfirmation: true,
      affectedReferences: refs.references,
      replacedCount: 0,
    };
  }

  const result = await prisma.$transaction(async (tx) => {
    let updatedCount = 0;

    // Update direct foreign keys when global replacement is explicitly confirmed
    if (options.confirmGlobalReplacement) {
      const pm = await tx.propertyMedia.updateMany({
        where: { assetId: source.id },
        data: { assetId: replacement.id, url: replacement.publicUrl },
      });
      const sec = await tx.cmsSection.updateMany({
        where: { assetId: source.id },
        data: { assetId: replacement.id },
      });
      const art = await tx.editorialArticle.updateMany({
        where: { coverAssetId: source.id },
        data: { coverAssetId: replacement.id, coverImageUrl: replacement.publicUrl },
      });
      const mr = await tx.mediaReference.updateMany({
        where: { assetId: source.id },
        data: { assetId: replacement.id },
      });
      updatedCount = pm.count + sec.count + art.count + mr.count;
    } else if (options.targetReferenceIds && options.targetReferenceIds.length > 0) {
      const mr = await tx.mediaReference.updateMany({
        where: { id: { in: options.targetReferenceIds }, assetId: source.id },
        data: { assetId: replacement.id },
      });
      updatedCount = mr.count;
    }

    await tx.auditLog.create({
      data: {
        actorId: actor!.userId!,
        action: "media.asset.replaced",
        entityType: "CmsAsset",
        entityId: source.id,
        nextState: {
          replacementAssetId: replacement.id,
          globalReplacement: options.confirmGlobalReplacement,
          updatedCount,
        },
      },
    });
    return updatedCount;
  });

  return {
    requiresConfirmation: false,
    affectedReferences: refs.references,
    replacedCount: result,
  };
}

export async function permanentlyDeleteMediaAsset(
  actor: AuthorizationActor | null,
  assetId: string
) {
  if (!isDatabaseConfigured()) throw new PropertyValidationError("Database connection required.");
  const asset = await prisma.cmsAsset.findUnique({ where: { id: assetId } });
  if (!asset) throw new PropertyNotFoundError("Media asset not found.");

  await assertCanManageAsset(actor, asset, "DELETE_PERMANENT");

  if (asset.provider === "SYSTEM_STATIC" || asset.isDemoAsset) {
    throw new PropertyConflictError(
      "System static or protected demonstration assets cannot be permanently deleted through runtime cleanup."
    );
  }

  const refAudit = await getAssetReferencesDetailed(assetId);
  if (refAudit.totalCount > 0 || refAudit.hasRetainedRevisionDependency) {
    throw new PropertyConflictError(
      `Deletion blocked: asset is still referenced by ${refAudit.totalCount} active or retained published resource(s). Remove references before deleting.`
    );
  }

  // Mark DELETION_PENDING before calling external storage provider
  await prisma.cmsAsset.update({
    where: { id: assetId },
    data: { status: "DELETION_PENDING" },
  });

  if (asset.provider === "CLOUDINARY") {
    const resourceType = asset.type === "VIDEO" ? "video" : asset.type === "DOCUMENT" ? "raw" : "image";
    const deliveryType = asset.visibility === "PRIVATE" ? "authenticated" : "upload";
    const cloudResult = await deleteCloudinaryResource({
      publicId: asset.providerPublicId ?? asset.storageKey,
      resourceType,
      deliveryType,
    });
    if (!cloudResult.deleted) {
      await prisma.cmsAsset.update({
        where: { id: assetId },
        data: { status: "AVAILABLE", failureReason: `Provider delete failed: ${cloudResult.result}` },
      });
      throw new PropertyValidationError(
        "Cloudinary asset deletion failed; database record was preserved so reconciliation can retry safely."
      );
    }
  } else if (asset.provider === "S3") {
    const s3Result = await deleteS3Object({
      objectKey: asset.providerPublicId ?? asset.storageKey,
    });
    if (!s3Result.deleted) {
      await prisma.cmsAsset.update({
        where: { id: assetId },
        data: { status: "AVAILABLE", failureReason: `S3 delete failed: ${s3Result.result}` },
      });
      throw new PropertyValidationError(
        "AWS S3 asset deletion failed; database record was preserved so reconciliation can retry safely."
      );
    }
  } else if (asset.provider === "LOCAL_DEV") {
    await deleteLocalDevFile({
      storageKey: asset.storageKey,
      visibility: asset.visibility,
    });
  }

  await prisma.$transaction(async (tx) => {
    await tx.mediaAssetTag.deleteMany({ where: { assetId } });
    await tx.cmsAsset.delete({ where: { id: assetId } });
    await tx.auditLog.create({
      data: {
        actorId: actor!.userId!,
        action: "media.asset.deleted_permanently",
        entityType: "CmsAsset",
        entityId: assetId,
        previousState: {
          originalName: asset.originalName,
          provider: asset.provider,
          storageKey: asset.storageKey,
        },
      },
    });
  });

  return { deleted: true, assetId };
}

// ============================================================================
// FOLDER & TAG MANAGEMENT
// ============================================================================

export async function listMediaFolders(
  actor: AuthorizationActor | null,
  scopeMode: "ADMIN_LIBRARY" | "CMS_PICKER" | "MY_ASSETS" = "ADMIN_LIBRARY"
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  if (!isDatabaseConfigured() || typeof prisma.mediaFolder?.findMany !== "function") {
    return { items: [] };
  }

  const isMediaAdmin = hasPermission(actor, "admin:manage_cms_media");
  const isVerificationReviewer =
    actor.roles.includes("SUPER_ADMIN") ||
    hasPermission(actor, "admin:review_business_verifications");

  let where: Prisma.MediaFolderWhereInput = { archivedAt: null };
  if (scopeMode === "CMS_PICKER") {
    where = {
      archivedAt: null,
      scope: { in: ["GLOBAL_CMS", "PROPERTY"] },
    };
  } else if (scopeMode === "ADMIN_LIBRARY" && isMediaAdmin) {
    where = isVerificationReviewer
      ? { archivedAt: null }
      : { archivedAt: null, scope: { not: "PRIVATE_VERIFICATION" } };
  } else {
    const activeOrgIds = actor.organizations.filter((o) => o.isActive).map((o) => o.organizationId);
    where = {
      archivedAt: null,
      OR: [
        { ownerUserId: actor.userId },
        ...(activeOrgIds.length > 0 ? [{ agencyId: { in: activeOrgIds } }] : []),
      ],
    };
  }

  const rows = await prisma.mediaFolder.findMany({
    where,
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      _count: {
        select: { assets: { where: { deletedAt: null, archivedAt: null } } },
      },
    },
  });

  return {
    items: rows.map((f) => ({
      id: f.id,
      name: f.name,
      slug: f.slug,
      parentId: f.parentId,
      scope: f.scope,
      description: f.description,
      isSystem: f.isSystem,
      assetCount: f._count.assets,
    })),
  };
}

async function assertNoFolderCycle(folderId: string, targetParentId: string | null | undefined) {
  if (!targetParentId) return;
  if (targetParentId === folderId) {
    throw new PropertyValidationError("A folder cannot be moved inside itself.");
  }

  let cursorId: string | null = targetParentId;
  const visited = new Set<string>([folderId]);
  while (cursorId) {
    if (visited.has(cursorId)) {
      throw new PropertyValidationError("Folder cycle detected: target parent is a descendant of this folder.");
    }
    visited.add(cursorId);
    const parentRow: { parentId: string | null } | null = await prisma.mediaFolder.findUnique({
      where: { id: cursorId },
      select: { parentId: true },
    });
    cursorId = parentRow?.parentId ?? null;
  }
}

export async function createMediaFolder(actor: AuthorizationActor | null, rawInput: unknown) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  const input = mediaFolderCreateSchema.parse(rawInput);
  if (!isDatabaseConfigured()) throw new PropertyValidationError("Database connection required.");

  if (input.scope === "GLOBAL_CMS" || input.scope === "PRIVATE_VERIFICATION") {
    assertPermission(actor, "admin:manage_cms_media");
  }

  const slug = `${slugifyName(input.name)}-${randomUUID().slice(0, 4)}`;
  const folder = await prisma.$transaction(async (tx) => {
    const row = await tx.mediaFolder.create({
      data: {
        name: input.name,
        slug,
        parentId: input.parentId ?? null,
        scope: input.scope,
        description: input.description ?? null,
        ownerUserId: input.scope === "USER" || input.scope === "PROPERTY" ? actor.userId : null,
        agencyId: input.agencyId ?? null,
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: "media.folder.created",
        entityType: "MediaFolder",
        entityId: row.id,
        nextState: { name: row.name, scope: row.scope },
      },
    });
    return row;
  });

  return folder;
}

export async function updateMediaFolder(
  actor: AuthorizationActor | null,
  folderId: string,
  rawInput: unknown
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  const input = mediaFolderUpdateSchema.parse(rawInput);
  if (!isDatabaseConfigured()) throw new PropertyValidationError("Database connection required.");

  const folder = await prisma.mediaFolder.findUnique({
    where: { id: folderId },
    include: {
      _count: {
        select: {
          assets: { where: { deletedAt: null } },
          children: { where: { archivedAt: null } },
        },
      },
    },
  });
  if (!folder) throw new PropertyNotFoundError("Media folder not found.");

  if (
    !hasPermission(actor, "admin:manage_cms_media") &&
    folder.ownerUserId !== actor.userId
  ) {
    throw new AuthorizationError("You cannot modify this media folder.", 403, "FORBIDDEN");
  }

  if (input.parentId !== undefined) {
    await assertNoFolderCycle(folderId, input.parentId);
  }

  if (input.archive && (folder._count.assets > 0 || folder._count.children > 0)) {
    throw new PropertyConflictError(
      "Move all assets and subfolders out of this folder before archiving it."
    );
  }

  const updated = await prisma.mediaFolder.update({
    where: { id: folderId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.parentId !== undefined ? { parentId: input.parentId } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.archive ? { archivedAt: new Date() } : {}),
    },
  });

  return updated;
}

export async function bulkMoveAssetsToFolder(actor: AuthorizationActor | null, rawInput: unknown) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  const input = mediaBulkMoveSchema.parse(rawInput);
  if (!isDatabaseConfigured()) throw new PropertyValidationError("Database connection required.");

  if (input.folderId) {
    const folder = await prisma.mediaFolder.findUnique({ where: { id: input.folderId } });
    if (!folder || folder.archivedAt) {
      throw new PropertyNotFoundError("Destination folder does not exist.");
    }
  }

  const assets = await prisma.cmsAsset.findMany({ where: { id: { in: input.assetIds } } });
  for (const asset of assets) {
    await assertCanManageAsset(actor, asset, "UPDATE");
  }

  await prisma.cmsAsset.updateMany({
    where: { id: { in: input.assetIds } },
    data: { folderId: input.folderId },
  });

  await prisma.auditLog.create({
    data: {
      actorId: actor.userId,
      action: "media.assets.bulk_moved",
      entityType: "CmsAsset",
      entityId: input.folderId ?? "ROOT",
      nextState: { assetCount: input.assetIds.length, folderId: input.folderId },
    },
  });

  return { movedCount: assets.length, folderId: input.folderId };
}

export async function listOrCreateMediaTag(
  actor: AuthorizationActor | null,
  rawInput?: unknown
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  if (!isDatabaseConfigured() || typeof prisma.mediaTag?.findMany !== "function") {
    return { items: [] };
  }

  if (rawInput) {
    assertPermission(actor, "admin:manage_cms_media");
    const parsed = mediaTagInputSchema.parse(rawInput);
    const slug = parsed.slug ?? slugifyName(parsed.name);
    const created = await prisma.mediaTag.upsert({
      where: { slug },
      create: { name: parsed.name, slug },
      update: { name: parsed.name },
    });
    return { created };
  }

  const items = await prisma.mediaTag.findMany({
    orderBy: { name: "asc" },
    take: 100,
  });
  return { items };
}

// ============================================================================
// STORAGE USAGE OVERVIEW & ORPHAN RECONCILIATION
// ============================================================================

export async function getAdminMediaStorageOverview(actor: AuthorizationActor | null) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "admin:manage_cms_media");
  const storageStatus = getUnifiedMediaStorageStatus();
  const settings = await getMediaPlatformSettings();

  if (!isDatabaseConfigured()) {
    return {
      storageStatus,
      settings,
      totals: { totalAssets: 0, totalRecordedOriginalBytes: 0, failedUploads: 0, pendingUploads: 0 },
      byType: [],
      byPurpose: [],
      orphanCandidates: [],
    };
  }

  const retentionCutoff = new Date(Date.now() - settings.orphanRetentionDays * 86400 * 1000);

  const [agg, byType, byPurpose, failedCount, pendingCount, orphanRows] = await Promise.all([
    prisma.cmsAsset.aggregate({
      where: { deletedAt: null },
      _count: { _all: true },
      _sum: { sizeBytes: true },
    }),
    prisma.cmsAsset.groupBy({
      by: ["type"],
      where: { deletedAt: null },
      _count: { _all: true },
      _sum: { sizeBytes: true },
    }),
    prisma.cmsAsset.groupBy({
      by: ["purpose"],
      where: { deletedAt: null },
      _count: { _all: true },
      _sum: { sizeBytes: true },
    }),
    prisma.cmsAsset.count({ where: { status: "FAILED", deletedAt: null } }),
    prisma.cmsAsset.count({ where: { status: "PENDING_UPLOAD", deletedAt: null } }),
    prisma.cmsAsset.findMany({
      where: {
        deletedAt: null,
        isDemoAsset: false,
        provider: { not: "SYSTEM_STATIC" },
        createdAt: { lt: retentionCutoff },
        references: { none: {} },
        propertyMedia: { none: {} },
        sections: { none: {} },
        editorialArticles: { none: {} },
      },
      orderBy: { createdAt: "asc" },
      take: 40,
      select: {
        id: true,
        originalName: true,
        displayName: true,
        type: true,
        purpose: true,
        sizeBytes: true,
        status: true,
        createdAt: true,
      },
    }),
  ]);

  return {
    storageStatus,
    settings,
    note:
      "Byte totals reflect original uploaded file sizes recorded by property25 PostgreSQL metadata, excluding provider-side CDN derivative/bandwidth billing.",
    totals: {
      totalAssets: agg._count._all,
      totalRecordedOriginalBytes: Number(agg._sum.sizeBytes ?? 0),
      failedUploads: failedCount,
      pendingUploads: pendingCount,
    },
    byType: byType.map((r) => ({
      type: r.type,
      count: r._count._all,
      bytes: Number(r._sum.sizeBytes ?? 0),
    })),
    byPurpose: byPurpose.map((r) => ({
      purpose: r.purpose,
      count: r._count._all,
      bytes: Number(r._sum.sizeBytes ?? 0),
    })),
    orphanCandidates: orphanRows.map((o) => ({
      id: o.id,
      displayName: o.displayName ?? o.originalName,
      type: o.type,
      purpose: o.purpose,
      sizeBytes: Number(o.sizeBytes),
      status: o.status,
      createdAt: o.createdAt.toISOString(),
    })),
  };
}

export async function runOrphanMediaReconciliation(
  actor: AuthorizationActor | null,
  options: { dryRun: boolean; assetIds?: string[] }
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "admin:manage_system_settings");

  const overview = await getAdminMediaStorageOverview(actor);
  const candidates = options.assetIds
    ? overview.orphanCandidates.filter((c) => options.assetIds!.includes(c.id))
    : overview.orphanCandidates;

  if (options.dryRun) {
    return {
      dryRun: true,
      candidateCount: candidates.length,
      deletedCount: 0,
      skippedReferencedCount: 0,
      candidates,
    };
  }

  let deletedCount = 0;
  let skippedReferencedCount = 0;
  for (const candidate of candidates) {
    try {
      await permanentlyDeleteMediaAsset(actor, candidate.id);
      deletedCount++;
    } catch {
      skippedReferencedCount++;
    }
  }

  return {
    dryRun: false,
    candidateCount: candidates.length,
    deletedCount,
    skippedReferencedCount,
    candidates,
  };
}

// ============================================================================
// WEBSITE BRANDING & ICON ASSET CONFIGURATION
// ============================================================================

export async function getBrandingConfiguration(): Promise<{
  published: BrandingConfigInput;
  draft: BrandingConfigInput;
  version: number;
  publishedVersion: number;
  publishedAt: string;
}> {
  if (
    !isDatabaseConfigured() ||
    typeof prisma.brandingConfiguration?.findUnique !== "function"
  ) {
    return {
      published: DEFAULT_BRANDING_CONFIG,
      draft: DEFAULT_BRANDING_CONFIG,
      version: 1,
      publishedVersion: 1,
      publishedAt: new Date("2026-11-18T00:00:00.000Z").toISOString(),
    };
  }

  try {
    const row = await prisma.brandingConfiguration.findUnique({
      where: { id: "default" },
    });
    if (!row) {
      return {
        published: DEFAULT_BRANDING_CONFIG,
        draft: DEFAULT_BRANDING_CONFIG,
        version: 1,
        publishedVersion: 1,
        publishedAt: new Date("2026-11-18T00:00:00.000Z").toISOString(),
      };
    }

    const published: BrandingConfigInput = {
      primaryLogoAssetId: row.primaryLogoAssetId,
      primaryLogoUrl: row.primaryLogoUrl,
      darkLogoAssetId: row.darkLogoAssetId,
      darkLogoUrl: row.darkLogoUrl,
      headerLogoAssetId: row.headerLogoAssetId,
      headerLogoUrl: row.headerLogoUrl,
      footerLogoAssetId: row.footerLogoAssetId,
      footerLogoUrl: row.footerLogoUrl,
      faviconAssetId: row.faviconAssetId,
      faviconUrl: row.faviconUrl,
      appleTouchIconAssetId: row.appleTouchIconAssetId,
      appleTouchIconUrl: row.appleTouchIconUrl,
      ogShareImageAssetId: row.ogShareImageAssetId,
      ogShareImageUrl: row.ogShareImageUrl,
      defaultPropertyCoverUrl: row.defaultPropertyCoverUrl,
      defaultAvatarUrl: row.defaultAvatarUrl,
    };
    const draft = row.draftPayload
      ? brandingConfigSchema.parse(row.draftPayload)
      : published;

    return {
      published,
      draft,
      version: row.version,
      publishedVersion: row.publishedVersion,
      publishedAt: row.publishedAt.toISOString(),
    };
  } catch {
    return {
      published: DEFAULT_BRANDING_CONFIG,
      draft: DEFAULT_BRANDING_CONFIG,
      version: 1,
      publishedVersion: 1,
      publishedAt: new Date("2026-11-18T00:00:00.000Z").toISOString(),
    };
  }
}

export async function saveBrandingDraft(
  actor: AuthorizationActor | null,
  rawInput: unknown
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "admin:manage_cms_settings");
  const input = brandingConfigSchema.parse(rawInput);

  if (!isDatabaseConfigured()) throw new PropertyValidationError("Database required.");

  const saved = await prisma.$transaction(async (tx) => {
    const row = await tx.brandingConfiguration.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        draftPayload: toJson(input),
        updatedById: actor.userId,
      },
      update: {
        draftPayload: toJson(input),
        version: { increment: 1 },
        updatedById: actor.userId,
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: "admin.branding.draft_saved",
        entityType: "BrandingConfiguration",
        entityId: "default",
        nextState: toJson(input),
      },
    });
    return row;
  });

  return { version: saved.version, draft: input };
}

export async function publishBrandingConfiguration(
  actor: AuthorizationActor | null,
  rawInput?: unknown
) {
  if (!actor || !actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication required.", 401, "UNAUTHENTICATED");
  }
  assertPermission(actor, "admin:manage_cms_settings");
  if (!isDatabaseConfigured()) throw new PropertyValidationError("Database required.");

  const current = await getBrandingConfiguration();
  const payload = rawInput ? brandingConfigSchema.parse(rawInput) : current.draft;

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.brandingConfiguration.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        ...payload,
        draftPayload: toJson(payload),
        version: 1,
        publishedVersion: 1,
        publishedAt: new Date(),
        updatedById: actor.userId,
      },
      update: {
        ...payload,
        draftPayload: toJson(payload),
        version: { increment: 1 },
        publishedVersion: current.version + 1,
        publishedAt: new Date(),
        updatedById: actor.userId,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: "admin.branding.published",
        entityType: "BrandingConfiguration",
        entityId: "default",
        nextState: toJson(payload),
      },
    });
    return row;
  });

  invalidatePublicMarketplaceCache({
    tags: [PUBLIC_CACHE_TAGS.CMS_SETTINGS, PUBLIC_CACHE_TAGS.SEO_CONFIG],
    paths: ["/"],
  });

  return {
    publishedVersion: updated.publishedVersion,
    publishedAt: updated.publishedAt.toISOString(),
    published: payload,
  };
}

export const getCachedPublishedBrandingConfiguration = createPublicCachedLoader(
  async () => {
    const config = await getBrandingConfiguration();
    return config.published;
  },
  ["public-branding-config-v2"],
  {
    revalidateSeconds: 120,
    tags: [PUBLIC_CACHE_TAGS.CMS_SETTINGS, PUBLIC_CACHE_TAGS.SEO_CONFIG],
  }
);

export async function readAssetBinaryStream(assetId: string) {
  if (!isDatabaseConfigured()) throw new PropertyNotFoundError("Asset not found.");
  const asset = await prisma.cmsAsset.findUnique({ where: { id: assetId } });
  if (!asset || asset.deletedAt) throw new PropertyNotFoundError("Media asset not found.");

  if (asset.provider === "LOCAL_DEV") {
    const bytes = await readLocalDevFile({
      storageKey: asset.storageKey,
      visibility: asset.visibility,
    });
    return { bytes, asset };
  }

  throw new PropertyNotFoundError("Asset is stored externally on cloud CDN.");
}
