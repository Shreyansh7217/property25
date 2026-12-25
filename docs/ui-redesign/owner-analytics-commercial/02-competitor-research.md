# 02 — Competitor Research & Benchmarking (Owner Analytics & Commercial)

**Phase:** Super Master Prompt 39 of 50  
**Method:** Live web & product benchmarking of individual-owner and host performance/billing workspaces across Airbnb Host Insights, Zillow Rental Manager, Housing.com / 99acres Owner Dashboards, Stripe Billing, and Razorpay Checkout/Receipts.

---

## 1. Benchmark Insights Applied to Property25 Owner Workspace

| Platform | Pattern Benchmarked | How Adapted for Property25 (Without Copying Broker CRM) |
| --- | --- | --- |
| **Airbnb Host Insights** | Plain-language single-property vs portfolio views, clear timeframe toggles (`7d`/`30d`/`90d`), calm metric definitions, actionable listing-quality checklists instead of complex BI charts | `OwnerPerformanceWorkspace` uses 4 clean KPI cards with inline `OwnerMetricInfoButton` popovers, interactive single-chart focus (`OwnerAnalyticsChart`), and factual `"Listings Requiring Attention"` cards |
| **Zillow Rental Manager** | Photography-first property selector, straightforward views + saves + contacts breakdown, transparent listing renewal dates | Property comparison rows show real cover thumbnail, status badge, exact IST expiry status (`evaluateListingExpiry`), all-time views, enquiries, and shortlist saves |
| **Stripe Billing** | Monospace transaction references with one-click copy, slide-over quick inspection drawer (`Sheet`), crisp status pills (`Captured`, `Pending`, `Failed`, `Refunded`), unambiguous reconciliation guidance | Preserved & tailored `ListingPaymentHistory` + `ListingPaymentDetail` with `property25-owner-shell`, owner-specific `₹99`/`₹149` plan cards, and explicit duplicate-payment prevention |
| **Razorpay Commercial UX** | Hosted modal security notice (never collecting raw card/UPI PIN), INR exact-paise formatting (`₹149.00`), IST timestamps, clear Payment Acknowledgement vs GST Tax Invoice legal distinction | `formatInrExactPaise`, `formatCommercialDateIst`, and `CommercialAcknowledgementNotice` enforced across all owner payment screens |
| **99acres / Housing.com / NoBroker** | Indian real estate financial calculators (Rental Yield, EMI, Area Converter, Stamp Duty) accessible from owner workflows | Curated `OwnerToolsHub` (`/dashboard/owner/tools`) with one-click property asking-price prefill into all 6 verified Prompt 23 calculators |

---

## 2. Explicit Anti-Patterns Rejected

- **Zero Broker CRM Overload:** No multi-stage Kanban funnels, no lead-source attribution charts, no team commission splits, and no dense 12-widget BI grids.
- **Zero Dark-Pattern Upsells:** No fake `"Boost your listing for 5× more leads"` popups or locked checkout traps where paid promotions are disabled server-side.
- **Zero Vanity / Fabricated Metrics:** No synthetic `"Estimated Monthly Income"`, no `"Market Demand Score: 92/100"`, and no `∞%` growth badges when the prior period had `0` views.
