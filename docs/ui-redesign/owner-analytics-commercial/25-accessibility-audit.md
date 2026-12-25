# 25 — Accessibility Audit (WCAG 2.1 AA Compliance)

**Audited Interfaces:** `/dashboard/owner/analytics`, `/dashboard/owner/properties/[id]/analytics`, `/dashboard/owner/payments`, `/dashboard/owner/listing-checkout`, `/dashboard/owner/payment-success`, `/dashboard/owner/payment-failed`, `/dashboard/owner/tools`.

## 1. Semantic Structure & Landmarks

- **Single `<h1>` Per Page:** Verified `h1Count === 1` across every single active Playwright capture (`01` through `20`), with logical `h1` → `h2` → `h3` heading outline and skip link (`Skip to owner dashboard content`) in `OwnerDashboardShell`.
- **Landmark Regions:** Named `<section aria-label="...">`, `<nav aria-label="Property Owner Navigation">`, `<nav aria-label="Owner workspace breadcrumb">`, `<aside aria-label="Checkout order summary">`, and `role="alert"` on all recoverable error banners.

## 2. Interactive Data Visualization Accessibility (`OwnerAnalyticsChart`)

- **Keyboard Focusable Data Columns:** Every day bar/column renders an interactive SVG hit target with `tabIndex={0}`, `role="button"`, descriptive `aria-label` (date, views, unique visitors), and `Enter`/`Space`/`Focus` handlers.
- **Live Screen-Reader Readout:** Updating the focused/tapped day updates the `aria-live="polite"` inspection banner immediately.
- **Full Tabular Alternative:** One-click `Table` toggle switches the SVG to a semantic `<table>` (`<thead>`, `<th scope>`, `<tbody>`) with full dates and exact counts (`22-owner-performance-table-mode-1440.png`).
- **Dual-Channel Visual Encoding:** Total Views use filled Burgundy Prime bars while Unique Daily Visitors use a Slate Blue stroked line with white-bordered markers — distinguishable even without color vision.

## 3. Controls, Contrast & Motion Hygiene

- **Metric Definitions:** Every KPI info icon (`OwnerMetricInfoButton`) carries an explicit `aria-label="How <Metric> is calculated"` and keyboard-operable Radix `Popover`.
- **Contrast Discipline:** Zero usage of low-contrast `text-secondary` anywhere in `src/` (guarded by `tests/ui08-production-readiness.test.tsx`); Slate Blue text strictly uses `text-slate-blue-700` (`> 7:1` contrast on white/Ivory Creme).
- **Touch Targets & Reduced Motion:** Mobile controls maintain `>= 40px–44px` height; all `OwnerRouteSkeleton` variants apply `motion-reduce:animate-none`.
