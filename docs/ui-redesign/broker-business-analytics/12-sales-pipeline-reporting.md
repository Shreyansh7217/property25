# 12 — Sales Pipeline Reporting

## 1. Pipeline Stage Taxonomy & Ordering
`CrmPipelineDistributionChart` ([`src/components/broker/broker-analytics-charts.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-analytics-charts.tsx)) orders active CRM statuses deterministically along the brokerage sales progression:
1. `NEW` (New)
2. `CONTACTED` (Contacted)
3. `QUALIFIED` (Qualified)
4. `INTERESTED` (Interested)
5. `SITE_VISIT_SCHEDULED` (Site Visit Scheduled)
6. `SITE_VISIT_DONE` (Site Visit Done)
7. `NEGOTIATION` (Negotiation)
8. `CLOSED_WON` (Closed Won — Emerald accent)
9. `CLOSED_LOST` / `NOT_INTERESTED` (Closed Lost / Not Interested — Slate muted accent)

## 2. Agent Lead Conversion Table & Mobile View
- Rendered whenever `crmData.byAgent.length > 0` across **Executive Overview** and **Leads & Pipeline**.
- **Desktop (`sm+`):** Clean tabular table (`Agent`, `Assigned Leads`, `Closed Won`, `Win Rate`) with right-aligned `tabular-nums`.
- **Mobile (`<640px`):** Dedicated compact stacked list showing Agent Name, `N leads · M won`, and a crisp `X% win` badge — zero horizontal scroll even at `320px`.

## 3. Unsupported Pipeline Valuation
Because Property25 CRM leads do not carry verified brokerage commission agreements or contractual deal values, **weighted pipeline monetary value** is intentionally not fabricated. Asking prices of linked properties are never summed as expected commission revenue.
