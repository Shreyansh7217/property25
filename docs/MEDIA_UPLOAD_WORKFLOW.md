# Media Upload Workflow & Lifecycle

## 1. End-to-End Upload Lifecycle

Every uploaded asset transitions through explicit `MediaAssetStatus` states in PostgreSQL:

1. **Pre-Upload Authorization (`POST /api/media/upload-signature`)**:
   - Authenticates actor session and checks `assertCanUploadForPurpose(actor, purpose, agencyId)`.
   - Enforces rate limiting (`30` upload initializations per 10 minutes per user).
   - Validates declared MIME type, filename, and byte size against `MediaPlatformSettings`.
   - Creates a `PENDING_UPLOAD` `CmsAsset` row in PostgreSQL.
   - If `CLOUDINARY` is active, returns SHA-1 signed upload parameters (`uploadUrl`, `signature`, `timestamp`, `publicId`, `folder`). If `LOCAL_DEV` is active, returns `/api/media/upload` form-post target.

2. **Binary Transfer & Progress Reporting**:
   - Client `MediaUploadManager` (`src/components/media/media-upload-manager.tsx`) and `PropertyMediaUploader` (`src/components/posting/property-media-uploader.tsx`) use `XMLHttpRequest` (`xhr.upload.onprogress`) to report real byte-transfer percentage (`0% -> 100%`) with a concurrency cap of `3` simultaneous uploads, per-file cancel (`xhr.abort()`), retry, and `URL.revokeObjectURL` preview cleanup on unmount.

3. **Server-Side Magic-Byte Verification & Finalization (`POST /api/media/upload` & `POST /api/media/finalize`)**:
   - For server-mediated uploads (`POST /api/media/upload`), `validateMediaBinary` inspects the raw binary header magic bytes (`FF D8 FF` for JPEG, `89 50 4E 47` for PNG, `RIFF....WEBP` for WebP, `00 00 01 00` for ICO, `%PDF-` for PDF, `ftyp` for MP4, `1A 45 DF A3` for WebM), extracts pixel dimensions (`width`, `height`), computes `checksumSha256`, and rejects SVG/HTML/script/spoofed payloads (`400`).
   - For direct-to-Cloudinary uploads (`POST /api/media/finalize`), the server queries Cloudinary's Admin Resource API (`verifyCloudinaryResource`) using server-side Basic Auth before marking the `CmsAsset` as `AVAILABLE`. Unverified client metadata is never trusted blindly.

4. **Failure & Quarantine Handling**:
   - If binary validation or provider verification fails, the `CmsAsset` record is marked `FAILED` (or `QUARANTINED` on security policy violation) with `failureReason` and an `AuditLog` entry.
