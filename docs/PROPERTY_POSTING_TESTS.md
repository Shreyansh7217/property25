# Property Posting & Inventory Verification (Prompt 09)

## Automated Test Suites

1. **`tests/property-posting.test.ts`** (Backend, Security & Lifecycle Suite):
   - **Test A & J (Auth, Roles & CSRF)**: Verifies HTTP `401` for guests, `403` for `BUYER`-only accounts and cross-origin requests across `GET/POST /api/account/properties`, `POST /api/media/upload`, and `GET /api/admin/properties/settings`.
   - **Test B & I (Media Validation & Storage Honesty)**: Tests PNG/JPEG/PDF magic-byte verification, image header parsing, `.svg` / shell-script / spoofed-MIME rejection, file size limits, persistent `LOCAL_DEV` upload storage, and production `503 STORAGE_UNAVAILABLE` failure when Cloudinary env vars are unconfigured.
   - **Test B & C (Domain Validation & Location Integrity)**: Validates `carpetArea <= builtUpArea` constraints and rejects cross-city locality spoofing.
   - **Test D, E, F & J (Moderation Non-Bypass, IDOR & Media Moderation)**: Blocks cross-owner draft reads (`403`), blocks self-approval to `ACTIVE`, verifies `SUBMIT` transitions to `PENDING_MODERATION`, enforces mandatory 5+ character reasons on `CHANGES_REQUESTED`, and tests per-asset media moderation clearing `isPrimary` on `REJECTED`.
   - **Test F, G & H (Visibility Boundary & Sanitization)**: Verifies `PAUSED` listings are excluded from public detail lookup (`PropertyNotFoundError`), owner-only preview works while strictly excluding `privateAddress`, and optimistic lock (`expectedVersion`) mismatch returns `409 Conflict`.
   - **Test K & L (Settings & Post Property CMS)**: Confirms `ADMIN` receives `403` and `SUPER_ADMIN` succeeds (`200`) on `PUT /api/admin/properties/settings`, validates `POST_PROPERTY_CONFIG` CMS schema, and tests `getPublishedPostPropertyCmsConfig`.

2. **`tests/property-posting-ui.test.tsx`** (UI Component & Interaction Suite):
   - Renders `PropertyPostingWizard` across purpose, taxonomy schema loading (`/api/taxonomy/fields`), India location + private address input (`/api/locations/localities`), dynamic specifications, and live INR Crore pricing preview.
   - Tests `PropertyMediaUploader` blocking `.svg` uploads client-side and uploading a real PNG to `POST /api/media/upload`.
   - Tests `SellerPropertiesManager` displaying `CHANGES_REQUESTED` feedback, edit links, and invoking `PATCH /api/account/properties/[id]/status` (`PAUSE`).
   - Tests `AdminPostingSettingsConsole` and `PostPropertyCmsEditor` saving operational limits and CMS drafts cleanly.

## Live PostgreSQL End-to-End Verification

Executed against local PostgreSQL (`bhumisetu_dev`) via scratch verification script covering: real binary PNG upload (`uploadPropertyMediaAsset` + disk readback) -> `DRAFT` creation (excluded from `searchActiveProperties`) -> `SUBMIT` (`PENDING_MODERATION`) -> Admin `CHANGES_REQUESTED` -> Owner `RESUBMIT` -> Admin `ACTIVE` approval (`isVerified: true`) -> Live `searchActiveProperties` & `getPublicPropertyDetailBySlug` verification (zero `privateAddress`/owner PII leakage) -> Buyer `savePropertyForUser` & `removeSavedPropertyForUser` -> Owner `PAUSE` (removed from search) -> `RESUME` -> `MARK_SOLD` -> complete cleanup verifying `Property.count === 0`.
