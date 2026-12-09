# Architecture Guide

## 1. Architectural Pattern: Modular Monolith

BhumiSetu uses a **Modular Monolith** architecture on Next.js App Router. Presentation components (`src/components/`) and route entry points (`src/app/`) are strictly decoupled from domain business logic (`src/modules/`), validation schemas (`src/validations/`), and infrastructure services (`src/lib/`).

```
src/
  app/
    (public)/             # Public marketplace and no-indexed auth routes
    dashboard/            # Authenticated buyer/tenant/owner/broker/builder workspaces
    api/
      health/             # Real PostgreSQL & environment health check endpoint
      properties/search/  # Validated server-side property query endpoint
      admin/              # Protected user, business review, CMS, and audit APIs
      auth/               # Registration, login, verification, recovery, logout
      account/            # Profile, preferences, password, email, role and session APIs
    admin/
      cms/                # CMS console (requires authenticated SUPER_ADMIN)
      audit-logs/         # Paginated CMS audit explorer (requires authenticated SUPER_ADMIN)
    layout.tsx            # Root HTML shell, typography & metadata
    not-found.tsx         # Custom 404 route handler
    error.tsx             # Global error boundary
    loading.tsx           # Root suspense loading state
    robots.ts             # Crawler directives (disallows /api and /admin)
    sitemap.ts            # XML sitemap generator

  components/
    ui/                   # 21 foundational design system primitives
    layout/               # SiteHeader and SiteFooter
    navigation/           # ResponsiveNavigation + Mobile Sheet + Capability Dialog
    property/             # PropertyCard, PriceDisplay, Specifications, Gallery, Discovery Feeds
    search/               # HeroSearch, SearchInput, BudgetSelector, PropertyTypeSelector, FilterSection
    shared/               # SectionHeading

  modules/
    cms/                  # Draft/published CMS services, revisions, audit writes, and public projections
    auth/                 # Identity/session, profile, token, mail, rate-limit and permission services
    admin/                # User account and business verification administration
    users/                # User profile & account services
    organizations/        # Broker agency & builder organization services
    properties/           # Property discovery & search repository/service
    projects/             # Residential builder project services
    locations/            # Locality & city hierarchy services
    enquiries/            # Validated lead & enquiry creation services
    appointments/         # Site visit scheduling services
    billing/              # Subscription & payment audit services
    moderation/           # Listing moderation queue services

  lib/
    db/                   # Prisma client singleton & SELECT 1 health check
    auth/                 # 12-role RBAC matrix, cookie/session resolver and organization-scoped permissions
    constants/            # Marketplace taxonomy & navigation registry
    utils/                # Indian currency/area formatters & class merger

  hooks/                  # useReducedMotion, useToast
  types/                  # Shared domain DTOs and interfaces
  validations/            # Zod schemas (env, search, property, enquiry)
  styles/                 # CSS custom properties & design tokens
```

---

## 2. Data Flow & Server-First Execution

1. **Server Components by Default**: Page templates (such as `src/app/(public)/page.tsx`) execute on the server and invoke domain services (`getFeaturedProperties`, `getNewlyListedProperties`, `getRecommendedProperties`, `getPopularLocalities`, `getFeaturedResidentialProjects`) directly in parallel via `Promise.all`.
2. **Client Interactivity Boundaries**: Only interactive controls (`HeroSearch`, `ResponsiveNavigation`, `PropertyImageGallery`, and Radix UI primitives) opt into `"use client"`.
3. **Graceful Database Resilience**: Every read service checks `isDatabaseConfigured()` and wraps Prisma calls in structured error boundaries. If PostgreSQL is offline or unconfigured in a local/CI environment, the service returns `{ items: [], totalCount: 0, dbStatus: "unreachable" | "unconfigured" }` rather than crashing the build or fabricating mock data.

---

## 3. Security & Authorization Architecture

- **12 Platform Roles**:
  `GUEST`, `BUYER`, `TENANT`, `OWNER`, `BROKER`, `ADMIN`, `AGENCY_ADMIN`, `BUILDER`, `BUILDER_STAFF`, `SUPPORT_STAFF`, `MODERATOR`, `SUPER_ADMIN`
- **5 Organization Membership Roles**:
  `OWNER`, `ADMIN`, `MANAGER`, `AGENT`, `STAFF`
- **Multi-Role & Multi-Organization Support**:
  A single `User` record holds `roles: PlatformRole[]` and can belong to multiple `Organization` records via `OrganizationMembership`.
- **Zero Trust on Frontend Visibility**:
  All protected domain functions (`getOrganizationMembers`, `getPendingModerationListings`, `getUserProfileById`, etc.) require an `AuthorizationActor` and execute `assertPermission()` or `assertRole()` on the server before querying Prisma.
- **CMS Administration**:
  CMS read/write APIs and `/admin/cms` enforce `admin:manage_cms_content`, `admin:manage_cms_settings`, or `admin:manage_cms_media`; audit inspection enforces `admin:view_audit_logs`. The corresponding permissions currently grant only to `SUPER_ADMIN`.
- **Authentication Gate**:
  `getCurrentActor()` resolves a random opaque cookie token against a server-side `AuthenticationSession`, rechecks account and role status, and returns a guest actor if the session is invalid. Tokens and passwords are never stored in browser local storage.
- **Account onboarding**:
  Email verification gates sign-in. Broker and builder role assignments remain pending until an administrator approves a business verification. Public registration has no administrative role option.
- **No Public Draft Reads**:
  Public page, navigation, and site setting services select only published snapshots. CMS body content is rendered as text/structured blocks; raw HTML is not accepted.

## 4. CMS Content Flow

1. Admin APIs validate payloads with strict Zod schemas and compare `expectedVersion` to the current draft version.
2. Draft changes, section replacement, revision creation, and audit writes run in one Prisma transaction.
3. Publish creates an immutable revision snapshot and updates the published snapshot/version atomically.
4. Public routes resolve by `publishedSlug` and `status = PUBLISHED`. The homepage hero, page metadata, global SEO defaults, and header/footer menus read these published records.
5. Route handlers revalidate the relevant page and sitemap after publication. Public pages also use request-time database reads, so drafts are never served from an editor cache.


---

## Prompt 05 Module & Route Additions

- **Domain Modules**:
  - `src/modules/taxonomy/field-engine.ts` — Pure/isomorphic declarative visibility evaluator, dependency cycle guard, and server/client `validateDynamicFieldValues` engine (no code execution).
  - `src/modules/taxonomy/service.ts` — Database-driven taxonomy CRUD, category/type ordering, purpose matrix, and Prompt 6 readiness contracts (`getActiveCategories`, `getPropertyTypes`, `getAllowedPurposes`, `getPropertyFieldSchema` / `getPropertyFields`).
  - `src/modules/locations/service.ts` — India location hierarchy, composite `SearchRegion` expansion, normalized alias resolution (`resolveLocation`, `searchCities`, `searchLocalities`, `searchLocationSuggestions`, `getLocationHierarchy`), and audited admin hierarchy management.
- **Public Routes**:
  - `/properties` — Database-driven taxonomy, purpose, city, and live dynamic field configuration explorer bridging into `/search`.
- **Admin Consoles**:
  - `/admin/properties/categories` — Purposes, categories, cross-category subtype contexts, ordering, and safe archive/delete.
  - `/admin/properties/field-configurations` — Reusable field definitions, subtype schema mapping, declarative condition rules, and live server-backed payload preview.
  - `/admin/locations` — Country -> State/UT -> City -> Locality -> SubLocality hierarchy, `SearchRegion` mapping, and `LocationAlias` console.
  - `/admin/cms` — Integrated Category Showcase, Popular Locations Showcase, and Category Browse Config editors backed by live DB references.


## Prompt 06 — Advanced Property Search & Dynamic Filter Engine

- **Public Search Experience (`/properties`)**: Replaced the discovery placeholder with `AdvancedSearchWorkspace` (`src/components/search/advanced-search-workspace.tsx`), `AdvancedFilterPanel`, `ActiveFilterChips`, `SavedSearchesControl`, URL-synced filtering (`src/validations/search-config.ts`), whitelisted sorting, honest `EmptyState` + isolated `DemoListingPreviewPanel`, and mobile bottom `Sheet` draft-to-Apply drawer.
- **Homepage Search Integration**: Updated `HeroSearch` (`src/components/search/hero-search.tsx`) so Buy, Rent, Commercial, PG / Co-living, and Plots / Land tabs route directly to `/properties?...` via `serializeAdvancedSearchUrl` (while New Projects routes to `/search?intent=projects`).
- **Search Administration & CMS**:
  - `/admin/search/filters` — 3-panel Filter Configurator (`SearchFiltersConsole`), Quick Search Presets manager, and revision history (`SearchConfigRevision`) with Draft-to-Publish isolation and `AuditLog`.
  - `/admin/website/search` & `/admin/cms` ("Search Page" tab) — Dedicated `SearchPageCmsEditor` managing the `search-page` CMS record (`SEARCH_PAGE_CONFIG` + `FAQ`).
- See [ADVANCED_SEARCH_ARCHITECTURE.md](./ADVANCED_SEARCH_ARCHITECTURE.md), [SEARCH_QUERY_PARAMETERS.md](./SEARCH_QUERY_PARAMETERS.md), and [FILTER_ADMIN_GUIDE.md](./FILTER_ADMIN_GUIDE.md).


## Prompt 07 — Property Results Experience, Cards, Favorites & Admin Moderation

- **Results Experience (`/properties`)**: Added Breadcrumbs, Grid/List View Switcher (`bhumisetu_results_view` `localStorage` preference without unnecessary refetch), numbered pagination with browser `pushState`/`popstate` history sync, Quick Specs inspection modal (deferring full detail/contact routes to Prompts 08 & 13), and CMS category/location overrides.
- **Type-Aware Property Cards & Demo Preview**: Extended `PropertySummary` & `PropertyCard` (`variant="grid" | "list"`, `Share`, `SavedProperty` heart sync) backed by `src/lib/property/card-specs.ts`, and expanded isolated `ISOLATED_SAMPLE_PROPERTY_CARDS` to 6 asset classes.
- **Favorites & Moderation**: Added `/dashboard/buyer/saved-properties` (`SavedPropertiesView`), `/admin/properties` (`AdminPropertiesConsole`), and `/admin/website/property-results` (`SearchPageCmsEditor` with category/location overrides, preview link, and revision restore).
- See [PROPERTY_RESULTS_ARCHITECTURE.md](./PROPERTY_RESULTS_ARCHITECTURE.md), [PROPERTY_CARD_CONTRACT.md](./PROPERTY_CARD_CONTRACT.md), [FAVORITES_INTEGRATION.md](./FAVORITES_INTEGRATION.md), [LISTING_ADMIN_WORKFLOW.md](./LISTING_ADMIN_WORKFLOW.md), and [DEMO_MODE_RULES.md](./DEMO_MODE_RULES.md).


## Prompt 08 — Property Detail Experience, Admin Inspector & Details CMS

- **Public Property Detail Route (`/property/[slug]`)**: Built database-backed detail rendering in `src/app/(public)/property/[slug]/page.tsx`, `src/modules/properties/detail-service.ts`, and `src/components/property/detail/*` featuring full-screen gallery & Lightbox (`PropertyMediaShowcase`), category-aware highlights, multi-unit INR & area breakdown (`sq.ft.`/`sq.yd.`/`sq.m.`), dynamic taxonomy specifications (`resolvePropertyFieldRecords`), listing-linked amenities, safe location hierarchy & WGS84 coordinates readout, sanitized advertiser sidebar with Phase 13 enquiry/site-visit readiness disclosure, Save/Share/Report actions, structured JSON-LD metadata, and deterministic Similar Properties.
- **Restricted Demo Preview Route (`/property/demo/[slug]`)**: Sample/demo property detail views across Apartment, Villa, Independent House, Commercial Office, Plot, and PG/Co-living gated by `isDemoPreviewEnabled()` with `noindex` and non-fabricated indicators.
- **Admin Inspector (`/admin/properties/[id]`) & Details CMS (`/admin/website/property-details`)**: Added tabbed moderation & permitted-metadata inspector (`admin-detail-service.ts`, `PATCH /api/admin/properties/[id]`, `AdminPropertyDetailInspector`) and CMS control over section order, visibility, headings, CTA labels, compliance text, FAQs, and SEO templates (`PROPERTY_DETAIL_CONFIG`, `PropertyDetailCmsEditor`).
- See [PROPERTY_DETAIL_ARCHITECTURE.md](./PROPERTY_DETAIL_ARCHITECTURE.md), [PROPERTY_MEDIA_CONTRACT.md](./PROPERTY_MEDIA_CONTRACT.md), [PROPERTY_DETAIL_CMS.md](./PROPERTY_DETAIL_CMS.md), [PROPERTY_PUBLIC_DATA_POLICY.md](./PROPERTY_PUBLIC_DATA_POLICY.md), and [PROPERTY_DETAIL_TESTS.md](./PROPERTY_DETAIL_TESTS.md).


## Prompt 09 — Property Posting, Persistent Media Uploads, Seller Workspaces & Moderation Workflow

- **Posting Wizard, Edit & Preview**: Added `/post-property`, `/dashboard/properties/[id]/edit`, and `/dashboard/properties/[id]/preview` driven by `PropertyPostingWizard` (`src/components/posting/`), dynamic taxonomy field schemas (`GET /api/taxonomy/fields`), cascading India geography (`GET /api/locations/localities`), INR formatting, real multipart uploads (`POST /api/media/upload`), and core-to-taxonomy attribute hydration (`src/modules/properties/posting-service.ts`).
- **Role-Specific Seller Inventory**: Added `/dashboard/owner/properties`, `/dashboard/broker/properties`, and `/dashboard/builder/properties` powered by `SellerPropertiesManager` with live status filters, moderation feedback banners, pause/resume/sold/rented lifecycle actions, and navigation updates across `ResponsiveNavigation` and `DashboardLayout`.
- **Media Storage & Moderation**: Added `src/lib/property/media-storage.ts` supporting signed Cloudinary REST uploads (when configured), fail-closed production guards (`503 STORAGE_UNAVAILABLE`), and `LOCAL_DEV` disk persistence (`storage/property-media/` + `/api/media/file/[assetId]`) with magic-byte verification and SVG blocking; added `/admin/properties/pending`, `/admin/properties/settings`, per-media Approve/Reject controls in `AdminPropertyDetailInspector`, and `/admin/website/post-property` (`PostPropertyCmsEditor` + `"Post Property"` CMS Studio tab).
- See [PROPERTY_POSTING_ARCHITECTURE.md](./PROPERTY_POSTING_ARCHITECTURE.md), [PROPERTY_LIFECYCLE.md](./PROPERTY_LIFECYCLE.md), [PROPERTY_MODERATION_WORKFLOW.md](./PROPERTY_MODERATION_WORKFLOW.md), [PROPERTY_MEDIA_UPLOADS.md](./PROPERTY_MEDIA_UPLOADS.md), [PROPERTY_INVENTORY_INTEGRATION.md](./PROPERTY_INVENTORY_INTEGRATION.md), and [PROPERTY_POSTING_TESTS.md](./PROPERTY_POSTING_TESTS.md).


## Prompt 12 — Broker & Multi-Agent Real Estate Agency Management

- **Dual Brokerage Operations (`src/modules/agency/service.ts`, `src/modules/broker/service.ts`, `src/modules/broker/admin-service.ts`)**: Unified broker portal supporting Independent Brokers (`mode: "INDEPENDENT"`) and Multi-Agent Real Estate Agencies (`mode: "AGENCY"`) backed strictly by canonical `Organization` (`BROKER_AGENCY`), `OrganizationMembership`, `OrganizationInvitation`, `PropertyAssignment`, and `EnquiryAssignment`.
- **Broker Workspace (`/dashboard/broker/*`) & Opt-In Storefronts (`/broker/[publicIdentifier]`, `/agency/[slug]`)**: Role-adaptive navigation across agency setup, team invitations (single-use expiring HMAC-SHA-256 links), property assignment board, cockpit, scope-filtered inventory, CRM lead pipeline, brokerage analytics with agent attribution, compliance profile, notifications, and settings.
- **Posting Integration (`/post-property`, `/admin/users/brokers`, `/admin/agencies`, `/admin/website/broker-dashboard`)**: Agency-context selector and manager optional `assignedToUserId` on listing creation, Super Admin broker directory and agency moderation/suspension controls, agency operational settings in `/admin/properties/settings`, and CMS management via `BROKER_DASHBOARD_CONFIG`.
- See [BROKER_DASHBOARD_ARCHITECTURE.md](./BROKER_DASHBOARD_ARCHITECTURE.md), [AGENCY_MANAGEMENT.md](./AGENCY_MANAGEMENT.md), [AGENCY_PERMISSION_MATRIX.md](./AGENCY_PERMISSION_MATRIX.md), [AGENCY_INVITATION_FLOW.md](./AGENCY_INVITATION_FLOW.md), [PROPERTY_ASSIGNMENT_WORKFLOW.md](./PROPERTY_ASSIGNMENT_WORKFLOW.md), [BROKER_ANALYTICS.md](./BROKER_ANALYTICS.md), [BROKER_CRM_INTEGRATION.md](./BROKER_CRM_INTEGRATION.md), [BROKER_DASHBOARD_CMS.md](./BROKER_DASHBOARD_CMS.md), and [BROKER_SECURITY_TESTS.md](./BROKER_SECURITY_TESTS.md).


## Prompt 13 — Real Estate Enquiry, Lead Management & CRM System

- **Canonical Enquiry Intake & Contact Reveal (`src/modules/crm/enquiry-service.ts`)**: Public Contact Advertiser, Request Callback, Request Site Visit, and consent-gated Authorized Phone Desk Reveal (`Property.contactPreference`), enforcing guest/IP rate limits, client `idempotencyKey` replay protection, time-windowed `dedupeFingerprint` suppression (`409`), demo/draft/suspended listing blocks, and self-enquiry prevention.
- **Lead Lifecycle, Agency CRM & Site Visits (`src/modules/crm/lead-crm-service.ts`)**: 1:1 `Lead` linked to `Enquiry` with optimistic concurrency (`version`), strict state transition table (`ALLOWED_LEAD_STATUS_TRANSITIONS`), mandatory close reasons, priority ranking, qualification profile, agency member assignment, internal private notes (hidden from buyers/owners), UTC/IST follow-up scheduling (`LeadFollowUp`), explicit Site Visit confirmation/rescheduling/completion (`SiteVisit`), and Broker CRM Funnel Analytics (`/dashboard/broker/analytics`).
- **Notifications, WhatsApp & Outbox (`src/modules/crm/notifications-outbox.ts`, `src/modules/crm/whatsapp.ts`)**: In-app `Notification`, durable idempotent `NotificationOutboxEvent`, Resend email delivery (`deliverCrmNotificationEmail`), Meta WhatsApp Cloud API adapter (`NOT_CONFIGURED` honest status when keys absent + HMAC-SHA256 webhook verification at `/api/webhooks/whatsapp`), and atomic `dispatchDueFollowUpReminders()` cron job (`/api/crm/jobs/reminders`).
- **Portals, Super Admin CRM & CMS**: Buyer Enquiry Tracking (`/dashboard/buyer/enquiries`), Enhanced Owner Enquiry Inbox (`/dashboard/owner/enquiries`), Broker CRM Table & Kanban Pipeline (`/dashboard/broker/leads`, `/dashboard/broker/leads/[id]`), Super Admin CRM Oversight (`/admin/enquiries`, `/admin/leads`, `/admin/site-visits`, `/admin/crm/settings`), and `CONTACT_ADVERTISER_CONFIG` + `CRM_PORTALS_CONFIG` CMS editors (`/admin/website/{contact-advertiser,enquiries,site-visits,lead-dashboard}` + `"CRM & Enquiries"` CMS Studio tab).
- See [ENQUIRY_ARCHITECTURE.md](./ENQUIRY_ARCHITECTURE.md), [LEAD_CRM_ARCHITECTURE.md](./LEAD_CRM_ARCHITECTURE.md), [LEAD_STATUS_WORKFLOW.md](./LEAD_STATUS_WORKFLOW.md), [LEAD_ASSIGNMENT_PERMISSIONS.md](./LEAD_ASSIGNMENT_PERMISSIONS.md), [SITE_VISIT_WORKFLOW.md](./SITE_VISIT_WORKFLOW.md), [FOLLOW_UP_SYSTEM.md](./FOLLOW_UP_SYSTEM.md), [CRM_NOTIFICATIONS.md](./CRM_NOTIFICATIONS.md), [WHATSAPP_INTEGRATION.md](./WHATSAPP_INTEGRATION.md), [CRM_CMS_CONTRACT.md](./CRM_CMS_CONTRACT.md), and [CRM_SECURITY_TESTS.md](./CRM_SECURITY_TESTS.md).


## Prompt 16 — Centralized Media Management System, Cloudinary Integration & Global Media Picker

- **Unified Media Service & Provider Architecture (`src/modules/media/`)**: Pluggable `CloudinaryMediaProvider` (`CLOUDINARY`), `LocalDevMediaProvider` (`LOCAL_DEV`), and `SYSTEM_STATIC` catalog backed by PostgreSQL `CmsAsset`, `MediaFolder`, `MediaTag`, `MediaAssetTag`, `MediaReference`, `BrandingConfiguration`, and `MediaPlatformSettings`.
- **Admin Studios (`/admin/media`, `/admin/website/branding`, `/admin/settings/media`)**: Centralized Media Library with grid/list views, folder hierarchy, multi-file XHR upload progress (`maxConcurrentUploads = 3`), non-destructive image presentation controls (aspect ratio, focal point X/Y, rotation), Website Branding Studio with draft/publish versioning, and Media Operational Settings with dry-run orphan reconciliation.
- **Global CMS Media Picker (`src/components/media/global-media-picker.tsx`)**: Integrated across CMS Studio (`/admin/cms`), Dynamic Page Builder (`/admin/website/pages`), Editorial Blog/Guide Studio (`/admin/content/blog`), Branding Studio (`/admin/website/branding`), and Property Media Uploader (`/post-property`).
- **Private Media Isolation**: Verification documents (`PRIVATE_VERIFICATION_DOC`) are stored outside public roots (`storage/private-media/` or Cloudinary `authenticated`) and served exclusively via 5-minute HMAC-SHA256 signed URLs (`/api/media/private/[assetId]?token=...`) with `Cache-Control: private, no-store`.
- See [MEDIA_ARCHITECTURE.md](./MEDIA_ARCHITECTURE.md), [CLOUDINARY_SETUP.md](./CLOUDINARY_SETUP.md), [MEDIA_UPLOAD_WORKFLOW.md](./MEDIA_UPLOAD_WORKFLOW.md), [MEDIA_PERMISSION_MATRIX.md](./MEDIA_PERMISSION_MATRIX.md), [IMAGE_OPTIMIZATION.md](./IMAGE_OPTIMIZATION.md), [MEDIA_REFERENCE_TRACKING.md](./MEDIA_REFERENCE_TRACKING.md), [MEDIA_CLEANUP_POLICY.md](./MEDIA_CLEANUP_POLICY.md), [PRIVATE_MEDIA_SECURITY.md](./PRIVATE_MEDIA_SECURITY.md), [GLOBAL_MEDIA_PICKER.md](./GLOBAL_MEDIA_PICKER.md), [DEMO_MEDIA_MANIFEST.md](./DEMO_MEDIA_MANIFEST.md), [MEDIA_PERFORMANCE_REPORT.md](./MEDIA_PERFORMANCE_REPORT.md), and [MEDIA_TEST_RESULTS.md](./MEDIA_TEST_RESULTS.md).


## Prompt 17 — Centralized Notification & Communication Engine

- **Unified Event-Driven Architecture (`src/modules/notifications/`)**: Connects property moderation, enquiries, CRM lead assignments, agency invitations/roles, site visits, follow-ups, saved searches, support tickets, and account security via `dispatchNotificationEvent`, `NOTIFICATION_EVENT_REGISTRY`, `DEFAULT_NOTIFICATION_TEMPLATES` (20+ templates), and `NotificationOutboxEvent`.
- **Global Notification Bell, Center & Preferences (`/dashboard/notifications`, `/dashboard/settings/notifications`)**: Visibility-aware controlled polling bell (`GlobalNotificationBell`), full Notification Center (`NotificationCenterWorkspace`), and 8-category × 4-channel user preferences (`NotificationPreferencesConsole`) with mandatory account security lock, digest frequency, quiet hours, and separate marketing consent.
- **Durable Outbox Worker & Scheduled Reminders (`src/modules/crm/notifications-outbox.ts`, `src/modules/notifications/scheduler.ts`)**: PostgreSQL transactional outbox with worker lease recovery, exponential backoff with jitter, pre-dispatch preference & demo contact checks (`SIMULATED`), site visit `24h` & `day-of` reminders (`scheduleSiteVisitReminders`), automatic obsolete reminder cancellation (`cancelObsoleteScheduledReminders`), and deduplicated saved-search alerts (`SavedSearchAlertMatch`).
- **Super Admin Notification Hub & CMS (`/admin/notifications/*`, `/admin/settings/notifications`, `/admin/website/notifications`)**: Overview metrics, provider health, template studio with revision history & authorized test send, privacy-masked delivery logs, outbox/reminder queue controls, provider settings, and `NOTIFICATIONS_CONFIG` CMS editor.
- See [NOTIFICATION_ARCHITECTURE.md](./NOTIFICATION_ARCHITECTURE.md), [NOTIFICATION_EVENT_REGISTRY.md](./NOTIFICATION_EVENT_REGISTRY.md), [EMAIL_PROVIDER_SETUP.md](./EMAIL_PROVIDER_SETUP.md), [NOTIFICATION_TEMPLATE_GUIDE.md](./NOTIFICATION_TEMPLATE_GUIDE.md), [BACKGROUND_WORKER_SETUP.md](./BACKGROUND_WORKER_SETUP.md), [REMINDER_SCHEDULING.md](./REMINDER_SCHEDULING.md), [NOTIFICATION_PREFERENCES.md](./NOTIFICATION_PREFERENCES.md), [NOTIFICATION_SECURITY.md](./NOTIFICATION_SECURITY.md), [DELIVERY_TRACKING.md](./DELIVERY_TRACKING.md), [NOTIFICATION_TEST_RESULTS.md](./NOTIFICATION_TEST_RESULTS.md), and [NOTIFICATION_PERFORMANCE_REPORT.md](./NOTIFICATION_PERFORMANCE_REPORT.md).


---

## Prompt 18: Technical SEO, Performance, Caching & Observability Architecture
- **Public Caching Layer (`src/lib/cache/public-cache.ts`)**: `unstable_cache` + `React.cache` wrapper with explicit tag invalidation (`PUBLIC_CACHE_TAGS`) and strict `no-store, private` isolation for authenticated routes.
- **Technical SEO Engine (`src/modules/seo/service.ts` & `src/modules/seo/structured-data.ts`)**: Dynamic metadata templates, faceted search canonical normalization, environment-aware `sitemap.xml` & `robots.txt`, and validated JSON-LD structured data.
- **System Observability (`src/modules/monitoring/service.ts` & `src/components/monitoring/web-vitals-reporter.tsx`)**: Passive browser Core Web Vitals collection, server/DB latency percentiles, and `/admin/system/performance` diagnostics.
