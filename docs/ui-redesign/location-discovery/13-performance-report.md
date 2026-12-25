# 13 — Performance & Scalability Report (Prompt 20)

## Production Build & Bundle Impact (`npm run build`)
| Metric / Route | Route JS Size | First Load JS | Delta vs. Phase 19 |
|---|---:|---:|---:|
| **Shared First Load JS (all routes)** | — | **`103 kB`** | **`0 kB`** (zero new npm packages installed) |
| `/cities` (Master Location Directory + StateDirectory) | `9.37 kB` | `219 kB` | Lean incremental state directory chunk |
| `/cities/[citySlug]` (City Landing Page) | `3.61 kB` | `219 kB` | Compact hero + categories + market snapshot |
| `/cities/[citySlug]/[localitySlug]` (Locality Page) | `13.1 kB` | `229 kB` | Includes lazy-loaded interactive map & insights |

## Laboratory Runtime Measurements (Local Production Build — Playwright)
Measured against `next start` on `http://127.0.0.1:3098` (`docs/ui-redesign/location-discovery/screenshots/final/qa-report.json`):
- **`/cities` Directory:** Lab **FCP = `220 ms`**, DOM Interactive = `863 ms`, State switch latency (Maharashtra → Uttar Pradesh `771` cities) = `537 ms` (includes API query & re-render).
- **`/cities/bengaluru` City Landing:** Lab **FCP = `196 ms`** with `priority` local `16:9` hero image.
- **`/cities/noida/sector-150-noida` Locality Page:** Lab FCP = `2,784 ms` on cold DB intelligence + POI check aggregation (first uncached hit on local dev machine).
- **Large Dataset Scalability (5,055 Cities & Towns):**
  - Never mounts all 5,055 nodes into the DOM; SSR hydrates the top 8 featured photo cards + 48 initial cities for the selected state (`CITIES_PER_PAGE = 48`).
  - Zero images loaded for the 5,055 text-led state directory entries; only 8 featured cities load optimized local images (`aspect-[4/3]`).
  - Debounced `170 ms` remote autocomplete with `AbortController` eliminates duplicate or stale requests.

> **Lab vs. Field Disclosure:** All latency values above are controlled **local laboratory measurements** against the production build with local database access — real-user field Core Web Vitals (CrUX / RUM on 4G mobile networks) are pending live production deployment.
