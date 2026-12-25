# 26 — Authorization & Payment Security Audit

**Live Production Probe Executed Against:** `next start -H 127.0.0.1 -p 3041` (20 live HTTP probes).

## 1. Live Production Route & API Guard Verification

| Endpoint / Route | Method | Unauthenticated Response | Latency (TTFB) | Security Result |
| --- | --- | --- | --- | --- |
| `/dashboard/owner` | `GET` | `307` → `/login?redirectTo=%2Fdashboard` | `119 ms` | PASS |
| `/dashboard/owner/analytics` | `GET` | `307` → `/login?redirectTo=%2Fdashboard` | `33 ms` | PASS |
| `/dashboard/owner/properties/prop-1/analytics` | `GET` | `307` → `/login?redirectTo=%2Fdashboard` | `37 ms` | PASS |
| `/dashboard/owner/payments` | `GET` | `307` → `/login?redirectTo=%2Fdashboard` | `35 ms` | PASS |
| `/dashboard/owner/listing-checkout` | `GET` | `307` → `/login?redirectTo=%2Fdashboard` | `25 ms` | PASS |
| `/dashboard/owner/payment-success?order=test` | `GET` | `307` → `/login?redirectTo=%2Fdashboard` | `25 ms` | PASS |
| `/dashboard/owner/payment-failed?order=test` | `GET` | `307` → `/login?redirectTo=%2Fdashboard` | `18 ms` | PASS |
| `/dashboard/owner/tools` | `GET` | `307` → `/login?redirectTo=%2Fdashboard` | `19 ms` | PASS |
| `/api/owner/analytics` | `GET` | `401 Unauthorized` | `13 ms` | PASS |
| `/api/owner/properties/prop-1/analytics` | `GET` | `401 Unauthorized` | `7 ms` | PASS |
| `/api/payments/history` | `GET` | `401 Unauthorized` | `5 ms` | PASS |
| `/api/payments/ord-fake-1/receipt` | `GET` | `401 Unauthorized` | `5 ms` | PASS |
| `/api/listing-batches` | `POST` | `403 Forbidden` (CSRF + Auth guard) | `8 ms` | PASS |
| `/api/listing-batches` | `GET` | `405 Method Not Allowed` | `4 ms` | PASS |
| `/design-system/showroom/owner-analytics-commercial` | `GET` | `404 Not Found` (Production guard) | `24 ms` | PASS |
| `/market-intelligence/valuation` | `GET` | `404 Not Found` (Module locked) | `—` | PASS |
| `/dashboard/owner/rentals` | `GET` | `307` → `/login` (Module locked) | `28 ms` | PASS |

## 2. Payment Security & Property Ownership Controls Preserved

- **Server-Side Pricing Authority:** Client never submits payable amounts; `listing-payments/service.ts` calculates `9900` paise (`₹99.00`) for owner initial listings and `14900` paise (`₹149.00`) for owner renewals server-side.
- **Zero Sensitive Card/UPI Input Collection:** All payment instruments execute inside Razorpay's hosted checkout modal; Property25 never collects card numbers, CVVs, or UPI PINs.
- **HMAC Signature & Idempotency Verification:** Preserved 100% and verified via all `63/63` tests in `tests/listing-payments-database.test.ts` (one provider order reused on retry, duplicate callback idempotency, simultaneous duplicate order prevention).
- **Zero PII in Analytics CSV Export:** `buildOwnerTrafficCsv` exports strictly `Date (UTC)`, `Scope`, `Total Qualified Views`, and `Unique Daily Visitors` — zero buyer names, phone numbers, or emails.
- **Cross-Owner IDOR Prevention:** `/dashboard/owner/properties/[id]/analytics` and `/api/owner/properties/[id]/analytics` enforce `assertCanAccessProperty`; `/dashboard/owner/payments/[id]` and `/api/payments/[id]/receipt` enforce `getListingPayment(actor, id)` ownership checks.
