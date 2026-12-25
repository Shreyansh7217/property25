# 21 — Existing Refund Management

## 1. Audited Refund Lifecycle (`reconcileListingOrder` & `processListingWebhook`)

- **How Refunds Occur:** Refunds are issued via Razorpay / Admin operations and reconciled into Property25 via the `refund.processed` Razorpay webhook or manual `POST /api/payments/[id]` status check.
- **Exact Status Mapping:**
  - `refunded >= order.totalPaise` → `ListingOrder.status = "REFUNDED"` (`Refunded` badge)
  - `0 < refunded < order.totalPaise` → `ListingOrder.status = "PARTIALLY_REFUNDED"` (`Partially Refunded` badge)
- **Entitlement Consequences Enforced & Displayed:**
  - Calls `refundListingPeriods(order._id)` → transitions `ListingPeriod.status` to `"REVOKED"` (displayed in UI as `"Visibility period revoked"`).
  - Transitions unconsumed `ListingItem`s (`status !== "SUBMITTED"`) to `"REFUNDED"` (displayed as `"Allocation Revoked (Refunded)"`).
  - Revokes `OwnerEntitlement` when `accountType === "OWNER"`.
- **Self-Serve Refund Request API:** Does **not** exist in the backend — honestly omitted rather than adding a fake refund-request modal. Brokers have direct links to `/refund-policy` and `/dashboard/broker/support` (`Billing Support`) with one-click copyable transaction and Razorpay IDs.
