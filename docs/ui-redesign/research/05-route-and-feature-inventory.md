# 05 — Property25 Route, API & Feature Status Inventory

**Audit Basis:** Direct static source verification of `src/app/`, `src/modules/`, `src/models/`, and `src/lib/` (note: existing `docs/COMPLETE_ROUTE_INVENTORY.md` is stale from the earlier BhumiSetu phase and lists only 128 pages / 172 APIs).  
**Actual Verified Surface Area:** **223 `page.tsx`**, **6 `layout.tsx`**, **12 `error.tsx`/`global-error.tsx`**, **7 `not-found.tsx`**, **40 `loading.tsx`**, **345 API `route.ts`**, **2 `.well-known` routes**, **3 Next metadata routes** (`robots.ts`, `sitemap.ts`, `manifest.ts`), and **166 Mongoose models** (98 Prisma-adapted + 68 direct Mongoose schemas).

---

## 1. Public-Facing Customer Routes (53 `page.tsx` + 12 Auth + 2 Dev)

### 1.1 Core Marketplace & Search (5)
| Route | Source File | Functional Status | Data / Gate Dependency |
|---|---|---|---|
| `/` | `src/app/(public)/page.tsx` | **Active** (Backend-backed) | MongoDB properties, locations, projects, CMS `home`, FAQs; waitlist overlay if `PUBLIC_WAITLIST_MODE=true` |
| `/search` | `src/app/(public)/search/page.tsx` | **Active** (Backend-backed) | `searchActiveProperties()` & `searchActiveProjects()`, legacy `intent`-based query schema |
| `/properties` | `src/app/(public)/properties/page.tsx` | **Active** (Backend-backed) | `executeAdvancedPropertySearch()`, dynamic taxonomy, Leaflet/Supercluster map; **live SEO bug (`noindex` always true)** |
| `/property/[slug]` | `src/app/(public)/property/[slug]/page.tsx` | **Active** (Backend-backed) | `getPublicPropertyDetailBySlug()`, `restrictPropertyDetail()` photo/coord phone-gate for guests, CMS detail config |
| `/property/demo/[slug]` | `src/app/(public)/property/demo/[slug]/page.tsx` | **Static / Gated** | Static fixtures (`demo-details.ts`), gated by `isDemoPreviewEnabled()`, `noindex` |

### 1.2 Discovery Directories & Entity Profiles (14)
| Route Group | Routes | Functional Status | Data / Gate Dependency |
|---|---|---|---|
| Cities & Localities | `/cities`, `/cities/[citySlug]`, `/cities/[citySlug]/[localitySlug]` | **Active** (Backend-backed) | Pan-India LGD location dataset (5,055 cities/towns, 36 states/UTs); thin-doorway `noindex` guard when 0 inventory; 23/36 featured cities lack images |
| Categories | `/categories`, `/categories/[categorySlug]` | **Active** (Backend-backed) | Dynamic taxonomy (`PropertyCategoryDefinition` / `PropertyTypeDefinition`) with seed fallback |
| Projects & Developers | `/projects`, `/projects/[slug]`, `/developers`, `/developers/[slug]` | **Active** (0 live projects in prod DB) | MongoDB `Project`, `ProjectEngine`, `BuilderProfile`; admin editor gated by `ENABLE_ADMIN_PROJECT_MANAGEMENT` |
| Societies | `/societies`, `/societies/[slug]` | **Default-Deny Gated** | Locked unless `ENABLE_SOCIETY_ENGINE=true`; `societies` collection empty in earlier Atlas check |
| Public Seller Profiles | `/agency/[slug]`, `/broker/[publicIdentifier]`, `/owner/[publicIdentifier]` | **Active** (Backend-backed) | Live DB lookups returning `notFound()` when private/missing |

### 1.3 Compare Tools, Calculators & Editorial (26)
| Route Group | Routes | Functional Status | Data / Gate Dependency |
|---|---|---|---|
| Compare Tools (2) | `/compare`, `/localities/compare` | **Active** | `/api/properties/compare` (max 4, `localStorage` persisted), `/api/localities/intelligence` |
| Calculators (11) | `/resources`, `/resources/{emi-calculator,affordability-calculator,down-payment-calculator,buying-cost-calculator,stamp-duty-calculator,area-converter,rental-yield-calculator,home-loan-comparison}`, `/tools`, `/tools/[slug]` | **Active** (7 pure client math + 1 API-backed) | `stamp-duty-calculator` calls `/api/calculators/stamp-duty/estimate` (3 verified static states `MH`, `KA`, `DL` unless `ENABLE_STAMP_DUTY_DB_ENGINE=true`); `/tools*` permanently redirect to `/resources*` |
| Editorial, Help & Support (13) | `/[slug]` (CMS dynamic + redirects), `/blog`, `/blog/[slug]`, `/blog/category/[slug]`, `/blog/tag/[slug]`, `/guides`, `/guides/[slug]`, `/help`, `/help/[slug]`, `/faq`, `/contact`, `/support`, `/report-listing` | **Active** (DB CMS + seeded fallbacks) | Write endpoints (`POST /api/support/tickets`, `/api/website/help-feedback`) return HTTP 423 while `PUBLIC_WAITLIST_MODE=true` |

### 1.4 Posting, Pricing, Auth & Rollout-Gated Verticals (22)
| Route Group | Routes | Functional Status | Data / Gate Dependency |
|---|---|---|---|
| Posting & Pricing (3) | `/post-property`, `/pricing`, `/checkout/[purchaseId]` | **Mode-Dependent** | `/post-property` has 3 modes (Waitlist locked, PublicLaunch request form, Full `PropertyPostingWizard`). `/pricing` shows ₹25 Broker / ₹99 Owner summary; `/checkout/[purchaseId]` gated by commercial monetization flag |
| Auth & Onboarding (12) | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/complete-profile`, `/account/access-review`, `/account/restricted`, `/broker/login`, `/broker/onboarding`, `/broker/status`, `/admin/sign-in` | **Waitlist-Gated on Prod** (except `/admin/sign-in`) | Live Vercel redirects `/login`, `/register`, `/broker/onboarding` → `/?register=1` while `PUBLIC_WAITLIST_MODE=true` |
| Rollout-Gated Verticals (5) | `/home-loans`, `/home-loans/apply`, `/home-loans/applications/[id]`, `/market-intelligence/trends`, `/market-intelligence/valuation` | **Hard-Locked in Prod** | Hard-disabled in `production` / `isPublicLaunchMode()` via `rollout-gate.ts` |
| Dev Utilities (2) | `/design-system`, `/dev-mail` | **Dev-Only** | Return `notFound()` in production |

---

## 2. Role Dashboards (65 `page.tsx`: 38 Shared/Buyer/Owner/Tenant/Builder + 27 Broker)

All `/dashboard/*` routes sit behind `src/app/dashboard/layout.tsx`, which returns `notFound()` for non-admins during `isPublicLaunchMode()`, redirects admins to `/admin`, redirects Owner+Broker role conflicts to `/account/access-review`, and **currently redirects `BUYER` and `TENANT` active roles to `/properties`**.

| Portal | Route Count | Key Routes | Functional Status |
|---|---|---|---|
| **Broker & Agency** (`/dashboard/broker/**`) | **27** | Overview, `analytics`, `views`, `leads`, `leads/[id]`, `properties`, `properties/new`, `properties/[id]{,/edit,/preview,/analytics}`, `pending-approvals`, `listing-checkout`, `payments`, `payments/[id]`, `payment-success`, `payment-failed`, `agency`, `agency/{team,invitations,assignments}`, `profile`, `verification`, `notifications`, `settings`, `support`, `inbox` *(WhatsApp AI gated)* | **Backend-Complete** (gated by `broker_agency_dashboard` flag + `PUBLIC_LAUNCH_MODE=false`) |
| **Property Owner** (`/dashboard/owner/**`) | **16** | Overview, `properties`, `properties/new` (→ `/post-property`), `properties/[id]{,/edit,/analytics}`, `enquiries`, `notifications`, `profile`, `settings`, `listing-checkout`, `payments`, `payments/[id]`, `payment-success`, `payment-failed`, `rentals` *(Rental module gated)* | **Backend-Complete** (gated by `PUBLIC_LAUNCH_MODE=false`) |
| **Shared Account** (`/dashboard/**`) | **10** | `/dashboard` (role router), `profile`, `settings`, `settings/notifications`, `sessions`, `notifications`, `support`, `billing` *(monetization gated)*, `properties/[id]/{edit,preview}` | **Backend-Complete** (blocked for `BUYER`/`TENANT` by `dashboard/layout.tsx:26`) |
| **Builder / Developer** (`/dashboard/builder/**`) | **7** | Overview, `projects`, `projects/[id]`, `properties`, `leads`, `team`, `profile` | **Backend-Complete** (gated by `builder_dashboard` flag) |
| **Buyer & Tenant** (`/dashboard/{buyer,tenant}/**`) | **5** | `buyer`, `buyer/saved-properties`, `buyer/enquiries`, `tenant`, `tenant/rentals` *(Rental module gated)* | **Partially Blocked by Layout Redirect** (`dashboard/layout.tsx:26` redirects `BUYER`/`TENANT` out of `/dashboard/*`) |

---

## 3. Super Admin Console (`/admin/**` — 91 `page.tsx`, excl. `/admin/sign-in`)

| Admin Domain | Route Count | Status |
|---|---|---|
| Core Operations, Users, Brokers, Owners, Agencies, Verifications, Features, Audit Logs, Performance | 11 | **Active** |
| Properties, Moderation, Bulk Import/Export, Categories, Field Configs, Locations, Search Filters, Listing Pricing | 12 | **Active** *(Note: admin listing-pricing unit amount currently ignored by hardcoded `LISTING_FEES`)* |
| Website CMS, Branding Studio, Pages, Search/Detail/Posting/Dashboard CMS Configs, Blog/Editorial, Media, SEO | 26 | **Active** |
| CRM Enquiries, Leads, Prospects, Early Access Campaign, Site Visits, CRM Settings, Support Tickets | 7 | **Active** |
| Notifications (Overview, Templates, Logs, Queue, Settings) & Stamp Duty Rules | 7 | **Active** *(Stamp Duty DB editor gated by `ENABLE_STAMP_DUTY_DB_ENGINE`)* |
| Projects, Developers & Societies Admin | 9 | **Env-Gated** (`ENABLE_ADMIN_PROJECT_MANAGEMENT`, `ENABLE_SOCIETY_ENGINE`) |
| Future Commercial Consoles (Billing/Plans/Ads, Home Loans, Rentals, Market Intel, WhatsApp/AI) | 19 | **Hard-Locked in Prod** via module rollout gates |

---

## 4. API & Data Architecture Summary (345 APIs, 166 Models)

| Domain | API Routes | Primary Models / Engines |
|---|---|---|
| Admin APIs (`/api/admin/**`) | 133 | Users, Properties, Taxonomy, Locations, Search Config, Projects, CMS, Media, SEO, CRM, Early Access, Notifications, Billing, Loans, Rentals |
| Broker & Agency (`/api/broker/**`) | 25 | `Organization`, `OrganizationMembership`, `Lead`, `LeadNote`, `LeadFollowUp`, `SiteVisit`, `PropertyAssignment` |
| Account, Profile, Saved, Phone (`/api/account/**`) | 24 | `User`, `UserProfile`, `SavedProperty`, `SavedSearch`, `AccountPhoneChallenge`, `UserProspect`, `UserInterest` |
| Builder Portal (`/api/builder/**`) | 18 | `Project`, `ProjectPhase`, `Tower`, `UnitConfiguration`, `Unit`, `ProjectConstructionUpdate` |
| Media & Private Delivery (`/api/media/**`, `/api/property-{media,assets}/*`) | 17 | `MediaAsset`, `MediaFolder`, `MediaTag`, `PropertyMedia`, Cloudinary/S3/Local proxy |
| Commercial Billing, Ads & Listing Payments | 22 | `ListingPricing`, `ListingBatch`, `ListingOrder`, `ListingPeriod`, `OwnerListingEntitlement` + rollout-gated `CommercialPlan`/`Purchase` |
| Auth, Public Discovery, Search, Locations, Projects, Compare | 36 | `AuthenticationSession`, `Property`, `City`/`Locality` (2dsphere), `SearchFilterConfiguration`, `SearchPreset` |
| Owner Portal, Enquiries, Early Access, Notifications, Support, Mobile | 36 | `Enquiry`, `EarlyAccessLead`, `Notification`, `NotificationOutboxEvent`, `SupportTicket`, `MobileDeviceToken` |
| Rollout-Gated Verticals & Webhooks (Loans, Rentals, Market Intel, WhatsApp AI) | 34 | `LoanApplication`, `RentalTenancy`, `PropertyPriceSnapshot`, `WhatsappConversation`, Razorpay/Meta webhooks |

---

## 5. Confirmed Limitations, Placeholders & Live Bugs Found in Source

1. **Live SEO Bug (`src/modules/seo/service.ts:735-750`):** `Boolean(filters.furnishing || ...)` evaluates truthy on empty arrays `[]`, causing `/properties` to emit `noindex, follow` unconditionally.
2. **Duplicated Metadata Suffix:** 25+ public pages export plain strings ending with `| property25` inside a layout using `template: "%s | property25"`, rendering `| property25 | property25`.
3. **Config Override Bugs:** `getListingPricing()`/`createListingOrder()` ignore DB `unitAmountPaise` in favor of hardcoded `LISTING_FEES` (`2500`/`4900`/`9900`/`14900` paise); `getEarlyAccessCampaignConfig()` overwrites DB `displayDelayMs` (`5000ms`) and `repeatFrequencyDays` (`0`).
4. **Missing Registry-Referenced Routes:** `/admin/automation/voice-calling`, `/api/automation/voice/**`, `/api/ai/matching/**`, `/api/ai/chatbot/**` appear in `src/modules/features/registry.ts` but do not exist in `src/app/`.
5. **Unimplemented Sub-Gates:** Private loan document vault, ML valuation, rental KYC upload, live rent collection, live WhatsApp broadcast dispatch, mobile push delivery, and Super Admin TOTP enrollment UI remain intentionally disabled (`return false`).
6. **External Integration Verification Pending:** Live end-to-end acceptance has not yet been executed against production Razorpay webhooks, Brevo SMS OTP, Firebase Google OAuth popup, or Cloudinary/S3 private delivery.
