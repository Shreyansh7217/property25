# 13 — Performance & Bundle Impact Report

**Phase:** Super Master Prompt 18/50
**Measurement Environment:** Local Next.js 15.5.29 production build (`npm run build && next start -p 3098`), headless Chromium Playwright (`1440×900`).
**Methodology Disclosure:** Figures below represent **laboratory local production-build measurements**, not field real-user CrUX / RUM telemetry.

---

## 1. Bundle Footprint & Lazy-Loading Discipline

| Metric | Phase 17 Baseline | Phase 18 Production Build | Delta |
|---|---:|---:|---:|
| **Shared Client JS (All Routes)** | `103 kB` | **`103 kB`** | **`0 kB` (Zero shared bloat)** |
| **`/property/[slug]` Route JS** | `5.95 kB` | **`4.84 kB`** | **`-1.11 kB`** |
| **`/property/[slug]` First Load JS** | `223 kB` | **`249 kB`** | `+26 kB` (adds Radix Slider + full interactive EMI calculation engine + nearby facilities explorer) |
| **New Third-Party Chart / Map Libraries Added** | — | **`0`** | Pure semantic proportional bar + existing Leaflet |

---

## 2. Empirical Laboratory Runtime Measurements (`screenshots/final/qa-report.json`)

| Metric | Measured Result | Target | Status |
|---|---:|---|---|
| **Desktop First Contentful Paint (FCP)** | **`236 ms`** | ≤ 1,800 ms | **PASS** |
| **Desktop Largest Contentful Paint (LCP)** | **`236 ms`** | ≤ 2,500 ms | **PASS** |
| **Desktop Cumulative Layout Shift (CLS)** | **`0.0000`** | ≤ 0.1 | **PASS** |
| **Interactive EMI Calculator Update Latency** | **`29 ms`** | ≤ 200 ms (INP budget) | **PASS** |
| **Initial Unsolicited `/api/maps/nearby` Calls** | **`0`** (deferred via `IntersectionObserver`) | Zero eager secondary fetches | **PASS** |
| **Parallel Server Data Fetching** | `viewerUser` + `getPropertyLocalityContextSummary()` execute in parallel via `Promise.all`; Similar Properties streams independently via `<React.Suspense>` | Zero sequential waterfall blocking | **PASS** |
