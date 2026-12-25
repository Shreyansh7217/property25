# 18 — Property Performance & Enquiry Integration

## 1. Real Engagement Metrics (Strict Metric Separation)

Every property surfaces only real persisted counters from the Property25 database:
- **Total Views (`viewsTotal`)** — clearly separated from **Unique Visitors (`uniqueViewsTotal`)** in both the Desktop Table (`842 views (618 uniq)`) and the Cockpit 4-card Performance Strip (`Total Views` card + `Unique Visitors` card).
- **Property Enquiries (`enquiryCount`)** — clickable link straight into `/dashboard/broker/leads` (Phase 30/31 Lead CRM & Sales Pipeline) from both the Table Performance column and the Cockpit `Property Enquiries` KPI card (`Open Lead CRM →`).
- **Saved Favorites (`favoriteCount`)** — real count of home seekers who shortlisted the listing.

---

## 2. Deep Analytics Route Integration

- Every property connects directly to `/dashboard/broker/properties/[id]/analytics` (`OwnerPropertyAnalyticsView`) via `PropertyRowActionMenu` (`Property Performance`) and the `BrokerPropertyCockpit` header (`Analytics` button).
- Portfolio-level views remain accessible via `/dashboard/broker/views` in the persistent `BrokerDashboardShell` sidebar.
- Zero fabricated conversion rates, fake chart curves, or synthetic market-demand percentages are displayed.
