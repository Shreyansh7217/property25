# CMS Content Contract

## Content lifecycle

- `CmsPage` owns a mutable draft (`slug`, SEO fields, draft sections and `draftVersion`).
- `CmsRevision` stores immutable numbered snapshots after creation, each draft save, publish, unpublish and restoration.
- `CmsPage.publishedContent`, `publishedSlug` and `publishedVersion` form the public snapshot. Saving an already-published page changes the draft fields and version while leaving those published fields intact.
- Publish takes an `expectedVersion`; a stale editor receives HTTP 409 and must reload. The page snapshot and audit/revision records are committed in one transaction.
- Unpublish removes the page from public resolution without deleting its last snapshot or revisions.
- Restoring a revision writes a new draft version; an already-published version remains live until the restored draft is explicitly published.

## Supported section blocks

All payloads are strict Zod objects. Unknown properties and duplicate section keys are rejected. Text is rendered as React text, never `dangerouslySetInnerHTML`.

| Type | Content |
| --- | --- |
| `HERO` | Eyebrow, heading, description, optional CTA and HTTPS image URL |
| `TEXT` | Plain-text body and optional heading |
| `CTA` | Description and safe local/HTTPS destination |
| `FEATURE_GRID` | 1–12 titled feature cards |
| `FAQ` | 1–40 question/answer pairs |
| `IMAGE` | HTTPS image URL, required alt text and optional caption |

Sections are ordered by `sortOrder` and may be disabled in the draft. Section asset IDs use a real foreign key to `CmsAsset`.

## Public resolution

- `/` reads the published `home` snapshot for hero copy and renders its other enabled CMS blocks.
- `/(public)/[slug]` resolves only a published slug, and returns 404 for drafts, archived/unpublished pages, `noIndex` pages, and the reserved `home` route.
- The public header/footer and root metadata read published navigation/settings snapshots. The sitemap includes only published, indexable CMS slugs.
- When no CMS publication exists, the current first-party marketplace shell remains available as a graceful fallback; no sample property or fabricated listing content is added.

## Editor and seed

The admin console is `/admin/cms`. Page records use an editor with page/SEO fields, section block templates, structured JSON editing, publish controls, and revision restoration. Site settings, navigation, and media status have separate panels. Run `ALLOW_DEV_SEED=true npm run db:seed` in development after migrations to initialize the current first-party public copy and navigation. The seed preserves existing CMS records.

The route and APIs are guarded for `SUPER_ADMIN`. Authentication copy pages (`auth-login`, `auth-register`, `auth-forgot-password`, `auth-reset-password`, `auth-verify-email`, `auth-onboarding`) and role dashboards are seeded as published `noIndex` pages. Their copy can be read by the matching app route but never resolves through public CMS slug routing or the sitemap. The seed preserves editor changes.

## Media storage

`CmsAsset` stores provider metadata and has FK protection for section references. The media API only lists registered assets. Upload returns `503 STORAGE_UNAVAILABLE` because no Cloudinary/S3 adapter is installed; configuration values alone do not enable upload. Never send base64 or a caller-provided URL to the upload route as if it were a stored asset.

---

## Prompt 05 Showcase & Browse Config Sections

Added three structured `CmsSectionType` variants validated by `cmsSectionSchema` (`src/validations/cms.ts`):

- `CATEGORY_SHOWCASE`: Homepage category showcase items referencing real `categoryId` (`PropertyCategoryDefinition`) rows, with editorial `eyebrow`, `titleOverride`, `subtitleOverride`, `badge`, `imageUrl` (or `assetId`), and `displayOrder`. Resolved live via `resolveHomepageShowcases()` (`src/modules/cms/service.ts`); inactive/archived categories are automatically omitted from public display.
- `LOCATION_SHOWCASE`: Homepage popular cities/regions grid referencing canonical `cityId` or `regionId`, overriding editorial tagline/badge/image without duplicating canonical geography or inventing property listing counts.
- `CATEGORY_BROWSE_CONFIG`: Controls `/properties` hero title, subtitle, default `purposeCode`, optional featured `categorySlug` chips, and cross-link labels (`properties-browse` `CmsPage`).

### Publish Integrity & Cache Revalidation

- `validateShowcaseSectionReferences` verifies server-side during **both draft save and publish** (`saveDraftSection`, `publishCmsPage`) that referenced category, city, region, and `CmsAsset` IDs exist in PostgreSQL (`400 CmsValidationError` on invalid references).
- Publishing a CMS page revalidates `/`, `/[slug]`, `/search`, and `/properties` (`revalidatePath`).


## Prompt 06 — Search Page CMS Contract (`search-page` & `SEARCH_PAGE_CONFIG`)

- Added `SEARCH_PAGE_CONFIG` section schema to `src/validations/cms.ts` (`headingTemplate`, `introText`, `bannerImageUrl`, `bannerImageAlt`, `helpTitle`, `helpBody`, `emptyStateTitle`, `emptyStateBody`, `ctaTitle`, `ctaBody`, `ctaButtonLabel`, `ctaButtonHref`, `seoTitleTemplate`, `seoDescriptionTemplate`, `ogImageUrl`, `showBanner`, `showFieldReadinessPanel`, `showHelpSection`, `showCta`, `categoryDescriptions`, `locationHeadings`).
- Seeded `"search-page"` CMS document idempotently in `prisma/seed.ts` (note: `"search"` slug remains reserved by app routing; `"search-page"` backs `/properties` search configuration while `properties-browse` serves as fallback).
- Exposed `getPublishedSearchPageConfig()` in `src/modules/cms/service.ts` and `SearchPageCmsEditor` on `/admin/website/search` and `/admin/cms`.
- Updated `getCmsAuditLogs()` to include `action` starting with `search.` (`search.filter_config.draft_save`, `search.filter_config.publish`, `search.preset.*`, `search.saved.*`).


## Prompt 07 — Results Page CMS (`/admin/website/property-results`) & Revisions

- Exposed dedicated route `/admin/website/property-results` (`src/app/admin/website/property-results/page.tsx`) backed by `SearchPageCmsEditor`.
- Extended `SearchPageCmsEditor` (`src/components/admin/cms-showcase-editors.tsx`) with **Category Intro Overrides** (`categoryDescriptions`), **Location Heading Overrides** (`locationHeadings`), **Preview Live Results** link (`/properties`), and **Revision History & Restore** (`POST /api/admin/cms/pages/[pageId]/revisions/[revisionId]/restore`).
- `AdvancedSearchWorkspace` consumes published `categoryDescriptions` & `locationHeadings` cleanly on `/properties` without permitting CMS to alter operational pricing, availability, or verification data.
- `getCmsAuditLogs()` includes `admin.property.*` and `property.saved.*` audit actions.


## Prompt 08 — Property Details CMS (`/admin/website/property-details`)

- Added `PROPERTY_DETAIL_CONFIG` section schema in `src/validations/cms.ts` (`layoutVariant`, ordered `sectionOrder`, section `visibility` flags, `headings`, `labels` including Phase 13/14 notices, `mediaPolicy`, `relatedConfig`, `complianceDisclaimer`, `seoTitleTemplate`, `seoDescriptionTemplate`, `defaultOgImageUrl`) backed by `DEFAULT_PROPERTY_DETAIL_CMS_CONFIG` (`src/validations/property-detail.ts`).
- Reserved slug `"property"` in `cmsPageInputSchema` so generic CMS pages cannot shadow `/property/[slug]`.
- Seeded `property-details` CMS page idempotently in `prisma/seed.ts` and exposed `getPublishedPropertyDetailCmsConfig()` in `src/modules/cms/service.ts`.
- Built `PropertyDetailCmsEditor` (`src/components/admin/property-detail-cms-editor.tsx`) supporting Draft, Preview (`/property/demo/...`), Publish (`revalidatePath("/property/[slug]", "page")`), and Revision History Restore on both `/admin/website/property-details` and the `"Property Details"` tab of `/admin/cms`.


## Prompt 09 — Post Property CMS (`/admin/website/post-property`)

- Added `POST_PROPERTY_CONFIG` section schema (`pageEyebrow`, `pageTitle`, `pageSubtitle`, `bannerImageUrl`, `bannerImageAlt`, 9-key `stepGuidance` titles/subtitles/tips, `propertyTypeHints`, `uploadGuidanceTitle`, `uploadGuidanceBody`, `submissionSuccessHeading`, `submissionSuccessBody`, `ctaButtonLabel`, `seoTitle`, `seoDescription`) backed by `DEFAULT_POST_PROPERTY_CMS_CONFIG` (`src/validations/property-posting.ts`).
- Reserved slug `"post-property"` in `cmsPageInputSchema` so generic CMS pages cannot shadow `/post-property`.
- Seeded `"post-property-guide"` CMS page idempotently in `prisma/seed.ts` and exposed `getPublishedPostPropertyCmsConfig()` in `src/modules/cms/service.ts`.
- Built `PostPropertyCmsEditor` (`src/components/admin/post-property-cms-editor.tsx`) supporting step guidance editing, property-type tips, FAQs, Draft Save, Revision History Restore, and Publish (`revalidatePath("/post-property")`) on `/admin/website/post-property` and the `"Post Property"` tab of `/admin/cms`.
- Added `OWNER_DASHBOARD_CONFIG` section schema (`src/validations/cms.ts`, `src/validations/owner-dashboard.ts`), `getPublishedOwnerDashboardCmsConfig()` (`src/modules/cms/service.ts`), seeded idempotent `"owner-dashboard"` `CmsPage`, and `OwnerDashboardCmsEditor` on `/admin/website/owner-dashboard` plus the `"Owner Dashboard"` tab of `/admin/cms` (`revalidatePath("/dashboard/owner")`).


## Prompt 12 — Broker Dashboard CMS (`/admin/website/broker-dashboard`)

- Added `BROKER_DASHBOARD_CONFIG` section schema (`src/validations/cms.ts`, `DEFAULT_BROKER_DASHBOARD_CMS_CONFIG` in `src/validations/broker-dashboard.ts`) controlling workspace banners, agency onboarding copy, team/invitation instructions, CRM empty states, analytics disclaimer, profile guidance, module toggles, quick actions, SEO fields, and `FAQ` sections.
- Seeded `"broker-dashboard"` `CmsPage` idempotently in `prisma/seed.ts` (`noIndex = true`) and exposed `getPublishedBrokerDashboardCmsConfig()` in `src/modules/cms/service.ts`.
- Built `BrokerDashboardCmsEditor` (`src/components/admin/broker-dashboard-cms-editor.tsx`) on `/admin/website/broker-dashboard` and the `"Broker Dashboard"` tab of `/admin/cms` supporting Save Draft, Publish (`revalidatePath("/dashboard/broker")`), and Revision History Restore.


## Prompt 13 — CRM & Enquiries CMS (`/admin/website/contact-advertiser`, `/enquiries`, `/site-visits`, `/lead-dashboard`)

- Added `CONTACT_ADVERTISER_CONFIG` (`contact-advertiser` page slug) and `CRM_PORTALS_CONFIG` (`crm-portals` page slug) section schemas (`src/validations/cms.ts`, defaults in `src/validations/crm.ts`), seeded idempotently in `prisma/seed.ts` (`noIndex = true`).
- Added `getPublishedContactAdvertiserCmsConfig()` and `getPublishedCrmPortalsCmsConfig()` readers in `src/modules/cms/service.ts` with fallback defaults on unpublish.
- Built `CrmCmsEditor` (`src/components/admin/crm-cms-editors.tsx`) integrated across `/admin/website/contact-advertiser`, `/admin/website/enquiries`, `/admin/website/site-visits`, `/admin/website/lead-dashboard`, and `"CRM & Enquiries"` tab in `/admin/cms`, supporting Draft/Publish/Unpublish/Revision Restore and ISR path revalidation (`/property/[slug]`, `/dashboard/buyer/enquiries`, `/dashboard/owner/enquiries`, `/dashboard/broker/leads`).


## Prompt 16 — Global CMS Media Picker, Branding Studio & Reference Sync

- **Global CMS Media Picker (`src/components/media/global-media-picker.tsx`)**: Embedded across `/admin/cms`, `/admin/website/pages`, `/admin/content/blog`, `/admin/website/branding`, and `/post-property`. Reuses existing `CmsAsset` records (`assetId` + `publicUrl`) without creating duplicate uploads.
- **Automatic Media Reference Sync (`src/modules/media/reference-service.ts`)**: Saving or publishing CMS pages (`syncCmsPageMediaReferences`), editorial articles (`syncEditorialArticleMediaReferences`), or properties (`syncPropertyMediaReferences`) automatically synchronizes `MediaReference` records and protects referenced assets (including assets in retained published `CmsRevision` snapshots) from accidental deletion.
- **Website Branding Studio (`/admin/website/branding`)**: Manages draft and published `BrandingConfiguration` (`primaryLogoUrl`, `headerLogoUrl`, `footerLogoUrl`, `faviconUrl`, `appleTouchIconUrl`, `ogShareImageUrl`, `defaultPropertyCoverUrl`).


## Prompt 17 — Notification Center & Email Branding CMS (`/admin/website/notifications`)

- **CMS Page Slug `"notifications"` (`NOTIFICATIONS_CONFIG` section)**: Manages Notification Center headings, descriptions, empty-state copy, Notification Preferences guidance, mandatory security notice, Email Branding header/color/footer, and reminder guidance using the canonical CMS draft/publish/revision lifecycle.
- **Separation of Concerns**: CMS controls editorial presentation and email branding copy, while `NotificationService` and `NotificationOutboxEvent` control recipient resolution, consent enforcement, provider credentials, and delivery status.


---

## Prompt 18: SEO CMS & Location Discovery Overrides
- **Section Type**: `SEO_CONFIG` added to `CmsSectionType`.
- **Managed Entities**: `SeoGlobalConfig` and `SeoLocationMetadata` support Draft Save, Live Publish, Revision History (`SeoConfigRevision`), Rollback, Audit Logging, and automatic cache revalidation (`invalidatePublicMarketplaceCache`).
