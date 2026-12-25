# 09 — Executive Dashboard Design Specification

## Production Files
- `src/app/admin/page.tsx` (Server route entry with `assertPermission(actor, "admin:access_dashboard")` and `?range=` parsing)
- `src/modules/admin/executive-overview-service.ts` (Read-only multi-domain aggregation service)
- `src/components/admin/admin-executive-dashboard.tsx` (7-Row Executive Command Center UI)

## 7-Row Information Architecture (`01-executive-first-fold-1440.png`, `02-executive-fullpage-1440.png`)

| Row | Section | Layout Grid | Operational Role |
|---|---|---|---|
| **Row 01** | **Executive Page Header** | Flex row (`lg:justify-between`) | `Property25 Command Center` eyebrow, `Executive Dashboard` H1, truthful IST snapshot pill (`Snapshot: DD MMM, HH:MM IST`), Reporting Period switcher (`7D` / `30D` / `90D` / `All time`), manual `Refresh` (`router.refresh()`), and primary `+ Add Property` CTA |
| **Row 02** | **Operational Attention Center** | `md:grid-cols-2 2xl:grid-cols-3` | Renders ONLY non-zero actionable pending queues (Moderation, Verifications, Support, Enquiries, Projects, Payments) with urgency shading and direct links; displays single-line emerald *"All operational queues clear"* bar when empty |
| **Row 03** | **Primary Executive KPI Grid** | `sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6` | 6 high-signal platform metrics (`Registered Users`, `Active Listings`, `Pending Review`, `Buyer Enquiries`, `Net Listing Collections`, `Verifications & Tickets`) with explicit `Lifetime` vs period tags and `tabular-nums` |
| **Row 04** | **Marketplace Growth & Distribution** | 12-Col (`xl:col-span-8` + `xl:col-span-4`) | Left: pure-SVG `AdminMarketplaceGrowthChart` with Chart/Data Table toggle. Right: tabbed `Platform Distribution` panel (`Users` multi-role bars vs `Inventory` category bars + separate Publication/Moderation chips) |
| **Row 05** | **Operational Queues** | 12-Col (`xl:col-span-8` + `xl:col-span-4`) | Left: `Properties Requiring Review` 5-column enterprise `AdminDataTable`. Right: stacked `Business Verification Queue` (zero Aadhaar/PAN/docs) + `Enquiries & Lead Operations` (Customer Enquiries vs CRM Leads strictly separated) |
| **Row 06** | **Commercial Performance & ₹25 Offer** *(Financial RBAC-gated)* | 12-Col (`xl:col-span-5` + `xl:col-span-7`) | Left: INR Gross Captured, Refunded, Net Collections, Broker vs Owner split + `₹25 Early Access Offer` executive summary. Right: `Recent Verified Transactions` enterprise `AdminDataTable` (zero payment credentials/tokens) |
| **Row 07** | **Location Distribution & Recent Activity** | 12-Col (`xl:col-span-5` + `xl:col-span-7`) | Left: Top Marketplace Cities (active vs total Property25 inventory bars + honest disclaimer). Right: `Recent Administrative Activity` audit preview + honest planned-infrastructure footer linking `/admin/system/performance` |

## Brand Color Application
- **Burgundy Prime (`#6B0F29`):** Active period button (`30D`), primary `+ Add Property` CTA, active chart series, active tabs, inventory category bars, active navigation states.
- **Slate Blue (`#2F4A64` / `text-slate-blue-700`):** Supporting text, secondary chart series, user role bars, city inventory bars, structural icons (`0` `text-secondary` occurrences).
- **Ivory Creme (`#F8F4EA`):** Page canvas tint (`bg-ivory-50/45`), table headers, KPI period chips, metric sub-boxes.
- **Soft Gray (`#D5D9DD`):** Restrained `1px` borders (`border-p25-neutral-200`) and chart gridlines.
- **Deep Slate (`#1E2936`):** Primary display titles, KPI numerals, and table primary cells.
