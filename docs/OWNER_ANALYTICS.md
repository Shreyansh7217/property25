# Privacy-Safe Owner Property Analytics

## Tracking Rules & Non-Fabrication Guarantee
`src/modules/properties/analytics-service.ts` implements genuine, strictly non-fabricated traffic metrics:
- **Public-Only Recording**: `recordQualifiedPublicPropertyVisit` runs on SSR public renders of `/property/[slug]` only when `!property.isPreviewMode && property.status === "ACTIVE"`.
- **Self & Staff Exclusion**: Visits by the listing owner (`actor.userId === property.ownerId`), lister (`actor.userId === property.listedById`), or admin/moderator accounts (`ADMIN`, `SUPER_ADMIN`, `MODERATOR`) are excluded.
- **Crawler Filtering**: Common crawler/automated user-agents (`Googlebot`, `crawler`, `spider`, `headless`, `curl`, `wget`, `lighthouse`, etc.) are filtered via `isLikelyBotUserAgent`.
- **Privacy-Safe Deduplication**: Raw IP addresses are never stored. Visitor identity is hashed with HMAC-SHA256 (`computePrivacySafeVisitorHash`) inside `PropertyViewDeduplication` with a 15-minute sliding debounce window and a UTC-day uniqueness key `[propertyId, visitorHash, viewDate]`.

## Aggregation & Visualization
- `PropertyAnalyticsDaily` records daily `viewsCount` and `uniqueViewsCount`.
- `Property.viewsTotal` and `Property.uniqueViewsTotal` maintain total counters alongside live counts of `Enquiry`, `SavedProperty` (favorites), and `SiteVisit`.
- Owners inspect 7-day, 30-day, and 90-day trends via `GET /api/owner/analytics` and `GET /api/owner/properties/[id]/analytics` rendered by `OwnerAnalyticsChart` (`svg`).
