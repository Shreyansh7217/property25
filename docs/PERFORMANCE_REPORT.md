# Property25 — Platform Performance & Optimization Report

> **Audit Date:** 17 December 2026
> **Program Phases:** Prompt 15.1 (Global Loading & Instant Click Feedback), Prompt 49 (DB, Cache & Navigation Optimization), Prompt 50 (Final Release Validation)
> **Raw Telemetry Artifacts:** [`baseline-metrics.json`](./ui-redesign/phase-49-technical-qa/baseline-metrics.json) · [`after-metrics.json`](./ui-redesign/phase-49-technical-qa/after-metrics.json) · [`phase-49-technical-qa-report.md`](./ui-redesign/phase-49-technical-qa/phase-49-technical-qa-report.md)

---

## 1. Root Causes Diagnosed & Engineering Fixes Implemented

1. **Query-Scoped Mongoose Read Deduplication & Relation Parallelization (`src/lib/db/mongoose-adapter.ts`):**
   - Added `AsyncLocalStorage`-backed `queryReadSnapshot` to deduplicate repeated model lookups within a single query execution while keeping cross-request `ttlMs = 0` strict freshness for all `AUTHORIZATION_MODELS` (`User`, `Organization`, `BusinessVerification`, `AuthenticationSession`, `RoleAssignment`, `OrganizationMembership`).
   - Replaced sequential `for..of await` relation hydration inside `findMany`, `projectDoc`, `preloadWhereRelationMaps`, and `resolveRelationProjection` with `Promise.all` batch resolution.
   - Expanded `REFERENCE_MODELS` (60s TTL) to cover `Locality`, `SubLocality`, taxonomy definitions, and `StampDutyRule`, and enabled TTL caching of empty collection snapshots outside test runs.
2. **Compound MongoDB Indexes Aligned to Actual Query Fields (`src/models/registry.ts`):**
   - Corrected mismatched compound indexes on `Property` (`transactionType`, `locationId`, `ownerId`, `organizationId`) and added dashboard query indexes on `Enquiry`, `Lead`, and `AuditLog`.
3. **Property Detail Locality & Related Listing Caching (`src/modules/properties/detail-service.ts`):**
   - Cached `getPropertyLocalityContextSummary` and `getRelatedPropertiesForDetail` with `PUBLIC_CACHE_TAGS.PUBLIC_PROPERTIES` (`60s` revalidate) and wired explicit tag invalidation into `admin-service.ts`, `admin-detail-service.ts`, and `posting-service.ts`.
4. **Navigation Prefetch Noise Elimination & Immediate Click Feedback:**
   - Disabled competing off-route `<Link prefetch={false}>` calls inside `property-card.tsx`, `property-detail-hero.tsx`, and `property-media-showcase.tsx`, preserving hover-intent prefetching (`PropertyNavigationLink`) and `<75 ms` immediate click feedback + route skeleton (`src/app/(public)/property/[slug]/loading.tsx`).
5. **Edge Cacheability & Bundle Hygiene:**
   - Added `Cache-Control: public, s-maxage=120, stale-while-revalidate=600` to `src/app/api/locations/suggest/route.ts`.
   - Expanded `experimental.optimizePackageImports` in `next.config.ts` (`lucide-react`, `motion`, all `@radix-ui/*` packages).

---

## 2. Reproducible Lab Benchmarks (BEFORE vs AFTER)

> **Methodology:** Next.js `15.5.29` production server (`next start`, `NODE_ENV=production`) on localhost connected to live MongoDB Atlas dev/staging inventory (`5` published listings, `5,055` LGD cities/towns), measured via Chromium Playwright + CDP Slow 3G emulation (`400 kbps` down/up, `400 ms` RTT).

| Benchmark Metric | BEFORE (Phase 48 Baseline) | AFTER (Phase 49/50) | Measured Improvement |
|---|---|---|---|
| **Property Search API** (`/api/properties/search?limit=12`, 3-run median) | `512.4 ms` | **`101.3 ms`** (`73.7 ms` best) | **−80.2% (5.1× faster)** |
| **Property Detail API** (`/api/properties/[slug]`, 3-run median / warm) | `378.0 ms` | **`188.0 ms`** median / **`103.4 ms`** warm | **−50.3% median · −72.6% warm** |
| **Search Card → Property Detail** (`350 ms` hover prefetch, `h1VisibleMs`) | `855 ms` (`5` transition reqs) | **`118 ms`** (`1` transition req) | **−86.2% (7.2× faster)** |
| **Homepage Card → Property Detail** (`0 ms` hover click, `h1VisibleMs`) | `903 ms` (`16` transition reqs) | **`429 ms`** (`11` transition reqs) | **−52.5% (2.1× faster)** |
| **Property Detail Direct Warm** (`dclMs` / `loadMs`) | `1,135 ms` / `1,139 ms` | **`663 ms`** / **`666 ms`** | **−41.5% faster** |
| **Property Detail JS Transfer & Requests** (`1440px`) | `1,200.6 KB` (`58` reqs) | **`1,170.0 KB`** (`51` reqs) | **−30.6 KB JS · −7 requests** |
| **Homepage Warm** (`1440px`: TTFB / Load / LCP / CLS) | `600 ms` / `736 ms` / `756 ms` / `0` | **`88 ms`** / **`316 ms`** / **`260 ms`** / **`0`** | **TTFB −85.3% · Load −57.1% · LCP −65.6%** |
| **Homepage Cold** (`1440px`: TTFB / Load / LCP / CLS) | `438 ms` / `824 ms` / `728 ms` / `0` | **`211 ms`** / **`577 ms`** / **`480 ms`** / **`0`** | **TTFB −51.8% · Load −30.0% · LCP −34.1%** |
| **Post Property Page** (`1440px`: Load / LCP) | `507 ms` / `512 ms` | **`257 ms`** / **`264 ms`** | **−49.3% faster** |
| **Projects Page** (`1440px`: Load / LCP) | `359 ms` / `376 ms` | **`277 ms`** / **`256 ms`** | **−22.8% / −31.9% faster** |
| **Slow 3G Property Click** (`feedbackMs` / `urlChangedMs` / `h1VisibleMs`) | `60 ms` / `594 ms` / `1,386 ms` | **`72 ms`** / **`591 ms`** / **`1,385 ms`** (`2` reqs) | **Immediate `<75 ms` feedback, 0 blank frames** |
| **Location Suggest API** (`/api/locations/suggest?q=mum`) | No `Cache-Control` | `public, s-maxage=120, stale-while-revalidate=600` (`206.4 ms` origin) | **Edge & browser cacheable** |

---

## 3. Production Build Bundle Footprint (`next build`)

| Route / Bundle | First Load JS |
|---|---:|
| Shared by all routes | `103 kB` |
| Homepage (`/`) | `250 kB` |
| Property Search (`/properties`) | `293 kB` |
| Property Detail (`/property/[slug]`) | `263 kB` |
| Super Admin Executive (`/admin`) | `230 kB` |

---

## 4. Honest Limitations & Production Monitoring Guidance

1. **Lab vs. Real-User Field Telemetry:** All metrics above are **synthetic lab benchmarks** on a local production server backed by MongoDB Atlas. Real-user Core Web Vitals (**CrUX / RUM**, including **INP**) are `Not measured (lab-only)` until live traffic is collected on Vercel (`bom1` Mumbai region).
2. **Remote Atlas Cold-Start Jitter:** Unprimed cold queries to remote MongoDB Atlas can still exhibit occasional WAN jitter (one unprimed cold search SSR run measured `2,812 ms`, while warm API calls stabilized at `73.7–101.3 ms`). Hosting Vercel in `bom1` (Mumbai) co-located with an `ap-south-1` (Mumbai) MongoDB Atlas cluster minimizes RTT.
3. **Scale Headroom:** Current inventory has `5` published listings (`5,055` LGD cities). Before scaling beyond `10,000+` live properties, monitor Atlas slow-query profiler (`>100 ms`), confirm all new compound indexes in `src/models/registry.ts` are built cleanly in Atlas, and consider moving `mongoose-adapter.ts` snapshot caching to targeted MongoDB aggregation pipelines for high-volume search collections.
