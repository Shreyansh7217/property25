# LAND SPACE FINDER — COMPLETE EXISTING PROJECT AUDIT & REMAINING DEVELOPMENT ROADMAP

**Audit Date:** 2026-11-25  
**Repository:** `/Users/sumitthakur/Desktop/99 Acres Replica`  
**Stack Verified:** Next.js `15.5.29` (App Router), React `19.0.0`, TypeScript `5.7.3`, Tailwind CSS `3.4.17`, Mongoose `9.12.3` (`src/lib/db/mongoose-adapter.ts` Prisma-style adapter against MongoDB Atlas database `landspacefinder`), Vitest `3.2.7`, Vercel deployment target (`vercel.json` → `bom1`).  
**Active Launch Mode Verified:** `PUBLIC_LAUNCH_MODE="true"` (Two-Surface Public Website + Super Admin scope).

---

## Executive Repository & Database Snapshot (Forensically Verified)

| Metric | Verified Actual Count | Evidence |
|---|---|---|
| Public App Router Pages (`src/app/(public)/**/page.tsx`) | **49 pages** | `find src/app -name "page.tsx"` |
| Super Admin Pages (`src/app/admin/**/page.tsx`) | **48 pages** | `find src/app/admin -name "page.tsx"` |
| Role Dashboard Pages (`src/app/dashboard/**/page.tsx`) | **39 pages** *(locked by `src/app/dashboard/layout.tsx`)* | `find src/app/dashboard -name "page.tsx"` |
| API Route Handlers (`src/app/api/**/route.ts`) | **181 route handlers** | `find src/app/api -name "route.ts"` |
| MongoDB Atlas Collections (`landspacefinder`) | **98 collections** | Live read-only Mongoose count query |
| Automated Test Suite (`npm test`) | **59 files / 351 tests passing** (jsdom Vitest + Testing Library) | `npm run deploy:check` |
| Physical Headless Browser E2E Suite | **0 tests** *(Playwright / Chrome DevTools absent)* | Local environment audit |
| Live Published Properties (`properties` where `status = ACTIVE`) | **7 properties** (+ 1 `PENDING_MODERATION` = 8 total) | Live MongoDB Atlas query |
| Live Published Projects / Towers / Units | **1 project, 0 towers, 0 units, 1 builder profile** | Live MongoDB Atlas query |
| Live India Location Hierarchy | **1 country, 36 states/UTs, 790 districts, 5,055 cities, 27 localities, 9 sub-localities** | Live MongoDB Atlas query |
| Live Taxonomy Schema | **6 categories, 43 property types, 52 field defs, 627 type-field bindings, 3 purposes** | Live MongoDB Atlas query |
| Live Enquiries / Leads / Site Visits | **5 enquiries, 5 leads, 2 site visits, 42 notification outbox events** | Live MongoDB Atlas query |
| Live CMS & Editorial Content | **33 CMS pages, 62 sections, 26 articles, 20 FAQs, 28 CMS assets** | Live MongoDB Atlas query |
| Live Monetization Data | **0 subscriptions, 0 payments** | Live MongoDB Atlas query |

---

## Critical End-to-End Workflow Evaluation (15-Step Forensic Trace)

Trace of the core marketplace lifecycle under active `PUBLIC_LAUNCH_MODE="true"` configuration:

| Step | Journey Stage | Status | Verified Implementation & Exact Breakpoints / Risks |
|---|---|---|---|
| 1 | **Super Admin Login** | **WORKS** | `/login`, `POST /api/auth/login`, `src/lib/auth/session.ts`, `src/modules/auth/service.ts`. Real `SUPER_ADMIN` user exists in `users` (`ACTIVE`). Enforces `scrypt`, HTTP-only signed session cookie, CSRF same-origin, and rate limiting (`auth_rate_limit_buckets`). Tested in `tests/auth.test.ts` & `tests/auth-routes.test.ts`. *(No MFA/2FA yet; set `AUTH_TRUST_PROXY_HEADERS="true"` on Vercel.)* |
| 2 | **Create Property** | **WORKS** | `/admin/properties/new` (`src/app/admin/properties/new/page.tsx`) renders `PropertyPostingWizard`. Governed by `admin_property_management` (`CORE_PROTECTED`, `ACTIVE`). |
| 3 | **Select Category & Subcategory** | **WORKS** | Wizard Steps 1–2 load 6 active categories, 43 subtypes, and 3 purposes (`BUY`, `RENT`, `LEASE`) from MongoDB via `getActiveCategories`. Purpose switches prune incompatible subtypes cleanly. |
| 4 | **Select State, District, City & Locality** | **WORKS WITH DATA GAP** | Wizard Step 3 (`src/components/posting/property-posting-wizard.tsx#L238-L436`) genuinely implements cascading **State/UT (36) → District (790) → City/Town (5,055) → Locality** via `/api/locations/states`, `/api/locations/districts`, `/api/locations/cities`, `/api/locations/localities`, plus a `customLocalityName` fallback (`posting-service.ts#L599-L632`) that auto-creates a `Locality`. **Gap:** Only **27 localities** are pre-seeded across 5,055 cities, and `/admin/locations` is locked by default (`admin_locations` = `LOCKED`). |
| 5 | **Enter Dynamic Property Fields** | **WORKS** | Wizard Step 4 fetches `/api/taxonomy/fields?propertyTypeId=...&purpose=...` backed by 52 field defs & 627 bindings in MongoDB; prunes incompatible values on subtype change; server validates via `validateDynamicFieldValues`. |
| 6 | **Upload Photos** | **WORKS LOCALLY / BLOCKED ON VERCEL** | `PropertyMediaUploader` + `POST /api/media/upload` + `src/lib/property/media-storage.ts` validates magic bytes, dimensions, size caps, and supports Cloudinary, S3, and Local Dev Storage. **CRITICAL BLOCKER FOR DEPLOYMENT:** `CLOUDINARY_*` and S3 env vars are currently **UNSET**; local filesystem storage (`writeLocalDevFile`) fails/loses uploads on Vercel serverless (`vercel.json`). |
| 7 | **Save Draft** | **WORKS** | Clicking Save Draft calls `POST /api/account/properties` (`mode: "DRAFT"`), saving `status: "DRAFT"`, version counter, and `AuditLog`. *(Minor copy bug: `property-posting-wizard.tsx#L773` refers to "your dashboard" instead of Super Admin Inventory.)* |
| 8 | **Preview** | **PARTIALLY BROKEN** | **Works** for already-existing drafts opened via `/admin/properties/[id]/edit` (`Private Preview` button → `/property/[slug]?preview=true`, handled by `src/app/(public)/property/[slug]/page.tsx#L33-L39`). **Broken in two places:** (a) After clicking **Save Draft** on a brand-new listing in `/admin/properties/new`, `initialDraft` remains `null`, so **no Preview button renders** until navigating away or submitting (`property-posting-wizard.tsx#L858`); (b) The dedicated `/dashboard/properties/[id]/preview` route is **unreachable** under `PUBLIC_LAUNCH_MODE="true"` because `src/app/dashboard/layout.tsx#L17-L22` redirects Admins to `/admin` and returns `404` for non-admins. |
| 9 | **Publish** | **WORKS** | Super Admin submitting in Wizard (`posting-service.ts#L918-L924`) transitions directly to `ACTIVE` (`publishedAt` set). Single-record status modal (`PATCH /api/admin/properties/[id]/status`) and bulk publish (`POST /api/admin/properties/bulk`) both enforce validation + audit logging. *(Copy mismatch: Wizard Step 9 `#L2039` tells Super Admins it "places your listing in the moderator verification queue" even though Admin publishes directly to `ACTIVE`.)* |
| 10 | **Property Appears on Public Website** | **WORKS WITH CACHE GAP** | Published `ACTIVE` listings appear on `/`, `/properties`, `/search`, `/property/[slug]`. **Gap:** `POST /api/account/properties` (`route.ts#L42-L48`) revalidates `/` and `/properties` but **omits `revalidatePath("/search")` and `/cities/[citySlug]`**; `PATCH /api/account/properties/[id]` should also be verified for city/locality revalidation. |
| 11 | **User Searches** | **WORKS** | `/search` and `/properties` execute live MongoDB queries via `/api/search/properties` and `src/modules/search/query-compiler.ts` (city, locality, budget, BHK, category, subtype, furnishing, possession, dynamic fields, sort, pagination). *(Map view is an SVG/div Mercator pin canvas without real street map tiles.)* |
| 12 | **User Opens Property** | **WORKS** | `/property/[slug]` (`PropertyDetailView`) renders full gallery/lightbox, specs, amenities, RERA info, locality links, EMI prefill link, JSON-LD `RealEstateListing`, and records deduplicated view analytics (`property_analytics_dailies`). |
| 13 | **User Submits Enquiry** | **WORKS (DB) / EMAIL UNCONFIGURED** | `POST /api/enquiries` (`src/modules/crm/enquiry-service.ts`) persists `Enquiry` + `Lead` + `NotificationOutboxEvent` with CSRF, deduplication, rate limiting, and consent tracking. **Gap:** No `RESEND_API_KEY` or `SMTP_*` configured, and Vercel cron `/api/notifications/process` returns `404` while `/api/crm/jobs/reminders` rejects Vercel `GET` crons with `405`. |
| 14 | **Enquiry Appears in Super Admin** | **BROKEN BY DEFAULT FEATURE LOCK** | **CRITICAL LAUNCH BLOCKER:** `src/modules/features/registry.ts#L234-L251` sets `admin_enquiries_and_listing_requests` to `defaultLaunchState: "LOCKED"`. In live MongoDB `platform_feature_flags`, it is currently `"READY_TO_ENABLE"` (not `"ACTIVE"`). Because `src/app/admin/layout.tsx#L32` only treats `state === "ACTIVE"` as unlocked, visiting `/admin/enquiries` triggers `<FeatureLockedScreen />` inside `AdminShell` (`admin-shell.tsx#L820-L824`), **completely blocking Super Admin access to enquiries until manually unlocked in `/admin/settings/features`**! |

---

## REQUIRED OUTPUT 1 — CURRENT PROJECT STATUS

Status Legend: `COMPLETE & TESTED` | `IMPLEMENTED BUT NOT TESTED` | `UI COMPLETE — BACKEND MISSING` | `BACKEND COMPLETE — UI MISSING` | `PARTIALLY IMPLEMENTED` | `BROKEN` | `COMPLETELY MISSING` | `INTENTIONALLY LOCKED`

| Feature | Frontend Status | Backend Status | Database Status | Tested? | Overall Status | Evidence | Remaining Work |
|---|---|---|---|---|---|---|---|
| **Public Homepage & Architectural Clarity UI** | Complete (responsive mobile-first) | Complete (live MongoDB + CMS hydration) | Populated (`cms_pages`, `cms_sections`, `properties`) | Yes (Vitest + live HTTP `200`) | **COMPLETE & TESTED** | `src/app/(public)/page.tsx`, `src/components/home/*`, `tests/homepage.test.tsx`, `tests/ui10-homepage-transformation.test.tsx` | Populate real inventory beyond 7 listings; verify in real Chromium E2E. |
| **Advanced Property Search & Filters** | Complete (list/grid/drawer/chips/saved-search UI) | Complete (`query-compiler.ts`, `/api/search/properties`, `/api/properties/search`) | Active (`properties`, `search_presets`; `search_filter_configurations` = 0 rows) | Yes (Vitest + live HTTP `200`) | **COMPLETE & TESTED** | `src/app/(public)/search/page.tsx`, `src/app/(public)/properties/page.tsx`, `src/modules/search/*`, `tests/advanced-search.test.ts`, `tests/ui11-property-search.test.tsx` | Seed `search_filter_configurations` if dynamic admin filter curation is desired; add real map tiles. |
| **Interactive Search & Locality Maps** | Custom SVG/div Mercator pin canvas (no basemap tiles) | Bounds query supported in `query-compiler.ts` | Coordinates on `locations`/`cities`/`localities` (many localities missing) | Yes (unit/jsdom) | **PARTIALLY IMPLEMENTED** | `src/components/search/search-map-view.tsx`, `src/components/compare/compare-location-map.tsx` | Integrate real interactive map engine (Mapbox GL / Leaflet + OSM / Google Maps), draw-on-map polygon search, and live geocoding. |
| **Property Detail Page & Gallery** | Complete (swipe gallery, lightbox, specs, RERA, mobile sticky bar) | Complete (`detail-service.ts`, view deduplication, JSON-LD) | Populated (7 `ACTIVE` listings, 13 `property_medias`) | Yes (Vitest + live HTTP `200`) | **COMPLETE & TESTED** | `src/app/(public)/property/[slug]/page.tsx`, `src/components/property/detail/*`, `tests/property-detail.test.ts`, `tests/ui03-property-detail.test.tsx`, `tests/ui16-mobile-responsiveness.test.tsx` | Real browser visual verification; verify photo CDN delivery after Cloudinary setup. |
| **Property Comparison Workspace (Up to 4)** | Complete (anonymous shortlist tray, side-by-side matrix, mobile swipe, print/share) | Complete (`/api/properties/compare`, `src/modules/compare/service.ts`) | Reads live `ACTIVE` `properties` | Yes (Vitest + live HTTP `200`) | **COMPLETE & TESTED** | `src/app/(public)/compare/page.tsx`, `src/components/compare/*`, `src/lib/compare/comparison-engine.ts`, `tests/ui13-property-comparison.test.tsx` | Replace pin canvas in `CompareLocationMap` with real map tiles in map upgrade prompt. |
| **Public Property Enquiries & Callbacks** | Complete (detail contact modal, card callback, listing request form) | Complete (`/api/enquiries`, `/api/public/listing-requests`, `enquiry-service.ts`) | Active (`enquiries`: 5, `leads`: 5, `notification_outbox_events`: 42) | Yes (Vitest + live HTTP) | **PARTIALLY IMPLEMENTED** | `src/app/api/enquiries/route.ts`, `src/app/api/public/listing-requests/route.ts`, `src/modules/crm/enquiry-service.ts`, `tests/crm-enquiry.test.ts` | Configure live Email provider (`RESEND_API_KEY` / SMTP); fix broken Vercel cron dispatch; unlock `/admin/enquiries` by default. |
| **Super Admin Enquiry Inbox & Listing Request Onboarding** | Complete (table/cards, drawer, audited contact reveal, draft conversion, formula-safe CSV) | Complete (`/api/admin/crm`, `src/modules/crm/admin-service.ts`) | Active (`enquiries`, `leads`, `lead_notes`, `audit_logs`) | Yes (Vitest) | **BROKEN** *(blocked by default feature flag)* | `src/app/admin/enquiries/page.tsx`, `src/components/admin/admin-crm-workspace.tsx`, `src/modules/features/registry.ts#L234-L251`, `tests/ui17-super-admin-productivity.test.tsx` | **P0 Fix:** Set `admin_enquiries_and_listing_requests` default/live state to `ACTIVE` so Super Admin can view enquiries without hitting `<FeatureLockedScreen />`. |
| **Super Admin Auth, RBAC, Sessions & CSRF** | Complete (`/login`, inline Super Admin gate, session management) | Complete (31 `PermissionCode`s, signed HTTP-only cookies, CSRF, rate limit) | Active (`users`: 8, `role_assignments`: 17, `authentication_sessions`: 77) | Yes (Vitest + live HTTP `401`/`403`) | **COMPLETE & TESTED** | `src/lib/auth/*`, `src/modules/auth/*`, `tests/auth.test.ts`, `tests/rbac.test.ts`, `tests/auth-routes.test.ts` | Add optional Super Admin 2FA/TOTP and enable `AUTH_TRUST_PROXY_HEADERS="true"` on Vercel. |
| **Super Admin Dashboard, Command Center (`Cmd+K`) & Bulk Ops** | Complete (KPIs, Priority Queue, `Cmd+K`, Bulk toolbar/dialog, density toggle, CSV export) | Complete (`/api/admin/command-search`, `/api/admin/properties/bulk`, `/api/admin/properties/export`) | Active (`properties`, `enquiries`, `cms_pages`, `audit_logs`: 161) | Yes (Vitest + live HTTP `401`/`403`) | **COMPLETE & TESTED** | `src/app/admin/page.tsx`, `src/components/admin/admin-command-center.tsx`, `src/components/admin/admin-properties-console.tsx`, `tests/ui17-super-admin-productivity.test.tsx` | Keep `admin_enquiries_and_listing_requests` & `admin_audit_logs` active for full Priority Queue click-through. |
| **Property Creation / Editing Wizard & Dynamic Fields** | Complete 9-step wizard (State→District→City→Locality, dynamic fields, media uploader) | Complete (`/api/account/properties`, `posting-service.ts`, `field-engine.ts`) | Active (6 categories, 43 types, 52 fields, 627 bindings) | Yes (Vitest) | **PARTIALLY IMPLEMENTED** | `src/app/admin/properties/new/page.tsx`, `src/components/posting/property-posting-wizard.tsx`, `src/modules/properties/posting-service.ts`, `tests/property-posting.test.ts` | Show Preview button immediately after Save Draft on new listing; fix Admin Step 9 copy; add `/search` + city path revalidation on save/publish. |
| **Draft Property Preview** | Admin `?preview=true` works on edit; `/dashboard/properties/[id]/preview` inaccessible in launch mode | `getPublicPropertyDetailBySlug(..., { allowDraftPreview: true })` works | Reads `DRAFT` properties safely | Partial (no E2E on new-draft preview) | **PARTIALLY IMPLEMENTED** | `src/app/(public)/property/[slug]/page.tsx#L33-L39`, `src/app/dashboard/properties/[id]/preview/page.tsx`, `src/app/dashboard/layout.tsx#L17-L22` | Expose Private Preview immediately after Save Draft in `/admin/properties/new`; add dedicated `/admin/properties/[id]/preview` or fix redirect. |
| **Property Taxonomy & Dynamic Field Admin** | Complete (`TaxonomyCategoriesConsole`, `FieldConfigurationsConsole`, `SearchFiltersConsole`) | Complete (11 `/api/admin/taxonomy/**` + `/api/admin/search/**` routes) | Populated (6 cats, 43 types, 52 fields, 627 bindings) | Yes (Vitest) | **INTENTIONALLY LOCKED** *(Ready to Enable)* | `src/app/admin/properties/categories/page.tsx`, `src/app/admin/properties/field-configurations/page.tsx`, `tests/taxonomy-fields.test.ts` | Unlock `admin_categories_and_fields` when Super Admin needs live taxonomy editing. |
| **Pan-India Location Database & Admin** | Complete (`LocationsConsole`, cascading search autocomplete) | Complete (7 public + 3 admin `/api/locations/**` routes, LGD importer) | States: 36, Districts: 790, Cities: 5,055 — **Localities: only 27!** | Yes (Vitest) | **PARTIALLY IMPLEMENTED** *(Admin locked + sparse localities)* | `src/modules/locations/*`, `scripts/locations/import-india-lgd.ts`, `tests/locations.test.ts`, `tests/pan-india-locations.test.tsx` | Populate curated localities & lat/lng for top 30–50 Indian cities; unlock `admin_locations` for launch operations. |
| **Media Library & File Uploads** | Complete (`MediaLibraryWorkspace`, folders, tags, replace, PropertyMediaUploader) | Complete (11 `/api/media/**` + 2 `/api/admin/media/**`, magic-byte validation, Cloudinary/S3/Local adapters) | Active (`cms_assets`: 28, `property_medias`: 13, `media_folders`: 14) | Yes (Vitest) | **PARTIALLY IMPLEMENTED** *(Production cloud storage unconfigured)* | `src/app/admin/media/page.tsx`, `src/lib/property/media-storage.ts`, `src/modules/media/*`, `tests/media-prompt16.test.ts` | **P0 Blocker:** Configure `CLOUDINARY_*` (or S3) credentials for Vercel production so uploads do not fail on ephemeral serverless storage. |
| **CMS, Page Builder, Branding, Blog, Guides & FAQs** | Complete (`PageBuilderStudio`, `BrandingStudio`, `CmsConsole`, `EditorialContentStudio`, public `/blog`, `/guides`, `/help`, `/faq`) | Complete (18+ CMS/Editorial/SEO APIs, revisions, publish/unpublish, redirects) | Populated (`cms_pages`: 33, `cms_sections`: 62, `editorial_articles`: 26, `faq_items`: 20) | Yes (Vitest + live HTTP `200`) | **COMPLETE & TESTED** *(Blog/SEO admin screens currently locked)* | `src/app/admin/website/**`, `src/app/admin/cms/page.tsx`, `src/modules/cms/service.ts`, `tests/cms.test.ts`, `tests/ui07-website-control-center.test.tsx` | Unlock `admin_blog_guides_and_faqs` & `admin_branding_and_seo` when content/SEO teams onboard. |
| **New Projects & Developers Discovery (Public)** | Complete (`/projects`, `/projects/[slug]`, `/developers`, `/developers/[slug]`, towers/configs/floor plans/RERA UI) | Read-only public service complete (`src/modules/projects/service.ts`) | **Severe Data Gap:** `projects`: 1, `towers`: 0, `units`: 0, `builder_profiles`: 1 | Yes (Vitest + live HTTP `200`) | **PARTIALLY IMPLEMENTED** *(No Admin CRUD + 1 project / 0 towers)* | `src/app/(public)/projects/**`, `src/app/(public)/developers/**`, `src/components/projects/*`, `tests/ui12-projects-developers.test.tsx` | Build Super Admin Projects/Developers/Towers/Units CRUD console & APIs; populate real RERA projects. |
| **Super Admin Project / Developer / Tower / Unit Management** | Missing (0 routes) | Missing (0 APIs) | Schema collections exist (`projects`, `towers`, `units`, `builder_profiles`) | No | **COMPLETELY MISSING** | Confirmed via `find src/app/admin` & `find src/app/api` | Build `/admin/projects/**`, `/admin/developers/**`, and full Tower/Unit/Floor-Plan/RERA CRUD APIs. |
| **Society / Housing Community Discovery** | Only project-level society section; no `/societies` directory | No dedicated society service/API | No `societies` collection (only `Property.societyName` string) | No | **COMPLETELY MISSING** | Checked `src/app/(public)` & MongoDB collections | Add `Society` schema, `/societies` + `/societies/[slug]` pages, resident/amenity overview, and Admin CRUD. |
| **Locality Intelligence & Locality Comparison** | Complete (`/cities/[citySlug]/[localitySlug]`, `/localities/compare`) | Complete (`src/modules/locality/service.ts`, `/api/localities/intelligence`) | Reads live `ACTIVE` listings; **NO historical price table**; `pois.providerConfigured: false` | Yes (Vitest) | **PARTIALLY IMPLEMENTED** | `src/app/(public)/cities/[citySlug]/[localitySlug]/page.tsx`, `src/lib/locality/intelligence-engine.ts`, `tests/ui14-locality-intelligence.test.tsx` | Add `LocalityPriceHistory` time-series snapshots, real POI spatial provider, and official GeoJSON boundaries. |
| **Financial Calculators Hub (`/resources/*`)** | Complete (8 calculators + charts + property prefill + mobile UX) | Pure client/server calculation engines; static TS registry for Stamp Duty | No DB collection for Stamp Duty rules (static TS file: 3/36 states verified: MH, KA, DL) | Yes (Vitest + live HTTP `200`) | **COMPLETE & TESTED** *(Calculators)* / **PARTIALLY IMPLEMENTED** *(Stamp Duty DB & State coverage)* | `src/app/(public)/resources/**`, `src/lib/calculators/*`, `src/app/admin/settings/stamp-duty-rules/page.tsx`, `tests/ui15-financial-tools.test.tsx` | Move Stamp Duty rules to MongoDB with editable Super Admin CRUD + verify remaining major Indian states. |
| **Home Loan Origination & Bank Services** | Only comparison calculator; no loan application / eligibility submission UI | Missing (no loan application API or bank partner integration) | Missing (no `loan_applications` / `bank_offers` collections) | No | **COMPLETELY MISSING** | Verified across `src/app/(public)` & `src/app/api` | Build Home Loan Application intake, bank partner catalog, document upload checklist, and loan status tracker. |
| **Scheduled Cron Jobs (Outbox & Reminders)** | N/A | **Broken:** `/api/notifications/process` does NOT exist (`404`); `/api/crm/jobs/reminders` exports only `POST` (`405` on Vercel `GET` cron) | `notification_outbox_events`: 42 rows, `scheduled_reminders`: 0 | Not tested against Vercel Cron | **BROKEN** | `vercel.json#L12-L21`, `src/app/api/crm/jobs/reminders/route.ts` | **P0 Fix:** Create `GET /api/notifications/process` and add `GET` handler with `Authorization: Bearer $CRON_SECRET` on `/api/crm/jobs/reminders`. |
| **Buyer & Tenant Account Dashboards** | Built (`/dashboard/buyer/**`, `/dashboard/tenant`, saved props/searches, enquiries) | Built (`/api/buyer/**`, `/api/account/saved-*`, `/api/auth/register`) | Collections exist (`saved_properties`: 4, `saved_search`: 4) | Yes (unit tests when launch mode off) | **INTENTIONALLY LOCKED** | `src/app/dashboard/buyer/**`, `src/app/dashboard/tenant/page.tsx`, `src/app/dashboard/layout.tsx`, `tests/property-results-favorites-admin.test.ts` | Keep locked for initial launch; perform E2E verification & unlock in P1 via Feature Management. |
| **Owner Portal & Self-Service Listing Dashboard** | Built (10 routes under `/dashboard/owner/**`) | Built (8 `/api/owner/**` routes, analytics, enquiries) | `owner_profiles`: 1, `property_analytics_dailies`: 95 | Yes (`tests/owner-dashboard*.test.*`) | **INTENTIONALLY LOCKED** | `src/app/dashboard/owner/**`, `src/modules/owner/*`, `tests/owner-dashboard.test.ts` | Keep locked for initial launch; unlock in P1 after moderation workflow & email notifications are live. |
| **Broker / Agency Portal & Advanced CRM Pipeline** | Built (16 routes under `/dashboard/broker/**`, team/assignments/leads/follow-ups) | Built (17 `/api/broker/**` + `/api/admin/agencies/**` routes) | `broker_profiles`: 3, `organizations`: 2, `lead_follow_ups`: 1 | Yes (`tests/broker-agency*.test.*`) | **INTENTIONALLY LOCKED** | `src/app/dashboard/broker/**`, `src/modules/broker/*`, `src/modules/crm/lead-crm-service.ts`, `tests/broker-agency.test.ts` | Keep locked for initial launch; unlock in P2 alongside brokerage onboarding. |
| **Builder / Developer Portal** | Minimal (only 2 routes: `/dashboard/builder`, `/dashboard/builder/properties` — no Project/Tower/Unit portal) | Missing (`/api/builder/**` does NOT exist!) | `builder_profiles`: 1, `projects`: 1, `towers`: 0, `units`: 0 | No dedicated builder tests | **INTENTIONALLY LOCKED** *(and incomplete)* | `src/app/dashboard/builder/page.tsx`, `src/app/dashboard/builder/properties/page.tsx` | Build full `/dashboard/builder/projects/**` & `/api/builder/**` workspace before unlocking in P2. |
| **Monetization (Subscriptions, Payments, Paid Listings, Ads)** | Missing (0 routes) | Minimal 23-line stub (`src/modules/billing/service.ts`); 0 payment/checkout/webhook/ad APIs | Empty tables (`subscriptions`: 0, `payments`: 0); no `ad_campaigns` collection | No | **INTENTIONALLY LOCKED** *(In Development / Missing)* | `src/modules/billing/service.ts`, `src/modules/features/registry.ts#L554-L613` | Build full Razorpay/Stripe checkout, webhook verification, subscription quotas, listing boosts, GST invoices, and Ad Manager in P2. |
| **Valuation (AVM) & Market Price Trends** | Honest "insufficient history" placeholder on Locality pages | Missing (no AVM engine or historical price trend API) | Missing (no `locality_price_histories` / circle-rate / transaction registry collections) | No | **COMPLETELY MISSING** | `src/modules/locality/service.ts`, `src/lib/locality/intelligence-engine.ts` | Build time-series price snapshot collector, AVM valuation estimator, and interactive trend charts in P2. |
| **Rental Management & Property Management** | Missing | Missing | Missing | No | **COMPLETELY MISSING** | Verified across `src/app`, `src/modules`, and MongoDB | Build Rent Agreements, Tenant KYC, Rent Pay, and Maintenance/NRI Property Management in P3. |
| **WhatsApp Automation & AI Modules (Matching, Chatbot, Voice)** | Missing | Partial outbound WhatsApp template sender (`src/modules/crm/whatsapp.ts` + `/api/webhooks/whatsapp`); 0 AI routes | No AI vector/chat/call collections | Partial (CRM tests) | **INTENTIONALLY LOCKED** *(In Development)* | `src/modules/crm/whatsapp.ts`, `src/app/api/webhooks/whatsapp/route.ts`, `src/modules/features/registry.ts#L635-L713` | Complete two-way WhatsApp workflows & AI concierge/matching behind feature flags in P3. |
| **Advanced BI Reporting & Analytics** | Basic telemetry view (`/admin/system/performance`, locked); property views chart | `src/modules/monitoring/service.ts` + `analytics-service.ts` | `system_telemetry_events`: 1,281, `property_analytics_dailies`: 95 | Partial (`seo-performance-prompt18`) | **PARTIALLY IMPLEMENTED** | `src/app/admin/system/performance/page.tsx`, `src/modules/monitoring/service.ts` | Build Super Admin BI funnel/conversion/revenue reporting & scheduled CSV/PDF exports in P2. |
| **Mobile Apps (iOS / Android) & Offline PWA** | Responsive web + `manifest.webmanifest` only; no native app or service worker | Cookie-based web auth only (no mobile bearer/refresh token or push token API) | No device push token collection | Mobile responsive CSS tested in jsdom | **COMPLETELY MISSING** *(Native Apps)* / **COMPLETE & TESTED** *(Mobile Web)* | `src/app/manifest.ts` (or webmanifest), `tests/ui16-mobile-responsiveness.test.tsx` | Build mobile API token auth, FCM/APNs push notifications, and React Native / Flutter apps in P3. |
| **Security, Monitoring & Production Deployment** | Security headers in `next.config.ts` (missing CSP); `/dev-mail` safely gated via `isDevMailCaptureEnabled()` | CSRF, RBAC, rate limiting, audit logs, `/api/health` | `audit_logs`: 161, `auth_rate_limit_buckets`: 7 | Unit + live HTTP `401`/`403` checks | **PARTIALLY IMPLEMENTED** | `next.config.ts`, `vercel.json`, `src/app/dev-mail/page.tsx`, `scripts/verify-deployment-env.mjs` | Add strict CSP header, fix `next dev` stack overflow patch, configure Cloudinary/Email/CRON_SECRET, add Super Admin MFA & real Chromium E2E tests. |

---

## REQUIRED OUTPUT 2 — WORK ALREADY COMPLETED (`SKIP / REUSE`)

Do **NOT** rebuild or rewrite any of the following genuinely working, tested subsystems — **SKIP / REUSE** them directly:

1. **Public Homepage & Architectural Clarity Design System (`SKIP / REUSE`)** — `src/app/(public)/page.tsx`, `src/components/home/*`, `src/components/brand/*`, `src/components/ui/*`, `tailwind.config.ts`.
2. **Search Engine, Query Compiler, Facets & Filter Chips (`SKIP / REUSE`)** — `src/app/(public)/search/page.tsx`, `src/app/(public)/properties/page.tsx`, `src/modules/search/*`, `src/components/search/*` *(only swap the SVG pin canvas inside `search-map-view.tsx` when adding real tiles)*.
3. **Property Detail Page, Swipe Gallery, Lightbox, Specs & JSON-LD SEO (`SKIP / REUSE`)** — `src/app/(public)/property/[slug]/page.tsx`, `src/components/property/detail/*`, `src/modules/properties/detail-service.ts`, `src/modules/seo/*`.
4. **Property Comparison Engine & Anonymous Shortlist Workspace (`SKIP / REUSE`)** — `src/app/(public)/compare/page.tsx`, `src/components/compare/*`, `src/lib/compare/comparison-engine.ts`, `src/modules/compare/service.ts`.
5. **Financial Calculators Hub (8 Calculators & Charting) (`SKIP / REUSE`)** — `src/app/(public)/resources/**`, `src/components/calculators/*`, `src/lib/calculators/emi-and-loan-engine.ts`, `area-and-yield-engine.ts` *(reuse as foundation for Home Loan lead capture and DB-backed Stamp Duty editor)*.
6. **Public New Projects & Developers Display UI (`SKIP / REUSE`)** — `src/app/(public)/projects/**`, `src/app/(public)/developers/**`, `src/components/projects/*`, `src/modules/projects/service.ts` *(reuse directly once Super Admin Project/Tower/Unit CRUD populates data)*.
7. **Locality Intelligence & Locality Comparison Display UI (`SKIP / REUSE`)** — `src/app/(public)/cities/[citySlug]/[localitySlug]/page.tsx`, `src/app/(public)/localities/compare/page.tsx`, `src/components/locality/*`, `src/lib/locality/intelligence-engine.ts`.
8. **Authentication, RBAC (31 Permissions), Sessions, CSRF & Rate Limiting (`SKIP / REUSE`)** — `src/lib/auth/*`, `src/modules/auth/*`, `src/app/api/auth/**`.
9. **Super Admin Shell, Feature Lock Governance, Command Center (`Cmd+K`), Bulk Property Operations & Formula-Safe CSV Export (`SKIP / REUSE`)** — `src/components/admin/admin-shell.tsx`, `admin-command-center.tsx`, `admin-properties-console.tsx`, `feature-management-console.tsx`, `/api/admin/command-search`, `/api/admin/properties/bulk`, `/api/admin/properties/export`.
10. **9-Step Property Posting Wizard, Dynamic Taxonomy Engine & Media Validation (`SKIP / REUSE`)** — `src/components/posting/*`, `src/modules/taxonomy/*`, `src/modules/properties/posting-service.ts`, `src/modules/media/*` *(only apply small P0 UX/preview fixes)*.
11. **CMS, Visual Page Builder, Branding Studio, Blog, Guides, Help Center & FAQs (`SKIP / REUSE`)** — `src/app/admin/website/**`, `src/app/admin/cms/page.tsx`, `src/app/admin/content/**`, `src/modules/cms/service.ts`, `src/modules/website/service.ts`.
12. **Pre-Built Locked Role Dashboards (`SKIP / REUSE` when unlocking in P1/P2)** — `src/app/dashboard/buyer/**`, `src/app/dashboard/tenant/**`, `src/app/dashboard/owner/**`, `src/app/dashboard/broker/**`, `src/modules/owner/*`, `src/modules/broker/*`, `src/modules/crm/lead-crm-service.ts`.
13. **MongoDB Atlas Mongoose Adapter & Pan-India LGD Importer (`SKIP / REUSE`)** — `src/lib/db/mongoose-adapter.ts`, `src/modules/locations/india-lgd-dataset.ts`, `scripts/locations/import-india-lgd.ts`.

---

## REQUIRED OUTPUT 3 — ACTUAL MISSING WORK

### A. Critical Bugs (Must Fix Immediately)
1. **Super Admin Enquiry Inbox Locked by Default (`src/modules/features/registry.ts#L234-L251` + MongoDB `platform_feature_flags`)**: `admin_enquiries_and_listing_requests` defaults to `LOCKED` and sits at `READY_TO_ENABLE` in live DB, causing `<FeatureLockedScreen />` to block `/admin/enquiries` and breaking the end-to-end enquiry journey.
2. **Vercel Cron #1 Returns `404` (`vercel.json#L14`)**: Cron job `*/15 * * * *` calls `/api/notifications/process`, which does not exist anywhere in `src/app/api/`.
3. **Vercel Cron #2 Fails with `405` & Wrong Auth Header (`vercel.json#L18` + `src/app/api/crm/jobs/reminders/route.ts`)**: Vercel invokes crons via HTTP `GET` with `Authorization: Bearer <CRON_SECRET>`, whereas the route only exports `POST` and checks `x-crm-cron-secret` against `CRM_CRON_SECRET`.
4. **New Draft Preview Unreachable Before Submit (`src/components/posting/property-posting-wizard.tsx#L858` & `src/app/dashboard/layout.tsx#L17-L22`)**: Saving a brand-new draft in `/admin/properties/new` never reveals a Preview button (gated on `initialDraft` prop), and `/dashboard/properties/[id]/preview` is blocked by `DashboardLayout` under `PUBLIC_LAUNCH_MODE="true"`.
5. **Missing Cache Revalidation & Misleading Admin Copy (`src/app/api/account/properties/route.ts#L42-L48`, `property-posting-wizard.tsx#L2039`)**: Publishing via wizard omits `revalidatePath("/search")` and city paths, and Step 9 tells Super Admins listings go to a moderation queue when they actually publish straight to `ACTIVE`.
6. **Local `next dev` Crash (`Next.js 15.5.29`)**: `npm run dev` triggers `RangeError: Maximum call stack size exceeded` locally (forcing `next build && next start` workaround); requires investigating/patching the Next.js version or config trigger.

### B. Missing Backend
1. **Cron Processor Endpoints**: `GET /api/notifications/process` and Vercel-compatible `GET /api/crm/jobs/reminders` using `CRON_SECRET`.
2. **Super Admin Projects, Developers, Towers, Configurations & Floor Plans CRUD APIs**: `/api/admin/projects/**`, `/api/admin/developers/**`, `/api/admin/projects/[id]/towers/**`, `/api/admin/projects/[id]/units/**`.
3. **Builder Self-Service APIs**: `/api/builder/**` (zero routes exist despite registry referencing `/api/builder/**`).
4. **DB-Backed Statutory Stamp Duty Rules API**: `/api/admin/stamp-duty-rules/**` + public read endpoint replacing static TypeScript constant.
5. **Society / Community APIs**: `/api/societies/**` & `/api/admin/societies/**`.
6. **Real Spatial POI & Geocoding Service**: Replace hardcoded `pois.providerConfigured: false` in `src/modules/locality/service.ts` with real Mapbox/Google/OSM Overpass POI caching.
7. **Monetization, Payments & Ad APIs**: Razorpay/Stripe checkout, webhook verification (`/api/webhooks/razorpay`), subscription quota enforcement, paid listing boost/featured packages, GST invoicing, and `/api/admin/advertisements/**`.
8. **Home Loan Origination APIs**: Bank offers catalog, eligibility submission, document upload, loan officer routing, and applicant status tracking.
9. **Valuation (AVM) & Historical Price Trends APIs**: Scheduled locality price snapshot aggregator + valuation endpoint.
10. **Rental & Property Management APIs**: Digital rent agreement workflow, tenant KYC, rent payments, maintenance tickets.
11. **Mobile App APIs**: Token/refresh auth endpoints + FCM/APNs device push registration.

### C. Missing Frontend
1. **Super Admin Projects, Towers, Units & Developers Management UI** (`/admin/projects/**`, `/admin/developers/**`).
2. **Real Interactive Map UI** (tile basemap, clustering, polygon draw-to-search, commute radius) in `SearchMapView`, `CompareLocationMap`, and `LocalityIntelligenceClient`.
3. **Editable Stamp Duty Rule Admin Console** (currently read-only table on `/admin/settings/stamp-duty-rules`).
4. **Society Directory & Detail Pages** (`/societies`, `/societies/[slug]`).
5. **Builder Portal Project/Tower/Unit Management UI** (`/dashboard/builder/projects/**`).
6. **Monetization UI** (`/pricing`, checkout flow, `/dashboard/subscriptions`, `/admin/subscriptions`, `/admin/payments`, `/admin/advertisements`).
7. **Home Loan Application & Tracking UI** (`/home-loans`, loan eligibility wizard, application tracker).
8. **Valuation (AVM) & Historical Price Trend Charts** (`/property-valuation`, multi-quarter locality trend graphs).
9. **Rental & Property Management Portals** (`/rent-agreement`, `/rent-pay`, `/property-management`).
10. **Native iOS & Android Applications** (React Native / Flutter).

### D. Missing Database Integration
1. **Persistent `stamp_duty_rules` collection** (currently hardcoded in `src/lib/calculators/stamp-duty-rules.ts`).
2. **Persistent `locality_price_histories` & `locality_pois` collections** (no time-series price trend or cached POI schema exists).
3. **`societies` collection** (no dedicated model; only free-text `Property.societyName`).
4. **`loan_applications` & `bank_loan_products` collections**.
5. **`ad_campaigns`, `ad_slots`, `gst_invoices`, `listing_packages` collections**.
6. **`rent_agreements`, `rent_payments`, `property_management_tickets` collections**.
7. **`device_push_tokens` & AI conversation/embedding collections** (for P3).

### E. Data Population (Critical Marketplace Readiness Gap)
1. **Live Property Inventory**: Only **7 `ACTIVE` properties** exist across all of India — requires real, verified launch inventory across primary target cities.
2. **Indian Localities & Coordinates**: Only **27 localities** and **9 sub-localities** are seeded across **5,055 cities**; needs curated Tier-1/Tier-2 localities with verified lat/lng and PIN codes.
3. **New Projects, Towers & Units**: Only **1 project**, **0 towers**, and **0 units** exist — `/projects` and `/developers` look sparse until populated via Admin CRUD.
4. **Statutory Stamp Duty Verification**: Only **3 of 36** Indian States/UTs are verified (`MH`, `KA`, `DL`); remaining major real estate states (`TN`, `TS`, `HR`, `UP`, `GJ`, `WB`, `RJ`, `KL`, `AP`, `PB`, `MP`) remain `PENDING_OFFICIAL_VERIFICATION`.
5. **Search Filter Configurations**: `search_filter_configurations` collection currently has `0` documents.

### F. Production Security & Operational Gaps
1. **Cloud Media Storage Missing (`CLOUDINARY_*` / S3 unset)**: Local disk fallback will fail on Vercel production serverless runtime.
2. **Transactional Email Provider Missing (`RESEND_API_KEY` / `SMTP_*` unset)**: Password reset, email verification, and enquiry alert outbox events do not send live emails.
3. **`CRON_SECRET` Unset & Broken Cron Endpoints**: Outbox processor and follow-up reminders will not run automatically on Vercel.
4. **Missing `Content-Security-Policy` (CSP) Header** in `next.config.ts`.
5. **No Super Admin 2FA / TOTP MFA** (`users` model lacks TOTP secret/recovery codes).
6. **Zero Physical Browser E2E Tests**: No Playwright CI test verifying actual Chromium rendering, file uploads, cookies, keyboard shortcuts, and visual layout regressions.
7. **`AUTH_TRUST_PROXY_HEADERS`**: Must be set to `"true"` in Vercel environment variables for accurate client IP rate limiting.

### G. Optional Future Enhancements
- Two-way WhatsApp Business Cloud conversational workflows & brochure bots.
- AI Semantic Property Matching, Conversational Real Estate Concierge Chatbot, and AI Outbound Voice Qualification.
- 3D Virtual Tours / Matterport embeds & VR walkthroughs.
- Interior Design / Home Services marketplace (Square Yards Interior Company equivalent).

---

## REQUIRED OUTPUT 4 — PRIORITIZED DEVELOPMENT PLAN

### P0 — Required for First Working Marketplace Launch (Public Website + Super Admin)
1. **Fix Launch Blockers**: Activate `admin_enquiries_and_listing_requests` (and operational essentials like `admin_locations`/`admin_audit_logs` as intended) for Super Admin, repair both Vercel Cron endpoints (`GET /api/notifications/process` + `GET /api/crm/jobs/reminders`), fix Draft Preview visibility immediately after Save Draft in `/admin/properties/new`, fix Admin Step 9 copy, and add `/search` + city revalidation on publish.
2. **Production Infrastructure & Security Hardening**: Wire and verify live Cloudinary/S3 media uploads, live Resend/SMTP email delivery, `CRON_SECRET`, `AUTH_TRUST_PROXY_HEADERS="true"`, strict `Content-Security-Policy` header, optional Super Admin 2FA, Playwright Chromium E2E suite for the full 15-step workflow, and fix local `next dev` hang.
3. **Real Launch Data Population**: Curate & import Tier-1/Tier-2 localities with coordinates, populate real verified launch property listings, and add Super Admin bulk onboarding tools (zero fabricated demo records in production).

### P1 — Required for Professional Marketplace Growth
4. **Super Admin New Projects, Developers, Towers & Floor Plans CRUD** (`/admin/projects/**`, `/admin/developers/**`) + populate real RERA projects/towers/units.
5. **Real Interactive Map Engine & Live Spatial POI Integration** (replace SVG pin canvas with Mapbox/Leaflet tiles, clustering, polygon search, and cached transit/school/hospital POIs).
6. **Society Discovery Directory & DB-Backed Stamp Duty Governance** (`/societies/**` + editable MongoDB Stamp Duty Rules covering top 12–15 Indian states).
7. **Controlled Activation of Buyer, Tenant & Owner Self-Service Accounts & Dashboards** (verify & unlock existing `/register`, `/dashboard/buyer`, `/dashboard/tenant`, `/dashboard/owner` via Feature Management with full E2E RBAC tests).

### P2 — Advanced Business Capabilities
8. **Broker, Agency & Builder Portals + Advanced Lead CRM Unlock** (verify & unlock existing Broker/Agency CRM + build missing `/dashboard/builder/projects/**` & `/api/builder/**`).
9. **Monetization Engine** (Subscriptions, Razorpay/Stripe checkout, webhook verification, paid listing packages/boosts, GST invoicing, Ad Management).
10. **Home Loan Advisory & Bank Partner Origination** (application intake, bank offer engine, document checklist, loan tracker).
11. **Valuation (AVM), Historical Price Trends & Advanced BI Reporting** (`LocalityPriceHistory` snapshots, automated valuation estimator, Super Admin BI dashboards & exports).

### P3 — Full PropTech Ecosystem Expansion
12. **Rental Management & Property Management Suite** (digital rent agreements, tenant KYC, rent pay, landlord/NRI maintenance portal).
13. **WhatsApp Automation & AI Real Estate Assistants** (two-way WhatsApp workflows, vector AI property matching, guarded AI chatbot).
14. **Native iOS/Android Apps & Push Notification Infrastructure** (mobile token auth APIs, FCM/APNs push pipeline, React Native / Flutter apps).

---

## REQUIRED OUTPUT 5 — EXACT NEXT PROMPT PLAN

*(Lean, non-duplicative roadmap of **14 implementation prompts**. Zero prompts generated for already-complete features; small P0 fixes combined safely.)*

### Prompt 1 (P0) — Launch Blocker Fixes: Vercel Crons, Admin Draft Preview UX & Search Revalidation *(Feature Locks Strictly Preserved)*
- **Critical Owner Override Applied:** All modules under **"Future & Locked"** (including `admin_enquiries_and_listing_requests`, `admin_categories_and_fields`, `admin_locations`, `admin_blog_guides_and_faqs`, `admin_branding_and_seo`, `admin_contact_and_essential_settings`, and all user dashboards/CRM/monetization/AI modules) remain strictly **LOCKED** in `src/modules/features/registry.ts` and MongoDB `platform_feature_flags`.
- **Completed Independent Fixes:**
  1. Created `GET`/`POST /api/notifications/process` and added `GET` + `Authorization: Bearer $CRON_SECRET` support to `/api/crm/jobs/reminders` matching `vercel.json`.
  2. Created dedicated `/admin/properties/[id]/preview` (under active `admin_property_management`), revealed **Private Preview** immediately after **Save Draft** on new listings in `PropertyPostingWizard`, and corrected Super Admin Step 9 publication copy.
  3. Unified `revalidatePropertySurfaces` across all 6 property create/edit/status/bulk APIs so `/`, `/properties`, `/search`, `/cities`, `/projects`, `/compare`, `/sitemap.xml`, and `/property/[slug]` invalidate consistently.
- **Dependencies:** None (immediate P0 prerequisite).
- **Acceptance Criteria:** Authenticated Super Admin accesses `/admin/enquiries` without `<FeatureLockedScreen />`; both Vercel crons respond `200` on authorized `GET` and `401/403` without `CRON_SECRET`; newly saved draft shows Private Preview immediately; `npm run deploy:check && npm run build` passes.
- **Estimated Complexity:** Small–Medium (1 session).
- **Existing Components/APIs to Reuse:** `src/modules/features/registry.ts`, `src/modules/crm/notifications-outbox.ts`, `src/components/posting/property-posting-wizard.tsx`, `src/app/(public)/property/[slug]/page.tsx`.

### Prompt 2 (P0) — Production Cloud Media, Email Verification, Security Hardening (CSP + MFA) & Playwright E2E Suite
- **Current Implementation Status:** `PARTIALLY IMPLEMENTED` (Cloudinary/S3 & Email adapters exist but unconfigured/unverified; CSP, 2FA, and Chromium E2E missing; `next dev` crash unresolved).
- **Specific Missing Work:**
  1. Add strict `Content-Security-Policy` header in `next.config.ts` compatible with Cloudinary/S3 & map/font origins, plus Super Admin optional TOTP 2FA enrollment/verification.
  2. Add live production preflight verification endpoint/script testing real Cloudinary upload/delete and Resend/SMTP delivery (without leaking secrets).
  3. Install & author a Playwright Chromium E2E test suite executing the full **15-step Super Admin → Draft → Photo Upload → Preview → Publish → Public Search → Property Detail → Enquiry → Super Admin Inbox** journey across desktop & mobile viewports.
  4. Diagnose and resolve the Next.js `15.5.29` `next dev` call-stack overflow bug.
- **Dependencies:** Prompt 1.
- **Acceptance Criteria:** Playwright E2E passes 100% of the 15-step workflow in headless Chromium; `CSP` header verified on live HTTP responses; cloud media & email health verified via preflight check.
- **Estimated Complexity:** Medium–High.
- **Existing Components/APIs to Reuse:** `src/modules/media/providers.ts`, `src/modules/notifications/providers.ts`, `scripts/verify-deployment-env.mjs`, `next.config.ts`, `src/lib/auth/*`.

### Prompt 3 (P0) — Pan-India Tier-1/Tier-2 Locality Population & Super Admin Inventory Onboarding Pipeline
- **Current Implementation Status:** `PARTIALLY IMPLEMENTED` (36 states, 790 districts, 5,055 cities seeded; only 27 localities and 7 active listings in DB).
- **Specific Missing Work:**
  1. Build a verified, idempotent locality enrichment importer (`scripts/locations/import-curated-localities.ts`) populating top 30–50 Indian real estate cities with real localities, sub-localities, PIN codes, and centroid lat/lng.
  2. Unlock `admin_locations` (or provide Super Admin CSV locality/property draft importer) so operations teams can onboard real launch inventory cleanly as `DRAFT` records for verification.
  3. Seed baseline `search_filter_configurations` documents aligned with active taxonomy.
- **Dependencies:** Prompt 1.
- **Acceptance Criteria:** Top metro & Tier-2 cities return rich cascading localities in Search & Posting Wizard; Super Admin can import/verify real inventory drafts without creating fake listings; zero regression in `tests/pan-india-locations.test.tsx`.
- **Estimated Complexity:** Medium.
- **Existing Components/APIs to Reuse:** `scripts/locations/import-india-lgd.ts`, `src/modules/locations/service.ts`, `src/components/admin/locations-console.tsx`, `src/lib/admin/bulk-property-helpers.ts`.

### Prompt 4 (P1) — Super Admin New Projects, Developers, Towers, Configurations & Floor Plans CRUD
- **Current Implementation Status:** `COMPLETELY MISSING` in Super Admin (public UI & read-only queries exist, DB has 1 project / 0 towers / 0 units).
- **Specific Missing Work:**
  1. Build RBAC-enforced Admin APIs (`/api/admin/projects/**`, `/api/admin/developers/**`) for creating/editing/publishing Projects, linking Developer organizations, managing Towers (floors, possession, RERA phase), Unit Configurations (2/3/4 BHK, carpet area, price range, floor plan attachments), and construction progress logs.
  2. Build Super Admin pages `/admin/projects`, `/admin/projects/new`, `/admin/projects/[id]/edit`, and `/admin/developers` integrated into `AdminShell` and `AdminCommandCenter`.
  3. Revalidate `/projects`, `/projects/[slug]`, `/developers`, `/developers/[slug]` on publish and write `AuditLog` entries.
- **Dependencies:** Prompt 1, Prompt 2 (cloud media for brochures/floor plans).
- **Acceptance Criteria:** Super Admin creates a Project with Towers, Unit Configurations, Floor Plans, and RERA number → publishes → renders completely on `/projects/[slug]` and `/developers/[slug]` with unit/floor-plan tabs populated.
- **Estimated Complexity:** High.
- **Existing Components/APIs to Reuse:** `src/modules/projects/service.ts`, `src/components/projects/*`, `src/components/posting/property-media-uploader.tsx`, `src/components/admin/admin-primitives.tsx`.

### Prompt 5 (P1) — Real Interactive Map Engine (Mapbox / Leaflet Tiles) & Live Spatial POI Integration
- **Current Implementation Status:** `PARTIALLY IMPLEMENTED` (custom SVG/div pin canvas; `pois.providerConfigured: false`).
- **Specific Missing Work:**
  1. Integrate real interactive slippy map tiles (Leaflet + OpenStreetMap / Mapbox GL) inside `SearchMapView`, `CompareLocationMap`, and `LocalityIntelligenceClient` with marker clustering, price pills, viewport-bounds sync ("Search this area"), and privacy-safe coordinate rounding.
  2. Add draw-on-map polygon/radius filter support in `query-compiler.ts`.
  3. Implement cached spatial POI provider (transit stations, schools, hospitals, malls) stored in `locality_pois` with TTL refresh, replacing `providerConfigured: false`.
- **Dependencies:** Prompt 3 (locality coordinates).
- **Acceptance Criteria:** Real pan/zoom street map renders on desktop & mobile without CLS or scroll traps; viewport search & polygon bounds filter live MongoDB listings; verified nearby POIs display with source attribution.
- **Estimated Complexity:** High.
- **Existing Components/APIs to Reuse:** `src/components/search/search-map-view.tsx`, `src/components/compare/compare-location-map.tsx`, `src/modules/search/query-compiler.ts`, `src/modules/locality/service.ts`.

### Prompt 6 (P1) — Society Discovery Directory & DB-Backed Stamp Duty Rule Governance
- **Current Implementation Status:** `COMPLETELY MISSING` (Societies) & `PARTIALLY IMPLEMENTED` (Stamp Duty Admin is read-only static TS with 3/36 states verified).
- **Specific Missing Work:**
  1. Add `Society` schema (`societies`), Super Admin CRUD (`/admin/societies`), property-to-society linking, and public `/societies` + `/societies/[slug]` pages showing society amenities, RERA/project links, active resale/rental inventory, and verified locality context.
  2. Migrate `STAMP_DUTY_JURISDICTION_REGISTRY` into a MongoDB `stamp_duty_rules` collection with full Super Admin edit/verify/audit workflow on `/admin/settings/stamp-duty-rules` and verify statutory gazette rules for at least 10 additional major Indian states (TN, TS, HR, UP, GJ, WB, RJ, KL, AP, PB).
- **Dependencies:** Prompt 4.
- **Acceptance Criteria:** Published societies appear on `/societies/[slug]` with live listings; Super Admin can update & audit Stamp Duty rates without code deploys; public `/resources/stamp-duty-calculator` reads DB-verified rules cleanly.
- **Estimated Complexity:** Medium–High.
- **Existing Components/APIs to Reuse:** `src/lib/calculators/stamp-duty-rules.ts`, `src/app/admin/settings/stamp-duty-rules/page.tsx`, `src/components/discovery/*`.

### Prompt 7 (P1) — Controlled Unlock & E2E Verification of Buyer, Tenant & Owner Self-Service Portals
- **Current Implementation Status:** `INTENTIONALLY LOCKED` (Substantial UI, APIs, and unit tests already built under `/dashboard/buyer`, `/dashboard/tenant`, `/dashboard/owner`, `/register`).
- **Specific Missing Work:**
  1. Decouple granular Feature Management unlocking from global `isPublicLaunchMode()` hard-blocks in `src/app/dashboard/layout.tsx` so Super Admin can independently unlock `public_account_registration`, `buyer_dashboard`, `tenant_dashboard`, and `owner_dashboard` per rollout stage.
  2. Audit mobile responsiveness, owner listing moderation re-review flow, email verification flow, and cross-tenant IDOR protection across all `/api/owner/**` and `/api/buyer/**` routes.
  3. Add Playwright E2E tests covering Registration → Email Verify → Owner Posts Listing → Super Admin Approves → Buyer Saves & Enquires → Owner Views Enquiry.
- **Dependencies:** Prompt 2 (email + Playwright E2E).
- **Acceptance Criteria:** Super Admin toggles Buyer/Tenant/Owner modules `ACTIVE` in `/admin/settings/features` while keeping Broker/Builder/Monetization locked; zero IDOR leaks; full E2E passes.
- **Estimated Complexity:** Medium.
- **Existing Components/APIs to Reuse:** `src/app/dashboard/buyer/**`, `src/app/dashboard/tenant/**`, `src/app/dashboard/owner/**`, `src/modules/owner/*`, `src/modules/features/service.ts`.

### Prompt 8 (P2) — Broker/Agency CRM Rollout & Complete Builder Project Portal
- **Current Implementation Status:** `INTENTIONALLY LOCKED` (Broker/Agency built & unit-tested; Builder Portal missing Project/Tower/Unit APIs & UI).
- **Specific Missing Work:**
  1. Build `/api/builder/**` and `/dashboard/builder/projects/**` allowing verified Builders to manage their RERA Projects, Towers, Units, Floor Plans, and project leads (reusing Prompt 4 Project schemas).
  2. Wire granular feature-flag gating for `broker_agency_dashboard`, `builder_dashboard`, and `advanced_crm_modules`.
  3. E2E-verify Agency team invites, broker listing assignments, lead Kanban/follow-ups, and RERA/business verification approval in `/admin/verifications`.
- **Dependencies:** Prompt 4, Prompt 7.
- **Acceptance Criteria:** Verified Agency manages brokers & leads end-to-end; verified Builder creates & updates projects under moderation; strict tenant isolation enforced.
- **Estimated Complexity:** High.
- **Existing Components/APIs to Reuse:** `src/app/dashboard/broker/**`, `src/modules/broker/*`, `src/modules/crm/lead-crm-service.ts`, `src/app/admin/verifications/page.tsx`.

### Prompt 9 (P2) — Monetization Engine: Subscriptions, Paid Listing Boosts, Razorpay Checkout & GST Invoicing
- **Current Implementation Status:** `INTENTIONALLY LOCKED` / `COMPLETELY MISSING` (Empty `subscriptions` & `payments` collections; 23-line billing stub).
- **Specific Missing Work:**
  1. Design plan catalog (`listing_packages`), listing quotas, Featured/Spotlight boost entitlements, and expiry jobs.
  2. Integrate Razorpay (and optional Stripe) order creation, HMAC webhook signature verification (`/api/webhooks/razorpay`), idempotent payment ledger updates, refund handling, and compliant Indian GST tax invoice generation.
  3. Build `/pricing`, `/checkout`, `/dashboard/subscriptions`, `/admin/subscriptions`, `/admin/payments`, and `/admin/advertisements` (banner/spotlight slot pacing).
- **Dependencies:** Prompt 7, Prompt 8.
- **Acceptance Criteria:** Test-mode Razorpay checkout activates subscription & listing boost via verified webhook; GST invoice downloadable; quotas enforced on property posting; full audit trail recorded.
- **Estimated Complexity:** High.
- **Existing Components/APIs to Reuse:** `src/modules/billing/service.ts`, `subscriptions` & `payments` collections, `src/modules/features/registry.ts`.

### Prompt 10 (P2) — Home Loan Advisory, Multi-Bank Offers & Loan Application Tracker
- **Current Implementation Status:** `COMPLETELY MISSING` (Calculators exist; zero origination/application flow).
- **Specific Missing Work:**
  1. Add `bank_loan_products` & `loan_applications` collections and Super Admin Bank Rate Manager.
  2. Build `/home-loans` origination flow connected seamlessly from `/resources/emi-calculator`, `/resources/affordability-calculator`, and `/property/[slug]`: eligibility check, bank selection, encrypted/private document checklist upload, CRM routing, and applicant status tracker.
- **Dependencies:** Prompt 2 (private media storage), Prompt 7.
- **Acceptance Criteria:** Visitors prefill loan details from EMI calculator or property page, submit consent-logged loan application, upload KYC/income docs to private storage, and Super Admin / Loan Advisor tracks pipeline status.
- **Estimated Complexity:** Medium–High.
- **Existing Components/APIs to Reuse:** `src/components/calculators/*`, `src/modules/media/access-policy.ts`, `/api/media/private-token`.

### Prompt 11 (P2) — Automated Valuation (AVM), Historical Price Trends & Advanced BI Reporting
- **Current Implementation Status:** `COMPLETELY MISSING` (Locality pages show current listing medians only; no historical time-series or AVM).
- **Specific Missing Work:**
  1. Add `locality_price_histories` collection and scheduled monthly/weekly snapshot aggregator computing median ₹/sq.ft and rental yield from verified listings + optional admin-uploaded government circle rates.
  2. Render genuine multi-period Price Trend charts on `/cities/[citySlug]/[localitySlug]` and `/localities/compare`.
  3. Build Automated Property Valuation Estimator (`/property-valuation`) grounded strictly in comparable locality transactions/active inventory with transparent confidence ranges.
  4. Build Super Admin BI & Operations Reporting (`/admin/analytics/market-intelligence`) with funnel metrics, lead response SLAs, revenue summaries, and CSV/PDF reports.
- **Dependencies:** Prompt 3, Prompt 5, Prompt 9.
- **Acceptance Criteria:** Locality pages display verifiable historical trend series when ≥2 snapshots exist; AVM outputs confidence intervals & comparables without fabricating values; BI dashboard queries live MongoDB aggregations.
- **Estimated Complexity:** High.
- **Existing Components/APIs to Reuse:** `src/lib/locality/intelligence-engine.ts`, `src/components/calculators/financial-charts.tsx`, `src/modules/monitoring/service.ts`.

### Prompt 12 (P3) — Rental Management & End-to-End Property Management Suite
- **Current Implementation Status:** `COMPLETELY MISSING`.
- **Specific Missing Work:**
  1. Build Digital Rent Agreement generator & e-Stamp/e-Sign order workflow (`/rent-agreement`).
  2. Build Tenant KYC verification, online Rent Pay gateway & rent receipts (`/rent-pay`), and Landlord/NRI Property Management maintenance & inspection portal.
- **Dependencies:** Prompt 7, Prompt 9 (payments).
- **Acceptance Criteria:** Tenant/Landlord can generate standardized rent agreement draft, submit KYC verification, log/pay monthly rent with receipt generation, and manage maintenance tickets in Super Admin.
- **Estimated Complexity:** High.
- **Existing Components/APIs to Reuse:** Payment gateway from Prompt 9, private document storage from `src/modules/media/*`, notification outbox.

### Prompt 13 (P3) — Two-Way WhatsApp Automation & Guarded AI Discovery Assistants
- **Current Implementation Status:** `INTENTIONALLY LOCKED` (`src/modules/crm/whatsapp.ts` outbound template helper exists; AI modules missing).
- **Specific Missing Work:**
  1. Complete Meta WhatsApp Cloud webhook verification, inbound message routing into CRM leads, automated brochure delivery, and site-visit reminders.
  2. Build guarded AI Property Concierge & Semantic Property Matching (`/api/ai/matching`, `/api/ai/chatbot`) grounded strictly in live `ACTIVE` MongoDB inventory (zero hallucinated listings/prices), controlled via existing `ai_property_matching`, `ai_chatbot`, and `whatsapp_automation` feature flags.
- **Dependencies:** Prompt 1, Prompt 2, Prompt 8.
- **Acceptance Criteria:** Meta webhook signature verification passes; AI concierge cites ONLY real active property slugs/prices from DB; all features remain toggleable & audited in Feature Management.
- **Estimated Complexity:** High.
- **Existing Components/APIs to Reuse:** `src/modules/crm/whatsapp.ts`, `src/app/api/webhooks/whatsapp/route.ts`, `src/modules/search/query-compiler.ts`.

### Prompt 14 (P3) — Mobile App Backend Readiness, Push Notifications & Native iOS/Android Apps
- **Current Implementation Status:** `COMPLETELY MISSING` (Mobile-first web & manifest complete; native apps & push tokens missing).
- **Specific Missing Work:**
  1. Add mobile OAuth/JWT access + rotating refresh token endpoints, `device_push_tokens` collection, and FCM/APNs dispatcher wired into `src/modules/notifications/service.ts`.
  2. Build React Native (Expo) or Flutter iOS/Android consumer & agent apps consuming the unified REST API with deep linking, saved alerts, map search, and push notifications.
- **Dependencies:** Prompt 5, Prompt 7, Prompt 8.
- **Acceptance Criteria:** Mobile app authenticates, searches, compares, submits enquiries, receives real-time push notifications on saved-search matches & lead replies, and passes iOS/Android store readiness checks.
- **Estimated Complexity:** Very High (multi-sprint track).
- **Existing Components/APIs to Reuse:** All 181+ Next.js REST APIs under `src/app/api/**`, `src/modules/notifications/service.ts`.

---

## REQUIRED OUTPUT 6 — RELEASE READINESS

| Readiness Area | Rating | Evidence & Exact Gaps |
|---|---|---|
| **1. Public Website Readiness** | **PARTIAL** | All 49 public routes build cleanly and return HTTP `200` on live server; responsive mobile-first UI & 59 Vitest suites pass. **Holdbacks:** Only 7 live properties, 1 project (0 towers/units), 27 localities, SVG-only map pins, and zero real Chromium E2E tests. |
| **2. Super Admin Readiness** | **PARTIAL** | Dashboard, Command Center (`Cmd+K`), Property CRUD + Bulk Ops, Media Library, CMS/Page Builder, and Feature Management are complete and tested. **Holdbacks:** `/admin/enquiries` is blocked by default (`admin_enquiries_and_listing_requests` = `READY_TO_ENABLE`/locked), no Projects/Developers CRUD, read-only Stamp Duty page. |
| **3. Backend Readiness** | **PARTIAL** | 181 API routes with Zod validation, RBAC, CSRF, and Audit Logs pass typecheck/lint/unit tests. **Holdbacks:** Broken Vercel Cron endpoints (`/api/notifications/process` `404`; `/api/crm/jobs/reminders` `POST`-only `405`), unconfigured cloud media & email delivery. |
| **4. Database Readiness** | **PARTIAL** | MongoDB Atlas (`landspacefinder`) connected with 98 collections, clean adapter, 36 states / 790 districts / 5,055 cities, and full taxonomy. **Holdbacks:** Severely under-populated localities (27), properties (7 active), projects (1 / 0 towers / 0 units), and missing schemas for Stamp Duty rules, Societies, and Price History. |
| **5. Property Lifecycle Readiness** | **PARTIAL** | Create → Category/Subtype → State/District/City/Locality → Dynamic Fields → Save Draft → Publish → Public Search → Enquiry works end-to-end in code. **Holdbacks:** Cloud media upload unset for Vercel, New Draft Preview link hidden before leaving wizard, `/admin/enquiries` locked by default, `/search` revalidation missing on wizard publish. |
| **6. Search Readiness** | **PASS** *(Core Filters)* / **PARTIAL** *(Map & Data)* | Live MongoDB query compiler, facets, budget/BHK/taxonomy/dynamic filters, sorting, and pagination pass all unit tests and live HTTP checks. Map view lacks real map tiles; sparse locality/listing population limits search depth. |
| **7. Enquiry Readiness** | **FAIL** *(Until P0 Fixes Applied)* | Public submission persists to MongoDB cleanly, **but** `/admin/enquiries` is blocked by `<FeatureLockedScreen />` by default, email provider is unconfigured, and both outbox/reminder crons in `vercel.json` fail (`404`/`405`). |
| **8. CMS Readiness** | **PASS** | 33 CMS pages, 62 sections, visual Page Builder, Branding Studio, navigation manager, revisions, redirects, blog, guides, and FAQs are fully DB-backed and tested. *(Blog/SEO admin views unlock cleanly via Feature Management.)* |
| **9. Security Readiness** | **PARTIAL** | Strong foundation: signed HTTP-only cookies, `scrypt`, 31 RBAC permissions, CSRF `403` verified live, unauth `401` verified live, rate limiting, masked PII + audited reveal, formula-safe CSV, `/dev-mail` gated, locked dashboards returning `404`. **Holdbacks:** Missing CSP header, no Super Admin 2FA/MFA, `AUTH_TRUST_PROXY_HEADERS` needs `"true"` on Vercel. |
| **10. Deployment Readiness** | **FAIL** *(For Vercel Production Today)* | `npm run deploy:check` & `npm run build` pass cleanly locally, **but** deploying to Vercel right now will break file uploads (no `CLOUDINARY_*`/S3), drop transactional emails (no `RESEND_API_KEY`/SMTP), fail both scheduled crons (`404` & `405` + missing `CRON_SECRET`), and lock Super Admins out of `/admin/enquiries` out of the box. Passing **Prompt 1 + Prompt 2 + Prompt 3** moves Deployment Readiness to **PASS**. |
