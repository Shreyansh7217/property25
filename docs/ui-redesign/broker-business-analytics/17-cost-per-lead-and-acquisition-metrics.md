# 17 — Cost Per Lead and Acquisition Metrics

## 1. Honest Commercial Audit
During Phase 33 and Phase 34 backend audits, we verified Property25's exact monetization model:
- Brokers pay **per listing publication (`₹25` initial 30-day pack, `₹49` 30-day renewal)** via Razorpay `ListingOrder`.
- Property25 does **not** run a pay-per-lead checkout, per-lead credit deduction wallet, or paid ad-campaign bidding system linked to `Lead.id`.
- Furthermore, `Lead` records do not carry a foreign key to `ListingOrder`, and listing fees span 30-day publication windows across multiple leads that can arrive before or after an order window.

## 2. Explicit Anti-Distortion Decision
Dividing `Confirmed Listing Spend` by `Pipeline Leads` and calling it "Cost Per Lead (CPL)" or "Paid Ad ROI" would produce mathematically distorted, legally misleading unit economics (e.g., an agency with 15 free/existing active listings and 1 renewed ₹49 listing receiving 50 leads would falsely appear to have a ₹0.98 CPL).
- **Decision:** We report **Confirmed Listing Expenditure (`₹25` packs / `₹49` renewals)** transparently alongside **Pipeline Leads** and **Lead Source Breakdown**, and explicitly state inside the `Accounting Scope` disclosure that paid ad-impression ROI and per-lead purchase CPL are not tracked in this release.
