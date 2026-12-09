# Core Web Vitals Optimization & Field Telemetry (Super Prompt 18)

## 1. Target Thresholds
- **LCP (Largest Contentful Paint)**: ≤ 2500 ms
- **INP (Interaction to Next Paint)**: ≤ 200 ms
- **CLS (Cumulative Layout Shift)**: ≤ 0.10
- **TTFB (Time to First Byte)**: ≤ 800 ms

## 2. Optimizations Implemented
- **LCP**: Prioritized hero and primary property gallery cover images (`priority`, responsive `sizes`), removed synchronous analytics DB writes from `PropertyDetailPage`, and deduplicated `generateMetadata` + `Page` queries via `React.cache()`.
- **INP**: Added `AbortController` to `AdvancedSearchWorkspace` filter fetches, debounced location autocomplete queries, and lazy-loaded property walkthrough videos (`preload="none"`).
- **CLS**: Enforced explicit aspect-ratio containers (`aspect-[16/10]`, `aspect-video`) and `display: "swap"` on `Inter` and `Manrope` fonts.

## 3. Passive Field Telemetry Collection
`src/components/monitoring/web-vitals-reporter.tsx` observes `largest-contentful-paint`, `layout-shift`, and `navigation` entries in real browsers and reports them via `navigator.sendBeacon("/api/monitoring/vitals")` to PostgreSQL `SystemTelemetryEvent`.
