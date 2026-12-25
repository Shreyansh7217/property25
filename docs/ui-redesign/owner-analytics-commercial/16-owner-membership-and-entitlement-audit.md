# 16 — Owner Membership & Entitlement Audit

**Audited Code:** `src/modules/listing-payments/service.ts`, `src/modules/billing/rollout-gate.ts`, `src/components/owner/owner-listing-plan-banner.tsx`.

## 1. Current Owner Entitlement Model (Authoritative)

- **Individual Pay-Per-Listing Model:** Self-owners do not purchase recurring subscriptions. Each owner listing order grants a 30-day listing visibility entitlement (`ListingPeriod`) upon server-verified Razorpay payment capture and moderation approval:
  - Initial 30-day listing: **`₹99.00`**
  - Renewal 30-day extension: **`₹149.00`**
- **Replacement / Covered Entitlement Support:** `ListingCheckout` preserves `availableEntitlement` handling when an owner already has a paid unconsumed entitlement, rendering `₹0.00 (Covered)` and `"Use Paid Entitlement & Submit"` transparently.
- **Listing Plan Banner (`OwnerListingPlanBanner`):** Preserved intact on `/dashboard/owner` overview (verified via `tests/phase36-owner-dashboard-foundation.test.tsx`).

## 2. Recurring Membership Plans (`subscriptions_management`)

- Hard-locked (`IN_DEVELOPMENT`) in `src/modules/billing/rollout-gate.ts`.
- Zero fake monthly/annual owner membership tiers, zero auto-renew toggles, and zero fake billing cycles are rendered.
