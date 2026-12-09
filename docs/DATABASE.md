# Database & Schema Reference

## 1. Overview

BhumiSetu uses **PostgreSQL** with **Prisma ORM** (`prisma/schema.prisma`) and committed additive migrations under `prisma/migrations/`.

The additive migrations include `20261109000000_add_farmhouse_property_type`, `20261115000000_add_cms_engine`, and `20261115170000_add_multi_role_auth`. The authentication migration adds normalized role assignments, profile/verification data, opaque session and token storage, notification preferences, and persistent rate-limit buckets. It preserves the legacy `User.roles` array and does not delete existing marketplace records. Existing broker and builder role arrays are backfilled as pending review rather than silently approved. Apply committed migrations with `npm run db:migrate:deploy` after checking the target database.

---

## 2. Core Entities (51 Models across Prompts 01–05)

| # | Model | Purpose & Key Relationships |
| :--- | :--- | :--- |
| 1 | `User` | Core identity with multi-role array (`roles PlatformRole[]`), KYC/verification timestamps, and soft deletion (`deletedAt`). |
| 2 | `Organization` | Represents Broker Agencies (`BROKER_AGENCY`), Real Estate Developers (`BUILDER_DEVELOPER`), or Property Managers with RERA and GSTIN fields. |
| 3 | `OrganizationMembership` | Many-to-many join between `User` and `Organization` with `OrganizationRole` (`OWNER`, `ADMIN`, `MANAGER`, `AGENT`, `STAFF`) and `MembershipStatus`. |
| 4 | `Location` | City, state, locality, sub-locality, pincode, and WGS84 `latitude`/`longitude` (`Decimal(10, 7)`) + `boundaryGeoJson` for PostGIS spatial indexing. |
| 5 | `Project` | Builder residential/commercial township linked to `Organization` and `Location`, storing RERA registration, price band, and possession timeline. |
| 6 | `Tower` | Individual building tower within a `Project` (`totalFloors`, `totalUnits`, `possessionStatus`). |
| 7 | `Unit` | Individual apartment/commercial unit within a `Project` and `Tower` (`unitNumber`, `bhkConfig`, `carpetAreaSqft`, `basePrice`, `availabilityStatus`). |
| 8 | `Property` | Core marketplace listing supporting `BUY`, `RENT`, `COMMERCIAL`, `PG`, and `PLOT` with INR pricing, Carpet/Built-up/Super Built-up areas, and lifecycle status. |
| 9 | `PropertyMedia` | Ordered photos, floor plans, videos, and brochures linked to `Property`. |
| 10 | `PropertyAmenity` | Standardized amenity catalog (`POWER_BACKUP`, `EV_CHARGING`, `CLUBHOUSE`, etc.) with many-to-many relation to `Property`. |
| 11 | `Enquiry` | Buyer/tenant lead capturing sender, recipient user/organization, target property or project, contact details, and CRM lifecycle status. |
| 12 | `SiteVisit` | Scheduled physical or virtual property/project visit linking visitor, assigned agent, enquiry, and status (`REQUESTED`, `CONFIRMED`, `COMPLETED`, etc.). |
| 13 | `SavedProperty` | Buyer/tenant shortlisted properties (`@@unique([userId, propertyId])`). |
| 14 | `SavedSearch` | Persisted JSON search filter criteria with alert frequency (`INSTANT`, `DAILY`, `WEEKLY`, `OFF`). |
| 15 | `Subscription` | Tiered listing and featured-slot quotas for owners, broker agencies, and builders. |
| 16 | `Payment` | Auditable INR financial ledger recording subtotal, tax (`taxAmount`), total, gateway (`RAZORPAY`, `BANK_TRANSFER`, `MANUAL_INVOICE`), and invoice numbers. |
| 17 | `Notification` | In-app notification queue for enquiries, site visits, moderation updates, and billing alerts. |
| 18 | `AuditLog` | Immutable security and compliance log tracking actor, organization, action, entity type/ID, and before/after JSON snapshots. |
| 19 | `CmsPage` | Page draft/version metadata and the current published slug/snapshot. |
| 20 | `CmsSection` | Ordered, validated structured blocks attached to a page draft; optional asset relation. |
| 21 | `CmsRevision` | Immutable numbered page snapshot for draft saves, publication and restoration. |
| 22 | `CmsSiteSettings` | Versioned draft and published global brand/SEO settings. |
| 23 | `CmsNavigationMenu` | Versioned header/footer menu drafts and published snapshots. |
| 24 | `CmsAsset` | Stored asset metadata and provider key; binary upload requires a real storage adapter. |
| 25 | `RoleAssignment` | Normalized per-user platform role and grant/review/revoke status; the legacy role array remains for compatibility. |
| 26 | `UserProfile` | Account type, preferred city, and terms acceptance timestamp. |
| 27 | `OwnerProfile` | Owner-specific location and ownership preferences. |
| 28 | `BrokerProfile` | Broker agency, contact, operating city, and registration details. |
| 29 | `BuilderProfile` | Builder company, representative, operating city, and registration details. |
| 30 | `BusinessVerification` | Broker/builder submission snapshot, review state, decision reason, and reviewer. |
| 31 | `AuthenticationSession` | HMAC digest of an opaque browser session, selected role, expiry and revocation state. |
| 32 | `AuthToken` | HMAC digests for one-time email verification, recovery, and email-change tokens. |
| 33 | `AuthRateLimitBucket` | Atomic persistent fixed-window abuse limits; identifiers are HMACed. |
| 34 | `UserNotificationPreference` | Per-user email notification preferences. |

The role assignment table is authoritative for server authorization. The compatibility `User.roles` array is kept in sync by registration, admin changes, business approval, and verification-sensitive profile updates.

---

## 3. PostGIS & Geospatial Compatibility

`Location` stores `latitude` and `longitude` as `Decimal(10, 7)` (WGS84 SRID 4326) alongside `boundaryGeoJson` (`Json?`) and a composite index `@@index([latitude, longitude])`. When the PostGIS extension (`CREATE EXTENSION IF NOT EXISTS postgis;`) is enabled in PostgreSQL, spatial radius and polygon queries (`ST_DWithin`, `ST_Contains`) can index directly against these coordinates without breaking standard Prisma queries.

## 4. Public Discovery Query Rules

- Property feeds require `ACTIVE` status, no soft deletion, a non-expired listing, and an active owner account.
- Organization-listed properties and projects require a `VERIFIED` organization. Direct owner listings remain eligible without an organization.
- Public property view models omit individual seller names and account IDs, and only include image media.
- Project discovery includes only `ACTIVE` or `UPCOMING` projects attached to verified builder organizations.
- Locality listing totals use the same visibility filters as property feeds, including expiry and owner/organization status.

---

## 5. Database Setup & Commands

```bash
# Validate Prisma schema
npx prisma validate

# Generate TypeScript Prisma Client
npm run db:generate

# Check migration state without changing data
npx prisma migrate status

# Apply additive committed migrations (no reset)
npm run db:migrate:deploy

# Create & apply new development migration
npm run db:migrate:dev

# Seed reference taxonomy and initial CMS copy (development only, repeatable)
ALLOW_DEV_SEED=true npm run db:seed
```

The seed uses `upsert` with empty update clauses for CMS defaults, so reruns do not overwrite an editor's existing draft or publication. It creates no users, properties, leads, or payment records. See [`DATABASE_MIGRATIONS.md`](./DATABASE_MIGRATIONS.md) for migration review and the current local apply status.


---

## Prompt 05 Additions (17 New Models + Additive Columns)

### Property Taxonomy & Dynamic Field Models

- `ListingPurpose` (`BUY`, `RENT`, `LEASE`)
- `PropertyCategoryDefinition`, `PropertyCategoryPurpose`
- `PropertyTypeDefinition`, `PropertyTypeCategoryContext`, `PropertyTypePurpose`
- `PropertyFieldDefinition`, `PropertyFieldOption`, `PropertyTypeField`

### India Location Hierarchy & Alias Models

- `Country`, `State` (`StateType`: `STATE | UNION_TERRITORY`), `City`
- `Locality`, `SubLocality` (`SubLocalityType`: `SECTOR | NEIGHBORHOOD | PHASE | CORRIDOR | EXTENSION | BLOCK`)
- `SearchRegion` (`Delhi NCR`), `SearchRegionCity`
- `LocationAlias` (`LocationAliasTargetType`, unique `(targetType, targetId, normalizedAlias)`)

### Additive Columns on Existing Models

- `Property`: nullable `categoryDefinitionId`, `propertyTypeDefinitionId`, `listingPurposeCode`, `fieldSchemaVersion` (default `1`), `dynamicAttributes` (`Json`), plus legacy bridge fields `legacyCategory`, `legacyPropertyType`
- `Location`: nullable `cityRefId`, `localityRefId`, `subLocalityRefId`
- `CmsSectionType` enum extended with `CATEGORY_SHOWCASE`, `LOCATION_SHOWCASE`, `CATEGORY_BROWSE_CONFIG`

See [PROPERTY_TAXONOMY.md](./PROPERTY_TAXONOMY.md), [DYNAMIC_PROPERTY_FIELDS.md](./DYNAMIC_PROPERTY_FIELDS.md), and [LOCATION_HIERARCHY.md](./LOCATION_HIERARCHY.md).


## Prompt 06 Additions (Search Filters, Presets, Revisions & Saved Searches)

Migration: `prisma/migrations/20261116120000_add_search_filters_presets/migration.sql`.

- **`CmsSectionType` enum**: Added `SEARCH_PAGE_CONFIG`.
- **`SavedSearch` extensions**: Added optional normalized lookup/UI columns `purposeCode`, `categorySlug`, `propertyTypeSlug`, `locationSlug`, and `serializedQuery` with `[userId, updatedAt]` index.
- **`SearchFilterConfiguration`**: Stores published filter rules per `scopeKey` (`BUY:residential:*`, `BUY:land-plots:residential-plot`, etc.) and `filterKey`, plus staged admin drafts in `draftConfigJson` (`hasUnpublishedDraft`, `isPublished`, `configVersion`).
- **`SearchConfigRevision`**: Versioned audit snapshots (`DRAFT_SAVED`, `PUBLISHED`) linked to `actorId`.
- **`SearchPreset`**: Admin-managed quick search presets (`slug`, `label`, `purposeCode`, `categorySlug`, `propertyTypeSlug`, `citySlug`, `filterParamsJson`, `displayOrder`, `isEnabled`, `isPublished`). Seeded idempotently with 8 default presets in `prisma/seed.ts`.


## Prompt 07 Database Notes (`SavedProperty` & `Property` Usage)

- No breaking schema changes were introduced in Prompt 07; canonical PostgreSQL `Property`, `PropertyMedia`, `PropertyAmenity`, `SavedProperty` (`@@unique([userId, propertyId])`, `@@index([userId, createdAt])`), and `AuditLog` tables already exist and power favorites persistence (`saved-property-service.ts`) and moderation (`admin-service.ts`).
- Moderation transitions update `Property.status` (`ListingStatus`), set `publishedAt` when activating, update optional `isVerified` / `isFeatured` flags, and record immutable `AuditLog` snapshots (`admin.property.status_transition`, `property.saved.create`, `property.saved.remove`).


## Prompt 08 Additions (`MediaType`, `CmsSectionType`, `Property` & `PropertyMedia`)

Migration: `prisma/migrations/20261116180000_add_property_detail_schema/migration.sql`.

- **`CmsSectionType` enum**: Added `PROPERTY_DETAIL_CONFIG`.
- **`MediaType` enum**: Added `VIRTUAL_TOUR` alongside `IMAGE`, `FLOOR_PLAN`, `VIDEO`, `BROCHURE`, `SITE_PLAN`.
- **`Property` additive columns**: Added nullable `moderationReason String?` and `moderatedAt DateTime?`.
- **`PropertyMedia` additive columns**: Added nullable `mediaCategory String?`, `floorPlanTitle String?`, and `floorPlanAreaSqft Int?`.
- **Seed (`prisma/seed.ts`)**: Idempotently seeds `CmsPage` slug `"property-details"` (`status = PUBLISHED`, `noIndex = true`) containing `PROPERTY_DETAIL_CONFIG` and `FAQ` sections.


## Prompt 09 Additions (Posting Lifecycle, Moderation History, Settings & Storage)

Migration: `prisma/migrations/20261116220000_add_property_posting_lifecycle/migration.sql`.

- **Enum Extensions**:
  - `ListingStatus`: added `CHANGES_REQUESTED` and `PAUSED`.
  - `CmsSectionType`: added `POST_PROPERTY_CONFIG`.
  - `CmsStorageProvider`: added `LOCAL_DEV`.
- **`Property` additive columns**: `societyName`, `privateAddress` (admin/owner-only, excluded from public queries), `publicLocationSummary`, `priceFrequency`, `contactPreference`, `advertiserDisplayName`, `highlightsText` (`String[]`), `version` (`Int`, optimistic concurrency), `submittedAt`, and `pausedAt`.
- **`PropertyMedia` additive columns**: `assetId`, `mimeType`, `sizeBytes`, `moderationStatus` (default `APPROVED`), and `moderationNote`.
- **New Models**:
  - `PropertyModerationHistory`: Records admin/moderator review actions (`APPROVED`, `CHANGES_REQUESTED`, `REJECTED`, `SUSPENDED`, etc.), `fromStatus`, `toStatus`, `reason`, and `actorId`.
  - `PropertyStatusHistory`: Tracks full lifecycle state changes (`fromStatus`, `toStatus`, `changedById`, `reason`).
  - `PropertyPostingSettings`: Singleton (`id = "default"`) operational configuration for media count/size caps, `requireCoverImage`, `requireModeration`, `reReviewOnCriticalEdit`, `allowPausePublished`, `allowedPurposes`, `allowedRoles`, and `submissionGuidance`.
- **Seed (`prisma/seed.ts`)**: Idempotently seeds `PropertyPostingSettings` (`id = "default"`) and `CmsPage` slug `"post-property-guide"` (`status = PUBLISHED`, `POST_PROPERTY_CONFIG`).

## Prompt 11 Additions (Owner Profiles, Analytics & Published Revisions)

Migration: `prisma/migrations/20261116230000_add_owner_dashboard_analytics_revisions/migration.sql`.

- **`CmsSectionType` enum**: Added `OWNER_DASHBOARD_CONFIG`.
- **`OwnerProfile` additive columns**: `publicIdentifier` (`@unique`), `displayName`, `bio`, `publicContactPreference`, and `showPublicProfile` (default `false`).
- **`Property` additive columns**: `pendingRevision` (`Json?`), `pendingRevisionSubmittedAt`, `pendingRevisionNote`, `viewsTotal` (`Int @default(0)`), and `uniqueViewsTotal` (`Int @default(0)`).
- **`PropertyPostingSettings` additive columns**: `showOwnerAnalytics` (`Boolean @default(true)`), `ownerMaxActiveListings` (`Int @default(25)`), and `ownerMaxDraftListings` (`Int @default(25)`).
- **New Models**:
  - `PropertyAnalyticsDaily`: Stores UTC daily `[propertyId, date]` counts (`viewsCount`, `uniqueViewsCount`).
  - `PropertyViewDeduplication`: Stores hashed `[propertyId, visitorHash, viewDate]` deduplication entries with sliding `expiresAt` (`15m`).
- **Seed (`prisma/seed.ts`)**: Idempotently seeds `CmsPage` slug `"owner-dashboard"` (`status = PUBLISHED`, `noIndex = true`, `OWNER_DASHBOARD_CONFIG` + `FAQ`).


## Prompt 12 Additions (Multi-Agent Agencies, Invitations & Assignments)

Migration: `prisma/migrations/20261116235000_add_broker_agency_management/migration.sql`.

- **Enum Extensions**:
  - `CmsSectionType`: Added `BROKER_DASHBOARD_CONFIG`.
  - Added `OrganizationInvitationDeliveryStatus` (`SENT`, `DEV_CAPTURED`, `NOT_CONFIGURED`, `FAILED`).
- **Profile & Organization Extensions**:
  - `BrokerProfile`: Added `displayName`, `bio`, `operatingAreas` (`String[]`), `publicIdentifier` (`@unique`), `publicContactPreference`, and `showPublicProfile` (`Boolean @default(false)`).
  - `Organization`: Added `publicIdentifier` (`@unique`), `legalName`, `headquartersCity`, `address`, `reraRegistrationNo`, `gstin`, `establishedYear`, `createdByUserId`, `reviewedById`, `reviewedAt`, `verificationReason`, and `version`.
  - `PropertyPostingSettings`: Added `allowAgencyCreation`, `agencyInvitationExpiryDays`, `maxAgencyMembers`, `requireAgencyVerificationForPosting`, and `showBrokerAnalytics`.
  - `Enquiry`: Added nullable `organizationId` relation to `Organization`.
- **New Models**:
  - `OrganizationInvitation`: Single-use expiring agency team invitations storing `tokenHash` (HMAC-SHA-256), `inviteeEmail`, `intendedRole`, `expiresAt`, `acceptedAt`, `revokedAt`, and honest `deliveryStatus`.
  - `PropertyAssignment`: Operational agent assignment tracking (`propertyId`, `organizationId`, `assignedToUserId`, `assignedByUserId`, `isActive`, `note`, `unassignedAt`, `unassignedById`) without mutating legal `Property.ownerId`.
  - `EnquiryAssignment`: Agency CRM lead assignment tracking (`enquiryId`, `organizationId`, `assignedToUserId`, `assignedByUserId`, `isActive`, `note`, `unassignedAt`).
- **Seed (`prisma/seed.ts`)**: Idempotently seeds `CmsPage` slug `"broker-dashboard"` (`status = PUBLISHED`, `noIndex = true`, `BROKER_DASHBOARD_CONFIG` + `FAQ`).

### Prompt 13 Migration (`20261117000000_add_crm_leads_visits_followups_outbox_cms`)
- **Extended Models & Enums**:
  - Extended `EnquiryStatus` (`QUALIFIED`, `INTERESTED`, `SITE_VISIT_COMPLETED`, `NOT_INTERESTED`, `SPAM`), `SiteVisitStatus` (`PENDING_CONFIRMATION`, `RESCHEDULE_REQUESTED`, `DECLINED`, `NO_SHOW`), `CmsSectionType` (`CONTACT_ADVERTISER_CONFIG`, `CRM_PORTALS_CONFIG`), `Enquiry` (`organizationId`, `preferredContactMethod`, `idempotencyKey`, `dedupeFingerprint`, `consentAccepted`, `whatsappOptIn`, `budgetMinInr`, `budgetMaxInr`, `buyerStatusSummary`, `respondedAt`), and `SiteVisit` (`leadId`, `requestedWindow`, `timezone`, `assignedAgentId`, `respondedById`, `respondedAt`, `outcomeNote`, `cancellationReason`, nullable `visitorId`).
  - Added enums `EnquiryContactMethod`, `LeadPriority`, `LeadActivityType`, `FollowUpStatus`, `NotificationChannel`, and `OutboxDeliveryStatus`.
- **New Models**:
  - `Lead`: 1:1 CRM pipeline record linked to `Enquiry`, tracking `status`, `priority`, `assignedAgentId`, qualification metadata, `nextFollowUpAt`, `closeReason`, and `version`.
  - `LeadActivity`: Chronological activity audit trail per lead (`isBuyerVisible` separation).
  - `LeadNote`: Internal agency notes restricted strictly to agency members (`authorId`, `editedAt`).
  - `LeadFollowUp`: UTC-stored scheduled follow-ups (`timezone = "Asia/Kolkata"`, `reminderSentAt` for idempotent reminder delivery).
  - `ContactConsentRecord` & `ContactRevealLog`: Immutable privacy consent & authorized phone desk reveal logs.
  - `NotificationOutboxEvent`: Durable outbox queue (`idempotencyKey` unique) for `EMAIL` and `WHATSAPP` delivery state (`PENDING` | `PROCESSING` | `SENT` | `DEV_CAPTURED` | `NOT_CONFIGURED` | `FAILED` | `DEAD_LETTER` | `SKIPPED_OPT_OUT`).
  - `CrmPlatformSettings`: Platform CRM rules (`default`, seeded cleanly via `prisma/seed.ts`) controlling guest enquiry/visit eligibility, duplicate cooldown, IP rate limit, site visit minimum lead hours, contact reveal, email/WhatsApp toggles, and consent text versioning.
- **Seed (`prisma/seed.ts`)**: Idempotently seeds `CrmPlatformSettings` `"default"` plus `CmsPage` slugs `"contact-advertiser"` and `"crm-portals"` (`status = PUBLISHED`, `noIndex = true`).


## Prompt 16 — Centralized Media Management Schema (Migration `20261118120000_add_centralized_media_management_system`)

- **Enums Added**: `MediaUploadPurpose`, `MediaVisibility`, `MediaAssetStatus`, `MediaFolderScope`, `MediaReferenceEntityType`; extended `CmsStorageProvider` with `SYSTEM_STATIC`.
- **`CmsAsset` Enrichments**: Added `providerAssetId`, `providerPublicId`, `thumbnailUrl`, `displayName`, `format`, `durationSec`, `pageCount`, `caption`, `description`, `purpose`, `visibility`, `status`, `failureReason`, `folderId`, `ownerUserId`, `agencyId`, `transformations` (`Json`), `isDemoAsset`, `licenseSource`, `archivedAt`, and `deletedAt`.
- **New Models**:
  - `MediaFolder`: Self-referential folder hierarchy (`parentId`) with scope (`GLOBAL_CMS`, `PROPERTY`, `USER`, `AGENCY`, `BUILDER`, `PRIVATE_VERIFICATION`) and cycle prevention.
  - `MediaTag` & `MediaAssetTag`: Reusable asset tags and join table (`@@unique([assetId, tagId])`).
  - `MediaReference`: Cross-entity reference ledger (`@@unique([assetId, entityType, entityId, fieldKey])`).
  - `BrandingConfiguration`: Singleton `"default"` store with draft/publish versioning (`draftPayload`, `version`, `publishedVersion`, `publishedAt`) for logos, favicons, Apple touch icon, OG image, and fallback cover.
  - `MediaPlatformSettings`: Singleton `"default"` store for MIME allowlists, size limits, responsive widths, upload concurrency, orphan retention days, and user/agency storage quotas.
- **Seed (`src/modules/media/demo-seed.ts`)**: Seeds `28` `CmsAsset`s (including `2` generated vector sample PDFs), `14` `MediaFolder`s, `15` `MediaTag`s, `39` `MediaReference`s, `BrandingConfiguration`, and `MediaPlatformSettings`.


## Prompt 17 — Notification & Communication Engine Schema (Migration `20261118150000_add_notification_communication_engine`)

- **Enums Updated / Added**: Added `SMS` to `NotificationChannel`; added `QUEUED`, `PROVIDER_ACCEPTED`, `DELIVERED`, `SIMULATED`, `RETRY_SCHEDULED`, `SUPPRESSED`, `CANCELLED` to `OutboxDeliveryStatus`; added `NotificationCategory`, `NotificationPriority`, and `NOTIFICATIONS_CONFIG` (`CmsSectionType`); expanded `NotificationType`.
- **`Notification` Enrichments**: Added `eventKey`, `category`, `priority`, `relatedEntityType`, `relatedEntityId`, `organizationId`, `idempotencyKey` (`@unique`), `isDemo`, and `archivedAt`.
- **`UserNotificationPreference` Enrichments**: Added 8-category × 4-channel boolean preferences (`inAppProperties`, `emailProperties`, `smsProperties`, `whatsappProperties`, etc.), `digestFrequency`, `quietHoursEnabled`, `quietHoursStart`, `quietHoursEnd`, `timezone`, `preferredLocale`, and `marketingOptIn`.
- **`NotificationOutboxEvent` Enrichments**: Added `notificationId`, `category`, `priority`, `templateVersion`, `scheduledAt`, `lockedAt`, `lockedByWorker`, `failureCode`, `sentAt`, `deliveredAt`, and `isDemo`.
- **New Models**: `NotificationTemplate`, `NotificationTemplateRevision`, `ScheduledReminder`, `SavedSearchAlertMatch` (`@@unique([savedSearchId, propertyId])`), and `NotificationPlatformSettings`.


---

## Migration 15: `20261118180000_add_seo_performance_observability_engine`
- **Composite Indexes Added**:
  - `Property_status_deletedAt_isFeatured_publishedAt_createdAt_idx`
  - `Property_status_deletedAt_transactionType_price_idx`
  - `PropertyMedia_propertyId_mediaType_moderationStatus_isPrima_idx`
- **New Models**:
  - `SeoGlobalConfig` (`id = "default"`)
  - `SeoLocationMetadata` (`@@unique([targetType, targetSlug])`)
  - `SeoConfigRevision`
  - `SystemTelemetryEvent`
- **Extended Enum**: `CmsSectionType.SEO_CONFIG`
