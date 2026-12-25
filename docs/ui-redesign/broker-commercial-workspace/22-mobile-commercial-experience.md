# 22 — Mobile Commercial Experience

## 1. Zero-Duplicate Mobile Ledger (`< 768px`)

- `ListingPaymentHistory` detects mobile viewports via `window.matchMedia("(max-width: 767px)")` and renders **only** compact, purpose-built mobile transaction cards (`data-testid="mobile-transaction-cards"`) instead of hiding a wide table.
- Each card prioritizes exact tabular amount (`₹125.00`), purchase type, IST timestamp, accessible `PaymentStatusBadge`, listing count + short ref, and **`44px` (`h-11`)** `View Transaction` and `Receipt` (`CAPTURED` only) buttons.

---

## 2. Single-Column Mobile Checkout & Payment Detail (Verified Down to `320px`)

- **Pass 2 Critical Fix Verified:** Added `grid-cols-1` and `min-w-0` on both checkout grid tracks in `ListingCheckout` so mobile viewports (`430px`, `390px`, `360px`, `320px`) stack Batch Review → Draft Picker → Order Summary → `h-12` (`48px`) `Pay ₹125.00 via Razorpay` button cleanly with **zero right-edge clipping** and **`0` inner `<main>` overflow**!
- Mobile transaction detail (`25-mobile-success-390.png`, `26-mobile-uncertain-360.png`) cleanly stacks status card, exact amount panel, copyable references, subtotal/tax/total well, full-width action buttons, related listings, and chronological timeline with zero horizontal scrolling.
