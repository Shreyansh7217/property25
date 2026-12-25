# 10 — Technical SEO & Large-Scale Location Indexing Validation

## Preserved & Strengthened SEO Controls
1. **Canonical URL Consistency:**
   - `/cities` → `alternates.canonical: ${baseUrl}/cities`
   - `/cities/[citySlug]` → `alternates.canonical: ${baseUrl}/cities/${encodeURIComponent(city.slug)}` (alias URLs resolve cleanly to canonical slug)
   - `/cities/[citySlug]/[localitySlug]` → `alternates.canonical: ${baseUrl}/cities/${encodeURIComponent(city.slug)}/${encodeURIComponent(locality.slug)}`
2. **Large-Scale Thin Doorway Protection (5,055 Cities & Towns):**
   - `/cities/[citySlug]` sets `robots: { index: hasRealContent, follow: true }` where `hasRealContent` requires active properties, active projects, or explicit editorial SEO copy (`seoTitle` / `seoDescription`), preventing thousands of zero-inventory towns from creating thin doorway index bloat while preserving internal link crawling (`follow: true`).
   - `/cities/[citySlug]/[localitySlug]` enforces the matching `index: data.indexable, follow: true` policy.
   - `src/app/sitemap.ts` remains preserved untouched, emitting canonical city and indexable locality URLs cleanly.
3. **Structured Data Validation (`application/ld+json` — Verified Present Live):**
   - `/cities` (`hasJsonLd: true`): `BreadcrumbList` (`Home` → `Explore Cities`) + `ItemList` (`Featured Cities on Property25`).
   - `/cities/[citySlug]` (`hasJsonLd: true`): `BreadcrumbList` (`Home` → `Cities` → `<City>`) + `ItemList` of real active properties when `featuredProperties.length > 0`.
   - `/cities/[citySlug]/[localitySlug]` (`hasJsonLd: true`): `BreadcrumbList` (`Home` → `Cities` → `<City>` → `<Locality>`) + `Place` (with `PostalAddress` and conditional `GeoCoordinates` only when real coordinates exist).
   - Zero fabricated reviews, ratings, offers, or fake inventory counts inside JSON-LD.
4. **Crawlable Directory Architecture:**
   - Featured cities and the initial SSR state directory render standard `<a href="/cities/...">` links directly in server-rendered HTML without client-only virtualization blocking crawlers.
