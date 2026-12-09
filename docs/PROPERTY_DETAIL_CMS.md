# Property Details CMS Contract (Prompt 08)

## CMS Page & Section Type

- **Canonical `CmsPage` slug**: `property-details` (seeded idempotently in `prisma/seed.ts` with `status = "PUBLISHED"` and `noIndex = true`).
- **Enum `CmsSectionType`**: `PROPERTY_DETAIL_CONFIG`.
- **Reserved Public Slug Guard**: `cmsPageInputSchema` reserves `"property"` alongside `"search"`, `"admin"`, and `"api"` so generic CMS pages cannot shadow `/property/[slug]`.
- **Admin UI Surfaces**:
  - Dedicated route: `/admin/website/property-details` (`src/app/admin/website/property-details/page.tsx`)
  - CMS Console tab: `property-details` in `src/components/admin/cms-console.tsx`
  - Editor component: `PropertyDetailCmsEditor` (`src/components/admin/property-detail-cms-editor.tsx`)

## Configurable Payload (`PROPERTY_DETAIL_CONFIG`)

Validated strictly via Zod in `src/validations/cms.ts` with centralized defaults (`DEFAULT_PROPERTY_DETAIL_CMS_CONFIG` in `src/validations/property-detail.ts`):

- `layoutVariant`: `"gallery-top" | "classic" | "split-hero"`
- `sectionOrder`: ordered array among `"overview" | "pricing" | "specifications" | "amenities" | "floorPlans" | "location" | "related"`
- `visibility`: toggles for `showGallery`, `showHighlights`, `showOverview`, `showPriceAreaBreakdown`, `showDynamicSpecifications`, `showAmenities`, `showFloorPlans`, `showLocationMap`, `showAdvertiserCard`, `showRelatedProperties`, `showComplianceDisclaimer`, `showFaqs`
- `headings`: editable headings for each section (`highlightsHeading`, `overviewHeading`, `priceBreakdownHeading`, `specificationsHeading`, `amenitiesHeading`, `floorPlansHeading`, `locationHeading`, `advertiserCardTitle`, `relatedHeading`, `relatedSubheading`)
- `labels`: trust & CTA text (`verifiedBadgeText`, `reraBadgePrefix`, `saveButtonLabel`, `shareButtonLabel`, `reportButtonLabel`, `contactCtaLabel`, `siteVisitCtaLabel`, `brochureCtaLabel`, `enquiryPhaseNotice`, `locationMapNotice`)
- `mediaPolicy`: `enableLightbox`, `enableCategoryTabs`, `maxInitialGalleryThumbs`, `emptyMediaFallbackText`
- `relatedConfig`: `maxCards` (`2..8`), `emptyRelatedMessage`
- `complianceDisclaimer`: statutory buyer diligence disclosure
- `seoTitleTemplate`, `seoDescriptionTemplate`, `defaultOgImageUrl`: template interpolation using `{title}`, `{locality}`, `{city}`, `{state}`, `{type}`, `{purpose}`, `{price}`.

## Draft, Preview, Publish & Revision Workflow

- Saves drafts via `PUT /api/admin/cms/pages/[pageId]` with optimistic concurrency (`expectedVersion`).
- Publishes via `POST /api/admin/cms/pages/[pageId]/publish`, which triggers `revalidatePath("/property/[slug]", "page")`.
- Supports inspecting and restoring past CMS revisions via `GET /api/admin/cms/pages/[pageId]/revisions` and `POST /api/admin/cms/pages/[pageId]/revisions/[revisionId]/restore`.
- Pairs optional enabled `FAQ` sections on the `property-details` CMS page directly onto `/property/[slug]` and `/property/demo/[slug]`.
