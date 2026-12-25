# 23 — Responsive & Accessibility Report

## 1. 10-Viewport Responsive Matrix (Pass 3 Playwright Verified)

Every single viewport below was rendered in headless Chromium via Playwright across `table`, `grid`, `cockpit`, `cockpit-media`, `cockpit-approval`, `rejected`, `empty`, `skeleton`, and interactive portal states (`Popover`, `DropdownMenu`, `AlertDialog`, `Dialog`, `Sheet`):

| Viewport Tier | Tested Widths (px) | Horizontal Overflow (`scrollWidth > innerWidth + 1`) | Broken Images | Console / Page Errors |
|---|---|---|---|---|
| Desktop Ultra-Wide | `1920 × 1080` | `0` | `0` | `0 / 0` |
| Desktop Primary | `1440 × 900` | `0` | `0` | `0 / 0` |
| Desktop Compact | `1280 × 800` | `0` | `0` | `0 / 0` |
| Tablet Landscape | `1024 × 768` | `0` | `0` | `0 / 0` |
| Tablet Portrait | `820 × 1180`, `768 × 1024` | `0` | `0` | `0 / 0` |
| Mobile Large | `430 × 932` | `0` | `0` | `0 / 0` |
| Mobile Standard | `390 × 844`, `360 × 800` | `0` | `0` | `0 / 0` |
| Mobile Compact | `320 × 700` | `0` | `0` | `0 / 0` |

---

## 2. WCAG 2.1 AA Accessibility Verification

- **Landmarks & Semantics:** Semantic `<section aria-label="...">`, `<table>` with `<thead>`/`<th>`, `role="tablist"` + `role="tab"` + `aria-selected`, `role="searchbox"`, `role="alert"` for error and moderation feedback banners, and `role="status"` for mutation confirmation toasts.
- **Screen-Reader Currency Accessibility:** Compact INR prices (`₹5.4 Cr`, `₹4.6 Lakh / mo`) expose full spoken `aria-label` values (`₹5,40,00,000`, `₹4,60,000 per month`).
- **Keyboard Operability:** Verified `Enter` submission on search input, keyboard opening (`Enter`) on Radix `DropdownMenu` row action menus, `Escape` closing on Lightbox `Dialog`, `AlertDialog`, `Popover`, and `Sheet`, and visible `focus-visible:ring-2 focus-visible:ring-primary` focus indicators.
- **Contrast Remediation (Pass 2):** Replaced undefined `bg-deep-slate-900/80` with `#1E2936` (`bg-[#1E2936]/85 text-white`) so white numerals and zoom icons achieve `> 11:1` contrast even over light `#F8F4EA` placeholders.
- **Touch Target Ergonomics:** All mobile interactive controls (`Edit`, `Manage`, `More actions`, Mobile Filter `Sheet` selects & `Reset`/`Apply` buttons) are sized `>= 44px` (`h-11`).
