# Property Detail Test Plan & Verification Coverage (Prompt 08)

## Automated Test Suites

### 1. Backend, Security, Contracts & Logic (`tests/property-detail.test.ts`)

| Test Case | Coverage Target |
| --- | --- |
| Test A | Strict PII exclusion from `DETAIL_PROPERTY_INCLUDE` and public DTO (`email`, `phone`, `passwordHash`, `panNumber`, `gstin`, `internalNotes` absent); media ordering & advertiser verification summary |
| Test B | Publication & moderation boundary: `DRAFT`/`REJECTED`/soft-deleted rows return 404 to `GUEST` and unrelated `BUYER` even with `?preview=true`, while authorized owner receives `isPreviewMode = true` + `Cache-Control: no-store` |
| Test C & D | Category-aware specification adaptation across Residential Plot (omits BHK & furnishing, shows sq.yd. & road width), Commercial Office (workstations/cabins, omits BHK), Area Breakdown sq.yd./rate math, dynamic taxonomy schema grouping (`resolvePropertyFieldRecords`), and media categorization |
| Test E | Related active property matching (`getRelatedPropertiesForDetail`) excludes current listing, enforces `status = ACTIVE`, `deletedAt = null`, and handles city/national fallback cleanly |
| Test F | Admin Property Detail `GET` & `PATCH /api/admin/properties/[id]`: enforces `403` for non-moderators, validates permitted fields, recalculates `pricePerSqft`, persists `moderationReason`, and records `AuditLog` (`PROPERTY_ADMIN_METADATA_UPDATED`) |
| Test G | Zod validation for `PROPERTY_DETAIL_CONFIG`, reserved `"property"` CMS slug protection, and `getPublishedPropertyDetailCmsConfig()` default merge + FAQ loading |
| Test H | Demo property detail isolation across asset classes and strict disabling when `NODE_ENV === "production"` without `NEXT_PUBLIC_ENABLE_DEMO_PREVIEW === "true"` |

### 2. UI & Component Interactions (`tests/property-detail-ui.test.tsx`)

| Test Case | Coverage Target |
| --- | --- |
| Test I1 | `<PropertyDetailView />` H1 title, sanitized advertiser card, verified badge, INR Cr breakdown, dynamic attributes, amenities, absence of unbacked video/360° tabs, accessible Lightbox trigger, real Save `POST /api/account/saved-properties`, and Phase 13 Contact modal notice |
| Test I2 | Sample Demo Detail view unmistakable Demo banners + `<PropertyCard />` canonical link updates (`/property/[slug]` for active cards vs `/property/demo/[slug]` for demo cards) |
| Test J1 & J2 | `<AdminPropertyDetailInspector />` permitted metadata `PATCH` flow & `<PropertyDetailCmsEditor />` Draft/Publish CMS workflow |
