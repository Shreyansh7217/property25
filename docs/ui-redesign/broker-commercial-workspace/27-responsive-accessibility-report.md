# 27 — Responsive & Accessibility Report

## 1. 10-Viewport Responsive Matrix (Pass 3 Playwright Verified — Strict `<main>` + Document Checks)

| Viewport Tier | Width × Height (px) | Document Overflow | Inner `<main>` Overflow | Broken Images | Console / Page Errors |
|---|---|---|---|---|---|
| Desktop Ultra-Wide | `1920 × 1080` | `0` | `0` | `0` | `0 / 0` |
| Desktop Primary | `1440 × 900` | `0` | `0` | `0` | `0 / 0` |
| Desktop Compact | `1280 × 800` | `0` | `0` | `0` | `0 / 0` |
| Tablet Landscape | `1024 × 768` | `0` | `0` | `0` | `0 / 0` |
| Tablet Portrait | `820 × 1180`, `768 × 1024` | `0` | `0` | `0` | `0 / 0` |
| Mobile Large | `430 × 932` | `0` | `0` | `0` | `0 / 0` |
| Mobile Standard | `390 × 844`, `360 × 800` | `0` | `0` | `0` | `0 / 0` |
| Mobile Compact | `320 × 700` | `0` | `0` | `0` | `0 / 0` |

---

## 2. WCAG 2.2 AA Accessibility Verification

- **Icon + Label Payment Statuses:** Every `PaymentStatusBadge` pairs an explicit icon (`CheckCircle2`, `Clock3`, `RefreshCw`, `XCircle`, `RotateCcw`) with semantic high-contrast soft fills and descriptive text — never relying on color alone.
- **Screen-Reader Currency Announcements:** Every key monetary display (`ListingPaymentHistory`, `ListingCheckout`, `ListingPaymentDetail`) exposes spoken `aria-label` values (`"125 rupees INR"`, `"25 rupees and 99 paise INR"`).
- **Live Regions & Semantics:** Processing/verification banners (`role="status" aria-live="polite"`), failure/error banners (`role="alert"`), `role="tablist"` + `aria-selected` status filter tabs, accessible `Copy` button labels (`aria-label="Copy transaction reference ..."`), and `Sheet` focus trapping with `Escape` close.
- **Touch Target Compliance:** All mobile transaction card actions (`View Transaction`, `Receipt`) are `44px` (`h-11`), draft checkbox rows are `>= 56px`, and primary checkout `Pay` CTA is `48px` (`h-12`).
