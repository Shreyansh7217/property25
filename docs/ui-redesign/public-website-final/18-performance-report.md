# 18 — Performance Report

**Measurement Source:** Production build (`next build` — Next.js `15.5.29`) served locally via `next start` and measured with Headless Chromium Navigation Timing API (`screenshots/qa-report.json`).

## 1. Production Bundle Footprint (`next build`)

- **First Load JS shared by all:** `103 kB` (`chunks/31255` 46.3 kB + `chunks/4bd1b696` 54.2 kB + 2.68 kB shared)
- **Middleware:** `34.7 kB`
- **Phase 25 Public Routes (Route JS / First Load JS):**
  - `/[slug]` (About & Legal CMS): `1.48 kB` / `121 kB`
  - `/contact`, `/support`, `/report-listing`: `187 B` / `128 kB`
  - `/help`, `/help/[slug]`: `184 B` / `131 kB`
  - `/faq`: `3.45 kB` / `123 kB`
  - `/blog`, `/blog/[slug]`, `/guides`, `/guides/[slug]`: `183–193 B` / `131 kB`
  - `/_not-found` (`404`): `1.11 kB` / `104 kB`
  - `/resources`: `5.05 kB` / `120 kB`
  - `/resources/emi-calculator`: `6.84 kB` / `150 kB`
  - `/`: `14.9 kB` / `247 kB`
  - `/search`: `4.14 kB` / `255 kB`
  - `/property/[slug]`: `4.93 kB` / `261 kB`
  - `/post-property`: `196 B` / `254 kB`

## 2. Live Browser Timing Measurements (Desktop 1440×900, Local Prod Server + Cloud DB)

| Route | HTTP Status | TTFB | `domInteractive` | Full Load | Broken Images (Pass 3) |
| --- | --- | --- | --- | --- | --- |
| `/` (Homepage) | 200 | `1289 ms` | `2288 ms` | `2291 ms` | `0` |
| `/search` | 200 | `136 ms` | `1350 ms` | `1353 ms` | `0` |
| `/property/lodha-world-towers-worli-mumbai` | 200 | `86 ms` | `1850 ms` | `1853 ms` | `0` |
| `/projects` | 200 | `104 ms` | `206 ms` | `207 ms` | `0` |
| `/cities` | 200 | `258 ms` | `1340 ms` | `1347 ms` | `0` |
| `/cities/gurugram` | 200 | `4852 ms`* | `7634 ms`* | `7668 ms`* | `0` |
| `/resources/emi-calculator` | 200 | `522 ms` | `868 ms` | `879 ms` | `0` |
| `/post-property` | 200 | `491 ms` | `2344 ms` | `2399 ms` | `0` |
| `/about` | 200 | `2260 ms`* | `3320 ms`* | `3346 ms`* | `0` |
| `/contact` | 200 | `1203 ms` | `2080 ms` | `2086 ms` | `0` |
| `/help` | 200 | `3137 ms`* | `3481 ms`* | `3486 ms`* | `0` |
| `/faq` | 200 | `557 ms` | `698 ms` | `771 ms` | `0` |
| `/blog` | 200 | `956 ms` | `1530 ms` | `1534 ms` | `0` |
| `/guides` | 200 | `116 ms` | `141 ms` | `173 ms` | `0` |
| `/blog/understanding-carpet-built-up-super-built-up-area` | 200 | `75 ms` | `258 ms` | `260 ms` | `0` |
| `/privacy-policy` | 200 | `268 ms` | `1005 ms` | `1020 ms` | `0` |
| `/terms-and-conditions` | 200 | `574 ms` | `1113 ms` | `1116 ms` | `0` |
| `/non-existent-route-p25-check` | 404 | `496 ms` | `750 ms` | `815 ms` | `0` |

*\*Note:* Cold-hit SSR routes querying remote Postgres/MongoDB (`force-dynamic`) show elevated initial TTFB (`2.2s–4.8s`) on local dev network latency, while warm routes (`/blog/[slug]`, `/guides`, `/projects`, `/property/[slug]`, `/search`) return in **`75 ms–136 ms` TTFB**.

## 3. Performance Observations & Recommendations

- `SiteFooter` remains a Server Component; only the lightweight `FooterColumnsNav` disclosure shell ships client JS.
- Footer links use `prefetch={false}` to avoid 47 redundant background RSC prefetches on every public page load.
- Future production optimization (post-redesign): add short-lived ISR / `unstable_cache` (60s–300s) for published CMS pages (`/about`, `/help`, `/cities/[citySlug]`) to bring cold TTFB uniformly below `300 ms`.
