# 10 — Owner Performance Metric Definitions & Chart Architecture

All metrics rendered on `/dashboard/owner` map 1:1 to authoritative Prisma aggregates computed in `src/modules/owner/service.ts` and `src/modules/properties/analytics-service.ts`.

## 1. Exact Metric Dictionary

| Displayed Metric | Source Field | Exact Definition |
| --- | --- | --- |
| **Total Properties** | `summary.totalListings` | Sum of all non-deleted properties across all `statusCounts` belonging to the authorized owner (`ownerId`, `listedById`, or manageable org scope) — computed from full DB counts, never truncated pagination. |
| **Active Listings** | `summary.activeListings` | Count of authorized listings currently in `ACTIVE` published status. |
| **Pending Review** | `summary.pendingModerationListings + summary.pendingRevisionListings` | Count of listings awaiting initial moderation plus live listings with a queued revision awaiting moderator review. |
| **Buyer Enquiries** | `summary.totalEnquiries` | Count of actual enquiry records associated with the owner's properties (`analyticsOverview.totals.enquiryCount`). |
| **All-Time Views** | `analyticsOverview.totals.viewsTotal` | Qualified public property detail visits across all time, excluding owner/admin previews and rapid refresh duplicates. |
| **30-Day Views / Unique** | `analyticsOverview.totals.periodViews`, `periodUniqueViews` | Qualified public visits and unique daily visitors recorded inside the rolling 30-day window. |
| **Shortlisted / Saved** | `analyticsOverview.totals.favoriteCount` | Actual buyer shortlist/favorite saves across the owner's listings. |

## 2. Visualization (`src/components/owner/owner-analytics-chart.tsx`)
- Pure, zero-dependency responsive SVG (`viewBox="0 0 620 220"`, `w-full`, zero fixed `min-w` horizontal overflow) pairing **Slate Blue (`#2F4A64`)** bars for total views with a **Burgundy Prime (`#6B0F29`)** polyline + nodes for unique daily visitors.
- Paired with an accessible numeric summary row (`All-Time Views`, `30-Day Unique`, `Shortlisted`) and honest empty state when `series.length === 0`.
- **Zero Fabricated Metrics:** Never computes fake week-over-week growth badges, estimated search impressions, CTR, or asking-price-as-revenue totals.
