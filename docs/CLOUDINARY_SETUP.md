# Cloudinary Setup & Storage Provider Configuration

## 1. Environment Variables

Configure the following variables in `.env` (never commit real secrets to source control):

```bash
# Storage Provider Selection ("CLOUDINARY" or "LOCAL_DEV")
MEDIA_PROVIDER="CLOUDINARY"
MEDIA_ENVIRONMENT="development"

# Cloudinary Credentials (Server-Side Only — NEVER use NEXT_PUBLIC_ for API Secret)
CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"

# Optional Local Storage Override for Non-Cloud Environments
ALLOW_LOCAL_MEDIA_STORAGE="true"
```

## 2. Security & Secret Isolation

1. `CLOUDINARY_API_SECRET` is read strictly on the server inside `src/modules/media/providers.ts`.
2. It is **never** exposed in `NEXT_PUBLIC_*` environment variables, client bundles, or `/api/media/upload-signature` responses.
3. `/api/media/upload-signature` returns only `{ cloudName, apiKey, timestamp, folder, publicId, resourceType, deliveryType, signature, uploadUrl }`, where `signature` is a short-lived SHA-1 digest of the canonical sorted upload parameters.

## 3. Folder Structure in Cloudinary

`resolveCloudinaryFolder(purpose)` automatically namespaces uploads by environment (`MEDIA_ENVIRONMENT`) and purpose:
- `bhumisetu/<env>/properties` — Property photos, walkthrough videos, site plans
- `bhumisetu/<env>/floor-plans` — Architectural floor plans (Image / PDF)
- `bhumisetu/<env>/brochures` — Official property brochures (PDF)
- `bhumisetu/<env>/cms` — Homepage banners and dynamic page builder imagery
- `bhumisetu/<env>/editorial` — Blog and property guide cover/inline visuals
- `bhumisetu/<env>/branding` — Logos, favicons, and agency emblems
- `bhumisetu/<env>/private-verification` — Restricted KYC/RERA documents (`deliveryType: "authenticated"`)

## 4. Truthful Local Fallback Behavior

- When `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are not set in `.env`:
  - In `development` (or when `ALLOW_LOCAL_MEDIA_STORAGE=true`), `getUnifiedMediaStorageStatus()` activates `LOCAL_DEV` (`Persistent Local Development Storage + PostgreSQL`). Public uploads persist to `storage/property-media/` (served via `/api/media/file/[assetId]`) and private verification documents persist to `storage/private-media/` (served exclusively via short-lived HMAC-signed `/api/media/private/[assetId]?token=...`).
  - In `production` without `CLOUDINARY_*` credentials and without `ALLOW_LOCAL_MEDIA_STORAGE=true`, `getUnifiedMediaStorageStatus()` truthfully reports `available: false` and upload endpoints return `503 STORAGE_UNAVAILABLE`.
