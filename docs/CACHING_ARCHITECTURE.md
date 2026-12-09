# Caching Architecture (Super Prompt 18)

## 1. Public Cacheable vs. Private Dynamic Separation
Implemented in `src/lib/cache/public-cache.ts`:

### Public Cacheable Tags (`PUBLIC_CACHE_TAGS`)
- `cms:navigation` — Published Header & Footer menus (`revalidate: 180s`)
- `cms:settings` — Published global site settings (`revalidate: 180s`)
- `cms:pages` — Published CMS pages (`revalidate: 120s`)
- `seo:config` — Published `SeoGlobalConfig` templates & indexing rules (`revalidate: 120s`)
- `seo:locations` — Published `SeoLocationMetadata` city/category overrides (`revalidate: 120s`)

### Private Uncached Data (Strict `no-store, private`)
- User sessions (`getCurrentActor`), Buyer/Owner/Broker dashboards, CRM leads, enquiries, site visits, notifications (`/api/notifications/*`), saved properties, admin APIs, and property draft previews (`?preview=true`) are never stored in shared caches.

## 2. Event-Based Cache Invalidation
`invalidatePublicMarketplaceCache()` is triggered automatically when administrators publish CMS pages, update navigation or site settings, or publish SEO global/location configurations.
