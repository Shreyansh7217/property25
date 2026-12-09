# Property Posting Architecture

## Overview

Prompt 09 transforms BhumiSetu into a real-inventory real-estate marketplace by introducing an end-to-end property creation, media storage, moderation, lifecycle, and CMS management architecture backed by PostgreSQL and Prisma.

## Public & Seller Routes

- `/post-property` (`src/app/(public)/post-property/page.tsx`): Public entry & 9-step Property Posting Wizard (`PropertyPostingWizard`). Unauthenticated visitors see an authenticated sign-in / registration callout; signed-in `BUYER`-only users see guidance to activate `OWNER` or submit partner verification in `/dashboard/settings`; authorized sellers (`OWNER`, `BROKER`, `AGENCY_ADMIN`, `BUILDER`, `BUILDER_STAFF`, `ADMIN`, `SUPER_ADMIN`) access the dynamic wizard.
- `/dashboard/owner/properties` (`src/app/dashboard/owner/properties/page.tsx`): Owner property portfolio with status summaries, search/status filters, edit/preview links, and lifecycle actions (`SellerPropertiesManager`).
- `/dashboard/broker/properties` (`src/app/dashboard/broker/properties/page.tsx`): Agency & individual broker inventory manager with organization-scoped support for verified agencies (`VERIFIED`).
- `/dashboard/builder/properties` (`src/app/dashboard/builder/properties/page.tsx`): Developer unit & property inventory manager.
- `/dashboard/properties/[id]/edit` (`src/app/dashboard/properties/[id]/edit/page.tsx`): Shared edit route loading existing `Property` draft/change-requested/published records via `getEditablePropertyDraft` into `PropertyPostingWizard`.
- `/dashboard/properties/[id]/preview` (`src/app/dashboard/properties/[id]/preview/page.tsx`): Private owner/org-member/moderator preview via `getPublicPropertyDetailBySlug(..., { allowDraftPreview: true })`.

## Dynamic Wizard Steps (`PropertyPostingWizard`)

1. **Listing Purpose**: Filtered by `PropertyPostingSettings.allowedPurposes` (`BUY`, `RENT`, `LEASE`).
2. **Category & Subtype**: Reads active database categories and subtypes via `getActiveCategories`; fetches live taxonomy schema on selection via `GET /api/taxonomy/fields`.
3. **India Location & Private Address**: Cascading database selector (`City` -> `Locality` via `/api/locations/localities` -> optional `SubLocality`), society/building name, 6-digit Indian PIN code, coordinates, and separated `privateAddress` (admin/owner-only, never exposed publicly).
4. **Dynamic Specifications**: Shared `DynamicPropertyFieldsStep` combining core physical specs with taxonomy `ResolvedPropertyField` sections (`evaluateVisibilityCondition`, non-overlapping `CORE_MANAGED_KEYS`), auto-pruning incompatible keys on subtype change and hydrating overlapping taxonomy keys (`bedrooms`, `bathrooms`, `carpet_area`, `sale_price`, `monthly_rent`, `bhk_config`, etc.) cleanly on submit.
5. **INR Pricing & Availability**: Live compact Crore/Lakh display preview (`formatIndianPrice`) and automatic rate/sq.ft calculation.
6. **Amenities & Highlights**: Catalog from `GET /api/properties/amenities` and key listing highlights (`highlightsText`).
7. **Media Uploads**: Real multipart upload widget (`PropertyMediaUploader`) via `POST /api/media/upload`, supporting categorized photos, cover designation, reordering, floor plans (image/PDF), videos, and brochures.
8. **Description & Advertiser**: Listing headline/overview, agency selector (for verified organizations), privacy-preserving `contactPreference` (`PLATFORM_ENQUIRY`, `BUSINESS_PHONE`, `CALLBACK_ONLY`).
9. **Review & Submit**: Full pre-submission summary with optimistic concurrency `expectedVersion` and `DRAFT` / `SUBMIT` persistence (`POST /api/account/properties`, `PATCH /api/account/properties/[id]`).
