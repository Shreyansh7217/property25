# 12 — Accessibility Compliance Report (WCAG 2.2 AA)

## Automated Token & Contrast Verification
`node scripts/design-system/validate-tokens.mjs` verified **30/30** foreground/background and UI-component contrast pairs pass WCAG 2.2 AA thresholds:
- **Primary Text on White (`#1E2936` on `#FFFFFF`):** `14.73:1` (min `4.5:1`)
- **Primary Text on Ivory Creme (`#1E2936` on `#F8F4EA`):** `13.41:1` (min `4.5:1`)
- **Primary CTA White on Burgundy (`#FFFFFF` on `#6B0F29`):** `12.17:1` (min `4.5:1`)
- **Secondary CTA White on Slate Blue (`#FFFFFF` on `#2F4A64`):** `9.19:1` (min `4.5:1`)
- **Inline Validation Error (`#B42318` on `#FDECEB` / `#FFFFFF`):** `5.75:1` / `6.57:1` (min `4.5:1`)
- **Confirmation Semantic Green (`#18794E` on `#E7F5EE` / `#FFFFFF`):** `4.81:1` / `5.41:1` (min `4.5:1`)
- **Input Boundaries (`#738190` on White/Ivory, WCAG 1.4.11):** `3.98:1` / `3.63:1` (min `3:1`)
- **Focus Indicators (`#6B0F29` on White/Ivory, WCAG 2.4.13):** `12.17:1` / `11.08:1` (min `3:1`)

## Dialog, Keyboard & Screen Reader Semantics
1. **Radix Dialog Primitive (`@radix-ui/react-dialog`):** Provides proper `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`, background inertness, circular Tab focus trapping, and automatic focus restoration to the invoking CTA when closed.
2. **Escape Key & Post-Success Focus Management:** Focusing `doneButtonRef` upon rendering `enquiry-success-state` prevents background timed modals from capturing Escape focus (`closedByEscape: true` verified in Playwright).
3. **WCAG 2.5.3 Label in Name Compliance:** Primary role CTAs render `<span>Contact Owner</span><span className="sr-only"> (Contact Advertiser)</span>` (and similarly for `Contact Broker` and `Enquire Now`), ensuring the visible text begins the accessible name for speech-control users while maintaining backward test selector compatibility.
4. **Form & Error Accessibility:**
   - Every input binds an explicit `<label htmlFor>`, `aria-invalid={Boolean(error)}`, and `aria-describedby` pointing to its inline error element.
   - Submission errors announce immediately via `role="alert"` (`data-testid="enquiry-error-state"`) docked inside the sticky footer.
   - Loading button states expose `aria-busy="true"` and `disabled` without sudden layout jumps.
5. **Touch Targets & Safe-Area Clearance:** Mobile sticky bar icon buttons and primary CTA meet `≥ 44px` touch target guidelines with `env(safe-area-inset-bottom)` clearance and zero horizontal overflow down to `320px`.
