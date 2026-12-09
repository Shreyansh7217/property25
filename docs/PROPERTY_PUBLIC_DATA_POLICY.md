# Property Public Data Policy & Privacy Boundaries (Prompt 08)

## Core Non-Fabrication & Honesty Rules

1. **Zero Fabricated Inventory**: Missing or non-active property slugs return HTTP `404` / Next.js `notFound()`. Demo templates live strictly on `/property/demo/[slug]`, gated by `isDemoPreviewEnabled()` (`NODE_ENV !== "production" || NEXT_PUBLIC_ENABLE_DEMO_PREVIEW === "true"`), and carry unmistakable Sample / Demo banners with `robots: { index: false, follow: false }`.
2. **Zero Fabricated Verification / RERA**: Verified badges render only when `property.isVerified === true` or `organization.status === "VERIFIED"` / `businessVerification` has an active `"VERIFIED"` record. RERA badges display `property.reraRegistrationNo` / `organization.reraRegistrationNo` verbatim; demo templates set `isVerified = false` and `reraRegistrationNo = null`.
3. **Zero Fabricated Coordinates or Distances**: Location sections show WGS84 coordinates and external map links only when `Location.latitude` and `Location.longitude` exist in PostgreSQL (`hasCoordinates === true`). Commute times, schools, metro distances, and map pins are never guessed or hardcoded.
4. **Honest Phase 13 / 14 Boundaries**: Contact Advertiser, Schedule Site Visit, and Report Listing interactions surface clear readiness dialogs disclosing Phase 13 enquiry/moderation delivery without falsely simulating persisted submissions or SMS callbacks.

## Strict Public vs. Admin Data Isolation

- **Public queries (`DETAIL_PROPERTY_INCLUDE`)** strictly select:
  - `owner`: `id`, `fullName`, `roles`, `status`, `deletedAt`, verified `businessVerification` status
  - `listedBy`: `id`, `fullName`, `roles`, verified `businessVerification` status
  - `organization`: `id`, `name`, `type`, `status`, `deletedAt`, `reraRegistrationNo`, `headquartersCity`, `establishedYear`, `logoUrl`
- **Never selected or serialized on public routes/APIs**:
  - Personal `email`, `phone`, `passwordHash`
  - Organization `contactEmail`, `contactPhone`, `gstin`, `panNumber`
  - Unverified/rejected verification filings, private KYC details, `moderationReason`, or internal attribute keys (`internalNotes` / keys prefixed with `_`)
- **Admin Inspector (`/admin/properties/[id]`, `GET/PATCH /api/admin/properties/[id]`)**:
  - Requires active `property:moderate` permission (`ADMIN`, `MODERATOR`, `SUPER_ADMIN`).
  - Displays owner/lister accountability details, raw dynamic attribute snapshots, permitted editorial/pricing updates, status transitions, and immutable `AuditLog` trail.
- **Authorized Draft Preview (`?preview=true`)**:
  - Permitted ONLY for `property:moderate` staff, listing `ownerId`, `listedById`, or active members (`OrganizationMembership.status = "ACTIVE"`) of `property.organizationId`.
  - Responds with `Cache-Control: no-store` and `<meta name="robots" content="noindex, nofollow" />`.
  - Soft-deleted records (`deletedAt !== null`) always return `404`.
