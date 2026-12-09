# Property Media Contract (Prompt 08)

## Prisma Schema & Enum Foundation

Additive schema additions in `prisma/schema.prisma` (migration `20261116180000_add_property_detail_schema`):

- `enum MediaType`: `IMAGE`, `FLOOR_PLAN`, `VIDEO`, `VIRTUAL_TOUR`, `BROCHURE`, `SITE_PLAN`.
- `model PropertyMedia` fields: `id`, `propertyId`, `url`, `altText`, `caption`, `mediaType`, `sortOrder`, `isPrimary`, `width`, `height`, `mediaCategory`, `floorPlanTitle`, `floorPlanAreaSqft`, `createdAt`.

## Media Stream Separation (`categorizePropertyMedia`)

Media records attached to a property are sorted by `(isPrimary DESC, sortOrder ASC)` and grouped strictly by `mediaType`:

1. `photos`: `IMAGE` and `SITE_PLAN`.
   - `photoCategories` contains distinct non-empty values of `mediaCategory` actually present on the listing (never fabricated categories).
2. `floorPlans`: `FLOOR_PLAN`.
   - Supports image previews inside the Lightbox as well as external PDF document links (`/\.pdf(\?|$)/i`).
   - Surfaces `floorPlanTitle` and `floorPlanAreaSqft` only when stored.
3. `videos`: `VIDEO`.
   - Rendered using native `<video controls preload="metadata">`. Video tabs appear ONLY when `videos.length > 0`.
4. `virtualTours`: `VIRTUAL_TOUR`.
   - External verified interactive walkthrough launcher shown ONLY when `virtualTours.length > 0`. Static photos are never labeled as 360° tours.
5. `brochures`: `BROCHURE`.
   - Official brochure download banner displayed in Price & Area Breakdown only when uploaded.

## Fallback & Integrity Guarantees

- Listings without `IMAGE`/`SITE_PLAN` rows render `MediaFallbackSurface` with CMS-configurable `emptyMediaFallbackText` (`"Architectural photos are pending upload for this listing."`) instead of silent broken images or unrelated stock buildings falsely attributed to the unit.
- Lightbox behavior respects CMS `mediaPolicy.enableLightbox`, `mediaPolicy.enableCategoryTabs`, and `mediaPolicy.maxInitialGalleryThumbs` (range `2..12`, default `5`).
