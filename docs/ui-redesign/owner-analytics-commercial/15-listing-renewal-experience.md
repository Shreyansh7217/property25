# 15 — Listing Renewal Experience (30-Day Owner Visibility Extensions)

**Routes:** `/dashboard/owner/payments`, `/dashboard/owner/analytics`, `/dashboard/owner/properties`, and `/dashboard/owner/listing-checkout?renew=[propertyId]`.

## 1. End-to-End Owner Renewal Journey

1. **Visibility & Expiry Detection (`evaluateListingExpiry`):**
   - `EXPIRED` listings display urgent warning state (`Expired on <date>`) with primary Burgundy Prime `Renew · ₹149` CTA.
   - `ACTIVE` listings within `<= 7` days of `expiresAt` display amber approaching-expiry notice (`Expires on <date> (Nd left)`) inside both `Listing Performance → Listings Requiring Attention` and `Listing Plan & Payments → Listing Visibility & 30-Day Renewals`.
2. **Server-Wired Expiring Strip (`src/app/dashboard/owner/payments/page.tsx`):**
   - Queries `listManagedProperties(actor, { statuses: ["ACTIVE", "PAUSED", "EXPIRED"], pageSize: 20 })` and passes real `expiresAt` dates to `ListingPaymentHistory`.
   - Zero fake expiry timers: listings without an active 30-day period honestly state `"No active 30-day period recorded"`.
3. **Critical Production Bug Fixed in Renewal Checkout (`src/components/broker/listing-checkout.tsx`):**
   - **Before Phase 39:** Line 696 hardcoded `"Choose Properties to Renew (₹49.00 each)"` even for `workspace === "owner"`.
   - **After Phase 39:** Displays `"Choose Your Property to Renew (₹149.00 · 30 days)"`, `"Review & Lock Server Price"`, `"Lock quote to continue"`, and `"Lock Price to Enable Payment"`, matching the authoritative `LISTING_FEES.OWNER.renewal = 14900` (`₹149.00`) server quote.
   - Verified by unit tests (`tests/phase39-owner-analytics-commercial.test.tsx`) and desktop/mobile screenshots (`12-owner-checkout-renewal-desktop-1440.png`, `13-owner-checkout-renewal-mobile-390.png`).
