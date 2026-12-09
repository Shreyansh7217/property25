# Media Cleanup, Deletion Safety & Orphan Reconciliation Policy

## 1. Reference-Aware Deletion Protection

`permanentlyDeleteMediaAsset(actor, assetId)` (`src/modules/media/service.ts`) enforces a strict four-gate safety check before removing any asset:

1. **Super Admin Authorization**: Requires `SUPER_ADMIN` (`admin:manage_system_settings`). Regular users and CMS editors can only **Archive** assets (`status = "ARCHIVED"`, `archivedAt = now()`).
2. **System & Demo Asset Protection**: Assets with `provider === "SYSTEM_STATIC"` or `isDemoAsset === true` are permanently protected from runtime deletion (`409 Conflict`).
3. **Active Reference Audit (`getAssetReferencesDetailed`)**: Blocks deletion (`409 Conflict`) if `totalCount > 0` across `MediaReference`, `PropertyMedia`, `CmsSection`, `EditorialArticle`, `PropertyCategoryDefinition`, `PropertyTypeDefinition`, or `BrandingConfiguration`.
4. **Published Revision Snapshot Retention**: Scans retained `CmsRevision` (`event = "PUBLISHED"`) snapshots. If any published snapshot references `assetId` or `publicUrl`, `hasRetainedRevisionDependency` is `true` and permanent deletion is blocked so CMS revision rollback remains intact.

## 2. Two-Phase Provider & Database Deletion

When all four safety gates pass:
1. PostgreSQL marks the row `status = "DELETION_PENDING"`.
2. The storage provider adapter deletes the remote object (`deleteCloudinaryResource` or `deleteLocalDevFile`).
   - If the remote deletion fails on Cloudinary, the row is restored to `AVAILABLE` with `failureReason` recorded so reconciliation can retry safely without leaving a dangling remote object.
3. Once the remote deletion succeeds, `MediaAssetTag` and `CmsAsset` rows are deleted inside a `$transaction` and an `AuditLog` (`media.asset.deleted_permanently`) is written.

## 3. Orphan Media Reconciliation (`runOrphanMediaReconciliation`)

- An asset is considered an **orphan candidate** only when:
  - `deletedAt IS NULL`, `isDemoAsset = false`, `provider != "SYSTEM_STATIC"`
  - `createdAt < NOW() - orphanRetentionDays` (default `30` days in `MediaPlatformSettings`)
  - Zero rows in `MediaReference`, `PropertyMedia`, `CmsSection`, `EditorialArticle`, and zero references in retained `CmsRevision` snapshots.
- **Dry-Run Mode Default**: `POST /api/admin/media/overview` with `{ dryRun: true }` lists all candidate assets and their byte sizes without deleting anything.
