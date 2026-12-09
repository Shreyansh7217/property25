# Performance Baseline Report (Super Prompt 18)

## 1. Test Environment & Dataset
- **Application**: BhumiSetu — Property Exchange (Next.js 15.5.29, React 19, Prisma 6.19.3, PostgreSQL 16)
- **Database (`bhumisetu_dev`)**: 15 migrations applied, 33 published CMS pages, 7 active published properties, 9 published editorial articles, 36 media assets, 27 in-app notifications.

## 2. Baseline Bottlenecks Identified
1. **Duplicate Server-Side Queries Between `generateMetadata` and `Page`**:
   - `src/app/(public)/property/[slug]/page.tsx` executed `loadPublicOrAuthorizedPreview(slug)` and `getPublishedPropertyDetailCmsConfig()` twice on every request because `loadPublicOrAuthorizedPreview` was not wrapped in `React.cache()`.
2. **Synchronous Analytics Write on Critical Render Path**:
   - `src/app/(public)/property/[slug]/page.tsx` awaited `recordQualifiedPublicPropertyVisit()` synchronously before fetching `getRelatedPropertiesForDetail()`, delaying TTFB by an extra DB write + rollup transaction.
3. **Sequential Waterfall on `/properties` Search Page**:
   - `src/app/(public)/properties/page.tsx` awaited `getCurrentActor()` and `getUserSavedPropertyIds(actor)` sequentially before initiating `executeAdvancedPropertySearch()`.
4. **Uncached CMS Helper Calls Across Requests**:
   - `getPublishedCategoryBrowseConfig`, `getPublishedSearchPageConfig`, `getPublishedPropertyDetailCmsConfig`, `getPublishedPostPropertyCmsConfig`, `getPublishedBrokerDashboardCmsConfig`, `getPublishedOwnerDashboardCmsConfig`, `getPublishedContactAdvertiserCmsConfig`, and `getPublishedCrmPortalsCmsConfig` called `getPublishedCmsPage()` directly without `unstable_cache` or `React.cache()`.
5. **Missing Composite PostgreSQL Indexes**:
   - `Property` lacked a composite index covering `(status, deletedAt, isFeatured, publishedAt, createdAt)` and `(status, deletedAt, transactionType, price)`.
   - `PropertyMedia` lacked a composite index covering `(propertyId, mediaType, moderationStatus, isPrimary, sortOrder)`.
6. **Stale In-Flight Client Fetch Requests**:
   - `AdvancedSearchWorkspace.fetchSearchResults` lacked an `AbortController` to cancel superseded `/api/search/properties` requests during rapid filter interactions.
7. **`/sitemap.xml` Editorial Query Limit Bug**:
   - Calling `listPublicEditorialArticles({ pageSize: 100 })` exceeded `editorialListQuerySchema` (`max(50)`), causing `/sitemap.xml` to throw a `ZodError` until capped at `50`.

## 3. Baseline Route Latencies (Before Optimization)
| Route | Status | Cold Run | Warm Run 1 | Warm Run 2 |
| --- | --- | --- | --- | --- |
| `/` | 200 | 1043.7 ms | 755.5 ms | 623.9 ms |
| `/search?intent=buy` | 200 | 1222.0 ms | 327.6 ms | 261.3 ms |
| `/search?intent=rent` | 200 | 297.3 ms | 996.9 ms | 439.1 ms |
| `/search?intent=projects` | 200 | 200.9 ms | 187.7 ms | 186.4 ms |
| `/properties?purpose=buy&category=residential` | 200 | 1979.3 ms | 229.6 ms | 229.6 ms |
| `/property/3-bhk-corner-residence-golf-course-road-gurugram` | 200 | 498.7 ms | 307.1 ms | 269.3 ms |
| `/blog` | 200 | 1605.6 ms | 135.1 ms | 144.0 ms |
| `/guides` | 200 | 722.3 ms | 124.2 ms | 123.5 ms |
| `/help` | 200 | 757.2 ms | 127.1 ms | 201.4 ms |
| `/faq` | 200 | 772.1 ms | 124.5 ms | 119.8 ms |
| `/sitemap.xml` | 200 | 792.4 ms | 43.9 ms | 40.9 ms |
| `/robots.txt` | 200 | 676.4 ms | 40.5 ms | 32.7 ms |
