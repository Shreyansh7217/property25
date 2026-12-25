# 15 — Accessibility Report (WCAG 2.2 AA)

**Verification Sources:**
1. Programmatic WCAG 2.2 AA contrast audit (`node scripts/design-system/validate-tokens.mjs` — **30 / 30 color pairs PASS**)
2. Live DOM landmark, heading hierarchy, and ARIA inspection across 22 desktop + 6 tablet + 10 mobile routes (`screenshots/qa-report.json`)
3. Unit & interactive ARIA testing (`tests/phase25-public-website.test.tsx`, `tests/navigation.test.tsx`, `tests/ui05-editorial-and-footer.test.tsx`)

## 1. Color Contrast Verification Summary

| UI Pair | Measured Ratio | WCAG AA Minimum | Status |
| --- | --- | --- | --- |
| Primary Deep Slate Text on White (`#1E2936` / `#FFFFFF`) | `14.73:1` | `4.5:1` | PASS (AAA) |
| Primary Deep Slate Headings on Ivory Creme (`#1E2936` / `#F8F4EA`) | `13.41:1` | `4.5:1` | PASS (AAA) |
| Secondary Body Copy on White (`#3E4D5D` / `#FFFFFF`) | `8.66:1` | `4.5:1` | PASS (AAA) |
| Muted Captions on Ivory Creme (`#546373` / `#F8F4EA`) | `5.61:1` | `4.5:1` | PASS |
| Primary CTA Button (White on Burgundy `#6B0F29`) | `12.17:1` | `4.5:1` | PASS (AAA) |
| Footer White Text on Deep Slate (`#FFFFFF` / `#1E2936`) | `14.73:1` | `4.5:1` | PASS (AAA) |
| Footer Soft Gray Links on Deep Slate (`#D5D9DD` / `#1E2936`) | `10.38:1` | `4.5:1` | PASS (AAA) |
| Input Boundary on White / Ivory (WCAG 1.4.11) | `3.98:1` / `3.63:1` | `3.0:1` | PASS |
| Focus Indicator Burgundy on White / Ivory (WCAG 2.4.13) | `12.17:1` / `11.08:1` | `3.0:1` | PASS |

## 2. Semantic Structure & Keyboard Navigation Findings

- **Single `<h1>` Per Page:** Verified `h1Count === 1` across **100% of audited public templates** after fixing two structural defects discovered during Phase 25:
  1. `/privacy-policy` previously emitted 2 `<h1>` tags -> fixed by moving supplemental notice to `<h2>` inside `CmsDynamicPageRenderer`.
  2. `/resources/emi-calculator` (and sister calculators) previously emitted a hidden print-only `<h1>` -> fixed by converting print title to `<p>`.
- **Landmarks:** Every public route exposes semantic `<header>`, `<nav aria-label="...">`, `<main>`, and `<footer>`.
- **Interactive Disclosure & Filter Controls:**
  - `FooterColumnsNav` exposes `aria-expanded` + `aria-controls` on mobile (`< 768px`) and sets `tabIndex={-1}` / `aria-expanded={undefined}` on desktop (`>= 768px`) so desktop keyboard users do not hit redundant non-collapsible tab stops.
  - `HelpCenterLandingView` category buttons expose `aria-pressed` states and explicit `<label htmlFor="help-search-input" className="sr-only">`.
  - `EditorialFaqAccordion` uses semantic `<button aria-expanded aria-controls>` and `<div role="region">`.
  - `PublicContactSupportView` binds every input with explicit `<label htmlFor="...">` and renders inline validation/submission errors inside `role="alert"`.

## 3. Minor Observations Logged for Ongoing Polish

- Native WebKit `<input type="search">` renders a browser-native blue clear icon beside the custom `X` reset button when text is entered on `/help` (cosmetic only; keyboard & screen-reader clearing work reliably).
