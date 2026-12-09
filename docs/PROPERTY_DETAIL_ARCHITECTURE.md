# Property Detail Experience Architecture (Prompt 08)

## Overview

BhumiSetu's property detail architecture separates canonical database-backed public views (`/property/[slug]`), restricted demo layout previews (`/property/demo/[slug]`), admin moderation & metadata inspection (`/admin/properties/[id]`), and CMS configuration (`/admin/website/property-details`).

## Routes & Responsibilities

| Surface | Route / Endpoint | Data Source | Access Control |
| --- | --- | --- | --- |
| Public Property Detail | `/property/[slug]` | PostgreSQL (`getPublicPropertyDetailBySlug`) | Public for `status = ACTIVE`, `deletedAt = null`, unexpired; `404` otherwise; authorized `?preview=true` (`noindex`) for owner, lister, active org member, or `property:moderate` |
| Public Detail API | `GET /api/properties/[slug]` | PostgreSQL (`getPublicPropertyDetailBySlug`) | Enforces public visibility and strict PII exclusion; `Cache-Control: no-store` for preview |
| Related Properties API | `GET /api/properties/[slug]/related` | PostgreSQL (`getRelatedPropertiesForDetail`) | Matches active listings by category, transaction type, city, and price band |
| Sample Demo Detail Viewer | `/property/demo/[slug]` | Isolated TypeScript fixtures (`getDemoPropertyDetailBySlug`) | Non-production (`NODE_ENV !== "production"`) or `NEXT_PUBLIC_ENABLE_DEMO_PREVIEW === "true"`; `noindex` |
| Admin Property Inspector | `/admin/properties/[id]` | PostgreSQL (`getAdminPropertyInspectorDetail`) | Requires `property:moderate` permission (`AdminAccessNotice` otherwise) |
| Admin Property Metadata API | `GET /api/admin/properties/[id]`, `PATCH /api/admin/properties/[id]` | PostgreSQL (`updateAdminPropertyMetadata`) | Same-origin CSRF + `property:moderate` permission + Zod validation + `AuditLog` |
| Property Details CMS | `/admin/website/property-details` | PostgreSQL `CmsPage` slug `property-details` | Requires `admin:manage_cms_content` permission |

## Key Backend Services & Pure Helpers

- `src/modules/properties/detail-service.ts`: Queries canonical `Property`, `Location`, `PropertyMedia`, `PropertyAmenity`, `Project`, `Organization`, `PropertyCategoryDefinition`, `PropertyTypeDefinition`, and `PropertyTypeField` schema definitions cleanly with `DETAIL_PROPERTY_INCLUDE`.
- `src/lib/property/detail-helpers.ts`: Pure deterministic transformations (`categorizePropertyMedia`, `buildPropertyHighlights`, `buildAreaBreakdown`, `buildDynamicAttributeSections`, `buildPropertyBreadcrumbs`, `sanitizePublicAdvertiser`).
- `src/modules/properties/admin-detail-service.ts`: Comprehensive admin inspection DTO and transactional `updateAdminPropertyMetadata` with automatic `pricePerSqft` recalculation and `AuditLog` (`PROPERTY_ADMIN_METADATA_UPDATED`).
- `src/modules/taxonomy/field-engine.ts`: Reuses `resolvePropertyFieldRecords` to interpret `PropertyTypeField` schema visibility conditions and section grouping dynamically per property type and listing purpose.

## UI Module Structure

Components under `src/components/property/detail/`:

- `property-breadcrumbs.tsx`: Accessible breadcrumb navigation back to city/locality/type search.
- `property-detail-hero.tsx`: Purpose/type/possession badges, verified & RERA indicators (strictly DB-driven), INR pricing summary, Save bookmark integration (`/api/account/saved-properties`), Web Share/Clipboard share, Report issue modal, and Demo/Draft preview banners.
- `property-media-showcase.tsx`: Showcase gallery with keyboard-navigable full-screen Lightbox (`ArrowLeft`/`ArrowRight`/`Escape`), touch swipe gestures, real-category tabs, and conditional Video/360°/Floor Plan modes.
- `property-highlights-and-overview.tsx`: Category-aware highlight strip + expandable editorial description + reference summary.
- `property-price-area-breakdown.tsx`: Compact/full INR price summary, rate per sq.ft., deposit/maintenance, and multi-unit area breakdown (`sq.ft.`, `sq.yd.`, `sq.m.`) + brochure download card.
- `property-specifications-section.tsx`: Core structured specs (`PropertySpecifications`) + grouped dynamic taxonomy attribute sections + Amenities grid + Floor Plans showcase.
- `property-location-section.tsx`: Authoritative Indian locality/city/PIN hierarchy, project metadata card, WGS84 coordinates readout when recorded in PostgreSQL, and Prompt 14 interactive map readiness notice.
- `property-advertiser-sidebar.tsx`: Sticky desktop advertiser card + compact mobile sticky action bar + Prompt 13 enquiry/site-visit readiness dialog.
- `property-related-and-faq.tsx` & `property-detail-view.tsx`: Layout orchestrator driven by `PROPERTY_DETAIL_CONFIG`.

## Prompt 09 Private Preview & Media Moderation Integration

- `DETAIL_PROPERTY_INCLUDE` filters attached photos, floor plans, videos, and brochures by `moderationStatus: "APPROVED"` for public views.
- `/dashboard/properties/[id]/preview` and `/property/[slug]?preview=true` render non-`ACTIVE` drafts (`DRAFT`, `PENDING_MODERATION`, `CHANGES_REQUESTED`, `PAUSED`, `REJECTED`) exclusively for the owner, authorized agency/builder member, or `property:moderate` staff with `noindex`, while strictly excluding `privateAddress` from public detail DTO serialization.
- `/admin/properties/[id]` displays `privateAddress`, `societyName`, `PropertyModerationHistory`, per-asset Approve/Reject buttons (`PATCH /api/admin/properties/[id]/media/[mediaId]`), and quick moderation transition triggers.
