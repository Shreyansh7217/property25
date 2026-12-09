# CMS Security Rules

1. Admin route handlers and server pages must check permissions server-side. Hiding a button is never authorization.
2. Only `SUPER_ADMIN` receives CMS content, settings, media, and audit permissions in the current RBAC matrix.
3. `getCurrentActor()` is the only current actor source. It validates an opaque server-side session; do not add a test login, hardcoded admin, query-string role, local-storage role, or public bypass.
4. Validate every route body/query with strict Zod schemas. Slugs are constrained, links are local paths or HTTPS, and raw HTML is not a supported CMS block.
5. Public reads select published snapshots only. Draft queries stay behind admin permission checks.
6. Draft updates, section updates, revision writes, publication, and audit inserts use database transactions. `expectedVersion` is mandatory for mutable records.
7. Audit logs are append-only from application paths. Do not add an update/delete endpoint for `AuditLog`.
8. Media upload must stay disabled unless a real provider adapter exists. Never treat an untrusted URL or base64 string as a completed upload.
9. Do not expose secrets from `.env`; report only readiness, never key values.
10. Do not reset, truncate, or drop production data to apply CMS schema changes. Use the committed additive migration.
11. Passwords use an adaptive salted hash. Session and recovery tokens are random, HMAC-digested in PostgreSQL, single-use where applicable, expiry checked, and never logged.
12. Auth mutations require same-origin validation, strict schemas, small request bodies, and PostgreSQL-backed rate limits. Session cookies are HttpOnly, SameSite=Lax, path scoped, and Secure in production.
13. Public registration only creates buyer, tenant, owner, broker, or builder accounts. Administrative roles come from the controlled bootstrap or authorized server-side role management.
14. Broker and builder permissions require approved business verification. Never trust the role selector, an unapproved role assignment, or client-provided organization scope.
15. Never claim email or SMS was sent without a real configured provider. Local mail capture is development-only and is stored under the ignored `.local-mail/` directory.
16. Never permit owners, brokers, or builders to self-approve listings to `ACTIVE` when `PropertyPostingSettings.requireModeration` is enabled; route all submissions to `PENDING_MODERATION` and enforce optimistic concurrency (`expectedVersion`).
17. Strictly validate uploaded property media via server-side magic-byte inspection (`JPEG`, `PNG`, `WEBP`, `PDF`, `MP4`, `WebM`), block `.svg` uploads, enforce `CmsAsset` ownership checks, keep `LOCAL_DEV` disk storage (`storage/property-media/`) restricted to non-production/explicitly opted-in environments, and fail closed with HTTP `503` if production Cloudinary storage is unconfigured.
18. Separate `Property.privateAddress` and seller `email`/`phone` from every public property query (`PUBLIC_PROPERTY_INCLUDE`, `DETAIL_PROPERTY_INCLUDE`); restrict `/admin/properties/settings` to `admin:manage_system_settings` (`SUPER_ADMIN`).
19. Scope `/api/owner/*` routes strictly to authenticated eligible Owner/Admin accounts (`assertOwnerAccountAccess`, `ownerId`/`listedById`/org scope); force non-privileged public owner profiles (`showPublicProfile`) to omit private email, phone, and home street address, and ensure `ownerProfileUpdateSchema` uses `.strict()` so role/status elevation fields are rejected with `400`.
20. Never store raw IP addresses in `PropertyViewDeduplication`; hash viewer identity with HMAC-SHA256 (`computePrivacySafeVisitorHash`) and exclude owner previews, admin views, and bots.
21. Never store plaintext agency invitation tokens in `OrganizationInvitation`; store only `hashOpaqueToken(rawToken)`, require authenticated email verification + case-insensitive email match + atomic `updateMany` claim (`acceptedAt = null`, `revokedAt = null`, `expiresAt > now`) on acceptance, and report honest email transport status (`SENT`, `DEV_CAPTURED`, `NOT_CONFIGURED`, `FAILED`).
22. Enforce strict multi-tenant isolation across agencies: verify active `OrganizationMembership` against `property.organizationId`, keep `STAFF` viewers strictly read-only, block all agency mutations when `Organization.status === "SUSPENDED"`, and cascade `isActive = false` on `PropertyAssignment` and `EnquiryAssignment` immediately when a team member is suspended or revoked.
23. Enforce public enquiry integrity: reject demo previews (`isDemoPreview`), inactive/draft listings (`status !== "ACTIVE"`), suspended agencies, and owner self-enquiries; enforce client `idempotencyKey` replay (`200`) and time-windowed `dedupeFingerprint` cooldowns (`409`); store explicit `ContactConsentRecord` snapshots and only allow authorized phone desk reveal when `Property.contactPreference === "BUSINESS_PHONE"` and consent is granted.
24. Enforce CRM data isolation and honest external transport: mask buyer phones/emails (`null`) for agency `STAFF` viewers, never expose internal `LeadNote`, lead priority scores, or close reasons to buyers or owners, mask contact info in `/admin/enquiries` and `/admin/leads` by default with `SUPER_ADMIN` audited contact reveal (`AuditLog`), verify Meta WhatsApp webhooks via fail-closed HMAC-SHA256 (`x-hub-signature-256`), and record unconfigured WhatsApp/SMTP deliveries honestly as `NOT_CONFIGURED` or `DEV_CAPTURED` rather than claiming `SENT`.


## Prompt 16 — Media Security, Magic-Byte Validation & Private Document Isolation

- **Binary Magic-Byte Verification (`src/modules/media/validation-service.ts`)**: All uploaded files are verified against binary header signatures (`JPEG`, `PNG`, `WEBP`, `ICO`, `PDF`, `MP4`, `WebM`). Disguised executables, MIME-spoofed files, HTML/script payloads, and user/admin SVG uploads are rejected (`400`).
- **Cloudinary Secret Protection**: `CLOUDINARY_API_SECRET` is never exposed to client code or returned by `/api/media/upload-signature`. Direct uploads are verified server-side via Cloudinary's Admin API (`verifyCloudinaryResource`).
- **Private Verification Document Isolation**: `PRIVATE_VERIFICATION_DOC` uploads are forced to `visibility = "PRIVATE"`, stored in isolated storage (`storage/private-media/` or Cloudinary `authenticated`), excluded from `GlobalMediaPicker` (`CMS_PICKER`), blocked on `/api/media/file/[assetId]` (`403`), and served only via 5-minute HMAC-SHA256 signed URLs (`/api/media/private/[assetId]?token=...`) with `Cache-Control: private, no-store`.


## Prompt 17 — Notification Security, Consent & Demo Isolation

- **Cross-User & Cross-Agency Isolation**: All notification read/write queries are scoped by `userId: actor.userId`. Agency notifications verify `OrganizationMembership.status === "ACTIVE"` before creating or enqueuing notifications.
- **Strict Template Variable Registry**: `interpolateTemplateSafe` only interpolates keys in `ALLOWED_TEMPLATE_VARIABLES`, strips unknown variables, and escapes HTML.
- **Demo Outbound Restriction**: `isDemoOrReservedRecipient` intercepts external dispatches to `@avenueindia.local`, `@bhumisetu.local`, `@example.com`, `+91900000xxxx`, and `isDemo = true` rows, recording `status = "SIMULATED"` without sending live emails, SMS, or WhatsApp messages.
- **Mandatory Security Alerts**: `ACCOUNT` security/verification notifications cannot be disabled by user preferences (`securityAlerts: true`).


---

## Prompt 18: SEO Privacy, Cache Isolation & Telemetry Masking Rules
1. **Strict Cache Isolation**: Authenticated user sessions, dashboards, CRM leads, enquiries, notifications, and `?preview=true` property drafts are never cached in shared public caches.
2. **Private Address Protection**: `Property.privateAddress` is never exposed in SEO titles, meta descriptions, Open Graph tags, or `RealEstateListing` JSON-LD.
3. **Redirect Safety**: `seoRedirectInputSchema` and `upsertSafeSeoRedirect` block `javascript:` URLs, external open redirects, self-loops, multi-hop cycles, and redirects overriding `/admin`, `/dashboard`, `/api`, or `/login`.
4. **Telemetry Sanitization**: `maskSensitiveTelemetryString()` redacts passwords, tokens, API keys, emails, and phone numbers before persisting `SystemTelemetryEvent` rows.
