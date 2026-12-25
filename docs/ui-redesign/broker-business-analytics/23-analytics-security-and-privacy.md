# 23 — Analytics Security and Privacy

## 1. Authentication, Authorization & Tenant Isolation
- **SSR Page Guard:** [`src/app/dashboard/broker/analytics/page.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/broker/analytics/page.tsx) (and `/dashboard/broker/views`) requires authenticated `actor.userId` (`307` redirect to `/login?redirectTo=...` when unauthenticated) and enforces `requireVerifiedBrokerOrOnboardingUser(actor)`. Non-broker roles are redirected cleanly to `/dashboard`.
- **API Route Guards:** Both `GET /api/broker/analytics` and `GET /api/broker/crm-analytics` reject unauthenticated requests with `401` and enforce `resolveBrokerPropertyScope(actor)` / agency role authorization so a broker can **never** query another brokerage's traffic, leads, or agent conversion metrics.
- **Commercial Expenditure Isolation:** `loadOptionalBrokerExpenditureByRange(actor.userId)` filters MongoDB `ListingOrder.find({ userId: actor.userId })` strictly to the authenticated broker's own `userId` and projects only minimal aggregate fields (`status`, `purchaseKind`, `totalPaise`, `createdAt`, `capturedAt`) — zero Razorpay signatures, webhook secrets, or payment IDs are serialized to the client.
- **Private Cache Isolation:** Analytics pages export `dynamic = "force-dynamic"`, and client refreshes pass `cache: "no-store"` so private brokerage telemetry is never cached across sessions or shared CDNs.

## 2. PII Minimization & Zero Customer Exposure
- Analytics responses and UI components display **strictly aggregated counts and shares** — zero buyer phone numbers, buyer email addresses, private contact notes, or unmasked lead PII appear anywhere in the Business Analytics workspace.
- **Dev Showroom Protection:** `/design-system/showroom/broker-business-analytics` enforces `if (process.env.NODE_ENV !== "development") notFound();`, returning `404` in production builds (`next start`).
- **Zero New Tracking / Surveillance:** Phase 34 introduced no new cookies, third-party analytics SDKs, or user-tracking scripts.
