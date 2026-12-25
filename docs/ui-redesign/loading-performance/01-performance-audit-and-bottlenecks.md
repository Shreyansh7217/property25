# Property25 — Performance Audit, Root-Cause Bottlenecks & Baseline Measurements

**Phase:** Global Loading System, Instant Navigation Feedback & Performance Optimization (Post-Prompt 15 / Pre-Prompt 16)
**Application:** Property25 (Next.js 15.5.29 App Router, React 18.3, Tailwind CSS 3.4, Prisma / PostgreSQL)
**Audit Date:** December 15, 2026
**Scope:** Public-facing customer discovery, search-to-PDP transitions, property details rendering, and global navigation feedback.

---

## 1. Executive Audit Summary

Before modifying any production code, we audited the live Next.js App Router rendering pipeline, server data fetchers, client navigation triggers, and browser-measured timings for `Property25` on a local production build (`npm run build && next start`) connected to the live database.

Clicking a property card from Search Results or the Homepage previously exhibited a **~1.90s delay** on normal broadband (**~2.14s** on throttled Slow 3G) with **zero immediate visual feedback**—no route progress bar, no pending click state on the clicked card or CTA button, and delayed skeleton transitions.

Five concrete architectural bottlenecks accounted for both the raw latency and the perceived unresponsiveness.

---

## 2. Investigated Architecture & Five Concrete Root Causes

### Root Cause 1: Zero Global Route Progress & Zero Immediate Click Feedback
- **Files inspected:**
  - `src/app/layout.tsx`
  - `src/app/(public)/layout.tsx`
  - `src/components/property/property-card.tsx`
  - `src/components/search/hero-search.tsx`
- **Finding:** Clicking a `PropertyCard` image, title, or `View Details` link triggered a silent Next.js transition with no top-of-viewport progress indicator, no active/pending card visual feedback, no duplicate-click protection, and no pending spinner on the Save/Wishlist toggle or Homepage Hero `Search` button.
- **Compounding factor (`force-dynamic` layout):** Because `src/app/(public)/layout.tsx` exports `dynamic = "force-dynamic"`, Next.js waits for the initial streamed server response before swapping into route `loading.tsx`. Under high RTT or Slow 3G, customers stared at an unchanged page for 350ms–1,000ms+ unless client-side feedback fired immediately on click.

### Root Cause 2: Three Sequential Fallback DB Queries for Related Properties Blocking PDP Render
- **Files inspected:**
  - `src/modules/properties/detail-service.ts` (`getRelatedPropertiesForDetail`)
  - `src/app/(public)/property/[slug]/page.tsx` (`PropertyDetailPage`)
- **Finding:** `getRelatedPropertiesForDetail()` ran up to **3 sequential Prisma queries** (`primaryMatches` in city + price band → `cityFallback` → `categoryFallback`). Worse, `PropertyDetailPage` awaited `getRelatedPropertiesForDetail` inside the top-level `Promise.all(...)` before returning any primary property HTML—meaning the hero, gallery, price, and contact panel were blocked waiting on below-the-fold "Similar Properties".

### Root Cause 3: Uncached, Non-Memoized Static Metadata & Platform Settings Queries
- **Files inspected:**
  - `src/app/(public)/property/[slug]/page.tsx` (`generateMetadata` + `PropertyDetailPage`)
  - `src/modules/crm/settings-service.ts` (`getCrmPlatformSettings`)
  - `src/modules/properties/detail-service.ts` (`getPublishedPropertyDetailCmsConfig`, `getPublishedContactAdvertiserCmsConfig`)
- **Finding:**
  - `getPublishedPropertyDetailCmsConfig`, `getPublishedContactAdvertiserCmsConfig`, and `getCrmPlatformSettings` were not wrapped in `React.cache()`, causing duplicate work across metadata/page rendering boundaries.
  - `getCrmPlatformSettings()` executed a fresh remote DB lookup on every PDP visit despite platform CRM settings changing only when an admin updates them.

### Root Cause 4: Uncached 5-Level Deep Property Field Schema Prisma Join on Every PDP Load
- **Files inspected:**
  - `src/modules/taxonomy/service.ts` (`getPropertyFieldSchema`)
- **Finding:** Every property detail load executed a multi-table `propertyTypeDefinition` → `fieldGroups` → `fields` → `options` join against the remote database to render structured specification groups, even though taxonomy definitions are static between admin updates.

### Root Cause 5: Missing Data-Saver-Aware Prefetching & Flat Pulse Skeletons
- **Files inspected:**
  - `src/components/property/property-card.tsx`
  - `src/components/ui/skeleton.tsx`
  - `src/components/ui/skeleton-patterns.tsx`
  - `src/app/(public)/property/[slug]/loading.tsx`
  - `src/app/(public)/properties/loading.tsx`
  - `src/app/(public)/search/loading.tsx`
- **Finding:**
  - Property cards had no intentional hover/keyboard-focus route prefetching respecting `navigator.connection.saveData` or `2g`/`slow-2g` connections.
  - Skeletons used plain `animate-pulse` gray boxes rather than restrained GPU shimmer matching the actual Property25 card, search workspace, and PDP geometry, and there was no standardized `LoadingButton`, `InlineLoader`, `ImageLoadingPlaceholder`, `DelayedLoadingBanner`, or `LoadingErrorState` library.

---

## 3. Empirical Baseline Measurements (Before Changes)

Measured on the untouched Phase 15 production build (`next start` on `http://localhost:3098`) using headless Chromium Playwright (`1440x900` desktop) targeting live property route `/property/lodha-world-towers-worli-mumbai`:

| Scenario | Metric | Baseline Value | Feedback Observed |
|---|---|---:|---|
| **Normal Broadband: Search → PDP** | `urlChangedMs` | 102 ms | `hasProgressBar = false` |
| **Normal Broadband: Search → PDP** | `h1ReadyMs` (PDP visible) | **1,895 ms** | `hasPendingCardFeedback = false` |
| **Normal Broadband: Homepage → PDP** | `urlChangedMs` | 101 ms | `hasProgressBar = false` |
| **Normal Broadband: Homepage → PDP** | `h1ReadyMs` (PDP visible) | **1,896 ms** | `hasPendingCardFeedback = false` |
| **Slow 3G (`400ms` RTT, `500kbps`): Search → PDP** | `urlChangedMs` | 346 ms | `hasProgressAt250ms = false` |
| **Slow 3G (`400ms` RTT, `500kbps`): Search → PDP** | `h1ReadyMs` (PDP visible) | **2,137 ms** | Dead static UI at 250ms |
| **Direct PDP (Cold / First Load)** | `ttfbMs` / `domContentLoadedMs` / `totalWallMs` | 66 ms / 1,188 ms / 1,244 ms | — |
| **Direct PDP (Warm Load)** | `ttfbMs` / `domContentLoadedMs` / `totalWallMs` | 107 ms / 1,274 ms / 1,317 ms | — |

### Baseline Visual Evidence
- [baseline-slow3g-click-250ms.png](./screenshots/baseline/baseline-slow3g-click-250ms.png): Captured 250ms after clicking a property card on Slow 3G before changes — confirms no top route progress bar, no pending button/card indicator, and a completely static screen while waiting on the remote database.

---

## 4. Non-Regression Constraints Preserved

All optimizations strictly preserve:
- Every existing URL route (`/`, `/properties`, `/search`, `/property/[slug]`, `/projects`, `/cities`, dashboards, API routes).
- Database schema and API response contracts (zero schema or API payload changes).
- Privacy/authentication/RBAC boundaries (no private contact details or paid advertiser data prefetched).
- Unlocked public browsing and one-time ₹25 promotional popup rules.
- Approved Property25 brand palette (`#6B0F29`, `#2F4A64`, `#D5D9DD`, `#F8F4EA`, `#1E2936`).
