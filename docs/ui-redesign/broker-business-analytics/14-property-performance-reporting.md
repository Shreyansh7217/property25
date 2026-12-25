# 14 — Property Performance Reporting

## 1. Portfolio Traffic & Top Performing Properties
Implemented across **Executive Overview** and the dedicated **Property Performance** tab in [`src/components/broker/broker-analytics-view.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-analytics-view.tsx):
- **Primary Traffic Visualization:** Full-width (`xl:col-span-12`) `BrokerTrafficTrendChart` displaying daily deduplicated public detail-page views and unique daily visitors over `7D | 30D | 90D`.
- **Top Performing Properties (Ranked by Cumulative Views):**
  - Displays listing title (`title` tooltip on truncation), `referenceCode`, assigned agent name, live `BrokerStatusBadge`, cumulative `viewsTotal` + `uniqueViewsTotal`, `enquiryCount` + `favoriteCount` (saves), computed `Enq / View` ratio (`calculatePropertyEnquiryRatePct`), and direct `Inspect ↗` drill-down link to `/dashboard/broker/properties/[id]/analytics`.
  - **Responsive Architecture:** Dedicated mobile card stack (`md:hidden`) displaying every metric (`Views`, `Enquiries`, `Enq/View`, `Inspect`) in a 3-column summary band with zero horizontal scrolling, paired with the full tabular grid (`hidden md:block`) on tablet/desktop.
- **Views by Assigned Agent:** Side panel (`xl:grid-cols-[minmax(0,1fr)_272px]`) summarizing assigned listing count and cumulative views per agent, linked directly to `/dashboard/broker/agency/assignments`.

## 2. Route Alias Support
`/dashboard/broker/views` (`Property Views` in the broker sidebar) directly re-exports `/dashboard/broker/analytics/page.tsx` and now ships its own layout-matched `loading.tsx`.

## 3. Explicit Scope Boundaries
- Listing search impressions and click-through rate (CTR) are NOT tracked in Prisma; `viewsTotal` strictly represents 15-minute deduplicated public property detail-page views.
- Per-property metrics in `topProperties` are cumulative lifetime totals (explicitly captioned in the card header).
