# Performance & SEO Regression Tests (Super Prompt 18)

## 1. Automated Test Suites
- **`tests/seo-performance-prompt18.test.ts`** (6 tests):
  1. `computeSearchRobotsAndCanonical` indexability & canonical normalization across clean vs. faceted/paginated/zero-inventory URLs.
  2. `resolvePropertyDetailSeoMetadata` dynamic title/description interpolation, preview `noindex` enforcement, and `privateAddress` protection.
  3. `validateJsonLdDocument` validation across `Organization`, `WebSite`, `RealEstateListing`, `BreadcrumbList`, `BlogPosting`, and `FAQPage` schemas + anti-fabrication guard.
  4. `seoRedirectInputSchema` & cycle detection blocking self-loops, open redirects, and `/admin` or `/dashboard` overrides.
  5. `maskSensitiveTelemetryString` redacting emails, phones, passwords, and tokens + `webVitalReportSchema` validation.
  6. `interpolateSeoTemplateSafe` & `createPublicCachedLoader` verification.
- **`tests/seo-performance-prompt18-ui.test.tsx`** (2 tests):
  1. Renders `AdminSeoWorkspace` (`SEO Overview & Audit`, `Property & Category Templates` with live SERP preview, `City & Category SEO Overrides`, and `Redirects & URL Rules`).
  2. Renders `AdminPerformanceWorkspace` (`PostgreSQL Ping Latency`, `Core Web Vitals Field Telemetry`, and `Route Latency Distributions`).

## 2. How to Run
```bash
npx vitest run tests/seo-performance-prompt18.test.ts tests/seo-performance-prompt18-ui.test.tsx
npm test
```
