# 23 — Component Source Registry

**Phase:** Super Master Prompt 39 of 50  
All Phase 39 components reuse Property25's existing production primitives (Prompts 04–05, 33, 36–38) and zero unvetted external chart or payment widget libraries.

## 1. New Owner-Specific Components & Modules Created

| File | Responsibility |
| --- | --- |
| `src/components/owner/owner-analytics-helpers.ts` | Metric dictionary (`OWNER_METRIC_DICTIONARY`), zero-safe ratio & half-period comparison math, attention queue extractor, evidence-based insights engine, non-PII CSV builder, calculator prefill URL generator |
| `src/components/owner/owner-performance-workspace.tsx` | Full `/dashboard/owner/analytics` portfolio & single-property reporting workspace, `OwnerMetricInfoButton`, comparison table/cards, buyer interest bars, insights, attention items |
| `src/components/owner/owner-tools-hub.tsx` | Curated `/dashboard/owner/tools` calculator hub with optional property prefill selector and honest valuation disclaimer |
| `src/app/dashboard/owner/analytics/page.tsx` & `loading.tsx` | Authenticated server route + layout-matched loading skeleton |
| `src/app/dashboard/owner/tools/page.tsx` & `loading.tsx` | Authenticated server route + layout-matched loading skeleton |

## 2. Existing Shared & Owner Components Upgraded (Preserving 100% Backward Compatibility)

| File | Phase 39 Upgrade |
| --- | --- |
| `src/components/owner/owner-analytics-chart.tsx` | Upgraded to interactive SVG bar+line chart with hover/tap/keyboard tooltips, series toggles, accessible `Table` toggle, Y-axis `plotInset` framing, and honest UTC deduplication footer |
| `src/components/owner/owner-property-analytics-view.tsx` | Exposed `siteVisitCount` (5 KPIs), `Enquiry ratio`, `OwnerMetricInfoButton`, interactive chart, `Export CSV`, removed misleading `"Real-time"` copy, preserved legacy test strings |
| `src/components/owner/owner-route-skeleton.tsx` | Added `"analytics"`, `"payments"`, and `"tools"` reduced-motion skeletons |
| `src/components/owner/owner-navigation-config.ts` & `owner-shell.tsx` | Added `Listing Performance` (`/dashboard/owner/analytics`) and `Property Tools` (`/dashboard/owner/tools`) + breadcrumbs & Lucide icons |
| `src/components/owner/owner-overview-view.tsx` | Added `"Full Report"` link (`→ /dashboard/owner/analytics`) on the 30-Day Listing Performance card |
| `src/components/broker/listing-payment-history.tsx` | Fixed `"Authoritative owner ledger"`, fixed `property25-owner-shell` on drawer, added owner `₹99`/`₹149` plan cards, honest Promotions availability notice, and `Listing Visibility & 30-Day Renewals` strip (`workspace === "owner"` only) |
| `src/components/broker/listing-checkout.tsx` | Fixed hardcoded `₹49.00` broker renewal price bug on owner renewals (`₹149.00 · 30 days`) + owner single-listing CTA wording |
| `src/components/broker/listing-payment-detail.tsx` | Aligned owner back link to `"Back to Listing Plan & Payments"` |
| `src/app/dashboard/owner/payments/page.tsx`, `payment-success/page.tsx`, `payment-failed/page.tsx`, `properties/[id]/analytics/page.tsx` | Wired real `expiringProperties`, `viewContext="success"|"failed"`, and clean `Property25` page metadata |
