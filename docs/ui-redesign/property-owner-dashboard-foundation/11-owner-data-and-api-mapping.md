# 11 — Owner Data Sources & API Mapping

Phase 36 preserves **100% of existing database schemas, server services, and API contracts** without creating duplicate backend endpoints or shadow state.

| UI Surface | Authoritative Data Source | Caching / Scope Rule |
| --- | --- | --- |
| Server Overview Load (`/dashboard/owner`) | `getOwnerDashboardOverview(actor)` (`src/modules/owner/service.ts`) | `force-dynamic`, `assertOwnerAccountAccess()`, `buildOwnedPropertyScope()` |
| Client Overview Retry | `GET /api/owner/overview` (`src/app/api/owner/overview/route.ts`) | `Cache-Control: no-store`, preserves last confirmed data on error |
| Self-Owner Listing Plan | `ownerEntitlementState(actor)` (`src/modules/listing-payments/owner-entitlement.ts`) + `prisma.property.findUnique` | Scoped strictly to `actor.roles.includes("OWNER")`; gracefully returns `null` for non-owner admin previews |
| Property Inventory | `listManagedProperties(actor)` (`src/modules/properties/posting-service.ts`) | Returns `ManagedPropertyRowDto[]` + complete `statusCounts` |
| Listing Analytics | `getOwnerAccountAnalyticsOverview(actor, { rangeDays: 30 })` | Qualified public views only (`src/modules/properties/analytics-service.ts`) |
| Buyer Enquiries | `listOwnerEnquiries(actor)` / `/api/owner/enquiries` | Scoped strictly to `recipientUserId` or owned properties |
| Notifications & Bell Sync | `listUserNotifications(actor)` + `NOTIFICATION_SYNC_EVENT` | Real-time unread count sync between `GlobalNotificationBell` and `OwnerDashboardShell` sidebar |
| Listing Status Transitions | `PATCH /api/account/properties/[id]/status` | Optimistic version concurrency preserved for Prompt 37 |
| Owner Checkout & Payments | `/api/listing-payments/*` (`₹99` new / `₹149` 30-day renewal) | Server-enforced Razorpay pricing and webhook entitlement allocation |
