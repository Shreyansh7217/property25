# 14 — Cross-Module Data Consistency

## 1. Verified Cross-Module Sync Flows
1. **Notifications ↔ Header Bell ↔ Sidebar Badge:** Marking individual notifications read or clicking `Mark all read` in `BrokerNotificationsConsole` broadcasts `NOTIFICATION_SYNC_EVENT` (`detail: { unreadCount }`), immediately updating `BrokerDashboardShell`'s sidebar `Notifications` pill and `GlobalNotificationBell` in sync with `router.refresh()`.
2. **Lead CRM ↔ Pipeline Kanban ↔ Calendar ↔ Analytics:** All 4 views read from Prisma `Lead`, `LeadSiteVisit`, and `LeadFollowUp` via authoritative `/api/broker/leads`, `/api/broker/follow-ups`, and `/api/broker/crm-analytics` endpoints; clicking any pipeline bar in Business Analytics deep-links directly to `/dashboard/broker/leads?status=<STAGE>`.
3. **Properties ↔ Pending Approvals ↔ Assignments ↔ Analytics:** Pending Approvals reuses `BrokerListingsWorkspace` directly with `defaultStatus="PENDING_APPROVAL"`; Top Performing Properties links straight to `/dashboard/broker/properties/[id]/analytics`; Views by Assigned Agent links straight to `/dashboard/broker/agency/assignments`.
4. **Payments ↔ Checkout ↔ Analytics:** `ListingOrder` integer-paise records power `/dashboard/broker/payments`, `/payments/[id]`, and Business Analytics `Commercial Listing Expenditure` (`7D/30D/90D`).
5. **Sidebar Locked OS Items ↔ Command Palette ↔ Upcoming Features Directory:** All 3 surfaces consume the single `BROKER_FUTURE_FEATURE_REGISTRY` and share one reusable `BrokerComingSoonDialog`.
6. **Request Safety:** Race-safe `AbortController` + sequence guards (`reqSeqRef`) protect synchronized analytics switches, and `cache: "no-store"` prevents stale private brokerage telemetry.
