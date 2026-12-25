# Property25 — Phase 49 Technical QA, Performance Optimization, Security Hardening & E2E Report

> **Program Phase:** Ultimate Master Implementation Prompt 49/50
> **Date:** 17 December 2026
> **Architecture:** Next.js `15.5.29` (App Router, React `19.0.0`, Tailwind CSS `3.4.17`) · MongoDB Atlas via Mongoose `9.12.3` (`src/lib/db/mongoose-adapter.ts`) · Custom Opaque DB-Verified Session Cookies + Firebase Auth Client SDK · Razorpay `2.9.8` · Vitest `3.0.6` · Playwright `1.65.1`
> **Brand & Scope Discipline:** Preserved 100% of Prompt 48 visual refinements, approved 5-color Property25 palette, original logo, locked future feature registries, and all backend/payment/auth contracts. Zero destructive production operations, zero real payments/refunds, zero unauthorized git commits/pushes.

---

## A. BASELINE & ENVIRONMENT

- **Test Environment:** Node.js `v20.20.2`, macOS, Chromium `159.0.8154.6`, Next.js production server (`next start`, `NODE_ENV=production`) backed by live dev/staging MongoDB Atlas inventory (`5` active published residential listings across Mumbai, Bangalore, Gurgaon, Noida; `5,055` pan-India LGD cities/towns; `269` sitemap URLs).
- **Network Profiles:** Localhost unthrottled (to isolate server/DB/JS bottlenecks cleanly) + Emulated Slow 3G (`400 kbps` down/up, `400ms` RTT via Chrome DevTools Protocol).
- **Baseline Raw Telemetry:** [`baseline-metrics.json`](./baseline-metrics.json)
- **After-Optimization Raw Telemetry:** [`after-metrics.json`](./after-metrics.json)

---

## B. PERFORMANCE FINDINGS, ROOT CAUSES & BEFORE-VS-AFTER MEASUREMENTS

### Root Causes Identified for Slow Property Detail Opening & Marketplace APIs
1. **Sequential MongoDB Atlas Round-Trips in `src/lib/db/mongoose-adapter.ts` (`P1`):**
   - `AUTHORIZATION_MODELS` (`User`, `Organization`, `BusinessVerification`, `AuthenticationSession`, `RoleAssignment`, `OrganizationMembership`) correctly disable cross-request caching (`ttlMs = 0`) so revocations/role changes apply immediately, but previously lacked **query-scoped** deduplication. Combined with sequential `for..of await` inside `findMany`, `projectDoc`, `preloadWhereRelationMaps`, and `resolveRelationProjection`, a single 12-row search or `DETAIL_PROPERTY_INCLUDE` query issued 12–60+ sequential MongoDB Atlas round trips (~30ms RTT each -> `378–512ms` per API call).
   - High-read reference collections (`Locality`, `SubLocality`, taxonomy definitions, `StampDutyRule`) were excluded from `REFERENCE_MODELS` (re-scanning every 2.5s), and empty collections (`docsById.size === 0`) bypassed TTL caching entirely.
2. **Blocking Uncached Locality Intelligence on Property Detail SSR (`P1`):**
   - `src/app/(public)/property/[slug]/page.tsx` awaited uncached `getPropertyLocalityContextSummary(property.location)` after fetching the property, running another 60-row `PUBLIC_PROPERTY_INCLUDE` query before completing SSR (`~450ms` extra).
3. **Background RSC Prefetch Storm on Property Cards & Detail Page (`P2`):**
   - Default `prefetch={true}` `<Link>` elements on `PropertyCard` and secondary links inside `PropertyDetailHero` / `PropertyMediaShowcase` (`/login`, `/register`, `/resources/emi-calculator`, `/resources/buying-cost-calculator`) fired up to 7 concurrent background RSC fetches during navigation.
4. **Mismatched Compound Index Field Names & Missing Cache Invalidation (`P2`):**
   - `src/models/registry.ts` indexed non-existent `purpose` and `cityId` fields on `Property` instead of `transactionType` and `locationId`, and lacked compound indexes for `ownerId`/`organizationId`/`locationId` and `Enquiry`/`Lead`/`AuditLog` dashboards.
   - Property mutations (`admin-service.ts`, `admin-detail-service.ts`, `posting-service.ts`) did not call `invalidatePublicMarketplaceCache({ tags: [PUBLIC_CACHE_TAGS.PUBLIC_PROPERTIES] })`.
   - `/api/locations/suggest` lacked public `Cache-Control` headers.

### Measured BEFORE vs AFTER Results (Synthetic Lab Measurements — Localhost `next start` + MongoDB Atlas)

| Metric / Journey | BEFORE | AFTER | Measured Delta |
|---|---|---|---|
| **Property Search API** (`/api/properties/search?limit=12`, 3-run median) | `512.4 ms` (`540.6 / 507.1 / 512.4`) | **`101.3 ms`** (`177.5 / 73.7 / 101.3`) | **−80.2% (5.1× faster)** |
| **Public Property Detail API** (`/api/properties/[slug]`, 3-run median / warm) | `378.0 ms` (`715.6 / 353.6 / 378.0`) | **`188.0 ms`** median / **`103.4 ms`** warm | **−50.3% median · −72.6% warm** |
| **Search Card → Detail (350ms Hover Prefetch, `h1VisibleMs`)** | `855 ms` (`5` transition reqs) | **`118 ms`** (`1` transition req) | **−86.2% (7.2× faster)** |
| **Homepage Card → Detail (0ms Hover Click, `h1VisibleMs`)** | `903 ms` (`16` transition reqs) | **`429 ms`** (`11` transition reqs) | **−52.5% (2.1× faster)** |
| **Property Detail Direct Warm (`dclMs` / `loadMs`)** | `1,135 ms` / `1,139 ms` | **`663 ms`** / **`666 ms`** | **−41.5% faster** |
| **Property Detail JS Transfer & Requests (`1440px`)** | `1,200.6 KB` (`58` reqs) | **`1,170.0 KB`** (`51` reqs) | **−30.6 KB JS · −7 reqs** |
| **Homepage Warm (`1440px`: TTFB / Load / LCP / CLS)** | `600 ms` / `736 ms` / `756 ms` / `0` | **`88 ms`** / **`316 ms`** / **`260 ms`** / **`0`** | **TTFB −85.3% · Load −57.1% · LCP −65.6%** |
| **Homepage Cold (`1440px`: TTFB / Load / LCP / CLS)** | `438 ms` / `824 ms` / `728 ms` / `0` | **`211 ms`** / **`577 ms`** / **`480 ms`** / **`0`** | **TTFB −51.8% · Load −30.0% · LCP −34.1%** |
| **Post Property (`1440px`: Load / LCP)** | `507 ms` / `512 ms` | **`257 ms`** / **`264 ms`** | **−49.3% faster** |
| **Projects (`1440px`: Load / LCP)** | `359 ms` / `376 ms` | **`277 ms`** / **`256 ms`** | **−22.8% / −31.9% faster** |
| **Slow 3G Property Click (`feedbackDetectedMs` / `urlChangedMs` / `h1VisibleMs`)** | `60 ms` / `594 ms` / `1,386 ms` | **`72 ms`** / **`591 ms`** / **`1,385 ms`** (`2` reqs) | **Immediate `<75ms` feedback, 0 blank screen** |
| **Location Suggest API** (`/api/locations/suggest?q=mum`) | No `Cache-Control` | **`public, s-maxage=120, stale-while-revalidate=600`** (`206.4 ms` uncached origin) | **Edge & browser cacheable** |

> **Honest Measurement Note:** Real-user field Core Web Vitals (CrUX / RUM) are not yet available in this local test environment and are reported strictly as synthetic lab benchmarks (`LCP`, `CLS`, `TTFB`, `h1VisibleMs`). `INP` requires sustained real-user interaction traces and is labeled `Not measured (lab-only)`. Cold-start first queries to remote MongoDB Atlas still exhibit network jitter (`Property Search 1440` cold load hit an Atlas jitter spike of `2,812 ms` on one unprimed run while warm API measured `73.7–101.3 ms`).

---

## C. SECURITY HARDENING & OWASP AUDIT

| ID | Severity | Finding | Resolution & Verification Status |
|---|---|---|---|
| **SEC-1** | **P1** | **Unescaped JSON-LD `<script>` Injection Surface (OWASP Stored-XSS):** 11 public pages emitted raw `JSON.stringify(...)` inside `dangerouslySetInnerHTML`, and 5 others escaped only `<` without `>`, `&`, `\u2028`, `\u2029`. | **Fixed and retested:** Added `serializeSafeJsonLd` in `src/modules/seo/structured-data.ts` and updated all **16** public JSON-LD pages. Guarded permanently by `tests/phase49-performance-security-qa.test.tsx`. |
| **SEC-2** | **P2** | **Missing `Cross-Origin-Opener-Policy` Header:** `next.config.ts` emitted `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, and `CSP-Report-Only`, but lacked `COOP`. | **Fixed and retested:** Added `Cross-Origin-Opener-Policy: same-origin-allow-popups` (compatible with Firebase Auth & Razorpay Checkout popups). |
| **SEC-3** | **P2** | **Robots / Private Path Crawling Hygiene:** `robots.ts` omitted `/account/`, `/complete-profile`, `/design-system/`, and `/broker/{login,onboarding,status}`; `sitemap.ts` lacked prefix guards on CMS slugs. | **Fixed and retested:** Tightened both `robots.ts` and `sitemap.ts`; verified `/sitemap.xml` emits `269` public URLs with zero `/admin`, `/dashboard`, or private `/account/` routes. |
| **SEC-4** | **Verified** | **Server-Side Auth, RBAC, Payment HMAC & Media Protection:** Verified `httpOnly`/`sameSite: lax`/production `secure` opaque session cookies, zero `NEXT_PUBLIC_*` secret leaks, open-redirect blocking via `safeRedirectPath`, magic-byte + MIME upload validation, `timingSafeEqual` HMAC verification on private media tokens and Razorpay webhooks/payments, middleware blocking `/_next/image` proxy bypass (`403`), showroom `404` in production, and live `401`/`403` denials across all 8 tested Admin/Owner/Broker/Payment/Webhook endpoints. | **Passed** |
| **SEC-5** | **Unresolved Dependency Risks (Disclosed)** | `npm audit --omit=dev` reports **9 advisories** (3 moderate, 6 high): `mongodb` OIDC host confusion (`GHSA-c5cf-gf4q-92vj`, non-OIDC Atlas URI unaffected; fixable via `mongoose`/`mongodb` minor update), `next` nested `postcss <=8.5.22` (requires breaking `next@16`), and `zod <4.6.6` (requires breaking `zod@4`). | **Documented (not force-upgraded to avoid breaking framework/schema migrations).** |
| **SEC-6** | **Limitation (Disclosed)** | `Content-Security-Policy` runs in `Report-Only` mode until `CSP_ENFORCE=true` is enabled in production hosting after verifying zero CSP reports from Razorpay/Firebase/Cloudinary; `HSTS` activates only when `VERCEL_ENV=production` or `NEXT_PUBLIC_APP_ENV=production`. | **Documented for Prompt 50 deployment readiness.** |

---

## D. FUNCTIONAL, E2E, RESPONSIVE & ACCESSIBILITY QA

- **Public Website E2E:** **Passed** — Homepage → Search (`15` property links, `0` errors), Property Card → Detail (immediate click, hover prefetch, rapid double-click concurrency, Slow 3G), Back & Re-open (`77–107 ms`), **21/21** core public routes return HTTP `200` with valid `<h1>`, `0` console/page errors.
- **₹25 Registration Campaign:** **Passed** — Verified `₹25` offer display, `"No payment is being collected now"` disclosure, Privacy Policy & Terms consent links, empty-submit validation without false success, clean close, and persistent show-once suppression on reload.
- **Broker, Owner, Customer & Super Admin Dashboards + Locked Registries:** **Passed** via automated suites (`phase28`, `phase34-1`, `phase35`, `phase39-1`, `phase40`, `bonus-super-admin-architecture`, `phase41`–`phase47`) confirming server-side RBAC isolation, financial/monetization rules, `174` Super Admin panels, `38` Owner locked features, and Broker locked features remain intact. *(Live authenticated interactive browser sessions with seeded broker/owner/admin credentials were not mutated against the shared Atlas DB — verified via integration/unit suites + showroom renders.)*
- **Responsive Matrix (`Chromium`):** **Passed** across all **8 viewports** (`360`, `390`, `430`, `768`, `1024`, `1280`, `1440`, `1920`) with `0px` horizontal overflow. *(Firefox and WebKit Playwright binaries are not installed in this local environment -> `Not tested`.)*
- **Accessibility:** **Passed** on `/`, `/properties`, `/property/[slug]`, and `/login` (`lang="en-IN"`, single `<h1>`, `<main>` landmark, `0` images missing `alt`, `0` unnamed buttons, keyboard `Tab` focus verified, WCAG AA token ratios verified mathematically in `design-system.test.tsx`). *(Automated + keyboard spot checks only — not a formal full WCAG 2.2 AA legal certification.)*

---

## E. ISSUE LOG & AUTOMATION SUMMARY

- **New Regression Suite:** `tests/phase49-performance-security-qa.test.tsx` (`7/7` tests passing)
- **Automated Regression Battery:** **24/24 suites** verified (including `phase49`, `phase48`, `phase47`–`phase41`, `bonus-super-admin-architecture`, `phase40`, `phase35`, `phase34-1`, `phase28`, `phase16`, `phase11`, `global-loading-system`, `early-access-*`, `listing-payments-rules`, `auth`, `auth-routes`, `design-system`, `ui08-production-readiness`).
- **Pre-Existing Unrelated Repo Drift (Disclosed Separately):** `tests/feature-lock-management.test.tsx:303` (legacy `"Admin Dashboard"` label) and `tests/broker-agency.test.ts:884` (hardcoded `2026-11-15` seed date).
- **Recommended Final Actions for Prompt 50 (Launch Readiness):**
  1. Enable `CSP_ENFORCE=true` after collecting clean production CSP report-only telemetry across Razorpay, Firebase, and Cloudinary.
  2. Plan controlled upgrades for `mongodb` (`npm audit fix`) and evaluate `next@16` / `zod@4` migration roadmap post-launch.
  3. Install Firefox & WebKit Playwright engines in CI for automated cross-browser regression gating, and run `npm run preflight:prod` + `npm run audit:property25` prior to production cutover.
