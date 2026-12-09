# Private Media Security & Restricted Document Delivery

## 1. Threat Model & Isolation Requirements

Business verification documents (RERA certificates, GST registrations, PAN/Aadhaar/ownership proofs uploaded via `purpose = "PRIVATE_VERIFICATION_DOC"`) must never be publicly enumerable, indexed by search engines, or selectable inside public CMS/editorial media pickers.

## 2. Storage & Database Isolation

1. **Mandatory Private Visibility**:
   - `resolvePermittedVisibilityForPurpose("PRIVATE_VERIFICATION_DOC", requested)` in `src/modules/media/access-policy.ts` overrides any client-requested visibility to `"PRIVATE"`.
2. **Separate Physical Storage**:
   - In `CLOUDINARY` mode, private documents are uploaded with `deliveryType = "authenticated"` into `bhumisetu/<env>/private-verification`.
   - In `LOCAL_DEV` mode, private documents are written to `storage/private-media/` (completely separate from `storage/property-media/` and outside `public/`).
3. **Public Route Blocking**:
   - `GET /api/media/file/[assetId]` immediately returns `403 FORBIDDEN` if `asset.visibility === "PRIVATE"` or `asset.purpose === "PRIVATE_VERIFICATION_DOC"`.
4. **Global Media Picker Exclusion**:
   - `buildAuthorizedAssetWhere(actor, "CMS_PICKER")` enforces `visibility: "PUBLIC"` and `purpose: { not: "PRIVATE_VERIFICATION_DOC" }`.

## 3. Short-Lived HMAC-Signed Access Tokens

Authorized users (the document owner, agency owner/admin, or `SUPER_ADMIN` / `admin:review_business_verifications`) access private documents through a two-step flow:

1. **Request Token (`POST /api/media/private-token`)**:
   - Verifies session and `assertCanReadPrivateAsset(actor, asset)`.
   - Issues an HMAC-SHA256 signed token (`createPrivateMediaAccessToken`) bound to `{ assetId, userId, disposition, exp }` with a 5-minute TTL (`300` seconds).
2. **Stream Protected Binary (`GET /api/media/private/[assetId]?token=...`)**:
   - Re-verifies current session + `verifyPrivateMediaAccessToken(token, assetId, actor.userId)` using constant-time `timingSafeEqual`.
   - Responds with strict non-caching headers:
     - `Cache-Control: private, no-store, no-cache, must-revalidate`
     - `X-Content-Type-Options: nosniff`
     - `X-Robots-Tag: noindex, nofollow`
