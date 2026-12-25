# 15 — Global Loading, Empty, and Error System

## 1. Complete Route-Level Loading Coverage (`100%` of Broker Pages)
Every operational broker route now ships an immediate, layout-matched `loading.tsx` skeleton respecting `prefers-reduced-motion` (`motion-reduce:animate-none`) while keeping `BrokerDashboardShell`'s sidebar and header completely stable:
- `/dashboard/broker/loading.tsx` (Overview)
- `/dashboard/broker/leads/loading.tsx` & `/leads/[id]/loading.tsx` *(added in Phase 35)*
- `/dashboard/broker/properties/loading.tsx`, `/properties/[id]/loading.tsx`, `/properties/new/loading.tsx` *(Phase 35)*, `/pending-approvals/loading.tsx` *(Phase 35)*
- `/dashboard/broker/payments/loading.tsx`, `/payments/[id]/loading.tsx`, `/listing-checkout/loading.tsx`
- `/dashboard/broker/analytics/loading.tsx`, `/views/loading.tsx`
- `/dashboard/broker/upcoming-features/loading.tsx`
- `/dashboard/broker/settings/loading.tsx`, `/profile/loading.tsx`, `/notifications/loading.tsx` *(all 3 added in Phase 35)*
- `/dashboard/broker/agency/loading.tsx`, `/agency/team/loading.tsx`, `/agency/assignments/loading.tsx`, `/agency/invitations/loading.tsx` *(all 4 added in Phase 35)*

Powered by shared [`BrokerRouteSkeleton`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-route-skeleton.tsx) (`settings`, `form`, `detail`, `list` variants) alongside domain skeletons (`BrokerAnalyticsSkeleton`, `BrokerCommercialSkeleton`).

## 2. Unified Empty & Error Recovery Patterns
- **Actionable Empty States:** Zero fabricated data; clear explanation + direct operational CTA (`Add New Property`, `Show All Notifications`, `Reset Filters`).
- **Recoverable Errors:** Accessible `role="alert"` banners with explicit `Retry` buttons that preserve confirmed snapshots and unsaved form inputs without leaking raw stack traces.
