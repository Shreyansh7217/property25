# 15 — Category and Location Analytics

## 1. Capability Audit Findings
Inspection of [`src/modules/broker/service.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/broker/service.ts), [`src/app/api/broker/analytics/route.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/api/broker/analytics/route.ts), and [`src/app/api/broker/crm-analytics/route.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/api/broker/crm-analytics/route.ts) confirmed:
- Neither analytics API aggregates `Property.category` (`RESIDENTIAL`, `COMMERCIAL`, `LAND`), `Property.listingType` (`BUY`, `RENT`), `Property.city`, or `Property.locality` breakdowns.
- `topProperties` returns at most the top-viewed scoped listings (`id`, `slug`, `title`, `referenceCode`, `status`, `viewsTotal`, `uniqueViewsTotal`, `enquiryCount`, `favoriteCount`, `assignedToName`) without city/category columns.

## 2. Strict Anti-Fabrication Decision
Per Prompt 34 execution boundaries (no unauthorized API contract or database aggregation changes and zero fabricated charts):
- **No synthetic Property Category or City/Locality performance charts** were invented from mocked or incomplete slices.
- Brokers seeking location/category inventory distribution can navigate seamlessly via the `All Properties` link to `/dashboard/broker/properties`, where full server-side category and status filters are live.

## 3. Recommended Backend Extension (Future Phase)
Adding `byCategory[]` and `byCity[]` group-by aggregates to `getBrokerAnalyticsOverview()` in `src/modules/broker/service.ts` (strictly scoped by `resolveBrokerPropertyScope(actor)`) will unlock zero-guesswork category and locality performance tables with no schema migration required.
