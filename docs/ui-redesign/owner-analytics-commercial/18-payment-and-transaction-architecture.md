# 18 — Payment & Transaction Architecture

**Routes:** `/dashboard/owner/payments`, `/dashboard/owner/payments/[id]`, `/dashboard/owner/listing-checkout`, `/dashboard/owner/payment-success`, `/dashboard/owner/payment-failed`.

## 1. End-to-End Architecture

1. **Ledger Page (`src/app/dashboard/owner/payments/page.tsx`):**
   - Strictly authenticates `assertRole(actor, ["OWNER"])` and `requireListingCustomer(actor)`.
   - Fetches paginated payment ledger (`listingPaymentHistory(actor)`) and active/paused/expired owned properties (`listManagedProperties`) in parallel.
   - Renders `ListingPaymentHistory workspace="owner"` with 3 KPI cards (`Recorded Orders`, `Captured Payments`, `Pending / Reconciling`), owner `₹99`/`₹149` plan explainer, honest Promotions availability notice, `Listing Visibility & 30-Day Renewals` strip, 7-tab status filter bar, Stripe-grade desktop table (or zero-duplicate mobile cards `< 768px`), and `property25-owner-shell` quick-inspection slide-over drawer.
2. **Exact-Paise Currency Formatting (`formatInrExactPaise`):**
   - Never converts paise to floating-point rupees using naive division without rounding; displays crisp Indian tabular currency (`₹99.00`, `₹149.00`, `₹248.00`) with full screen-reader `aria-label` values.
3. **Honest Pagination Aggregates:**
   - Displays `"Captured Payments"` ONLY when the entire unfiltered ledger fits on page 1 (`status === "" && data.total <= pageSize`); otherwise explicitly labels `"Captured (This Page)"` so owners never confuse page sums with lifetime totals.
4. **IST Timestamps & Reconciliation Controls:**
   - Every transaction timestamp renders cleanly in `IST` (`formatCommercialDateIst`) with `suppressHydrationWarning`.
   - Status filter requests use `AbortController` + monotonic request sequence guards to eliminate race conditions during fast tab switching.
