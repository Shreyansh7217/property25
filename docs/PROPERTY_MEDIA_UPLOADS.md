# Property Media Upload Storage & Security

## Storage Providers (`src/lib/property/media-storage.ts`)

`getPropertyMediaStorageStatus()` resolves active media storage honestly without fake client-side placeholders:

1. **Cloudinary (`CLOUDINARY`)**: Active whenever `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are set. Uses server-side SHA-1 signed REST uploads to `https://api.cloudinary.com/v1_1/<cloud>/auto/upload`.
2. **AWS S3 (`S3`)**: Detected when `AWS_*` env vars exist, reporting `available: false` with actionable explanation until `@aws-sdk/client-s3` is installed or Cloudinary credentials are configured.
3. **Local Persistent Development Storage (`LOCAL_DEV`)**: Enabled when `NODE_ENV !== "production"` (or `ALLOW_LOCAL_MEDIA_STORAGE=true`). Stores validated binary payloads inside `storage/property-media/` (gitignored), records metadata in PostgreSQL `CmsAsset` (with `provider = LOCAL_DEV`), and serves bytes safely via `GET /api/media/file/[assetId]`.
4. **Unconfigured Production**: When `NODE_ENV === "production"` without Cloudinary credentials or explicit opt-in, `getPropertyMediaStorageStatus().available` is `false` and `POST /api/media/upload` responds with HTTP `503 STORAGE_UNAVAILABLE`.

## Upload Validation & Security Rules

- **Auth & CSRF**: `POST /api/media/upload` and `DELETE /api/media/upload/[assetId]` enforce `assertSameOrigin` and `assertPermission(actor, "property:create_draft")` prior to file parsing.
- **Magic-Byte Inspection (`validateUploadedFileBytes`)**: Inspects actual binary headers (`FF D8 FF` JPEG, `89 50 4E 47 0D 0A 1A 0A` PNG, `RIFF....WEBP` WEBP, `%PDF-` PDF, `ftyp` MP4, `1A 45 DF A3` WebM) and rejects mismatches with declared MIME types.
- **SVG & Script Blocking**: `.svg` filenames and `image/svg+xml` MIME types are blocked both in the browser UI (`PropertyMediaUploader`) and on the server.
- **Size Limits & Dimensions**: Enforces admin-configured `maxImageSizeMb` (cap 10MB), `maxVideoSizeMb` (cap 50MB), `maxDocumentSizeMb` (cap 10MB), plus header dimension extraction for PNG, JPEG, and WEBP.
- **Ownership Enforcement**: Sellers can only attach `CmsAsset` records they uploaded (`uploadedById === actor.userId`) or assets already linked to their property. Unattached uploaded assets can be deleted by their owner via `DELETE /api/media/upload/[assetId]`.
