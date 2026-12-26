import { randomUUID } from "node:crypto";
import path from "node:path";
import type { CmsAssetType, CmsStorageProvider } from "@/lib/db/types";
import { hasPermission } from "@/lib/auth/rbac";
import { assertPermission, AuthorizationError, type AuthorizationActor } from "@/lib/auth/session";
import { isDatabaseConfigured, prisma } from "@/lib/db/client";
import {
  deleteLocalDevFile,
  deleteS3Object,
  getUnifiedMediaStorageStatus,
  readLocalDevFile,
  resolveCloudinaryFolder,
  uploadBufferToCloudinary,
  uploadBufferToS3,
  writeLocalDevFile,
} from "@/modules/media/providers";
import {
  sanitizeUploadFilename as sanitizeSharedUploadFilename,
  validateMediaBinary,
} from "@/modules/media/validation-service";
import {
  PropertyNotFoundError,
  PropertyValidationError,
} from "@/modules/properties/errors";
import type { MediaUploadPurposeValue } from "@/validations/media";

export interface MediaStorageStatus {
  available: boolean;
  provider: CmsStorageProvider | null;
  modeLabel: string;
  reason: string | null;
}

export function getPropertyMediaStorageStatus(): MediaStorageStatus {
  const unified = getUnifiedMediaStorageStatus();
  return {
    available: unified.available,
    provider: unified.provider,
    modeLabel: unified.modeLabel,
    // Advertisers see this text, so it must not name server settings. Admin > Media shows the cause.
    reason: unified.available
      ? unified.reason
      : "Photo uploads are not available right now. Your other details can still be saved, so please add photos later.",
  };
}

export function sanitizeUploadFilename(originalName: string, fallbackExt: string): string {
  return sanitizeSharedUploadFilename(originalName, fallbackExt);
}

export interface ValidatedUploadPayload {
  actualMime: string;
  extension: string;
  cmsAssetType: CmsAssetType;
  width: number | null;
  height: number | null;
  safeFilename: string;
  checksumSha256: string;
}

function mapMediaTypeToPurpose(
  mediaType: "IMAGE" | "FLOOR_PLAN" | "VIDEO" | "BROCHURE" | "SITE_PLAN"
): MediaUploadPurposeValue {
  if (mediaType === "FLOOR_PLAN") return "FLOOR_PLAN";
  if (mediaType === "VIDEO") return "PROPERTY_VIDEO";
  if (mediaType === "BROCHURE") return "BROCHURE";
  if (mediaType === "SITE_PLAN") return "SITE_PLAN";
  return "PROPERTY_PHOTO";
}

export function validateUploadedFileBytes(params: {
  buffer: Buffer;
  declaredMime: string;
  originalName: string;
  mediaType: "IMAGE" | "FLOOR_PLAN" | "VIDEO" | "BROCHURE" | "SITE_PLAN";
  maxImageSizeMb: number;
  maxVideoSizeMb: number;
  maxDocumentSizeMb: number;
}): ValidatedUploadPayload {
  return validateMediaBinary({
    buffer: params.buffer,
    declaredMime: params.declaredMime,
    originalName: params.originalName,
    purpose: mapMediaTypeToPurpose(params.mediaType),
    maxImageSizeMb: params.maxImageSizeMb,
    maxVideoSizeMb: params.maxVideoSizeMb,
    maxDocumentSizeMb: params.maxDocumentSizeMb,
  });
}

export async function uploadPropertyMediaAsset(
  actor: AuthorizationActor,
  input: {
    buffer: Buffer;
    declaredMime: string;
    originalName: string;
    mediaType: "IMAGE" | "FLOOR_PLAN" | "VIDEO" | "BROCHURE" | "SITE_PLAN";
    altText?: string;
    agencyId?: string | null;
  }
) {
  assertPermission(actor, "property:create_draft");
  if (!actor.userId || !isDatabaseConfigured()) {
    throw new PropertyValidationError("Authenticated user and database are required.");
  }

  const storageStatus = getPropertyMediaStorageStatus();
  if (!storageStatus.available || !storageStatus.provider) {
    throw new PropertyValidationError(
      storageStatus.reason ?? "Media storage provider is unavailable."
    );
  }

  const settings = await prisma.propertyPostingSettings.findUnique({
    where: { id: "default" },
  });

  const validated = validateUploadedFileBytes({
    buffer: input.buffer,
    declaredMime: input.declaredMime,
    originalName: input.originalName,
    mediaType: input.mediaType,
    maxImageSizeMb: settings?.maxImageSizeMb ?? 8,
    maxVideoSizeMb: settings?.maxVideoSizeMb ?? 50,
    maxDocumentSizeMb: settings?.maxDocumentSizeMb ?? 10,
  });

  const purpose = mapMediaTypeToPurpose(input.mediaType);
  const token = randomUUID().replace(/-/g, "");
  const displayName =
    input.originalName.replace(/\.[^.]+$/, "").slice(0, 120) || validated.safeFilename;

  if (storageStatus.provider === "CLOUDINARY") {
    const cloudResult = await uploadBufferToCloudinary({
      buffer: input.buffer,
      actualMime: validated.actualMime,
      safeFilename: validated.safeFilename,
      publicId: `prop-${token}`,
      folder: resolveCloudinaryFolder(purpose),
      visibility: "PRIVATE",
    });

    const finalWidth = cloudResult.width ?? validated.width;
    const finalHeight = cloudResult.height ?? validated.height;

    const created = await prisma.$transaction(async (tx) => {
      const asset = await tx.cmsAsset.create({
        data: {
          type: validated.cmsAssetType,
          provider: "CLOUDINARY",
          storageKey: cloudResult.storageKey,
          providerAssetId: cloudResult.providerAssetId,
          providerPublicId: cloudResult.providerPublicId,
          publicUrl: cloudResult.publicUrl,
          originalName: validated.safeFilename,
          displayName,
          mimeType: validated.actualMime,
          format: cloudResult.format ?? validated.extension,
          sizeBytes: BigInt(input.buffer.length),
          width: finalWidth,
          height: finalHeight,
          durationSec: cloudResult.durationSec,
          altText: input.altText?.trim() || null,
          checksumSha256: validated.checksumSha256,
          purpose,
          visibility: "PRIVATE",
          status: "AVAILABLE",
          uploadedById: actor.userId!,
          ownerUserId: actor.userId!,
          agencyId: input.agencyId ?? null,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.userId!,
          action: "property.media.upload",
          entityType: "CmsAsset",
          entityId: asset.id,
          nextState: {
            provider: "CLOUDINARY",
            mimeType: asset.mimeType,
            sizeBytes: input.buffer.length,
            mediaType: input.mediaType,
          },
        },
      });
      return asset;
    });

    return {
      assetId: created.id,
      url: `/api/property-assets/${created.id}`,
      provider: created.provider,
      mimeType: created.mimeType,
      sizeBytes: Number(created.sizeBytes),
      width: created.width,
      height: created.height,
      originalName: created.originalName,
      mediaType: input.mediaType,
    };
  }

  if (storageStatus.provider === "S3") {
    const s3Result = await uploadBufferToS3({
      buffer: input.buffer,
      actualMime: validated.actualMime,
      safeFilename: validated.safeFilename,
      publicId: `prop-${token}`,
      folder: "bhumisetu/properties",
      visibility: "PRIVATE",
    });

    const created = await prisma.$transaction(async (tx) => {
      const asset = await tx.cmsAsset.create({
        data: {
          type: validated.cmsAssetType,
          provider: "S3",
          storageKey: s3Result.storageKey,
          providerAssetId: s3Result.providerAssetId,
          providerPublicId: s3Result.providerPublicId,
          publicUrl: s3Result.publicUrl,
          originalName: validated.safeFilename,
          displayName,
          mimeType: validated.actualMime,
          format: s3Result.format ?? validated.extension,
          sizeBytes: BigInt(input.buffer.length),
          width: validated.width,
          height: validated.height,
          altText: input.altText?.trim() || null,
          checksumSha256: validated.checksumSha256,
          purpose,
          visibility: "PRIVATE",
          status: "AVAILABLE",
          uploadedById: actor.userId!,
          ownerUserId: actor.userId!,
          agencyId: input.agencyId ?? null,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.userId!,
          action: "property.media.upload",
          entityType: "CmsAsset",
          entityId: asset.id,
          nextState: {
            provider: "S3",
            mimeType: asset.mimeType,
            sizeBytes: input.buffer.length,
            mediaType: input.mediaType,
          },
        },
      });
      return asset;
    });

    return {
      assetId: created.id,
      url: `/api/property-assets/${created.id}`,
      provider: created.provider,
      mimeType: created.mimeType,
      sizeBytes: Number(created.sizeBytes),
      width: created.width,
      height: created.height,
      originalName: created.originalName,
      mediaType: input.mediaType,
    };
  }

  // LOCAL_DEV persistent storage
  const diskFilename = `${token}-${validated.safeFilename}`;
  await writeLocalDevFile({
    filename: diskFilename,
    buffer: input.buffer,
    visibility: "PRIVATE",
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
          checksumSha256: validated.checksumSha256,
          purpose,
          visibility: "PRIVATE",
          status: "AVAILABLE",
          uploadedById: actor.userId!,
          ownerUserId: actor.userId!,
          agencyId: input.agencyId ?? null,
        },
      });
      const resolvedUrl = `/api/media/file/${asset.id}`;
      const updated = await tx.cmsAsset.update({
        where: { id: asset.id },
        data: { publicUrl: resolvedUrl },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.userId!,
          action: "property.media.upload",
          entityType: "CmsAsset",
          entityId: updated.id,
          nextState: {
            provider: "LOCAL_DEV",
            mimeType: updated.mimeType,
            sizeBytes: input.buffer.length,
            mediaType: input.mediaType,
          },
        },
      });
      return updated;
    });

    return {
      assetId: created.id,
      url: `/api/property-assets/${created.id}`,
      provider: created.provider,
      mimeType: created.mimeType,
      sizeBytes: Number(created.sizeBytes),
      width: created.width,
      height: created.height,
      originalName: created.originalName,
      mediaType: input.mediaType,
    };
  } catch (err) {
    await deleteLocalDevFile({
      storageKey: diskFilename,
      visibility: "PRIVATE",
    }).catch(() => {});
    throw err;
  }
}

export async function readUploadedLocalAsset(assetId: string) {
  if (!isDatabaseConfigured()) {
    throw new PropertyNotFoundError("Asset not found.");
  }

  const asset = await prisma.cmsAsset.findUnique({
    where: { id: assetId },
    select: {
      id: true,
      provider: true,
      storageKey: true,
      mimeType: true,
      originalName: true,
      visibility: true,
      status: true,
      deletedAt: true,
      purpose: true,
    },
  });

  if (
    !asset ||
    asset.provider !== "LOCAL_DEV" ||
    asset.deletedAt !== null ||
    (asset.status !== undefined && asset.status !== "AVAILABLE" && asset.status !== "ARCHIVED")
  ) {
    throw new PropertyNotFoundError("Media file was not found.");
  }

  // Strictly block private / restricted documents from unauthenticated public file route
  if (
    (asset.visibility && asset.visibility !== "PUBLIC") ||
    asset.purpose === "PRIVATE_VERIFICATION_DOC"
  ) {
    throw new AuthorizationError(
      "Restricted media assets must be accessed via short-lived private tokens.",
      403,
      "FORBIDDEN"
    );
  }

  const bytes = await readLocalDevFile({
    storageKey: path.basename(asset.storageKey),
    visibility: "PUBLIC",
  });

  return {
    bytes,
    mimeType: asset.mimeType,
    originalName: asset.originalName,
  };
}

export async function deleteUploadedPropertyAsset(
  actor: AuthorizationActor,
  assetId: string
) {
  if (!actor.isAuthenticated || !actor.userId) {
    throw new AuthorizationError("Authentication is required.", 401);
  }
  if (!isDatabaseConfigured()) {
    throw new PropertyValidationError("Database is required.");
  }

  const asset = await prisma.cmsAsset.findUnique({
    where: { id: assetId },
    include: {
      propertyMedia: {
        select: {
          id: true,
          propertyId: true,
          property: { select: { ownerId: true, listedById: true, organizationId: true } },
        },
      },
    },
  });

  if (!asset) {
    throw new PropertyNotFoundError("Uploaded media asset was not found.");
  }

  const isModerator = hasPermission(actor, "property:moderate");
  const isUploader = asset.uploadedById === actor.userId;

  if (!isModerator && !isUploader) {
    throw new AuthorizationError("You are not authorized to remove this media asset.", 403);
  }

  // Ensure asset is not bound to another user's listing
  for (const pm of asset.propertyMedia) {
    const prop = pm.property;
    const ownsProp = prop.ownerId === actor.userId || prop.listedById === actor.userId;
    const orgPerm = prop.organizationId
      ? hasPermission(actor, "property:manage_org_inventory", prop.organizationId)
      : false;
    if (!isModerator && !ownsProp && !orgPerm) {
      throw new AuthorizationError(
        "Media asset is attached to another owner's property listing.",
        403
      );
    }
  }

  if (asset.provider === "LOCAL_DEV") {
    await deleteLocalDevFile({
      storageKey: asset.storageKey,
      visibility: asset.visibility ?? "PUBLIC",
    }).catch(() => {});
  } else if (asset.provider === "S3") {
    await deleteS3Object({
      objectKey: asset.providerPublicId ?? asset.storageKey,
    }).catch(() => {});
  }

  await prisma.$transaction(async (tx) => {
    await tx.propertyMedia.deleteMany({ where: { assetId: asset.id } });
    await tx.cmsAsset.delete({ where: { id: asset.id } });
    await tx.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: "property.media.delete",
        entityType: "CmsAsset",
        entityId: asset.id,
        previousState: {
          originalName: asset.originalName,
          provider: asset.provider,
        },
      },
    });
  });

  return { deleted: true, assetId: asset.id };
}
