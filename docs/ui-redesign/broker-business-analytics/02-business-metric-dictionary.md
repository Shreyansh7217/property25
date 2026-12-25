# 02 — Business Metric Dictionary

All broker analytics metrics are centrally defined in [`src/lib/analytics/broker-metric-dictionary.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/analytics/broker-metric-dictionary.ts) and exposed directly in the UI via inline `MetricInfoPopover` (`?` / `i`) controls and the right-side **Metric Guide** Sheet drawer.

| Metric ID | Label | Scope | Exact Formula | Authoritative Data Source | Explicit Caveat / Boundary |
|---|---|---|---|---|---|
| `periodViews` | Property Detail Views (Period) | `PERIOD` (`7D/30D/90D`) | `SUM(PropertyAnalyticsDaily.viewsCount)` over selected `rangeDays` (UTC buckets) | Prisma · `PropertyAnalyticsDaily` | 15-minute visitor-deduplicated detail views excluding known bots; NOT search impressions. |
| `periodUniqueViews` | Unique Daily Visitors (Period) | `PERIOD` (`7D/30D/90D`) | `SUM(PropertyAnalyticsDaily.uniqueViewsCount)` over selected `rangeDays` | Prisma · `PropertyAnalyticsDaily` | Aggregated per UTC day; returning visitors on multiple days count once per active day. |
| `activeListings` | Active Published Listings | `CURRENT INVENTORY` | `COUNT(Property WHERE status = 'ACTIVE' AND in broker scope)` | Prisma · `Property` | Point-in-time inventory; unchanged when switching `7D / 30D / 90D`. |
| `totalLeads` | Pipeline Leads (Period) | `PERIOD` (`7D/30D/90D`) | `COUNT(Lead WHERE createdAt >= now - rangeDays AND in broker scope)` | Prisma · `Lead` (CRM) | Distinct inbound enquiry records (not closed buyers). Up to 2,000 recent cohort leads aggregated. |
| `leadConversionRate` | Lead → Won Conversion Rate | `PERIOD` (`7D/30D/90D`) | `(closedWon / totalLeads) × 100` (rounded to 1 decimal; `0%` if `totalLeads === 0`) | Prisma · `Lead` (CRM) | Cohort win rate for leads created in the active window; excludes historical prior-cohort closes. |
| `visitCompletionRate` | Site Visit Completion Rate | `PERIOD` (`7D/30D/90D`) | `(visitsCompleted / visitsRequested) × 100` (`0%` if `visitsRequested === 0`) | Prisma · `LeadSiteVisit` | Counts visits marked `COMPLETED` out of all site visits requested in the active window. |
| `overdueFollowUps` | Overdue Follow-Up Tasks | `CURRENT INVENTORY` | `COUNT(LeadFollowUp WHERE status = 'PENDING' AND dueAt < now)` | Prisma · `LeadFollowUp` | Real-time pending tasks past scheduled IST timestamp; independent of date window. |
| `propertyEnquiryRate` | Enquiry-to-View Ratio | `LIFETIME` | `(enquiryCount / viewsTotal) × 100` (`null` / `—` if `viewsTotal <= 0`) | Prisma · `Property` | Cumulative ratio across listing lifetime; does not measure search-to-click CTR. |
| `commercialListingSpend` | Confirmed Listing Expenditure | `PERIOD` (`7D/30D/90D`) | `SUM(ListingOrder.totalPaise WHERE status = 'CAPTURED') / 100` | MongoDB · `ListingOrder` (Razorpay) | Exact verified listing pack (`₹25`) & renewal (`₹49`) fees. Pending/failed orders excluded. Asking prices are NEVER counted as revenue. |

## Safe Math Invariants
- `calculateSafePercentageChange(current, previous)` returns `null` whenever `previous <= 0` — guaranteeing zero `Infinity%` or `NaN%` badges.
- `calculatePropertyEnquiryRatePct(enquiries, views)` returns `null` when `views <= 0` (rendered as `—`).
- `computeCommercialExpenditureSummary()` operates exclusively in exact integer paise before formatting via `formatInrFromPaise()`.
