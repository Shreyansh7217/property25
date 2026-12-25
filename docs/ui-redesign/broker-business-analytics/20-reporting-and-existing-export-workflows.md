# 20 — Reporting and Existing Export Workflows

## 1. Domain Report Sub-Navigation
`BrokerAnalyticsView` organizes all supported analytics reports into 4 keyboard-accessible domain tabs (`role="tablist"`):
1. **Executive Overview:** Unified cross-domain briefing (4 KPIs, Daily Traffic Trend + Lead Source Donut, Evidence-Based Observations, Pipeline Stage Distribution, Site Visit Progression, Agent Lead Conversion, Top Performing Properties, Views by Assigned Agent, Confirmed Listing Expenditure).
2. **Leads & Pipeline:** Focused CRM reporting view with horizontal full-width Lead Acquisition Channel Distribution, Current Pipeline Stage Distribution, Site Visits, Overdue Tasks, Closed Lost, and Agent Lead Conversion.
3. **Property Performance:** Full-width (`12-col`) Daily Property Traffic Trend + Top Performing Properties rankings + Views by Assigned Agent.
4. **Commercial Spend:** Focused Razorpay-verified listing fee breakdown (`₹25` packs, `₹49` renewals, refunds) + explicit Accounting Scope boundary.

## 2. Accessible Tabular Data View
Within `BrokerTrafficTrendChart`, brokers can switch instantaneously between the SVG visualization and a structured **Data Table** (`Date (UTC)`, `Total Views`, `Unique Visitors`) for quick audit copying and assistive-technology compatibility.

## 3. Confirmed Unsupported Reporting / Export Capabilities
Audit of `/api/broker/*` confirmed that the following backend workflows **do not exist** in this release and are therefore intentionally not rendered as non-functional buttons:
- Server-generated CSV / Excel / PDF analytics export endpoints
- Custom saved report templates or report builder persistence
- Automated weekly/monthly scheduled email report delivery

*(Note: Individual Razorpay listing payment receipts and invoices remain accessible through `/dashboard/broker/payments/[id]` via the `Open Payments & Billing ↗` link.)*
