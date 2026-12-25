# Property25 — Deferred Dashboard Component Intelligence (Phases 21–46)

> **Scope Boundary:** Dashboard redesigns are strictly out of scope for Prompt 02 and for the public-facing website phases (03–20). This document records verified, compatible component candidates discovered during Phase 02 so Broker (27 routes), Property Owner (16 routes), and Super Admin (91 routes) implementation phases start with a curated, workflow-first foundation rather than decorative SaaS metrics.

---

## 1. Shared Dashboard Shell & Core Primitives (All Three Portals)

| Requirement | Shortlisted Candidate | Verified Reference | Dependencies / Notes | Target Portal Files |
|---|---|---|---|---|
| **Collapsible Multi-Section Sidebar Navigation** | `shadcn/ui` `Sidebar` (774L, `ARIA: Y`) | https://ui.shadcn.com/docs/components/sidebar · `https://ui.shadcn.com/r/styles/new-york/sidebar.json` | Zero net-new Radix deps (`@radix-ui/react-slot`, `cva`, `lucide-react`); normalize TW4 `css-var-shorthand`. Supports desktop icon-collapse rail + mobile Radix `Sheet`. | `src/components/dashboard/dashboard-frame.tsx`, `role-dashboard.tsx`, `role-switcher.tsx` |
| **High-Density Data Tables (Sorting, Filtering, Pagination, Row Selection, Bulk Actions)** | `shadcn/ui` `Data Table` (`@tanstack/react-table`) + `Origin UI` Table visual spacing | https://ui.shadcn.com/docs/components/data-table · https://coss.com/ui/docs/components/table *(pattern only)* | Install `@tanstack/react-table` (~15 KB gz, MIT) in Phase 21. Never install `@base-ui/react`. Preserve server-side pagination & CSV/audit filters. | `src/components/ui/table.tsx`, broker leads/listings tables, admin moderation queues |
| **Analytics & Conversion Charts** | `shadcn/ui` `Chart` (`recharts@2.15.4`) | https://ui.shadcn.com/docs/components/chart · `https://ui.shadcn.com/r/styles/new-york/chart.json` | Install `recharts` in Phase 22 ONLY where real MongoDB/analytics time-series exist (`owner-analytics-chart.tsx`, `broker-analytics-view.tsx`). Normalize TW4 `css-var-shorthand`. Map series colors strictly to Burgundy `#6B0F29`, Slate Blue `#2F4A64`, Deep Slate `#1E2936`, and accessible semantic tones. | `src/components/owner/owner-analytics-chart.tsx`, `src/components/broker/broker-analytics-view.tsx` |
| **KPI Summary Cards** | `21st.dev` `Stats Cards with Links` (visual benchmark) + `shadcn/ui` `Card` | https://21st.dev/@ephraimduncan/components/stats-cards-with-links/stats-card-with-area-chart | Daylight White/Ivory surface, `tabular-nums`, crisp drill-down links to actionable filtered views (zero decorative sparklines without real data). | `broker-overview-view.tsx`, `owner-overview-view.tsx`, admin overview |
| **Date Range Picker** | `shadcn/ui` `Calendar` + `Popover` (`react-day-picker`, `date-fns`) | https://ui.shadcn.com/docs/components/calendar · `https://ui.shadcn.com/r/styles/new-york/calendar.json` | Install in Phase 21 for Lead Date Ranges, Razorpay Payment History, and Admin Audit Log filtering. Rewrite TW4 `shadow-xs`/`css-var`. | `listing-payment-history.tsx`, `broker-leads-console.tsx`, admin audit logs |
| **Notification Center & Activity Feed** | Radix `Popover` / `Sheet` + `ScrollArea` (optionally `Magic UI` `animated-list` with `useReducedMotion`) | https://ui.shadcn.com/docs/components/scroll-area · https://magicui.design/docs/components/animated-list | Prioritize unread badges, read/mark-all actions, and deep links over animations. | `src/components/notifications/*`, `owner-notifications-console.tsx` |

---

## 2. Portal-Specific Deferred Candidates

### 2.1 Broker Dashboard (27 Routes — Priority 2, Phases 21–28)
- **Existing Key Modules:** `src/components/broker/{broker-overview-view,broker-listings-workspace,broker-leads-console,broker-lead-detail-workspace,agency-team-console,agency-assignments-console,agency-invitations-console,listing-checkout,listing-payment-history,listing-documentation}.tsx`.
- **Priority Components to Prototype in Phase 21:**
  - **Lead Pipeline View (Table + Optional Kanban Board):** Accessible column/status transitions (`New → Contacted → Site Visit → Negotiation → Closed`) backed by existing lead status endpoints; pair drag-and-drop (`@dnd-kit` if authorized) with mandatory keyboard status dropdown (`Select`) so WCAG AA never breaks.
  - **Listing Pack Checkout & Entitlement Cards:** Clean ₹25/property (5–100 pack) Razorpay checkout stepper & payment receipt table preserving `listing-checkout.tsx` and `listing-payment-detail.tsx`.
  - **Agency Team & Assignment Matrix:** `Data Table` + Radix `DropdownMenu` bulk agent assignment & invitation status pills.

### 2.2 Property Owner Dashboard (16 Routes — Priority 3, Phases 29–35)
- **Existing Key Modules:** `src/components/owner/{owner-overview-view,owner-property-cockpit,owner-enquiries-console,owner-entitlement-panel,owner-property-analytics-view,owner-notifications-console}.tsx` and `src/components/posting/{property-posting-wizard,dynamic-property-fields-step,property-media-uploader}.tsx`.
- **Priority Components to Prototype in Phase 29:**
  - **Guided Multi-Step Property Posting Stepper:** Clear horizontal/vertical progress indicator + draft autosave indicator + `Origin UI` `InputGroup` (`sq.ft.`, `₹`) + drag-and-drop accessible `property-media-uploader.tsx` with cover-photo selection and EXIF/size validation.
  - **Owner Enquiry Inbox:** Split master-detail view (lead list left, buyer message + quick callback/visit status right) replacing cramped tables on mobile.
  - **₹99 Self-Owner Entitlement Card:** Transparent 30-day listing period countdown (based on real database `expiresAt`, never fake urgency) & renewal CTA.

### 2.3 Super Admin Dashboard (91 Routes — Priority 4, Phases 36–46)
- **Existing Key Modules:** 70 component files under `src/components/admin/` covering property/broker/KYC approvals, location & LGD imports, taxonomy/filter configs, CMS/editorial, Razorpay reconciliation, rollout gates, user/role RBAC, and audit logs.
- **Priority Components to Prototype in Phase 36:**
  - **Side-by-Side Approval & Moderation Drawer:** Split review sheet showing submitted property photos, RERA/KYC documents, diff highlights, and `Approve / Request Changes / Reject (Reason Required)` AlertDialog confirmation.
  - **Enterprise Bulk-Action Data Table:** Persistent sticky selection toolbar (`N selected · Approve / Export / Archive`) with explicit confirmation modal and optimistic toast rollback.
  - **Audit Log Diff Inspector:** Monospace `tabular-nums` timeline table with expandable JSON before/after payload viewer, actor/IP/timestamp filters, and role-based permission matrix toggles (`Switch` + `Checkbox`).
  - **Global Command Palette (`Cmd+K`):** `shadcn/ui` `Command` (`cmdk`) scoped strictly to Super Admin for jumping rapidly across 91 admin routes without mega-sidebar clutter.

---

## 3. Deferred Research Questions to Revisit Before Phase 21

1. Evaluate `Untitled UI` React free data-table density tokens vs. `shadcn/ui` TanStack Table for 10+ column admin moderation queues.
2. Confirm whether `@dnd-kit/core` is justified for Broker Lead Kanban or whether clean status-tabbed tables + quick-move dropdowns deliver faster conversion and simpler accessibility.
3. Audit all 70 files in `src/components/admin/` prior to Phase 36 to consolidate duplicated table/filter boilerplate into a single `<AdminResourceTable>` abstraction.
