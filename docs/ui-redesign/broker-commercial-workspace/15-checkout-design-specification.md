# 15 — Checkout Design Specification

**Production File:** `src/components/broker/listing-checkout.tsx`  
**Route:** `/dashboard/broker/listing-checkout` (shared with `/dashboard/owner/listing-checkout` via `workspace="owner"`)

---

## 1. Focused 60/40 Split Architecture

1. **Compact Checkout Top Bar:** `BrandLogo`, `Razorpay Verified Checkout` indicator (no unsubstantiated PCI/bank-grade certification badges), `Payment History`, and `Back to Properties`.
2. **Mode Banner & Selection Progress Meter:** Displays active mode (`Broker ₹25 Listing Pack Checkout` vs `30-Day Listing Visibility Renewal`), unit fee badge (`₹25.00 / listing · 30 days`), and live threshold bar (`selected.length / maxProperties` with clear remaining count needed).
3. **Active Processing / Verification Banner:** Appears immediately during `CREATING_ORDER`, `OPENING_GATEWAY`, and `VERIFYING_PAYMENT` with calm spinner, exact payable total, and explicit instruction *"Do not refresh or pay again."*
4. **Left Column (`min-w-0`, ~60% desktop):**
   - **Batch Review Card:** Renders every property in the saved batch with `96×72px` real photo (or ivory placeholder), location/type/purpose, exact server unit fee (`₹25.00`), green `Ready for checkout` status OR amber validation issues banner with direct `Complete listing` link to `/edit`, and remove trigger (disabled once an order exists).
   - **Eligible Drafts / Renewals Picker Card:** Accessible `56px`-tall checkbox rows with reference codes, `Load more eligible drafts` pagination, and `Save Batch & Review Server Price` button.
5. **Right Column (`min-w-0`, `380px` sticky desktop):**
   - **Order Summary Card:** Purchase type, properties selected, unit fee, subtotal, exact server tax label/amount, bold `28px` tabular `Total Payable`, transparent Razorpay payment methods notice (UPI, Cards, Net Banking, Wallets handled inside Razorpay Checkout), `48px` (`h-12`) Burgundy Prime `Pay ₹125.00 via Razorpay` CTA, and explicit Terms, Refund Policy, and moderation disclosure.
