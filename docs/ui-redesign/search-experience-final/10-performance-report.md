# Phase 15 — Performance & Core Web Vitals Report

**Measurement Scope:** Laboratory measurements captured against the local Next.js 15 production server (`npx next start -p 3098`) in headless Chromium (`1440×900`). Real-user field metrics (CrUX / RUM) are not yet available in this local environment.

---

## 1. Laboratory Performance Measurements (`/properties`)

| Metric | Target | Measured Value | Status |
|---|---|---|---|
| **Largest Contentful Paint (LCP)** | `<= 2500 ms` | **`824 ms` (warm) / `1972 ms` (cold)** | **PASS** |
| **Cumulative Layout Shift (CLS)** | `<= 0.10` | **`0.0000`** | **PASS** |
| **Interactive View Switch Latency (Synthetic INP)** | `<= 200 ms` | **`165 ms`** (`List` → `Grid` DOM paint) | **PASS** |
| **Initial Client Search API Calls on Landing** | `0` (SSR hydrated) | **`0`** | **PASS** |
| **Redundant API Calls on `List` ↔ `Grid` Switch** | `0` | **`0`** | **PASS** |
| **DOM Node Count (`/properties?pageSize=2`)** | Lean marketplace DOM | **`954` nodes** (`1,433` on 5-listing page) | **PASS** |

---

## 2. Production Bundle Size Optimization (`next build`)

| Route | Before Phase 15 | After Phase 15 | Delta |
|---|---|---|---|
| `/properties` | `41.7 kB` (`275 kB` First Load JS) | **`36.7 kB`** (`276 kB` First Load JS) | **`-5.0 kB` route JS** |
| `/search` | `4.55 kB` (`236 kB` First Load JS) | **`3.35 kB`** (`241 kB` First Load JS) | **`-1.2 kB` route JS** |
| `/` (Homepage) | `14.4 kB` (`239 kB` First Load JS) | **`14.4 kB`** (`239 kB` First Load JS) | Stable |
| Shared Baseline JS | `103 kB` | **`103 kB`** | Zero added dependencies |

---

## 3. Image & Map Loading Discipline

- **Priority Image:** Only the first visible listing (`idx === 0`) sets `priorityImage={true}`; all below-the-fold cards use `loading="lazy"` + responsive `sizes` (`340px` desktop list, `50vw` tablet grid, `100vw` mobile).
- **Lazy Map Engine:** `LazySearchMapView` (`leaflet` + `supercluster`) remains strictly code-split (`next/dynamic(..., { ssr: false })`) and is never downloaded or initialized during List or Grid browsing.
- **Stable Fallback Geometry:** `PropertyImageGallery` preserves exact aspect ratios (`aspect-[16/10]` / `md:min-h-[224px]`) across loading skeletons and `MediaFallbackSurface` to maintain **`CLS = 0`**.
