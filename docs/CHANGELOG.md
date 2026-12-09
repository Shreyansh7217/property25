# Changelog

All notable work completed across the 64-prompt master plan is documented in this file.

## [0.2.0] — Phase 01: Premium Homepage & Property Discovery (Prompt 02/64)

### Added & Improved
- **Global Navigation & City Selector (`src/components/navigation/responsive-navigation.tsx`, `src/components/layout/site-header.tsx`)**:
  - Added sticky scroll elevation transition (`window.scrollY > 8`).
  - Added global `CitySelector` on the left alongside the brand wordmark and inside the mobile `Sheet` drawer.
  - Updated center navigation to 7 real routes: `Buy`, `Rent`, `New Projects`, `Commercial`, `PG / Co-living`, `Plots / Land`, and `Property Services` with active route/intent highlighting.
- **6-Tab Contextual Search & Location Autocomplete (`src/components/search/hero-search.tsx`, `src/components/search/location-autocomplete.tsx`)**:
  - Expanded search tabs to `Buy`, `Rent`, `New Projects`, `Commercial`, `PG / Co-living`, and `Plots / Land`.
  - Implemented contextual controls per category (hiding BHK controls on `Plots / Land`, `Commercial`, and `PG / Co-living`, and adding PG sharing preference controls).
  - Created reusable `LocationAutocomplete` supporting keyboard navigation (`ArrowDown`, `ArrowUp`, `Enter`, `Escape`), clear selection, selected city badge, empty-result state, and `/api/locations/suggest` integration.
  - Implemented `buildSearchQueryString()` and `parseSearchUrlParams()` for validated URL search submission to `/search`.
  - Added minimum and maximum budget controls and arrow-key/Home/End navigation for the search tabs.
  - Connected the global city selector to the homepage search defaults and kept the selected city in category searches.
- **12 Ordered Homepage Discovery Sections (`src/app/(public)/page.tsx`, `src/components/property/discovery-sections.tsx`, `src/components/property/seller-cta.tsx`)**:
  - Implemented all 12 sections in sequence: Hero & Search, Explore By Property Category (8 categories), Featured Properties, Find Your Ideal Property (6 filter shortcuts), Newly Listed Properties, New Residential Projects (`ProjectCard`), Explore Popular Locations, Why Choose Our Platform, Property Services, Guides and Insights, Post Your Property CTA (`SellerCTA`), and 5-column Footer (`Explore`, `Company`, `Services`, `Help`, `Legal`).
- **Category-Aware PropertyCard (`src/components/property/property-card.tsx`, `src/components/property/property-specifications.tsx`)**:
  - Added category-specific attribute rendering (Residential BHK/Area/Furnishing vs. Commercial Type/Area vs. Plot Area/Facing vs. PG).
  - Added an accessible save control only when a persistence handler is supplied, image loading/failure placeholders, and strict `isFeatured === true` badge enforcement.
- **Server-Side Search Results Foundation (`src/app/(public)/search/page.tsx`)**:
  - Built `/search` route handling `buy`, `rent`, `projects`, `commercial`, `pg`, and `plots` intents with real PostgreSQL counts, applied filter chips, sorting (`RELEVANCE`, `NEWEST`, `PRICE_ASC`, `PRICE_DESC`), pagination, validation notices, and distinct empty/error states.
- **Public Data & Schema Guardrails**:
  - Public property projections exclude individual seller names and identifiers, return image media only, and require active owners plus verified organizations where applicable.
  - Public project queries require active/upcoming status and a verified builder organization; project searches now honor city, project/builder text, type, BHK, price, possession, sort, and page filters.
  - Added the `FARMHOUSE` property type and an additive migration (`prisma/migrations/20261109000000_add_farmhouse_property_type`). The migration has not been applied to a database.
- **Original Hero Media**:
  - Added `public/images/marketplace-hero.jpg`, an original generated architectural image used only as decorative homepage imagery, not as a property listing.

## [0.1.0] — Phase 01: Foundation, Architecture & Design System (Prompt 01/64)

### Added
- **Project Initialization**: Next.js 15.5.29 (App Router), React 19, TypeScript 5 (`strict: true`), Tailwind CSS, ESLint, and Vitest test runner.
- **Database Architecture (`prisma/schema.prisma`)**:
  - Defined 18 core models (`User`, `Organization`, `OrganizationMembership`, `Location`, `Project`, `Tower`, `Unit`, `Property`, `PropertyMedia`, `PropertyAmenity`, `Enquiry`, `SiteVisit`, `SavedProperty`, `SavedSearch`, `Subscription`, `Payment`, `Notification`, `AuditLog`).
  - Generated initial SQL migration (`prisma/migrations/20261108000000_init_foundation/migration.sql`).
  - Created guarded development taxonomy seed script (`prisma/seed.ts`).
- **Security & RBAC Foundation (`src/lib/auth/`)**:
  - Implemented 11-role platform permission matrix (`GUEST` through `SUPER_ADMIN`) and 5-role organization membership matrix.
  - Added server-side authorization guards (`assertRole`, `assertPermission`, `AuthorizationError`).
- **Design System (`src/components/ui/` & `src/components/`)**:
  - Built 21 reusable UI primitives and 12 marketplace-specific components (`PropertyCard`, `PropertyImageGallery`, `PriceDisplay`, `LocationDisplay`, `PropertySpecifications`, `PropertyStatusBadge`, `SearchInput`, `BudgetSelector`, `PropertyTypeSelector`, `FilterSection`, `ResponsiveNavigation`, `SectionHeading`).
- **Public Homepage (`src/app/(public)/page.tsx`)**:
  - Implemented sticky header with mobile drawer, compact discovery hero (`"Find a place worth calling yours."`), interactive search bar (Buy, Rent, Commercial, PG, Plots), 5 server-side Prisma-backed discovery sections with honest empty states, Trust & Services section, and 5-column footer.
- **API Route Handlers**:
  - `/api/health`: Real PostgreSQL connectivity probe (`SELECT 1`) and environment validation report.
  - `/api/properties/search`: Zod-validated server-side property search endpoint.
- **Verification & Documentation**:
  - Added automated test suites in `tests/` (`homepage.test.tsx`, `navigation.test.tsx`, `rbac.test.ts`, `validations.test.ts`).
  - Created `README.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/DESIGN_SYSTEM.md`, `docs/ROADMAP.md`, `docs/DECISIONS.md`, and `docs/CHANGELOG.md`.

# Unreleased — CMS Foundation

- Added an additive PostgreSQL CMS schema for pages, sections, revisions, published snapshots, navigation, settings, and media asset records.
- Added protected admin APIs and consoles for CMS editing, publication, revision restore, and audit review.
- Connected public homepage copy, generic content pages, global SEO, navigation, footer, and sitemap to published CMS snapshots.
- Added strict schemas, optimistic concurrency, transaction-scoped revision/audit writes, and CMS security tests.
- Left upload disabled until a real Cloudinary/S3 adapter and admin authentication are available.
- Added the development-only idempotent CMS seed and CMS/migration/API/security documentation.

## Unreleased — Multi-role Authentication (Prompt 03)

- Added secure registration, email verification, login/logout, recovery, account profile/preferences, password/email updates, role selection, and session review/revocation.
- Added role-specific dashboards and broker/builder business review workflows with server-side permissions and audit records.
- Added admin account search, status controls, guarded role management, last-superadmin protection, and a controlled interactive bootstrap command.
- Added additive auth migration/backfills, no-index account CMS copy, Resend adapter, opt-in local mail capture, and auth/security/onboarding documentation.
- Phone OTP and property publishing remain unavailable until their providers/modules exist; database-backed end-to-end work is pending a reachable PostgreSQL service.


## [Prompt 13] - 2026-11-16

### Added
- Additive Prisma migration `20261117000000_add_crm_leads_visits_followups_outbox_cms` extending `EnquiryStatus`, `SiteVisitStatus`, `CmsSectionType` (`CONTACT_ADVERTISER_CONFIG`, `CRM_PORTALS_CONFIG`), `Enquiry`, and `SiteVisit`, and creating `Lead`, `LeadActivity`, `LeadNote`, `LeadFollowUp`, `ContactConsentRecord`, `ContactRevealLog`, `NotificationOutboxEvent`, and `CrmPlatformSettings`.
- Public Contact Advertiser drawer (`PropertyContactModal`) supporting Enquiry, Callback, Site Visit (`Asia/Kolkata` windows), explicit consent/WhatsApp opt-in capture, rate limits, `idempotencyKey` replay, duplicate cooldown suppression, demo/draft blocking, and `Property.contactPreference`-gated Phone Desk Reveal.
- Buyer Enquiry & Site Visit Tracker (`/dashboard/buyer/enquiries`), simplified Owner Enquiry Inbox (`/dashboard/owner/enquiries`), Full Broker Agency CRM Pipeline with Table + Kanban views and Follow-Ups Queue (`/dashboard/broker/leads`, `/dashboard/broker/leads/[id]`), and Broker CRM Funnel Analytics (`/dashboard/broker/analytics`).
- Durable outbox notification processor (`EMAIL` via Resend/dev-capture, Meta WhatsApp Cloud API adapter with honest `NOT_CONFIGURED` fallback & fail-closed HMAC webhook `/api/webhooks/whatsapp`), idempotent reminder dispatch (`/api/crm/jobs/reminders`), Super Admin CRM consoles (`/admin/enquiries`, `/admin/leads`, `/admin/site-visits`, `/admin/crm/settings`), and CMS editors (`/admin/website/{contact-advertiser,enquiries,site-visits,lead-dashboard}` + `"CRM & Enquiries"` CMS Studio tab).
- Added `tests/crm-enquiry.test.ts`, `tests/crm-ui.test.tsx`, Real PostgreSQL E2E verification, and Prompt 13 docs (`docs/{ENQUIRY_*,LEAD_*,SITE_VISIT_*,FOLLOW_UP_*,CRM_*,WHATSAPP_*}.md`).

## [Prompt 12] - 2026-11-16

### Added
- Additive Prisma migration `20261116235000_add_broker_agency_management` extending `BrokerProfile`, `Organization`, `PropertyPostingSettings`, `Enquiry`, `CmsSectionType` (`BROKER_DASHBOARD_CONFIG`), and creating `OrganizationInvitation`, `PropertyAssignment`, `EnquiryAssignment`, and `OrganizationInvitationDeliveryStatus`.
- Dual-mode Real Estate Broker & Multi-Agent Agency Dashboard (`/dashboard/broker`, `/properties`, `/properties/[id]`, `/properties/[id]/analytics`, `/agency`, `/agency/team`, `/agency/invitations`, `/agency/assignments`, `/leads`, `/analytics`, `/notifications`, `/profile`, `/settings`) plus opt-in storefronts (`/broker/[publicIdentifier]`, `/agency/[slug]`).
- Expiring single-use HMAC-SHA-256 agency invitations, property/lead assignments without altering `Property.ownerId`, cascade assignment deactivation on member revocation, cross-agency IDOR isolation, agency-scoped posting controls in `/post-property`, Admin Brokers (`/admin/users/brokers`), Admin Agencies (`/admin/agencies`, `/admin/agencies/[id]`), Broker Dashboard CMS (`/admin/website/broker-dashboard`), and agency operational settings (`/admin/properties/settings`).
- Test coverage (`tests/broker-agency.test.ts`, `tests/broker-agency-ui.test.tsx`), real PostgreSQL E2E verification, and `docs/{BROKER_*,AGENCY_*,PROPERTY_ASSIGNMENT_WORKFLOW}.md`.

## [Prompt 11] - 2026-11-16

### Added
- Additive Prisma migration `20261116230000_add_owner_dashboard_analytics_revisions` extending `OwnerProfile`, `Property`, `PropertyPostingSettings`, `CmsSectionType`, and adding `PropertyAnalyticsDaily` and `PropertyViewDeduplication`.
- Tailored Owner & Landlord Dashboard (`/dashboard/owner`, `/dashboard/owner/properties/[id]`, `/analytics`, `/enquiries`, `/notifications`, `/profile`, `/settings`) plus opt-in public owner page (`/owner/[publicIdentifier]`).
- Privacy-safe public view tracking & deduplication, active-listing pending revision moderation workflow, real `Notification` triggers, Admin Owners Directory (`/admin/users/owners`), and Owner Dashboard CMS (`/admin/website/owner-dashboard`).
- Test coverage (`tests/owner-dashboard.test.ts`, `tests/owner-dashboard-ui.test.tsx`) and `docs/OWNER_DASHBOARD_*.md`.

---

## [Prompt 05] - 2026-11-16

### Added
- Prisma migration `20261116000000_add_taxonomy_fields_locations` adding 17 relational models, 6 enums, 3 `CmsSectionType` showcase variants, and additive `Property`/`Location` FKs.
- Declarative `field-engine.ts` conditional evaluator, dependency cycle check, and `validateDynamicFieldValues`.
- Taxonomy & location services (`src/modules/taxonomy/service.ts`, `src/modules/locations/service.ts`), public APIs (`/api/taxonomy/*`, `/api/locations/*`), and CSRF/RBAC/audited admin APIs (`/api/admin/taxonomy/*`, `/api/admin/locations/*`).
- Public `/properties` discovery explorer, upgraded `LocationAutocomplete` with alias hints and local recents, homepage CMS showcase sections (`ExploreByCategorySection`, `PopularLocalitiesSection`), and admin consoles (`/admin/properties/categories`, `/admin/properties/field-configurations`, `/admin/locations`, `/admin/cms`).
- Documentation: `PROPERTY_TAXONOMY.md`, `DYNAMIC_PROPERTY_FIELDS.md`, `LOCATION_HIERARCHY.md`, `SEARCH_FILTER_CONTRACT.md`, plus updates across existing architecture/schema/API/CMS/design/RBAC/audit docs.
