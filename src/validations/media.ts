import { z } from "zod";

export const MEDIA_UPLOAD_PURPOSES = [
  "PROPERTY_PHOTO",
  "PROPERTY_VIDEO",
  "FLOOR_PLAN",
  "BROCHURE",
  "SITE_PLAN",
  "HOMEPAGE_BANNER",
  "CATEGORY_IMAGE",
  "CITY_IMAGE",
  "BLOG_COVER",
  "GUIDE_IMAGE",
  "CMS_CONTENT_IMAGE",
  "USER_AVATAR",
  "AGENCY_LOGO",
  "BUILDER_LOGO",
  "BRAND_LOGO",
  "FAVICON",
  "PRIVATE_VERIFICATION_DOC",
  "OTHER_DOCUMENT",
] as const;
export type MediaUploadPurposeValue = (typeof MEDIA_UPLOAD_PURPOSES)[number];

export const MEDIA_VISIBILITIES = [
  "PUBLIC",
  "PRIVATE",
  "AUTHENTICATED",
  "ORGANIZATION",
] as const;
export type MediaVisibilityValue = (typeof MEDIA_VISIBILITIES)[number];

export const MEDIA_ASSET_STATUSES = [
  "PENDING_UPLOAD",
  "PROCESSING",
  "AVAILABLE",
  "FAILED",
  "QUARANTINED",
  "DELETION_PENDING",
  "ARCHIVED",
] as const;
export type MediaAssetStatusValue = (typeof MEDIA_ASSET_STATUSES)[number];

export const MEDIA_FOLDER_SCOPES = [
  "GLOBAL_CMS",
  "PROPERTY",
  "USER",
  "AGENCY",
  "PRIVATE_VERIFICATION",
] as const;
export type MediaFolderScopeValue = (typeof MEDIA_FOLDER_SCOPES)[number];

export const MEDIA_ASPECT_RATIOS = ["original", "1:1", "4:3", "3:2", "16:9"] as const;
export type MediaAspectRatioValue = (typeof MEDIA_ASPECT_RATIOS)[number];

export const mediaTransformationSchema = z
  .object({
    aspectRatio: z.enum(MEDIA_ASPECT_RATIOS).default("original"),
    focalX: z.number().min(0).max(100).default(50),
    focalY: z.number().min(0).max(100).default(50),
    rotateDeg: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).default(0),
    crop: z
      .object({
        x: z.number().min(0).max(100),
        y: z.number().min(0).max(100),
        width: z.number().min(5).max(100),
        height: z.number().min(5).max(100),
      })
      .strict()
      .optional()
      .nullable(),
  })
  .strict();

export type MediaTransformationInput = z.infer<typeof mediaTransformationSchema>;

export const mediaAssetListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(24),
  q: z.string().trim().max(120).optional(),
  type: z.enum(["ALL", "IMAGE", "VIDEO", "DOCUMENT", "LOGO", "FAVICON"]).default("ALL"),
  purpose: z.enum(["ALL", ...MEDIA_UPLOAD_PURPOSES]).default("ALL"),
  visibility: z.enum(["ALL", ...MEDIA_VISIBILITIES]).default("ALL"),
  status: z.enum(["ALL", ...MEDIA_ASSET_STATUSES]).default("AVAILABLE"),
  folderId: z.string().trim().max(80).optional(),
  tagSlug: z.string().trim().max(80).optional(),
  usageFilter: z.enum(["ALL", "USED", "UNUSED"]).default("ALL"),
  sortBy: z.enum(["newest", "oldest", "name", "size", "usage"]).default("newest"),
  dateRange: z.enum(["ALL", "7D", "30D", "90D"]).default("ALL"),
  scopeMode: z.enum(["ADMIN_LIBRARY", "CMS_PICKER", "MY_ASSETS"]).default("ADMIN_LIBRARY"),
});

export type MediaAssetListQuery = z.infer<typeof mediaAssetListQuerySchema>;

export const mediaUploadAuthRequestSchema = z
  .object({
    purpose: z.enum(MEDIA_UPLOAD_PURPOSES).default("CMS_CONTENT_IMAGE"),
    visibility: z.enum(MEDIA_VISIBILITIES).optional(),
    originalName: z.string().trim().min(1).max(200),
    mimeType: z.string().trim().min(3).max(100),
    sizeBytes: z.coerce.number().int().min(1).max(100 * 1024 * 1024),
    folderId: z.string().cuid().optional().nullable(),
    agencyId: z.string().cuid().optional().nullable(),
    altText: z.string().trim().max(240).optional().nullable(),
    caption: z.string().trim().max(320).optional().nullable(),
  })
  .strict();

export const mediaFinalizeUploadSchema = z
  .object({
    assetId: z.string().cuid(),
    providerPublicId: z.string().trim().min(1).max(255),
    providerAssetId: z.string().trim().max(255).optional().nullable(),
  })
  .strict();

export const mediaMetadataUpdateSchema = z
  .object({
    displayName: z.string().trim().min(1).max(160).optional(),
    altText: z.string().trim().max(240).optional().nullable(),
    caption: z.string().trim().max(320).optional().nullable(),
    description: z.string().trim().max(1000).optional().nullable(),
    folderId: z.string().cuid().optional().nullable(),
    tagIds: z.array(z.string().cuid()).max(20).optional(),
    tagNames: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
    transformations: mediaTransformationSchema.optional().nullable(),
    action: z.enum(["UPDATE", "ARCHIVE", "RESTORE"]).default("UPDATE"),
  })
  .strict();

export const mediaFolderCreateSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    parentId: z.string().cuid().optional().nullable(),
    scope: z.enum(MEDIA_FOLDER_SCOPES).default("GLOBAL_CMS"),
    description: z.string().trim().max(300).optional().nullable(),
    agencyId: z.string().cuid().optional().nullable(),
  })
  .strict();

export const mediaFolderUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    parentId: z.string().cuid().optional().nullable(),
    description: z.string().trim().max(300).optional().nullable(),
    archive: z.boolean().optional(),
  })
  .strict();

export const mediaBulkMoveSchema = z
  .object({
    assetIds: z.array(z.string().cuid()).min(1).max(100),
    folderId: z.string().cuid().nullable(),
  })
  .strict();

export const mediaTagInputSchema = z
  .object({
    name: z.string().trim().min(2).max(40),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(60)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .optional(),
  })
  .strict();

const safeMediaUrl = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine(
    (v) =>
      ((v.startsWith("/images/") ||
        v.startsWith("/branding/") ||
        v.startsWith("/api/media/file/") ||
        v.startsWith("/icon") ||
        v.startsWith("/favicon") ||
        v.startsWith("/apple-icon") ||
        v.startsWith("/apple-touch-icon")) &&
        !v.startsWith("//") &&
        !v.includes("..")) ||
      /^https:\/\//i.test(v),
    "URL must reference an approved local media path or https:// URL."
  );

export const mediaPlatformSettingsSchema = z
  .object({
    allowedImageMimes: z.array(z.string().trim().min(3).max(60)).min(1).max(8),
    allowedVideoMimes: z.array(z.string().trim().min(3).max(60)).min(1).max(6),
    allowedDocMimes: z.array(z.string().trim().min(3).max(60)).min(1).max(6),
    maxImageSizeMb: z.coerce.number().int().min(1).max(25),
    maxVideoSizeMb: z.coerce.number().int().min(5).max(200),
    maxDocSizeMb: z.coerce.number().int().min(1).max(50),
    defaultImageQuality: z.coerce.number().int().min(50).max(95),
    thumbnailWidthPx: z.coerce.number().int().min(150).max(800),
    cardWidthPx: z.coerce.number().int().min(320).max(1200),
    galleryWidthPx: z.coerce.number().int().min(800).max(2400),
    heroWidthPx: z.coerce.number().int().min(1200).max(3000),
    maxConcurrentUploads: z.coerce.number().int().min(1).max(6),
    orphanRetentionDays: z.coerce.number().int().min(1).max(365),
    userUploadQuotaMb: z.coerce.number().int().min(10).max(10240),
    agencyUploadQuotaMb: z.coerce.number().int().min(50).max(51200),
    uploadGuidanceText: z.string().trim().max(500).optional().nullable(),
  })
  .strict();

export const brandingConfigSchema = z
  .object({
    primaryLogoAssetId: z.string().cuid().optional().nullable(),
    primaryLogoUrl: safeMediaUrl,
    darkLogoAssetId: z.string().cuid().optional().nullable(),
    darkLogoUrl: safeMediaUrl.optional().nullable(),
    headerLogoAssetId: z.string().cuid().optional().nullable(),
    headerLogoUrl: safeMediaUrl,
    footerLogoAssetId: z.string().cuid().optional().nullable(),
    footerLogoUrl: safeMediaUrl,
    faviconAssetId: z.string().cuid().optional().nullable(),
    faviconUrl: safeMediaUrl,
    appleTouchIconAssetId: z.string().cuid().optional().nullable(),
    appleTouchIconUrl: safeMediaUrl,
    ogShareImageAssetId: z.string().cuid().optional().nullable(),
    ogShareImageUrl: safeMediaUrl,
    defaultPropertyCoverUrl: safeMediaUrl,
    defaultAvatarUrl: safeMediaUrl.optional().nullable(),
  })
  .strict();

export type MediaPlatformSettingsInput = z.infer<typeof mediaPlatformSettingsSchema>;
export type BrandingConfigInput = z.infer<typeof brandingConfigSchema>;
