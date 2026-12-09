# Technical SEO Architecture (Super Prompt 18)

## 1. Metadata Resolution Hierarchy
Implemented in `src/modules/seo/service.ts`:
1. **Explicit Published Page / Location Override** (`SeoLocationMetadata` / `CmsPage`).
2. **Entity-Specific Operational Metadata** (real PostgreSQL `Property`, `EditorialArticle`, `City`, `PropertyCategoryDefinition`).
3. **Approved CMS SEO Template** (`SeoGlobalConfig`).
4. **Safe Global Default** (`DEFAULT_SEO_GLOBAL_CONFIG`).

## 2. Search Result Indexability & Canonical Normalization
`computeSearchRobotsAndCanonical()` prevents faceted filter index bloat:
- Clean landing URLs (`/properties?purpose=buy&category=residential&city=gurugram`, `/search?intent=buy`) with active inventory (`totalCount >= minInventoryForLocationIndex`) emit `robots: { index: true, follow: true }`.
- Filtered combinations (`minPrice`, `maxPrice`, `bhk`, `furnishing`, `amenities`, `page > 1`, non-default `sort`, or `0` results such as `/search?intent=projects` when no projects exist) emit `robots: { index: false, follow: true }` and normalize `<link rel="canonical">` to the parent landing page.
