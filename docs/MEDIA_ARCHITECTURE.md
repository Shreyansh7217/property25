# BhumiSetu — Centralized Media Management Architecture

## 1. Architectural Overview

BhumiSetu's Media Management System provides a unified, PostgreSQL-backed asset catalog (`CmsAsset`), hierarchical folder structure (`MediaFolder`), reusable taxonomy (`MediaTag` / `MediaAssetTag`), cross-entity usage ledger (`MediaReference`), website branding studio (`BrandingConfiguration`), and operational policy engine (`MediaPlatformSettings`).

Every media file across property listings, homepage banners, city/category showcases, blog/guide articles, dynamic CMS page builder sections, user profiles, agency emblems, and private business verification workflows is governed by a single service layer in `src/modules/media/`:

| Service / Module | File | Responsibility |
| --- | --- | --- |
| `MediaService` | `src/modules/media/service.ts` | Upload orchestration, metadata CRUD, folder/tag management, safe replacement, permanent deletion, branding draft/publish, and storage overview. |
| `MediaProviders` | `src/modules/media/providers.ts` | Pluggable storage provider adapters (`CLOUDINARY`, `LOCAL_DEV`, `SYSTEM_STATIC`), SHA-1 signed upload parameters, Cloudinary Admin verification, and local filesystem isolation. |
| `MediaValidationService` | `src/modules/media/validation-service.ts` | Binary magic-byte inspection (`JPEG`, `PNG`, `WEBP`, `ICO`, `PDF`, `MP4`, `WebM`), dimension extraction (`IHDR` / `SOF0` / `VP8`), SVG/HTML/script upload blocking, and filename sanitization. |
| `MediaAccessPolicy` | `src/modules/media/access-policy.ts` | Role- and organization-scoped authorization (`SUPER_ADMIN`, `ADMIN`, `OWNER`, `BROKER`, `AGENT`, `BUYER`), private asset visibility enforcement, and short-lived HMAC-SHA256 token signing. |
| `MediaReferenceService` | `src/modules/media/reference-service.ts` | Transactional `MediaReference` synchronization across properties, CMS pages, and editorial articles, plus live FK + published `CmsRevision` snapshot dependency audits. |
| `MediaOptimization` | `src/lib/media/optimization.ts` | Single-pass Cloudinary transformation URL builder (`f_auto,q_auto:good,w_...`), video poster derivation (`so_1,f_jpg`), and non-destructive CSS focal-point/aspect-ratio/rotation rendering. |
| `GlobalMediaPicker` | `src/components/media/global-media-picker.tsx` | Reusable modal & trigger button (`MediaPickerTriggerButton`) embedded across CMS Studio, Dynamic Page Builder, Blog/Guide Studio, Branding Studio, and Property Media Uploader. |

---

## 2. Database Schema (`prisma/schema.prisma`)

### Core Enums
- `CmsStorageProvider`: `CLOUDINARY`, `S3`, `LOCAL_DEV`, `SYSTEM_STATIC`
- `CmsAssetType`: `IMAGE`, `VIDEO`, `DOCUMENT`, `LOGO`, `FAVICON`
- `MediaUploadPurpose`: `PROPERTY_PHOTO`, `PROPERTY_VIDEO`, `FLOOR_PLAN`, `BROCHURE`, `SITE_PLAN`, `HOMEPAGE_BANNER`, `CATEGORY_IMAGE`, `CITY_IMAGE`, `BLOG_COVER`, `GUIDE_IMAGE`, `CMS_CONTENT_IMAGE`, `USER_AVATAR`, `AGENCY_LOGO`, `BUILDER_LOGO`, `BRAND_LOGO`, `FAVICON`, `PRIVATE_VERIFICATION_DOC`, `OTHER_DOCUMENT`
- `MediaVisibility`: `PUBLIC`, `PRIVATE`, `AUTHENTICATED`, `ORGANIZATION`
- `MediaAssetStatus`: `PENDING_UPLOAD`, `PROCESSING`, `AVAILABLE`, `FAILED`, `QUARANTINED`, `DELETION_PENDING`, `ARCHIVED`
- `MediaFolderScope`: `GLOBAL_CMS`, `PROPERTY`, `USER`, `AGENCY`, `BUILDER`, `PRIVATE_VERIFICATION`
- `MediaReferenceEntityType`: `PROPERTY_MEDIA`, `CMS_PAGE`, `CMS_SECTION`, `EDITORIAL_ARTICLE_COVER`, `EDITORIAL_ARTICLE_BLOCK`, `TAXONOMY_CATEGORY`, `TAXONOMY_PROPERTY_TYPE`, `LOCATION_SHOWCASE`, `BRANDING_CONFIG`, `USER_PROFILE`, `ORGANIZATION_LOGO`, `VERIFICATION_CASE`

### Key Models
- **`CmsAsset`**: Authoritative record for every static, local-dev, or cloud-hosted media file. Tracks `provider`, `storageKey`, `publicUrl`, `thumbnailUrl`, `mimeType`, `sizeBytes`, `width`, `height`, `durationSec`, `checksumSha256`, `purpose`, `visibility`, `status`, `folderId`, `ownerUserId`, `agencyId`, `transformations` (non-destructive crop/focal/rotation JSON), `isDemoAsset`, `licenseSource`, `archivedAt`, and `deletedAt`.
- **`MediaFolder`**: Self-referential folder tree (`parentId`) with cycle detection and scope boundaries.
- **`MediaTag` & `MediaAssetTag`**: Many-to-many asset tagging for fast filtering in `/admin/media` and `GlobalMediaPicker`.
- **`MediaReference`**: Indexed cross-reference table (`@@unique([assetId, entityType, entityId, fieldKey])`) tracking where each `CmsAsset` is used.
- **`BrandingConfiguration`**: Versioned draft/publish store for primary logo, dark logo, header/footer logos, browser favicon, Apple touch icon, default OG image, and fallback property cover.
- **`MediaPlatformSettings`**: Configurable operational limits (max MB per type, responsive breakpoint widths, default quality, concurrency cap, orphan retention days, and user/agency quotas).
