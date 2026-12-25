# 14 — Promotion Performance Attribution Audit

**Audited Tables & Services:** `PropertyAnalyticsDaily`, `Property`, `src/modules/properties/analytics-service.ts`.

## Findings

1. **No Paid Impression / Click Split Exists in Database:** `PropertyAnalyticsDaily` records `viewsCount` and `uniqueViewsCount` per UTC date across organic marketplace browsing. It does not store ad-slot impressions, sponsored CTR, or promotion-attributed enquiries.
2. **Strict Non-Fabrication Compliance:** Property25 owner analytics never fabricates `"Organic vs. Promoted Views"`, `"Ad ROI"`, or `"Boost Lift %"`.
3. **Accurate Attribution Shown Today:** Every view count shown on `/dashboard/owner/analytics` and `/dashboard/owner/properties/[id]/analytics` explicitly states its real tracking scope: non-owner public listing visits, 15-minute visitor deduplication, UTC daily buckets, bots excluded.
4. **Backend Prerequisite for Future Attribution:** Adding paid promotion attribution in a future phase requires a `promotionCampaignId` foreign key on listing view events, separate impression telemetry, and server-side attribution window logic.
