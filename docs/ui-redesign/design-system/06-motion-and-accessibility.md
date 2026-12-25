# 06 — Motion Architecture, WCAG 2.2 AA Accessibility & Performance Engineering

**Motion & Focus Tokens:** [`src/design-system/styles/semantic.css`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/design-system/styles/semantic.css) · [`src/design-system/styles/components.css`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/design-system/styles/components.css)  
**Motion Library:** `motion@12.4.7` (`motion/react` — already installed; zero additional animation packages permitted)

---

## 1. Restrained Motion Architecture

Marketplace interactions must feel responsive and calm—never theatrical or distracting during property search, comparison, or enquiry flows.

| Token | Value | Use Case |
|---|---|---|
| `--motion-instant` | `120ms` | Button hover/active transitions, badge tints, focus rings |
| `--motion-default` | `180ms` | Dropdown popovers, tab active indicator slides, input borders |
| `--motion-moderate` | `260ms` | Image subtle hover zoom (`scale(1.03)`), disclosure accordions |
| `--motion-sheet` | `320ms` | Mobile navigation drawers, SRP filter sheets, dialogs |
| `--motion-ease-standard` | `cubic-bezier(0.22, 1, 0.36, 1)` | Primary UI deceleration curve |
| `--motion-ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Fast dismissals & exits |

### Strict Reduced-Motion Degradation
- Every CSS transition and skeleton shimmer in `src/design-system/styles/components.css` explicitly disables or shortens animations under `@media (prefers-reduced-motion: reduce)`.
- All future Framer / `motion/react` wrappers in Phases 05–50 MUST inspect `useReducedMotion()` and collapse spatial translations (`y`/`x` offsets, spring overshoots) to instant opacity or immediate state switches.
- **Zero Continuous Loops:** No pulsing CTA glows, infinite marquee tickers on primary search results, rotating badges, or cursor-chasing effects on listing grids.

---

## 2. WCAG 2.2 AA Accessibility Foundation

1. **Color Contrast (WCAG 1.4.3 & 1.4.11):** All 30 semantic text and non-text UI boundary pairs mathematically verified via `node scripts/design-system/validate-tokens.mjs` (text `>= 4.5:1`; input borders `#738190` `>= 3.63:1` on Ivory and `3.98:1` on White; focus rings `#6B0F29` `>= 11.08:1`).
2. **Focus Appearance (WCAG 2.4.11 & 2.4.13):** Standardized double-ring focus indicator (`--focus-ring-shadow: 0 0 0 2px #FFFFFF, 0 0 0 4px #6B0F29`) applies consistently to buttons, links, inputs, OTP boxes, and custom Radix triggers using `:focus-visible`.
3. **Target Size (WCAG 2.5.8 & Mobile Ergonomics):** Standard interactive controls (`.p25-btn`, `.p25-input`, wishlist toggles) default to `40px–44px` height, comfortably exceeding the `24×24px` WCAG 2.2 AA floor and matching mobile thumb ergonomics. Compact `36px` actions are restricted to dense desktop toolbars/dashboards.
4. **Non-Color Error Communication (WCAG 1.4.1):** Form errors combine `aria-invalid="true"`, border/tint change (`#B42318` / `#FDECEB`), and explicit descriptive error messages (`5.75:1` contrast).
5. **Screen-Reader & Semantic Structure:** `<VisuallyHidden>` (`sr-only` / `.p25-sr-only`) provides context for icon-only controls (`aria-label`, `aria-pressed` on wishlist hearts, `role="tablist"` on density/transaction switchers).
6. **Honest Testing Note:** Automated mathematical contrast, keyboard focus rings, ARIA state toggles, and reduced-motion simulation were verified in Chromium Playwright. Live VoiceOver / NVDA screen-reader walkthroughs on redesigned production routes remain scheduled during component implementation (Phases 05–12).

---

## 3. Performance Budgets & Zero-Runtime Styling

- **Zero CSS-in-JS Runtime Overhead:** The entire design system runs on native CSS custom properties + compile-time Tailwind 3.4 utilities—zero styled-components, zero Emotion, zero runtime theme JS injection.
- **Zero External Font Network Blocking:** `Manrope-Variable.ttf` and `Inter-Variable.ttf` are served locally via `next/font/local` with `display: "swap"`.
- **CLS Prevention:** Property cards lock `aspect-ratio: 16 / 10` (`--card-media-ratio`) on both real photography and `.p25-skeleton` placeholders; buttons retain stable inline geometry on state changes.
- **Zero New Dependencies:** Phase 04 added zero packages to `package.json`.
