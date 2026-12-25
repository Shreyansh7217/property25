# 15 — Responsive & Accessibility Report

## 10-Viewport Responsive Sweep Across 5 Core Calculator Routes (`50 / 50` Checks PASS)
Executed automated Playwright geometry verification (`document.documentElement.scrollWidth <= window.innerWidth`) in Pass 3 (`docs/ui-redesign/property-tools/screenshots/final/qa-report.json`):

| Viewport Width | `/resources` | `/resources/emi-calculator` | `/resources/affordability-calculator` | `/resources/rental-yield-calculator` | `/resources/area-converter` |
|---:|:---:|:---:|:---:|:---:|:---:|
| `1920px` | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) |
| `1440px` | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) |
| `1280px` | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) |
| `1024px` | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) |
| `820px` | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) |
| `768px` | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) |
| `430px` | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) |
| `390px` | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) |
| `360px` | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) |
| `320px` | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) |

**Result:** **`50 / 50` viewports passed with `0px` horizontal overflow** and single-line desktop H1 height (`39–40px` across all `9` tool routes).

## WCAG 2.2 AA Accessibility Findings & Compliance
1. **Color Contrast (`validate-tokens.mjs`):** `30/30` contrast pairs passed (`14.73:1` Deep Slate on White, `13.41:1` Deep Slate on Ivory Creme, `12.17:1` White on Burgundy Prime, `11.08:1` focus indicator on Ivory).
2. **Accessible Radix Sliders (`@radix-ui/react-slider`):** Every financial slider exposes `role="slider"`, `aria-label`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, and formatted `aria-valuetext`. Live keyboard `ArrowRight` scrubbing verified in Playwright on `/resources/emi-calculator`.
3. **Noise-Free Live Updates:** Removed noisy `aria-live="polite"` spam on per-tick slider badges (`aria-live="off"`) to prevent screen-reader flooding during slider drag, while keeping `role="alert"` on inline validation messages and `CalculationErrorState`.
4. **Accessible Charts & Tables:**
   - All SVG charts expose `role="img"` with explicit descriptive `aria-label` summaries plus exact numeric legends outside the chart.
   - `AnnualPrincipalInterestChart` bars are keyboard-focusable `<button>` elements.
   - Amortization and Quick Area Conversion tables use semantic `<thead>`, `<th scope="col">`, `aria-expanded` row toggles, and horizontal scroll wrappers so `320px` screens never break page width.
5. **Mobile Numeric Keyboards & Motion:** All numeric fields set `inputMode="decimal"`, touch targets meet `40px–48px` height (`h-11`/`h-12`/`min-h-10`), and transitions honor `motion-reduce:transition-none`.
