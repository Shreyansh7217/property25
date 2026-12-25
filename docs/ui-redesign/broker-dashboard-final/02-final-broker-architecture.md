# 02 — Final Broker Dashboard Architecture

## 1. Unified Shell & Layout Hierarchy
All broker pages under `/dashboard/broker/*` render inside a single authoritative frame:
- **Server Auth & Tenancy Gate:** [`src/app/dashboard/layout.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/layout.tsx) enforces authenticated session + role routing, resolves `brokerAgency`, `unreadNotifications`, and `whatsappInboxEnabled={isWhatsappAiModuleEnabled()}`, and passes them through [`DashboardFrame`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/dashboard/dashboard-frame.tsx) into [`BrokerDashboardShell`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-shell.tsx).
- **Scoped Theme Root:** `.property25-theme.property25-broker-shell` isolates broker workspace styling (`#F8F6F1` canvas, `#FFFFFF` surfaces, `#6B0F29` Burgundy Prime, `#2F4A64` Slate Blue, `#D5D9DD` Soft Gray) so zero broker styles ever leak onto the public marketplace, customer account, owner portal, or admin console.
- **Persistent Navigation Chrome:**
  - Desktop sidebar (`252px` expanded / `72px` collapsed icon rail, persisted via `p25.broker.sidebarCollapsed`) with 9 collapsible groups (`p25.broker.navGroups`).
  - Global `64px` sticky header with mobile drawer trigger (`44px`), desktop sidebar toggle, human-readable breadcrumbs (zero raw database IDs), `Cmd/Ctrl+K` command palette, Quick Create dropdown (`Add Property`, `₹25 Checkout`, `Open Leads`), live `GlobalNotificationBell`, and Account Popover.
  - Main content canvas (`max-w-[1440px]`, `px-3.5 sm:px-6 lg:px-8`) with independent per-route `loading.tsx` skeletons.

## 2. Shared Primitive Layers
- **Core Shell & Headers:** `DashboardPageHeader`, `BusinessMetricCard`, `BrokerStatusBadge`, `BrokerRouteSkeleton`
- **Domain Primitives:** `broker-crm-primitives.tsx`, `broker-property-primitives.tsx`, `broker-commercial-primitives.tsx`, `broker-analytics-charts.tsx`, `broker-coming-soon-dialog.tsx`, `broker-feature-registry.ts`.
