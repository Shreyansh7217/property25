# 17 — Broker ₹25 Offer Preservation & Strict Role Separation

**Rule Source:** `src/modules/listing-payments/rules.ts:133` (`LISTING_FEES`).

## 1. Strict Commercial Separation Matrix

| Parameter | Broker (`BROKER` / `AGENCY_ADMIN`) | Property Owner (`OWNER`) |
| --- | --- | --- |
| New listing fee | **`₹25.00`** (`2500` paise) per listing | **`₹99.00`** (`9900` paise) per listing |
| Minimum properties per initial order | **`5` listings** (`₹125.00` minimum batch) | **`1` listing** (`₹99.00`) |
| Maximum properties per order | `100` listings | `1` listing |
| 30-day renewal fee | **`₹49.00`** (`4900` paise) per listing | **`₹149.00`** (`14900` paise) per listing |
| Commercial offer banner | `BrokerCommercialOfferCard` (`₹25` offer) | Hidden completely; replaced with transparent `₹99`/`₹149` owner plan cards |

## 2. Preservation & Regression Verification

- **Broker Workspace Untouched:** All 8 tests in `tests/phase33-broker-commercial-workspace.test.tsx` continue to pass (`100%`), verifying the Broker `₹25` offer card, `₹125.00` minimum batch rule, `₹49.00` renewal fee, `"Authoritative broker ledger"`, and `property25-broker-shell` slide-over drawer remain 100% preserved.
- **Zero Leakage Into Owner Workspace:** Automated assertions in `tests/phase39-owner-analytics-commercial.test.tsx` verify:
  - `ListingPaymentHistory workspace="owner"` renders `₹99.00` and `₹149.00` with ZERO occurrences of `₹25` or `"Authoritative broker ledger"`.
  - `ListingCheckout workspace="owner"` renewal mode renders `₹149.00` with ZERO occurrences of `₹49.00`.
