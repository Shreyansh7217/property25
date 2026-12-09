# BhumiSetu — Performance Optimization Before & After Report

**Measurement Date:** 2026-11-19  
**Environment:** Next.js `15.5.29` production server (`npm run start`) connected to PostgreSQL 16 (`bhumisetu_dev`), benchmarked with `production-verify-suite.mjs`, real headless Chrome (`chrome-e2e-visual-qa.mjs`), and `EXPLAIN ANALYZE`.

---

## 1. Key Performance Optimizations Implemented

| Area | Before Stabilization | Optimization Implemented |
|---|---|---|
| **Module / Icon Compilation & Bundle Tree-Shaking** | Missing `experimental.optimizePackageImports` in `next.config.ts` caused heavy barrel compilation (1,800+ modules on admin cold routes, ~21s production compile). | Enabled `experimental.optimizePackageImports` for `lucide-react` and all 11 `@radix-ui/*` packages + `compress: true` in [next.config.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/next.config.ts). |
| **Route Prefetch Storms** | 34 auto-prefetching `<Link>` items in `AdminShell` and 20+ links in `SiteFooter` triggered simultaneous server renders on every page mount. | Added `prefetch={false}` on secondary sidebar/footer links in `admin-shell.tsx`, `dashboard-frame.tsx`, and `site-footer.tsx`. |
| **Per-Request Auth DB Queries** | 85 Server Components invoked uncached `getCurrentActor()`, resulting in 2–3 duplicate PostgreSQL session lookups per HTTP request. | Wrapped `getCurrentActor()` resolution in `React.cache()` inside [src/lib/auth/session.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/auth/session.ts) (single DB query per request). |
| **Dashboard Layout Waterfall** | `DashboardLayout` awaited 3 independent DB lookups sequentially. | Parallelized via `Promise.all()` in [src/app/dashboard/layout.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/layout.tsx). |
| **Unbounded Database Queries** | 7 `prisma.findMany` calls across admin/CRM/moderation/support/SEO services lacked `take:` bounds. | Added explicit bounded `take:` limits across all 7 services (`users-service.ts`, `lead-crm-service.ts`, `moderation/service.ts`, `appointments/service.ts`, `saved-property-service.ts`, `support/service.ts`, `seo/service.ts`). |
| **Client Fetch Loops & Uncancelled Requests** | `PropertyPostingWizard` re-fetched localities whenever `localityId` changed; Notification Bell mounted duplicate unread fetches even when SSR supplied `initialUnreadCount`; autocomplete/picker lacked `AbortController`. | Moved `localityId` check to ref + added 200ms debounce + `AbortController` across wizard, autocomplete, notification bell/center, media picker, and search workspace; skipped redundant mount fetch when SSR count exists. |
| **CMS & Redirect Cache Coherence** | Publishing/unpublishing CMS pages or deleting SEO redirects didn't invalidate all shared marketplace cache tags. | Wired `invalidatePublicMarketplaceCache()` (`cms:pages`, `cms:navigation`, `cms:settings`, `seo:config`) on CMS & SEO mutations. |

---

## 2. Measured Production Metrics (Post-Repair Final Run)

### Build & Bundle Footprint
| Metric | Before | After |
|---|---|---|
| Production `next build` compile time | ~21s | **~12.2s** |
| First Load JS shared by all routes | 102 kB | **102 kB** (`46.3 kB` + `54.2 kB` + `1.94 kB`) |
| Production CSS chunks | Missing 375+ brand utilities | **2 clean chunks (`14.5 kB` + `82.9 kB`, 200 OK)** |

### Server TTFB Across All 146 Verified Route Targets
| Metric | Measured Production Result |
|---|---|
| Targets tested | **146 / 146 (`100%` HTTP `200 OK`)** |
| Median TTFB (`p50`) | **10 ms** |
| 95th Percentile TTFB (`p95`) | **28 ms** |
| Slowest single route (`max`) | **149 ms** (`/` homepage full multi-section SSR) |
| PostgreSQL `EXPLAIN ANALYZE` (active properties query) | **0.150 ms** execution time |

### Real Headless Chrome Metrics (`1440x900`)
| Route | TTFB | FCP | Page Load | Console Errors | Failed Requests |
|---|---:|---:|---:|---:|---:|
| `/` (Homepage) | 57 ms | 188 ms | 285 ms | 0 | 0 |
| `/properties` | 13 ms | 64 ms | 77 ms | 0 | 0 |
| `/search?intent=buy` | 9 ms | 48 ms | 43 ms | 0 | 0 |
| `/property/4-bhk-contemporary-garden-villa-whitefield-bengaluru` | 59 ms | 112 ms | 125 ms | 0 | 0 |
| `/blog` | 14 ms | 60 ms | 92 ms | 0 | 0 |
| `/contact` | 10 ms | 60 ms | 43 ms | 0 | 0 |
| `/faq` | 21 ms | 72 ms | 51 ms | 0 | 0 |
| `/resources/emi-calculator` | 14 ms | 96 ms | 82 ms | 0 | 0 |
| `/login` | 11 ms | 64 ms | 42 ms | 0 | 0 |

### Navigation Stress & Controlled Load Benchmarks
| Benchmark | Requests / Cycles | Error Rate | p50 | p95 | Max |
|---|---:|---:|---:|---:|---:|
| HTTP 35-Cycle Route Navigation Benchmark | 35 cycles | **0.0% (0 errors)** | **13 ms** | **61 ms** | 61 ms |
| Real Chrome 30-Cycle Navigation Benchmark | 30 full page loads | **0.0% (0 console/page/net errors)** | **195 ms** | **267 ms** | 285 ms |
| Controlled Concurrent Load Test (`c=10`) | 60 concurrent requests | **0.0% (0 errors)** | **110 ms** | **207 ms** | 220 ms |
