# 11 — Responsive Validation & Accessibility Report (WCAG 2.2 AA)

## 10-Viewport Responsive Sweep (`qa-report.json`)
Verified live against the production Next.js build across both `/cities` and `/cities/bengaluru` from `1920px` desktop down to `320px` minimum mobile width:

| Viewport | `/cities` Horizontal Overflow | `/cities/bengaluru` Horizontal Overflow |
|---|---:|---:|
| `1920 × 1080` | `false` (PASS) | `false` (PASS) |
| `1440 × 900` | `false` (PASS) | `false` (PASS) |
| `1280 × 800` | `false` (PASS) | `false` (PASS) |
| `1024 × 768` | `false` (PASS) | `false` (PASS) |
| `820 × 1180` | `false` (PASS) | `false` (PASS) |
| `768 × 1024` | `false` (PASS) | `false` (PASS) |
| `430 × 932` | `false` (PASS) | `false` (PASS) |
| `390 × 844` | `false` (PASS) | `false` (PASS) |
| `360 × 800` | `false` (PASS) | `false` (PASS) |
| `320 × 568` | `false` (PASS) | `false` (PASS) |

## WCAG 2.2 AA Accessibility Verification
1. **Color Contrast (`node scripts/design-system/validate-tokens.mjs`):** **30/30** locked palette contrast pairs passed (`#1E2936` on `#FFFFFF` `14.73:1`, `#FFFFFF` on `#6B0F29` `12.17:1`, `#1E2936` on `#F8F4EA` `13.41:1`, `#6B0F29` focus ring `12.17:1`). City card and city hero photo labels sit over a real Deep Slate `#1E2936` gradient scrim (`from-inverse/90 via-inverse/45`) ensuring >8:1 readability over bright photography.
2. **Accessible Combobox & Autocomplete (`CitySearch`):** Implements `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-autocomplete="list"`, `role="listbox"`, `role="option"`, `aria-selected`, full `ArrowDown`/`ArrowUp`/`Enter`/`Escape` navigation, and `role="alert"` network error announcements.
3. **State Selection Accessibility:** Desktop `StateNavigation` uses `aria-current="true"` + visible checkmark icon + left border indicator (never relying on color alone). Mobile `MobileStateSelector` uses `@radix-ui/react-dialog` with focus trapping, `aria-label`, Escape dismissal, `44px+` touch targets, and `safe-area-inset-bottom` clearance.
4. **Semantic Landmarks, Breadcrumbs & Reduced Motion:** Single `<h1>` per route, `<nav aria-label="Breadcrumb">` with `aria-current="page"`, accessible `role="status"` loading skeletons with `motion-reduce:animate-none`, and zero hover-dependent controls on touch viewports.
