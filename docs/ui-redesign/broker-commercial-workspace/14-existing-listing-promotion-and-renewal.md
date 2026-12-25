# 14 — Existing Listing Promotion & Renewal

## 1. Supported Renewal Flow (`purchaseKind: "RENEWAL"`)

- **Trigger Points:**
  - Directly from Phase 32 `PropertyExpiryBadge` (`Renew ₹49`) and `PropertyRowActionMenu` (`Renew Visibility (₹49)`) → `/dashboard/broker/listing-checkout?renew=<propertyId>`.
  - Also accessible directly on `/dashboard/broker/listing-checkout` when selecting previously published/expired listings.
- **Commercial Rules Enforced:**
  - Broker renewal price: **`₹49.00` per listing** (`4900 paise`), minimum **`1`** property, max `100`, **`30` days** visibility extension.
  - New listings (`INITIAL`) and renewals (`RENEWAL`) cannot be mixed in the same payment (`listingPurchaseKind()` returns `400` if mixed).
  - `ListingCheckout` adapts its header badge, selection threshold bar (`min 1`), copy, and Order Summary title (`30-Day Renewal Quote`) automatically when `isRenewal` is active.

---

## 2. Listing Promotions / Featured Boosts (Rollout-Locked — Honestly Omitted)

- `advertisement_management` in `src/modules/billing/rollout-gate.ts` is locked in production; no live featured-listing or rank-boost checkout exists for brokers. No fake promotion buttons or fabricated visibility-multiplier claims were added.
