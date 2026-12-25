# 10 — Evidence-Based Performance Insights & Listings Requiring Attention

**Sources:** `buildOwnerPerformanceInsights` and `extractListingsNeedingAttention` in `src/components/owner/owner-analytics-helpers.ts`.

## 1. Evidence-Based Observations (Zero Fabrication Guarantee)

Every observation rendered under `Performance Observations` cites an explicit factual `basis` line and is derived strictly from recorded Property25 counters:

1. **Period Trend Shift:** Triggered only when `series.length >= 6` and `absoluteDelta !== 0`; quotes exact recent-half vs. earlier-half qualified view counts.
2. **Most Viewed Property:** Triggered in All Properties mode when `properties.length >= 2` and the top property has `viewsTotal > 0`; links straight to `/dashboard/owner/properties/[id]/analytics`.
3. **Views Without Enquiries:** Triggered when `viewsTotal >= 20 && enquiryCount === 0`; nudges the owner to verify pricing, description, and contact preferences without promising guaranteed enquiries.
4. **Renewal Review Alert:** Triggered when `evaluateListingExpiry` detects any expired or `<= 7d`-expiring listing; links directly to `/dashboard/owner/payments`.
5. **Tracking Baseline Fallback:** Explains Property25's non-owner, bot-filtered, 15-minute deduplicated tracking methodology when no outlier observations apply.

## 2. Listings Requiring Attention Queue

`extractListingsNeedingAttention` prioritizes actionable listing maintenance items in strict priority order:

1. `CHANGES_REQUESTED` / `REJECTED` moderation feedback → `Update Listing` (`/dashboard/owner/properties/[id]/edit`)
2. `EXPIRED` 30-day listing visibility → `Renew (₹149)` (`/dashboard/owner/listing-checkout?renew=[id]`)
3. Approaching expiry (`<= 7 days` left) → `Renew (₹149)` (`/dashboard/owner/listing-checkout?renew=[id]`)
4. Missing photographs (`mediaCount === 0` on non-closed listings) → `Add Photos` (`/dashboard/owner/properties/[id]/edit`)
