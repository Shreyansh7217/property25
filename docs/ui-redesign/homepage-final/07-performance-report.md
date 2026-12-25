# 07 — Performance & Core Web Vitals Report (Phase 10)

## 1. Measurement Methodology & Environment
- **Runtime:** Local Next.js `15.5.29` production server (`npm run build && npx next start -p 3098`) connected to local/configured database.
- **Browser:** Headless Chromium via Playwright with native `PerformanceObserver` (`largest-contentful-paint`, `layout-shift`) and Navigation Timing Level 2.
- **Important Caveat:** These are **laboratory measurements** on localhost (not real-user CrUX field telemetry); real-user `INP` is not fabricated from headless tooling.

## 2. Measured Laboratory Core Web Vitals (Warm SSR Production Server)

| Metric | Desktop (`1440 × 900`) | Mobile (`390 × 844`) | Target | Status |
|---|---|---|---|---|
| **LCP** (Largest Contentful Paint) | **`1,504 ms`** (`IMG`) | **`792 ms`** | `≤ 2,500 ms` | **PASS** |
| **CLS** (Cumulative Layout Shift) | **`0`** | **`0`** | `≤ 0.1` | **PASS** |
| **TTFB** (Warm SSR) | `1,316 ms` | `659 ms` | — | Observed |
| **DOMContentLoaded** | `1,371 ms` | `712 ms` | — | Observed |
| **Window Load** | `1,533 ms` | `782 ms` | — | Observed |
| **DOM Nodes** | `1,998` | `1,998` | Compact | Observed |

## 3. Bundle & Image Optimization Evidence
- **Production Bundle (`next build`):**
  - `/` Homepage route chunk: **`14.4 kB`**
  - `/` First Load JS: **`236 kB`**
  - Shared First Load JS across all routes: **`103 kB`** (`0` new npm dependencies installed across Phases 06–10!)
- **SSR Cleanup:** Removed unused `listPublicEditorialArticles({ pageSize: 4 })` query from `src/app/(public)/page.tsx`, eliminating a wasted database round-trip on every homepage render.
- **Image Delivery (`1440×900` Initial Viewport):**
  - `9` images transferred initially totaling **`337.6 KB`**, with **`8/9` served as AVIF** via Next.js Image Optimization (`marketplace-hero.jpg` -> `44.7 KB` AVIF; `residential-apartments.jpg` card -> `21.2 KB` AVIF; category & city thumbnails -> `6.7–13.0 KB` AVIF each).
  - Below-the-fold property, category, city, and conversion images lazy-load cleanly.

## 4. Remaining Optimization Opportunities (Future Phases)
1. **Official Brand Mark PNG (`public/branding/property25-mark.png`, `184.3 KB`):** Accounts for >50% of initial image bytes; optimizing the PNG asset (or serving an authorized compressed variant / Next `<Image>` size-matched version) when brand asset editing is authorized would shave ~165 KB immediately.
2. **Cold-Start SSR Latency (`~6.6s` on first connection):** Attributable to remote/cold MongoDB + PostgreSQL connection pool wakeup on `force-dynamic` SSR; edge/ISR caching where safe can further reduce p95 TTFB in production.
