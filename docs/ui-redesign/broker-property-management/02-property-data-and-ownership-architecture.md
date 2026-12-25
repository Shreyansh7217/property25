# 02 — Property Data & Ownership Architecture

## 1. Entity & Ownership Separation

Property25 strictly separates four identity and operational records on every brokerage listing (`Property`):

1. **Legal Owner (`ownerId` / `legalOwnerName`):** The actual property owner record. Under Phase 21 privacy enforcement in `getBrokerPropertyDetail()`, non-owner assigned agents and `STAFF` agency viewers receive `"Property Owner (Private)"` rather than personal owner identity.
2. **Listed By (`listedById` / `listedByName`):** The broker or user who created the listing.
3. **Agency Organization (`organizationId` / `organizationName`):** When operating inside a verified multi-agent agency, properties belong to the agency boundary and enforce active membership checks.
4. **Assigned Agent (`PropertyAssignment` / `activeAssignment`):** Operational relationship lead handling enquiries and viewings, backed by a full chronological `assignmentHistory[]` audit log (`isActive`, `assignedByName`, `note`, `createdAt`, `unassignedAt`).

---

## 2. Three-Axis Status Separation (Non-Negotiable Architecture)

To prevent commercial confusion or misleading claims, the UI never collapses listing lifecycle, payment state, and visibility expiry into a single ambiguous label:

| Axis | Source Field | Formatted UI Display |
|---|---|---|
| **Listing Lifecycle Status** | `property.status` (`ListingStatusValue`) | `BrokerStatusBadge` mapped via `formatPropertyListingStatusLabel()` (`Published`, `Pending Review`, `Draft`, `Changes Requested`, `Rejected`, `Paused`, `Expired`, `Sold`, `Rented`, `Archived`, `Under Offer`) |
| **Payment Entitlement Status** | `property.paymentStatus` | Separate outline `Badge` mapped via `formatPaymentEntitlementLabel()` (`Paid`, `Payment Pending`, `Payment Failed`) |
| **Visibility Expiry** | `property.expiresAt` | Separate `PropertyExpiryBadge` (`Expired`, `Expires in Nd` <= 7d, `Live (Nd left)`) with explicit `Renew ₹49` link to `/dashboard/broker/listing-checkout?renew=<id>` |

---

## 3. Optimistic Concurrency & Data Integrity

- Every property row carries `version: number`.
- Status mutations submit `{ action, expectedVersion: property.version }` to `PATCH /api/account/properties/[id]/status`.
- Listing edits in `PropertyPostingWizard` preserve optimistic version checks and re-fetch authoritative server records after mutations.
- No hard deletion exists: `ARCHIVE` preserves linked customer enquiries, CRM leads, moderation history, and Razorpay payment receipts.
