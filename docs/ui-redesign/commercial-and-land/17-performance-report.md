# 17 — Performance Report

## Production Next.js Bundle Footprint (`npm run build`)
Shared base client chunk across all routes: **`103 kB`** (`First Load JS shared by all`).

| Route | Route JS Size | First Load JS | Rendering Mode |
|---|---:|---:|---|
| `/categories` | `9.19 kB` | `159 kB` | Dynamic SSR (`ƒ`) |
| `/categories/[categorySlug]` | `9.15 kB` | `221 kB` | Dynamic SSR (`ƒ`) |
| `/properties` | `35.1 kB` | `291 kB` | Dynamic SSR (`ƒ`) |
| `/property/[slug]` | `4.89 kB` | `261 kB` | Dynamic SSR (`ƒ`) |
| `/resources/area-converter` | `190 B` | `139 kB` | Dynamic SSR (`ƒ`) |

## Measured Local Production Runtime Timings (`next start -p 3098`, Pass 3)
Captured via Playwright Navigation Timing & Paint Timing APIs against the built production server (`docs/ui-redesign/commercial-and-land/screenshots/final/qa-report.json`):

| Route | TTFB | FCP | DOMContentLoaded | Full Load |
|---|---:|---:|---:|---:|
| `/categories` | `67 ms` | `260 ms` | `155 ms` | `250 ms` |
| `/categories/commercial` | `83 ms` | `128 ms` | `489 ms` | `491 ms` |
| `/categories/industrial` | `98 ms` | `140 ms` | `196 ms` | `202 ms` |
| `/categories/coworking` | `114 ms` | `160 ms` | `361 ms` | `366 ms` |
| `/categories/land-plots` | `81 ms` | `124 ms` | `216 ms` | `217 ms` |
| `/properties?category=commercial` | `66 ms` | `112 ms` | `313 ms` | `327 ms` |
| `/properties?category=land-plots` | `74 ms` | `120 ms` | `254 ms` | `278 ms` |
| `/properties?category=residential` | `123 ms` | `172 ms` | `1,254 ms` | `1,268 ms` |

## Performance Engineering Decisions
- **Zero New Third-Party Dependencies:** Reused existing Radix UI, Lucide, Next.js `Image`, and Property25's `EXTENDED_AREA_UNITS_CATALOG` with zero client bundle bloat.
- **Responsive Image Sizing:** All `4:3` architectural subtype cards specify accurate `sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"` attributes via `MarketplaceImage` to prevent oversized image fetches on mobile.
- **Immediate Route Loading Skeletons:** Dedicated `loading.tsx` files on `/categories` and `/categories/[categorySlug]` plus reusable `CommercialDetailsSkeleton` and `PlotDetailsSkeleton` provide immediate visual framing with zero layout shift during server navigation.
- **Structured SEO Zero-Cost Payloads:** Lightweight inline `BreadcrumbList` + `ItemList` JSON-LD emitted directly from Server Components with zero client hydration overhead.
