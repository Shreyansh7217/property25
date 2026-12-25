# 16 — Component Source Registry (Prompt 29 / Phase 7)

## Zero New External Dependencies
Every Phase 7 component was engineered directly atop Property25's existing approved stack (`React 19`, `Next.js 15.5`, `Tailwind CSS 3.4`, `@radix-ui/react-dialog`, `@radix-ui/react-popover`, `@radix-ui/react-tooltip`, `lucide-react`) — **0 packages added** to `package.json`.

## Production Component Inventory

| Component / Module | File Path | Exports | Reusability Scope |
| :--- | :--- | :--- | :--- |
| Broker Navigation Config | `src/components/broker/broker-navigation-config.ts` | `buildBrokerNavigationSections`, `resolveActiveBrokerNavId`, `resolveBrokerBreadcrumbs`, `buildBrokerCommandItems`, `formatBrokerRoleLabel`, `getBrokerInitials` | Shared across all 27 `/dashboard/broker/*` routes |
| Broker SaaS Application Shell | `src/components/broker/broker-shell.tsx` | `BrokerDashboardShell`, `BrokerNavIcon` | Active global shell for `/dashboard/broker/*` via `DashboardFrame` |
| Broker Dashboard Primitives | `src/components/broker/broker-dashboard-primitives.tsx` | `DashboardPageHeader`, `BusinessMetricCard`, `BrokerStatusBadge`, `BrokerPortfolioChart`, `PortfolioStatusDistribution`, `BrokerOfferSummaryCard`, `BrokerFilterBar`, `BrokerDataTableShell` | Shared across Overview (P29), Lead CRM (P30), Property Console (P31), Analytics & Billing (P32–35) |
| Rebuilt Broker Business Overview | `src/components/broker/broker-overview-view.tsx` | `BrokerOverviewView` | Production `/dashboard/broker` view |
| Broker Overview Server Page | `src/app/dashboard/broker/page.tsx` | `BrokerDashboardPage` | Production Server Component loader |
| Dashboard Frame Integration | `src/components/dashboard/dashboard-frame.tsx` | `DashboardFrame` | Delegates `inBrokerPortal` to `BrokerDashboardShell`; Owner/Builder/Buyer unchanged |
| Notification Bell Extension | `src/components/notifications/global-notification-bell.tsx` | `GlobalNotificationBell` | Added optional `notificationsHref` & `preferencesHref` props |
| Scoped Broker Tokens | `src/styles/globals.css` | `.property25-broker-shell` | Scoped CSS variables extending `.property25-theme` |
| Dev-Only Showroom Preview | `src/app/design-system/showroom/broker-dashboard/page.tsx` + `broker-dashboard-preview-client.tsx` | `BrokerDashboardShowroomPage` | Strictly `NODE_ENV === "development"` (HTTP `404` in production) |
| Phase 29 Automated Test Suite | `tests/phase29-broker-dashboard.test.tsx` | 9 test specs | Navigation, breadcrumbs, shell, collapse, `⌘K`, mobile drawer, chart 7D/30D/90D + error retry, overview states |
