# Media Reference Tracking & Safe Replacement

## 1. Authoritative Reference Tracking (`MediaReferenceService`)

`src/modules/media/reference-service.ts` maintains accurate usage links between `CmsAsset` rows and platform entities:

1. **Property Inventory Sync (`syncPropertyMediaReferences`)**:
   - Invoked automatically inside `src/modules/properties/posting-service.ts` whenever a property draft is saved, updated, or submitted.
   - Synchronizes `MediaReference` rows (`entityType: "PROPERTY_MEDIA"`) for every attached photo, floor plan, video, site plan, and brochure.

2. **CMS Page & Section Sync (`syncCmsPageMediaReferences`)**:
   - Invoked inside `src/modules/cms/service.ts` when a CMS page draft is saved or published.
   - Extracts both explicit `section.assetId` links and URL matches inside `section.payload` (`imageUrl`, `url`, `posterImageUrl`, `images[]`, `cards[]`) and records `CMS_SECTION` / `CMS_PAGE` references.

3. **Editorial Blog & Guide Sync (`syncEditorialArticleMediaReferences`)**:
   - Invoked inside `src/modules/website/service.ts` when an article is created or updated.
   - Tracks `coverAssetId` (`EDITORIAL_ARTICLE_COVER`) and structured `"image"` blocks (`EDITORIAL_ARTICLE_BLOCK`).

## 2. Multi-Layer Reference Audit (`getAssetReferencesDetailed`)

Before an asset can be replaced or permanently deleted, `getAssetReferencesDetailed(assetId)` aggregates references from three sources:
- **`EXPLICIT_REF`**: Indexed rows in `MediaReference`.
- **`DIRECT_FK`**: Live foreign keys on `PropertyMedia`, `CmsSection`, `EditorialArticle`, `PropertyCategoryDefinition`, `PropertyTypeDefinition`, and `BrandingConfiguration`.
- **`PUBLISHED_REVISION`**: Scans retained `CmsRevision` (`event = "PUBLISHED"`) JSON snapshots so that assets needed to roll back a published CMS page are never deleted prematurely (`hasRetainedRevisionDependency`).

## 3. Safe Asset Replacement (`POST /api/media/assets/[assetId]/replace`)

- Admins can replace an asset globally (`confirmGlobalReplacement: true`) or for selected references (`targetReferenceIds`).
- When confirmed, `replaceMediaAssetReferences` atomically updates `PropertyMedia`, `CmsSection`, `EditorialArticle`, and `MediaReference` inside a single PostgreSQL `$transaction` and writes an `AuditLog` entry (`media.asset.replaced`).
