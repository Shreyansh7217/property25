# 06 — Transaction History Design Specification

**Production File:** `src/components/broker/listing-payment-history.tsx`

---

## 1. Balanced 8/4 Overview Composition (Refined in Pass 2)

- **Left (`xl:col-span-8`):**
  - Top Row: 3 compact `BusinessMetricCard`s — `Recorded Orders` (`data.total`), `Captured Payments` (labeled **`Captured (This Page)`** whenever `status !== ""` or `data.total > 20` so partial paginated sums are NEVER misrepresented as lifetime totals!), and `Pending / Reconciling` count.
  - Bottom Row: 2-column Commercial Pricing Reference Card (`New Listing Batches · ₹25.00/listing` + `30-Day Renewals · ₹49.00/listing`) matching the exact vertical height of the right-rail offer card with zero stretched white voids.
- **Right (`xl:col-span-4`):** `BrokerCommercialOfferCard` (`₹25.00 / new listing · min 5 (₹125.00)`, `₹49.00` renewal, honest moderation notice, and `Start ₹25 Listing Checkout` CTA).

---

## 2. Ledger Table Columns & Slide-Over Quick Drawer

| Column | Responsive Rule | Content |
|---|---|---|
| **Transaction / Order** | Always visible | Mono local ref (`_id.slice(0, 12)`) + `CopyReferenceButton`, purchase kind label, mono `razorpayOrderId`. |
| **Razorpay Payment ID** | `hidden xl:table-cell` (Refined in Pass 2 so `1024px` never clips Amount!) | Mono `paymentId` + `CopyReferenceButton` (also visible inside slide-over drawer at all widths). |
| **Listings** | Always visible | Compact badge showing `propertyIds.length`. |
| **Amount** | Right-aligned `tabular-nums` | Exact integer-paise INR (`₹125.00`, `₹147.00`, `₹49.00`) + currency code + spoken `aria-label`. |
| **Date (IST)** | Always visible | `Asia/Kolkata` date + time (`16 Dec 2026 / 12:42 pm`). |
| **Status** | Always visible | `PaymentStatusBadge` (accessible icon + soft semantic pill). |
| **Actions** | Sticky opaque right rail | `Inspect` (opens Stripe-grade `500px` slide-over `Sheet` drawer) + `Download` acknowledgement icon (strictly when `status === "CAPTURED"`). |
