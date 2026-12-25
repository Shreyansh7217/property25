# 13 — SEO, Structured Data & Canonical Strategy

## Dynamic Metadata & Canonical URLs
All 4 public routes resolve canonical base URLs cleanly from `NEXT_PUBLIC_APP_URL ?? globalSeo.canonicalDomain` via `getPublishedSeoGlobalConfig()` (`@/modules/seo/service`):
- `/projects`: Dynamic canonical `/projects`, descriptive Indian new residential projects metadata, OpenGraph `website`.
- `/projects/[slug]`: Canonical `/projects/[slug]` with project name, locality, city, builder name, and starting price (when recorded); returns `robots: { index: false, follow: false }` for missing/unpublished projects.
- `/developers`: Dynamic canonical `/developers` for verified real estate developers & builders.
- `/developers/[slug]`: Canonical `/developers/[slug]` summarizing real active cities and published project count; `noindex` for missing profiles.

## Structured Data (JSON-LD) — 100% Truthful, Zero Fake Ratings/Counts
- `/projects`: `BreadcrumbList` + conditional `ItemList` (emitted only when `projects.length > 0`).
- `/projects/[slug]`: `ApartmentComplex` (name, canonical URL, `PostalAddress`, optional image) + `BreadcrumbList`.
- `/developers`: `BreadcrumbList` + conditional `ItemList` (emitted only when `developers.length > 0`).
- `/developers/[slug]`: `Organization` (name, URL, optional description, official `sameAs` website, headquarters `PostalAddress`) + `BreadcrumbList`.
