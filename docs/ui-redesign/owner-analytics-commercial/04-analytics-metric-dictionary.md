# 04 — Analytics Metric Dictionary

**Source of Truth:** `OWNER_METRIC_DICTIONARY` in `src/components/owner/owner-analytics-helpers.ts` and `src/modules/properties/analytics-service.ts`.  
Every KPI card on `/dashboard/owner/analytics` and `/dashboard/owner/properties/[id]/analytics` renders an accessible `OwnerMetricInfoButton` popover displaying the exact definition, scope, formula, database source, and caveat below.

| Metric ID | Display Label | Scope | Exact Formula / Source | Honesty Caveat |
| --- | --- | --- | --- | --- |
| `periodViews` | Views (`7d` / `30d` / `90d`) | Selected Range (`UTC`) | `SUM(PropertyAnalyticsDaily.viewsCount)` across selected UTC days | Excludes owner previews, admin reviews, bots, and rapid repeat refreshes within 15 minutes |
| `viewsTotal` | All-Time Views | All-Time Cumulative | `Property.viewsTotal` (summed across owned listings when in All Properties scope) | Cumulative qualified public visits since initial publication |
| `periodUniqueViews` | Unique Visitors | Selected Range (`UTC`) | `SUM(PropertyAnalyticsDaily.uniqueViewsCount)` across selected UTC days | Sum of daily deduplicated visitors (a buyer visiting on 2 separate UTC days counts once per day) |
| `enquiryCount` | Buyer Enquiries | All-Time Total | `COUNT(Enquiry)` linked to property scope | Reflects submitted buyer enquiries — never represents completed sales or leases |
| `favoriteCount` | Saved Properties | Active Shortlists | `COUNT(SavedProperty)` for property scope | Current active shortlist count; buyers frequently save multiple properties while comparing |
| `siteVisitCount` | Site Visits | All-Time Total (Single Property) | `COUNT(SiteVisit)` for selected property | Includes requested, confirmed, and completed walkthrough appointments |
| `enquiryRate` | Enquiry Ratio (All-Time) | Compatible All-Time Ratio | `(All-Time Enquiries ÷ All-Time Total Views) × 100` (returns `"—"` when `viewsTotal <= 0`) | Strictly pairs all-time enquiries with all-time views (never mixes all-time enquiries with 30-day views) |

---

## Zero-Fabrication Verification Rules

- **Compatible Denominators Only:** All-time enquiries are NEVER divided by 7-day or 30-day views.
- **Zero-Division Guard:** `computeOwnerEnquiryRate(enquiries, 0)` returns `{ valid: false, ratePct: null, formatted: "—" }`.
- **Zero-Prior Comparison Guard:** `computeSeriesHalfComparison` never outputs `Infinity%` or `NaN%` when the earlier window sum is `0`; instead it displays absolute delta (`+14 in recent 3d (0 in prior 3d)`).
- **Non-Exclusive Activity Bars:** `Buyer Interest Activity` uses horizontal comparison bars rather than a pie/donut chart because views, unique visitors, shortlists, and enquiries overlap across the same user.
