# 12 — KPI Data Definition Registry (Prompt 29 / Phase 7)

## Zero-Fabrication KPI Governance
Every metric displayed in the Broker Business Overview maps 1:1 to a verified field returned by `getBrokerDashboardOverview()` (`src/modules/broker/service.ts`) or `getBrokerAnalyticsOverview()` (`/api/broker/analytics`). No synthetic trend deltas, estimated revenue figures, or mock ratios are displayed.

## Registered KPI Definitions

| KPI Card / Stat | Exact Source Field(s) | Formatting Rule | Supporting Context Line | Drill-Down Destination |
| :--- | :--- | :--- | :--- | :--- |
| **Published Live** | `summary.publishedListings` | `toLocaleString("en-IN")`, `tabular-nums` | `{totalListings} total · {draftListings} drafts` | `/dashboard/broker/properties` |
| **Enquiries & Leads** | `summary.totalEnquiries` | `toLocaleString("en-IN")`, `tabular-nums` | `{openFollowUps} follow-ups · {scheduledSiteVisits} visits` (or unread alerts fallback) | `/dashboard/broker/leads` |
| **Public Views** | `summary.totalViews` | `toLocaleString("en-IN")`, `tabular-nums` | `{totalFavorites} saved favorites` | `/dashboard/broker/analytics` |
| **Pending Approvals** | `summary.pendingApprovalListings` | `toLocaleString("en-IN")`, `tabular-nums` | `{changesRequestedListings} revision · {rejectedListings} rejected` | `/dashboard/broker/pending-approvals` |
| **Period Views (`7D/30D/90D`)** | `analytics.totals.periodViews` | `toLocaleString("en-IN")`, `tabular-nums` | Sum of `series[].viewsCount` over active window | `/dashboard/broker/analytics` |
| **Period Unique Visitors** | `analytics.totals.periodUniqueViews` | `toLocaleString("en-IN")`, `tabular-nums` | Sum of `series[].uniqueViewsCount` over active window | `/dashboard/broker/analytics` |
| **Active Listings (Chart)** | `analytics.totals.activeListings` | `toLocaleString("en-IN")`, `tabular-nums` | Scoped `status === "ACTIVE"` count | `/dashboard/broker/properties` |
| **Saved Shortlists (Chart)** | `analytics.totals.favoriteCount` | `toLocaleString("en-IN")`, `tabular-nums` | Real saved favorites across broker inventory | `/dashboard/broker/analytics` |
| **Inventory Status Mix** | `publishedListings`, `pendingApprovalListings`, `changesRequestedListings`, `draftListings`, `rejectedListings` | Exact count + `Math.round(count / max(totalListings, sum) * 100)%` | Proportional segmented bar; honest empty message at `0` | `/dashboard/broker/properties` & `/pending-approvals` |

## Explicitly Omitted Metrics (No Backend Source)
- Monthly commission / GCI revenue.
- Prior-period `%` comparison deltas (e.g., `+14.2% vs last month`).
- Average response SLA minutes (until CRM telemetry computes it in backend).
- Wallet credits or subscription renewal dates.
