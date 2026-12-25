# Property25 — Complete Platform Feature Inventory

> **Release Audit Date:** 17 December 2026
> **Program Phase:** Final Grand Master Implementation Prompt 50/50
> **Architecture:** Next.js `15.5.29` (App Router, React `19.0.0`) · MongoDB Atlas + Mongoose `9.12.3` (`src/lib/db/mongoose-adapter.ts`) · Custom Opaque DB-Backed Sessions + Firebase Auth SDK · Razorpay `2.9.8` · Tailwind CSS `3.4.17`
> **Truthfulness Policy:** Every count and route below is derived directly from the live repository (`src/app/`, `src/modules/`, `src/lib/`). Zero unimplemented features are listed as functional.

---

## 1. Platform Surface & Route Footprint Summary

| Surface / Artifact | Verified Count | Primary Source Root |
|---|---:|---|
| Public Website Pages | `63` | `src/app/(public)/**/page.tsx` |
| Authenticated Role Dashboard Pages (Customer, Broker, Owner, Builder) | `69` | `src/app/dashboard/**/page.tsx` |
| Super Admin Enterprise Pages | `94` | `src/app/admin/**/page.tsx` |
| Backend API Route Handlers | `345` | `src/app/api/**/route.ts` |
| Automated Test Suites (Vitest) | `144` | `tests/*.test.{ts,tsx}` |
| Platform Feature Flags | `27` | `src/modules/features/registry.ts` |
| Broker OS Future Feature Registry | `25` | `src/lib/broker/broker-feature-registry.ts` |
| Owner Future Feature Registry | `38` | `src/lib/owner/owner-feature-registry.ts` |
| Super Admin Command Center Registry | `174` | `src/lib/admin/super-admin-feature-registry.ts` |

---

## 2. Public Website Feature Matrix

| Module / Capability | Key Routes | Classification | Verification Basis |
|---|---|---|---|
| **Homepage & Hero Search** | `/` | `VERIFIED FUNCTIONAL` | Live browser 8-viewport verification (`360px`–`1920px`), `0px` overflow, Vitest |
| **Property Search & Advanced Filters** | `/properties`, `/buy`, `/rent`, `/commercial`, `/plots`, `/pg-coliving`, `/api/properties/search` | `VERIFIED FUNCTIONAL` | Live browser search + API timing (`101.3 ms` warm median), Vitest (`phase11`–`phase15`) |
| **Intelligent Location Autocomplete & Pan-India Directory** | `/cities`, `/cities/[citySlug]`, `/states/[stateSlug]`, `/localities/[slug]`, `/api/locations/suggest` | `VERIFIED FUNCTIONAL` | `5,055` LGD cities/towns across `36` States & UTs, `Cache-Control` edge headers, Vitest (`phase20`) |
| **Property Detail Experience & Media Showcase** | `/property/[slug]`, `/api/properties/[slug]` | `VERIFIED FUNCTIONAL` | Live browser navigation (`118 ms` hover / `429 ms` direct), fullscreen gallery, specs, locality context, Vitest (`phase16`–`phase19`) |
| **Interactive Property Financial Calculators** | `/resources`, `/resources/emi-calculator`, `/resources/affordability-calculator`, `/resources/buying-cost-calculator`, `/resources/area-converter`, `/resources/rental-yield-calculator` | `VERIFIED FUNCTIONAL` | Live route checks (`200 OK`), state-wise stamp duty rules, Vitest (`phase23`) |
| **New Projects & Developer Profiles** | `/projects`, `/projects/[slug]`, `/builders/[slug]` | `VERIFIED FUNCTIONAL` | Live browser render (`277 ms`), Vitest (`phase21`) |
| **Commercial, Land & Category Discovery** | `/categories`, `/categories/[slug]`, `/commercial`, `/plots` | `VERIFIED FUNCTIONAL` | Live browser render (`2x2` non-wrapping INR budget tiles); minor P3 note: `Industrial` card uses neutral fallback header (`imageUrl: null`) |
| **Buyer Enquiry & Site Visit Request Flow** | `/property/[slug]` enquiry modal, `/api/enquiries` | `VERIFIED FUNCTIONAL` | Live browser modal check + consent validation + integration tests (`phase19`) |
| **Post Property Landing & 9-Step Listing Wizard** | `/post-property`, `/dashboard/*/properties/new` | `VERIFIED FUNCTIONAL` | Live desktop (`1440px`) + mobile (`390px`) render (`0px` overflow) + wizard tests (`phase24`, `listing-payments-rules`) |
| **₹25 Early-Access Promotional Popup & Registration** | Homepage / `/post-property` popup, `/api/early-access/*` | `VERIFIED FUNCTIONAL` | Live browser verification: `"No payment is being collected now"`, opt-in consent, validation, show-once dismissal (`early-access-*` tests) |
| **Editorial, Support & Legal Pages** | `/about`, `/contact`, `/help`, `/faq`, `/blog`, `/blog/[slug]`, `/guides`, `/guides/[slug]`, `/careers`, `/how-it-works`, `/privacy-policy`, `/terms-of-use`, `/cookie-policy`, `/disclaimer`, `/listing-policy`, `/grievance-redressal`, `/report-listing` | `VERIFIED FUNCTIONAL` | All routes return `200 OK` with safe JSON-LD (`serializeSafeJsonLd`); legal copy & official business contact channels require owner legal sign-off before commercial launch |
| **Technical SEO** | `/robots.txt`, `/sitemap.xml`, JSON-LD (`16` pages) | `VERIFIED FUNCTIONAL` | `269` public URLs in sitemap; zero `/admin`, `/dashboard`, or `/account` leaks; OWASP-safe JSON-LD escaping |

---

## 3. Authentication & Customer Account Features

| Module / Capability | Key Routes | Classification | Verification Basis |
|---|---|---|---|
| **Login, Register, Logout & Session Cookies** | `/login`, `/register`, `/api/auth/*` | `VERIFIED FUNCTIONAL` | Opaque DB-backed `httpOnly`/`sameSite: lax` cookies, CSRF origin check, open-redirect blocking (`safeRedirectPath`), Vitest (`auth`, `auth-routes`, `phase26`) |
| **Firebase Google Sign-In & Phone OTP** | `/login`, `/api/auth/firebase/*`, `/api/auth/otp/*` | `IMPLEMENTED BUT UNVERIFIED` (External Provider) | Code & tests pass; live SMS/Google sign-in requires production Firebase authorized domains & Brevo SMS/Twilio credentials |
| **Forgot / Reset Password & Account Settings** | `/forgot-password`, `/reset-password`, `/account/settings` | `VERIFIED FUNCTIONAL` | Tokenized reset flow, session revocation, notification & privacy preferences (`phase27`) |
| **Property Seeker Dashboard** | `/dashboard/buyer`, `/dashboard/tenant`, `/account/*` | `VERIFIED FUNCTIONAL` | Saved properties, saved searches, recently viewed, comparison, enquiry history, notification center (`phase28`) |

---

## 4. Broker Business Dashboard (`src/app/dashboard/broker/**`)

| Module / Capability | Key Routes | Classification | Verification Basis |
|---|---|---|---|
| **Executive Overview & Navigation Shell** | `/dashboard/broker` | `VERIFIED FUNCTIONAL` | Collapsible sidebar, `⌘K` search, KPIs, responsive mobile shell (`phase29`, `phase35`) |
| **Broker Lead CRM & Available Leads** | `/dashboard/broker/leads`, `/api/broker/leads` | `VERIFIED FUNCTIONAL` | Lead tables, filters, detail drawer, protected contact access (`phase30`, `401` unauthenticated denial verified live) |
| **Sales Pipeline, Kanban & Follow-Ups** | `/dashboard/broker/pipeline`, `/dashboard/broker/follow-ups` | `VERIFIED FUNCTIONAL` | Interactive pipeline stages, task reminders, call/WhatsApp intent logging (`phase31`) |
| **Broker Property Inventory & Batch Checkout** | `/dashboard/broker/properties`, `/api/listing-payments/*` | `VERIFIED FUNCTIONAL` | ₹25/listing (min 5) rules, draft/moderation tracking, Razorpay test HMAC flow (`phase32`, `listing-payments-rules`) |
| **Payments, Billing & Transaction History** | `/dashboard/broker/payments`, `/dashboard/broker/billing` | `VERIFIED FUNCTIONAL` (Test Mode) | Razorpay test mode + HMAC verification (`RAZORPAY_LIVE_MODE_APPROVED="false"` guard active; `phase33`) |
| **Broker Analytics & Conversion Funnel** | `/dashboard/broker/analytics` | `VERIFIED FUNCTIONAL` | Lead conversion funnel, property performance, expenditure reports (`phase34`) |
| **Broker Agency Team Management** | `/dashboard/broker/team` | `VERIFIED FUNCTIONAL` | Agency invitations, role matrix, member permissions (`broker-agency.test.ts`, `7/7` passed) |
| **Broker OS Future Capabilities (`25` Registry Items)** | `/dashboard/broker/upcoming/[featureId]` | `1 AVAILABLE` · `6 PARTIALLY IMPLEMENTED` · `18 LOCKED — COMING SOON` | Governed by `BROKER_FUTURE_FEATURE_REGISTRY` (`src/lib/broker/broker-feature-registry.ts`); zero fake unlocked controls (`phase34-1`, `phase35`) |

---

## 5. Property Owner Dashboard (`src/app/dashboard/owner/**`)

| Module / Capability | Key Routes | Classification | Verification Basis |
|---|---|---|---|
| **Owner Portfolio Overview & Console** | `/dashboard/owner`, `/api/owner/overview` | `VERIFIED FUNCTIONAL` | Photography-first cards, 30-day performance summary, attention banner (`phase36`, `phase40`, `401` denial verified live) |
| **Owner Property Lifecycle & Media Editor** | `/dashboard/owner/properties`, `/dashboard/owner/properties/[id]/edit` | `VERIFIED FUNCTIONAL` | ₹99/30-day self-owner listing flow, media gallery/cover picker, live preview, approval tracking (`phase37`) |
| **Buyer Enquiries & Site Visit Management** | `/dashboard/owner/enquiries`, `/dashboard/owner/visits` | `VERIFIED FUNCTIONAL` | Property-scoped enquiries, direct communication history, visit scheduling (`phase38`) |
| **Owner Performance Analytics & Payments** | `/dashboard/owner/analytics`, `/dashboard/owner/payments` | `VERIFIED FUNCTIONAL` (Test Mode) | Views/enquiries breakdown, renewals, transaction history (`phase39`) |
| **Owner Future Ecosystem (`38` Registry Items)** | `/dashboard/owner/upcoming/[featureId]` | `8 PARTIALLY IMPLEMENTED` · `30 LOCKED — COMING SOON` | Governed by `OWNER_FUTURE_FEATURE_REGISTRY` (`src/lib/owner/owner-feature-registry.ts`); locked Coming Soon modals (`phase39-1`, `phase40`) |

---

## 6. Super Admin Command Center (`src/app/admin/**`)

Governed by `SUPER_ADMIN_COMPLETE_REGISTRY` (`src/lib/admin/super-admin-feature-registry.ts`): **`174` registered panels across `23` categories** (`48` `AVAILABLE`, `25` `PARTIAL`, `101` `COMING_SOON`).

| Category Group | Total Panels | Available | Partial | Locked (Coming Soon) | Key Operational Routes |
|---|---:|---:|---:|---:|---|
| Platform Overview | 5 | 5 | 0 | 0 | `/admin` (Executive Dashboard) |
| User Management & Verification | 7 | 7 | 0 | 0 | `/admin/users`, `/admin/brokers`, `/admin/owners`, `/admin/builders`, `/admin/verifications` |
| Property Management & Moderation | 9 | 6 | 2 | 1 | `/admin/properties`, `/admin/properties/pending`, `/admin/properties/moderation` |
| Lead & Enquiry Management (Central CRM) | 6 | 3 | 3 | 0 | `/admin/crm`, `/admin/leads`, `/admin/enquiries`, `/admin/early-access` |
| Projects & Developers | 5 | 3 | 2 | 0 | `/admin/projects`, `/admin/developers` |
| Location Management | 6 | 5 | 1 | 0 | `/admin/locations` |
| Payments & Revenue | 9 | 3 | 3 | 3 | `/admin/monetization`, `/admin/payments`, `/admin/settings/listing-pricing` |
| Website CMS & Content | 9 | 8 | 1 | 0 | `/admin/cms`, `/admin/media`, `/admin/blog`, `/admin/faqs`, `/admin/banners` |
| Analytics & Reports | 7 | 0 | 3 | 4 | `/admin/analytics`, `/admin/reports` |
| Support & Moderation | 5 | 1 | 1 | 3 | `/admin/support`, `/admin/reports-moderation` |
| Administration & Security Governance | 8 | 6 | 2 | 0 | `/admin/security`, `/admin/audit-logs`, `/admin/settings`, `/admin/features` |
| **12 Advanced Enterprise Future Categories** *(AI Command Center, Marketing & Growth, Communication Center, Advanced CRM, Financial Operations, Trust & Safety, SEO Growth Intelligence, Advertising, Platform Infrastructure, Business Operations, Property Services, Product Intelligence)* | 98 | 1 | 7 | 90 | `/admin/coming-soon/[panelId]` (Locked with honest Coming Soon dialog & registry metadata) |
| **TOTAL** | **174** | **48** | **25** | **101** | **All verified via `bonus-super-admin-architecture` & `phase41`–`phase47` test suites** |

---

## 7. Platform Feature Flags (`src/modules/features/registry.ts` — `27` Flags)

- **Core Public & Super Admin Operations (`12` flags):** `public_website_core`, `admin_dashboard_auth`, `admin_feature_management`, `admin_property_management`, `admin_media_library`, `admin_website_cms`, `admin_enquiries_and_listing_requests`, `admin_categories_and_fields`, `admin_locations`, `admin_blog_guides_and_faqs`, `admin_branding_and_seo`, `admin_contact_and_essential_settings`.
- **Role Dashboards & Registration (`6` flags):** `buyer_dashboard`, `tenant_dashboard`, `owner_dashboard`, `broker_agency_dashboard`, `builder_dashboard`, `public_account_registration` (controlled via `PUBLIC_LAUNCH_MODE` and `/admin/features`).
- **CRM & Commercial Monetization (`4` flags):** `advanced_crm_modules`, `subscriptions_management`, `payments_and_checkout`, `advertisement_management`.
- **Future AI & Automation (`5` flags — Locked `COMING_SOON`):** `advanced_analytics`, `ai_property_matching`, `ai_chatbot`, `whatsapp_automation`, `ai_voice_calling`.

---

## 8. Blocked / External-Credential-Dependent Capabilities

| Capability | Classification | Dependency Required Before Production Activation |
|---|---|---|
| Production Cloud Media Uploads | `BLOCKED` (Env Credentials) | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (or AWS S3) + `ALLOW_LOCAL_MEDIA_STORAGE="false"` |
| Live Transactional Emails | `BLOCKED` (Env Credentials) | `EMAIL_PROVIDER="resend"`, `RESEND_API_KEY`, verified `EMAIL_FROM` domain |
| Automated Cron Workers (`/api/notifications/process`, `/api/crm/jobs/reminders`) | `BLOCKED` (Env Credentials) | `CRON_SECRET` (`>= 16` chars) configured in Vercel |
| Live Viewer SMS OTP | `BLOCKED` (Env Credentials) | `BREVO_API_KEY` + approved `BREVO_SMS_SENDER` (or Twilio Verify credentials) |
| Live Razorpay Real-Money Payments | `PERMISSION RESTRICTED` / `BLOCKED` | Explicit owner approval + `RAZORPAY_LIVE_MODE_APPROVED="true"` + `rzp_live_*` credentials + webhook secret |
| Commercial Production Map Tiles | `BLOCKED` (Commercial License) | Licensed `NEXT_PUBLIC_MAP_PROVIDER=maptiler|mapbox|custom` + API key (currently OSM dev fallback) |
