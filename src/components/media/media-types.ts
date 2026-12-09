import type { MediaTransformationInput, MediaUploadPurposeValue } from "@/validations/media";

export interface MediaFolderDto {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  scope: string;
  description: string | null;
  isSystem: boolean;
  assetCount: number;
}

export interface MediaTagDto {
  id: string;
  name: string;
  slug: string;
}

export interface MediaAssetReferenceDto {
  id: string;
  source: "EXPLICIT_REF" | "DIRECT_FK" | "PUBLISHED_REVISION";
  entityType: string;
  entityId: string;
  fieldKey: string;
  label: string;
  href: string | null;
  isPublished: boolean;
}

export interface MediaAssetDto {
  id: string;
  type: "IMAGE" | "VIDEO" | "DOCUMENT" | "LOGO" | "FAVICON";
  provider: "CLOUDINARY" | "S3" | "LOCAL_DEV" | "SYSTEM_STATIC";
  storageKey: string;
  publicUrl: string;
  thumbnailUrl: string | null;
  originalName: string;
  displayName: string;
  mimeType: string;
  format: string | null;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  durationSec: number | null;
  altText: string | null;
  caption: string | null;
  description: string | null;
  purpose: MediaUploadPurposeValue | string;
  visibility: "PUBLIC" | "PRIVATE" | "AUTHENTICATED" | "ORGANIZATION";
  status: string;
  folderId: string | null;
  folder: { id: string; name: string; slug: string } | null;
  uploadedById: string | null;
  uploadedByName: string | null;
  ownerUserId: string | null;
  agencyId: string | null;
  transformations?: MediaTransformationInput | null;
  licenseSource: string | null;
  isDemoAsset: boolean;
  tags: MediaTagDto[];
  usageCount: number;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  references?: MediaAssetReferenceDto[];
  hasRetainedRevisionDependency?: boolean;
}

export function formatBytesReadable(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
