# 11 — Navigation & Core Web Vitals Performance Report

**Phase:** Super Master Prompt 16/50
**Measurement Environment:** Local production Next.js 15.5.29 build (`npm run build && next start` on `http://localhost:3097`) connected to the live remote database; headless Chromium Playwright (`1440×900`).
**Important Methodology Note:** All metrics below are **laboratory Playwright measurements**, not real-user production field CrUX / RUM telemetry.

---

## 1. Empirical Navigation & Rendering Measurements

| Journey / Metric | Measured Result | Target / Benchmark | Status |
|---|---:|---|---|
| **Click-to-Loading-Feedback Latency** | **< 16 ms** (progress bar + card pending ring + `Loading…`) | Immediate (< 100 ms) | **PASS** |
| **Search → PDP Navigation** (hover-prefetched, broadband) | **103 ms** (`hasInstantProgress: true`, `progressCleared: true`) | Fast (< 1,000 ms) | **PASS** (down from 1,895 ms pre-15.1 baseline) |
| **Homepage → PDP Navigation** (hover-prefetched, broadband) | **848 ms** | Fast (< 1,500 ms) | **PASS** (down from 1,896 ms pre-15.1 baseline) |
| **Slow 3G Search → PDP** (`400ms` RTT, `500kbps`) | **1,731 ms** (`PropertyDetailsSkeleton` captured live) | Progressive feedback | **PASS** (down from 2,137 ms pre-15.1 baseline) |
| **Direct Live PDP (Warm) — TTFB / LCP / CLS** | `237 ms` / **`1,284 ms`** / **`0.0000`** | LCP ≤ 2,500 ms · CLS ≤ 0.1 | **PASS** |
| **Direct Multi-Photo PDP — TTFB / LCP / CLS** | `328 ms` / **`488 ms`** / **`0.0000`** | LCP ≤ 2,500 ms · CLS ≤ 0.1 | **PASS** |
| **First Load JS Shared by All Routes** | **103 kB** | No shared bundle bloat | **PASS** (`0 kB` change) |
| **`/property/[slug]` Route JS / First Load JS** | **4.6 kB** / **215 kB** | Lean client footprint | **PASS** |

---

## 2. Active Performance Safeguards Preserved

- **Single-Query Prioritized Related Properties** (`src/modules/properties/detail-service.ts`): 1 DB round-trip instead of 3 sequential fallback queries.
- **Non-Blocking `<React.Suspense>` Streaming** (`src/app/(public)/property/[slug]/page.tsx`): Similar Properties stream independently (`<SectionSkeleton cardCount={4} columns={4} />`) without delaying primary PDP paint.
- **Server `React.cache()` Memoization + 60s Static Metadata TTL Caches**: Prevents duplicate CMS, CRM settings, and property field schema queries across `generateMetadata` + page render.
- **Data-Saver-Aware Smart Prefetching** (`src/lib/navigation/smart-prefetch.ts`): Respects `saveData` and `2g`/`slow-2g`, strictly public routes only.
- **Priority Hero Image (`priority`)** on primary gallery photo (`PropertyMediaShowcase`), lazy-loaded secondary assets, zero autoplay carousels.
