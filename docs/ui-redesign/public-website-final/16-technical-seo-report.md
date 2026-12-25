# 16 — Technical SEO Audit & Fixes Report

**Scope:** Metadata, heading hierarchy, canonical URLs, crawlable internal links, structured data (`JSON-LD`), robots/sitemap routes, and thin-page safeguards across the public Property25 website.

## 1. Real SEO Defects Discovered & Fixed in Phase 25

1. **Duplicate `| property25 | property25` Title Suffix Eliminated Across 16 Public Routes:**
   - *Root Cause:* `src/app/layout.tsx` defines `title.template: "%s | property25"`, while 16 leaf pages returned plain title strings that already ended with `| property25` (or `| property25 Blog` / `Help Center` / `Property Guides`).
   - *Fix Applied:* Standardized affected routes (`/projects`, `/cities`, `/cities/[citySlug]`, `/post-property`, `/[slug]`, `/blog/[slug]`, `/blog/category/[slug]`, `/blog/tag/[slug]`, `/guides/[slug]`, `/help/[slug]`, `/report-listing`, `/resources`, and all 7 calculator routes) to strip redundant suffixes or return `{ absolute: ... }`.
   - *Verification:* Pass 3 Playwright check confirmed `dupBrand: false` on every route (`New Residential Projects & Verified Developments in India | property25`, `Explore Properties by City in India | property25`, `Properties for Sale & Rent in Gurugram | property25`, `Post Your Property Free Online | Sell, Rent or Lease | property25`, `Home Loan EMI, Amortization & Prepayment Calculator | property25`).
2. **Duplicate `<h1>` Eliminated on Legal & Calculator Routes:**
   - Fixed `/privacy-policy` (2 -> 1 `<h1>`) and `/resources/*` print header (2 -> 1 `<h1>`). All 22+ public pages now maintain strictly one descriptive `<h1>`.
3. **Single-DOM Crawlable Footer Links:**
   - `FooterColumnsNav` exposes all 47 verified internal links once in SSR HTML (zero duplicate hidden desktop/mobile anchor trees) with `prefetch={false}` to prevent crawl/bandwidth waste.

## 2. Preserved SEO Foundations Verified

- **Robots & Sitemap:** Static/dynamic routes `/robots.txt` and `/sitemap.xml` compiled cleanly (`next build`).
- **Structured Data (`JSON-LD`):** Preserved `Article` JSON-LD on `/blog/[slug]` and `/guides/[slug]`, `RealEstateListing` / `BreadcrumbList` on `/property/[slug]`, and geographic structured data on `/cities` & `/cities/[citySlug]` with `<` XSS escaping (`\u003c`).
- **Meta Descriptions:** Verified 93–210 character descriptions present across all 22 audited public routes.
- **Canonical URLs & NoIndex Guards:** Verified canonical links on Homepage, Search, PDP, Projects, Cities, Tools, Blog, Guides, Help, FAQ, and Legal pages; verified `noIndex` guard on zero-inventory cities without explicit SEO copy and on preview/404 responses.
- **Deployment Note:** Local QA renders `canonical` against `NEXT_PUBLIC_APP_URL` fallback (`http://localhost:3000`); production deployment must set `NEXT_PUBLIC_APP_URL` to the canonical HTTPS domain.
