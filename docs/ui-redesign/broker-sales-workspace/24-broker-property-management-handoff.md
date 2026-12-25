# 24 — Broker Property Management Handoff (Prompt 32 Prep)

## Purpose
Prepares **Super Master Prompt 32/50 (Ultra-Premium Broker Property Management, Advanced Property Inventory Table, Property Listing Cards, Listing Status Management, Property Editing, Media Management, Property Approval Tracking & Listing Operations)** with exact audited routes, APIs, business rules, and reusable components.

## 1. Audited Broker Property Management Routes & Components
| Route | Server Component / Workspace | Purpose |
| :--- | :--- | :--- |
| `/dashboard/broker/properties` | `src/app/dashboard/broker/properties/page.tsx` → `BrokerListingsWorkspace` (`src/components/broker/broker-listings-workspace.tsx`) | Main broker property inventory with status filters (`ALL`, `DRAFT`, `PENDING_PAYMENT`, `PAYMENT_FAILED`, `PAYMENT_COMPLETED`, `PENDING_APPROVAL`, `APPROVED`, `PUBLISHED`, `REJECTED`, `PAUSED`, `EXPIRED`, `SOLD`, `RENTED`, `ARCHIVED`), search, and pagination (`20/page`). |
| `/dashboard/broker/properties/new` | `src/app/dashboard/broker/properties/new/page.tsx` | Multi-step listing creation workflow (`propertyPostingMutationSchema`). |
| `/dashboard/broker/properties/[id]` | `src/app/dashboard/broker/properties/[id]/page.tsx` → `BrokerPropertyCockpit` (`src/components/broker/broker-property-cockpit.tsx`) | Single property operational cockpit (agent reassignment, listing entitlement, documentation, status actions). |
| `/dashboard/broker/properties/[id]/edit` | `src/app/dashboard/broker/properties/[id]/edit/page.tsx` | Full property edit flow (respects `reReviewOnCriticalEdit`). |
| `/dashboard/broker/properties/[id]/preview` | `src/app/dashboard/broker/properties/[id]/preview/page.tsx` | Private broker preview of listing before or during moderation. |
| `/dashboard/broker/properties/[id]/analytics` | `src/app/dashboard/broker/properties/[id]/analytics/page.tsx` | Single property views, saves, and enquiry performance metrics. |
| `/dashboard/broker/pending-approvals` | `src/app/dashboard/broker/pending-approvals/page.tsx` | Pre-filtered `BrokerListingsWorkspace` (`status=PENDING_APPROVAL`). |
| `/dashboard/broker/views` | `src/app/dashboard/broker/views/page.tsx` | Portfolio-wide property views breakdown. |
| `/dashboard/broker/listing-checkout` | `src/app/dashboard/broker/listing-checkout/page.tsx` → `listing-checkout.tsx` | Existing **₹25/listing batch checkout** (min 5 eligible drafts/rejected listings = ₹125, 30-day live period, ₹49 renewal). |

## 2. Verified Backend APIs & Business Rules (`src/modules/listing-payments/inventory.ts` & `src/modules/properties/posting-service.ts`)
- **Inventory List API:** `GET /api/broker/properties?status=&q=&page=&sort=&eligible=true` → `brokerInventory()` enriches `listManagedProperties()` rows with `ListingItem` + `ListingOrder` (`paymentStatus`: `PENDING_PAYMENT | PAYMENT_FAILED | PAYMENT_COMPLETED | null`, `paymentOrderId`, `createdAt`).
- **Status Mutation API:** `PATCH /api/account/properties/[id]/status` (`ownerPropertyStatusActionSchema`) with `{ action, expectedVersion }` optimistic concurrency (Pause, Resume, Mark Sold/Rented, Archive, Submit for review — preserving moderation & payment entitlements!).
- **Single Property APIs:** `GET/PATCH/DELETE /api/broker/properties/[id]`, `/api/broker/properties/[id]/documentation`, `/api/broker/properties/[id]/listing-entitlement`.
- **Posting & Moderation Settings (`PropertyPostingSettings`):** `maxImages: 15`, `maxFloorPlans: 4`, `maxVideos: 2`, `maxBrochures: 2`, `maxImageSizeMb: 8`, `requireCoverImage: true`, `requireModeration: true`, `reReviewOnCriticalEdit: true`, `allowPausePublished: true`, `requireAgencyVerificationForPosting: true`.
- **Ownership & Agency Rules:** Agency managers can reassign properties across active non-viewer agency members (`canReassign` in `getBrokerPropertyDetail`); `STAFF` viewers cannot mutate listings.

## 3. Existing Limitations & Gaps for Prompt 32 to Respect
1. **No Bulk Property Status Endpoint:** `PATCH /api/account/properties/[id]/status` operates per property (unlike `POST /api/broker/leads/bulk-assign` or multi-listing `₹25` batch checkout); do NOT invent unsupported bulk delete/publish APIs.
2. **Hardcoded Brand Hex in Current `BrokerListingsWorkspace`:** `src/components/broker/broker-listings-workspace.tsx` currently uses old `#6B1D2F` hardcoded classes and raw rounded filter pills — Prompt 32 should migrate it cleanly onto `DashboardPageHeader`, `BusinessMetricCard`, `BrokerStatusBadge`, `BrokerDataTableShell`, and Property25's locked `#6B0F29` design tokens!
3. **Preserve ₹25 Checkout & Moderation Integrity:** Never bypass `PENDING_PAYMENT` → `PENDING_MODERATION` → `ACTIVE` publication gates or `expectedVersion` checks.

## 4. Ready-to-Reuse Primitives from Prompts 29–31
- `BrokerDashboardShell`, `DashboardPageHeader`, `BusinessMetricCard`, `BrokerStatusBadge`, `BrokerFilterBar`, `BrokerDataTableShell`, `formatPropertyAskingPrice`, `formatCrmTimestampIst`.
