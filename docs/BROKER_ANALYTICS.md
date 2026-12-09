# Broker & Agency Analytics

## Verified Real-Data Pipeline

Brokerage performance metrics in `/dashboard/broker/analytics` and `/dashboard/broker/properties/[id]/analytics` read strictly from canonical marketplace counters and aggregated daily buckets:
- `Property.viewsTotal` and `Property.uniqueViewsTotal`
- `PropertyAnalyticsDaily` (`viewsCount`, `uniqueViewsCount`, scoped over 7, 30, or 90 days)
- Live relational `_count` values for `Enquiry` and `SavedProperty`

No randomized series, inflated impression multipliers, or seeded synthetic views are generated anywhere in the brokerage portal.

## Agency Scoped Attribution (`getBrokerAnalyticsOverview`)

- **Agency Owners / Admins / Managers**: View totals and time-series across all non-deleted inventory in their agency plus personal listings, along with **By-Agent Attribution (`byAgentSummary`)** summarizing assigned property counts and cumulative views per active assigned agent.
- **Independent Brokers & Agents**: View metrics scoped strictly to listings they own, listed, or actively hold via `PropertyAssignment`.
- **Per-Listing Drilldown**: `getManagedPropertyScopeWhere` in `src/modules/properties/analytics-service.ts` includes active `PropertyAssignment` members in non-suspended organizations so assigned agents can safely inspect `/dashboard/broker/properties/[id]/analytics`.

## Admin Controls

Platform administrators can disable brokerage portfolio charts platform-wide via `PropertyPostingSettings.showBrokerAnalytics` or toggle dashboard analytics cards via the CMS `showAnalyticsWidget` section option.
