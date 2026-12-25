# Property25 — Component Library Audit (Phase 02)

> **Audit Date:** 2026-12-13  
> **Target Stack:** Next.js `15.5.29` (App Router) · React `19.0.0` · TypeScript `5.7.3` (`strict: true`, `noUncheckedIndexedAccess: true`) · Tailwind CSS `3.4.17` + `tailwindcss-animate@1.0.7` · `motion@12.4.7` · `lucide-react@0.475.0` · 15 installed `@radix-ui/react-*` primitives · `leaflet@1.9.4` + `supercluster@9.1.0` · `zod@3.24.2`  
> **Scope:** Public-facing marketplace component intelligence first; dashboard candidates recorded separately in [09-deferred-dashboard-components.md](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/research/components/09-deferred-dashboard-components.md).  
> **Brand Palette (Locked):** Burgundy Prime `#6B0F29` (~40% brand emphasis), Slate Blue `#2F4A64` (~25% secondary/utility), Soft Gray `#D5D9DD` (~15% borders/dividers), Ivory Creme `#F8F4EA` (~15% warm editorial surfaces), Deep Slate `#1E2936` (~5% dark surfaces + 100% reading ink).

---

## 1. Executive Compatibility Summary

Before selecting any UI components, we audited all **10 mandatory libraries** (110 live component/catalog candidates; **95 actual registry JSON source files statically inspected** for `'use client'`, Tailwind v4 tokens, npm dependencies, ARIA attributes, `prefers-reduced-motion`, and unguarded index expressions) plus **19 additional selective libraries and design references**.

### Four Critical Engineering Findings That Govern Every Component Decision

1. **Tailwind v4 vs. Property25's Tailwind CSS `3.4.17`:**  
   Upstream copy-paste registries have largely migrated to Tailwind CSS v4 utilities that **silently fail to compile** in Tailwind `3.4.17`:
   - `shadow-xs`, `rounded-xs`, `outline-hidden`, `bg-linear-to-*`, and CSS-variable shorthand `border-(--var)` / `w-(--radix-popover-trigger-width)`.
   - **Observed incidence across 95 inspected registry JSON sources:** `Origin UI / coss ui` (10/12), `Animate UI` (4/6), `shadcn/ui` new-york (7/20), `Magic UI` (4/12), `React Bits` (4/12), `Cult UI` (2/6), `Aceternity UI` (1/17), `Motion Primitives` (0/10).
   - **Rule:** Never blindly run `npx shadcn add <remote-url>` into production. Copy, inspect, and normalize every Tailwind v4 token (`shadow-xs` → `shadow-sm`, `outline-hidden` → `outline-none`, `rounded-xs` → `rounded-sm`, `bg-linear-to-*` → `bg-gradient-to-*`, `(--var)` → `[var(--var)]`).

2. **Origin UI Has Migrated to `coss.com/ui` on `@base-ui/react`:**  
   Visiting `https://originui.com/` redirects to `https://coss.com/ui`. Static inspection of 12 registry JSON files (`coss.com/ui/r/*.json`) confirmed that **10 of 12** components (`combobox`, `autocomplete`, `select`, `slider`, `tabs`, `dialog`, `sheet`, `table`, `checkbox-group`, `number-field`) now depend on `@base-ui/react` rather than `@radix-ui/*`.
   - **Rule:** Do **not** install `@base-ui/react` alongside Property25's 15 existing `@radix-ui/*` packages (which would split focus management, keyboard behavior, and bundle size across two headless frameworks). **Adapt/Reimplement** Origin UI's ergonomic patterns (InputGroup, multi-chip Combobox, synced Dual Range Slider + Number inputs) directly on Property25's existing Radix primitives.

3. **Strict TypeScript (`noUncheckedIndexedAccess: true`) + React 19 + Next.js RSC Boundaries:**  
   - Unguarded array indexing (`tabs[0].value`, `items[idx].prop`) was detected in Aceternity `tabs`, Magic UI `globe`, and React Bits `flowing-menu` — all will fail `npm run typecheck` unless narrowed.
   - `Animate UI` omits `'use client'` on wrapper files (`radix-tabs`, `radix-dialog`, `radix-sheet`, `radix-popover`, `radix-dropdown-menu`), requiring explicit `'use client'` headers in Next.js App Router.
   - Property25 already bundles `motion@12.4.7` (`motion/react`) and `lucide-react@0.475.0`. Any component pulling competing animation engines (`gsap@^3.13.0`, `cobe`), competing icon libraries (`@tabler/icons-react`, `@hugeicons/react`, `@radix-ui/react-icons`), or redundant drawer runtimes (`vaul` + `react-use-measure` when Radix Dialog/Sheet suffices) must be rejected or rewritten cleanly onto `motion/react` + `lucide-react`.

4. **Property25 Already Owns 35 Clean UI Primitives (`src/components/ui/`):**  
   The repository already includes `button`, `card`, `badge`, `dialog`, `alert-dialog`, `sheet`, `drawer`, `dropdown-menu`, `popover`, `select`, `combobox`, `slider`, `tabs`, `accordion`, `checkbox`, `radio-group`, `switch`, `input`, `field`, `pagination`, `breadcrumb`, `navigation-menu`, `table`, `toast`, `tooltip`, `skeleton`, `skeleton-patterns`, `empty-state`, `error-state`, `loading-state`, `media-frame`, `avatar`, `separator`, `alert`, and `spinner`.  
   Therefore, the entire public-facing redesign requires **zero competing UI frameworks** and at most **2–4 tiny, MIT-licensed net-new packages** (`embla-carousel-react` for touch/desktop property galleries, `input-otp` for SMS OTP auth, and optionally `@radix-ui/react-navigation-menu` / `@radix-ui/react-accordion` to upgrade existing custom wrappers to full WAI-ARIA roving keyboard control).

---

## 2. Mandatory Component Libraries Audit (10 / 10 Inspected)

| # | Library | Verified URL | Catalog Scale | Source Availability | Integration Method | License | Inspected / Source Audited | TW4 Breaks | Key Compatibility Findings | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | **shadcn/ui** | `https://ui.shadcn.com/` | 55+ core primitives & blocks | **Full** (`ui.shadcn.com/r/styles/new-york/*.json`) | Copy-paste / `shadcn` CLI | MIT | 20 / 20 | 7/20 (`css-var-shorthand`, `shadow-xs`) | Primary structural foundation; aligns with Property25's 15 installed `@radix-ui/*` packages. Upgrade `carousel` (`embla-carousel-react`) & `input-otp`. Strip TW4 syntax & default monochrome SaaS styling. | **PRIMARY FOUNDATION (Adopt & Customize)** |
| 2 | **Radix UI** | `https://www.radix-ui.com/` | 28 headless WAI-ARIA primitives | **Full** (npm packages + docs; 15 already in `node_modules`) | npm `@radix-ui/react-*` | MIT | 9 docs + 15 local packages | N/A (unstyled) | Gold-standard keyboard navigation, focus trapping, Escape dismissal, and screen-reader semantics. Already installed across 15 packages. | **PRIMARY ACCESSIBLE ENGINE (Adopt)** |
| 3 | **Motion Primitives** | `https://motion-primitives.com/` | 35+ focused motion primitives | **Full** (`motion-primitives.com/c/*.json`) | Copy-paste / `shadcn` registry | MIT (core); Pro blocks paid | 10 / 10 | **0/10** | Cleanest motion library audited. 100% native `motion/react` (matches installed `motion@12.4.7`), zero TW4 breaks, tiny focused modules (`animated-background` 91L, `transition-panel` 49L, `disclosure` 192L). Must add `useReducedMotion()` guards. | **PRIMARY MOTION SOURCE (Adopt Selectively)** |
| 4 | **Origin UI / coss ui** | `https://originui.com/` → `https://coss.com/ui` | 40+ functional form/search components | **Full** (`coss.com/ui/r/*.json`) | Copy-paste / registry | MIT | 12 / 12 | 10/12 (`shadow-xs`, `bg-linear-to-*`, `css-var`) | Exceptional functional UX patterns (`InputGroup`, multi-chip `Combobox`, `Autocomplete`, `Slider`, `NumberField`), **but** migrated to `@base-ui/react` + TW4. Reuse interaction ergonomics on Property25's Radix primitives — do **not** add `@base-ui/react`. | **PATTERN BENCHMARK (Adapt / Reimplement on Radix)** |
| 5 | **21st.dev** | `https://21st.dev/` | 12,000+ community blocks (224+ navbars, 1,152+ heroes, 218+ search, 1,780+ cards) | **Partial** (6 individual pages verified HTTP 200; many blocks require `Pro` subscription or registry auth; `npx shadcn@latest add` supported on free public blocks) | `shadcn` registry / manual copy | Mixed (MIT & Pro/Commercial per author) | 4 catalogs + 6 individual pages (visually inspected via 4 screenshots) | Varies by author | Visual inspection (`ref-21st-{navbars,hero,search,cards}.png`) confirms heavy skew toward dark AI SaaS heroes, floating 3-link startup navbars, and glassmorphic pricing cards. Use **selectively** for functional patterns (`Kbd Input Group`, `Command Menu`) only; reject wholesale SaaS templates. | **SELECTIVE INSPIRATION ONLY (Adapt Selectively / Mostly Reject)** |
| 6 | **Aceternity UI** | `https://ui.aceternity.com/components` | 90+ free components + 183 Pro blocks | **Full (free tier)** (`ui.aceternity.com/registry/*.json`) | Copy-paste / registry | Free MIT-style personal/commercial; Pro paid | 17 / 17 | 1/17 (`carousel`) | Pulls competing `@tabler/icons-react`, lacks ARIA on 16/17 components, lacks `prefers-reduced-motion` on 17/17, unguarded index in `tabs`. Live demo of `resizable-navbar` (`ref-aceternity-resizable-navbar.png`) clips its own right CTA! Only `bento-grid` (55L) & `apple-cards-carousel` scroll ergonomics are worth adapting cleanly. | **HIGH-FRICTION (Mostly Reject; Adapt Layout Concepts Only)** |
| 7 | **Magic UI** | `https://magicui.design/` | 50+ free components + Pro templates | **Full (free tier)** (`magicui.design/r/*.json`) | Copy-paste / registry | MIT (free tier); Pro paid | 12 / 12 | 4/12 (`bg-linear-to-*`, `css-var`) | Visual inspection (`ref-magicui-dotted-map.png`, `ref-magicui-bento-grid.png`) & source audit show `bento-grid` imports `@radix-ui/react-icons`, `globe` adds WebGL `cobe` (129L + unguarded index), `border-beam` & `animated-shiny-text` run continuous decorative loops. Only `number-ticker` (75L, strictly for live DB stats) and `blur-fade` (95L, editorial only, + `useReducedMotion`) are viable. | **RESTRICTED USE (Adapt 1–2 Editorial Utilities Only)** |
| 8 | **React Bits** | `https://reactbits.dev/` | 100+ animated text, card & WebGL effects | **Full** (`reactbits.dev/r/*-TS-TW.json`) | Copy-paste / `jsrepo` / `shadcn` CLI | MIT + Commons Clause attribution on select assets | 12 / 12 | 4/12 (`css-var-shorthand`) | Excellent `prefers-reduced-motion` discipline (11/12), **but** pulls `gsap@^3.13.0` (`split-text`, `animated-content`, `fade-content`), `@hugeicons/react` (`masonry` 1,171L, `flowing-menu` 737L), and heavy 694–1,244L WebGL/3D components (`tilted-card`, `circular-gallery`, `dock`). Totally misaligned with commercial real estate scanning speed. | **REJECT FOR MARKETPLACE UI** |
| 9 | **Animate UI** | `https://animate-ui.com/` | 40+ animated Radix/Base/React Aria wrappers | **Full** (`animate-ui.com/r/components-radix-*.json`) | Copy-paste / registry | MIT | 6 / 6 | 4/6 (`outline-hidden`, `rounded-xs`, `css-var`) | Good architectural idea (animating Radix primitives), **but** omits `'use client'` across all 6 audited wrapper files, lacks `useReducedMotion`, and introduces TW4 classes. Easier and cleaner to animate Property25's existing Radix primitives directly with `motion/react` + Motion Primitives. | **DEFER / REIMPLEMENT CLEANLY** |
| 10 | **Cult UI** | `https://www.cult-ui.com/` | 45+ creative shadcn blocks & AI patterns | **Full (free tier)** (`cult-ui.com/r/*.json`) | Copy-paste / registry | MIT (free); Paid Pro blocks | 6 / 6 | 2/6 (`css-var-shorthand`) | Source audit shows heavy bloat & extra runtime deps (`react-use-measure` + `vaul`): `expandable-card` (556L), `family-drawer` (582L), `popover-form` (333L), zero `prefers-reduced-motion`. Unnecessary complexity when Property25 already has Radix `Dialog`/`Sheet`/`Popover`. | **REJECT FOR CORE FLOWS** |

---

## 3. Selective Additional Libraries & Visual Design References (19 Verified)

Verified via live HTTP inspection in Phase 01/02 (`scratch/ui-libraries-check.json`):

| Category | Resource | Verified URL | HTTP Status | Access / License Notes | Relevance to Property25 |
|---|---|---|---|---|---|
| **UI Component References** | Untitled UI | `https://www.untitledui.com/` | 200 | Commercial paid kit (free React subset) | Reference for future Broker/Owner/Admin dashboard tables, metric cards, and clean form density (Phases 21–46). Do not pay/install wholesale. |
| | Tailwind Plus | `https://tailwindcss.com/plus` | 200 (redirects `/login`) | Paid commercial license (login-walled) | Inspected access boundary only; paid source not bypassed. |
| | Preline UI | `https://preline.co/` | 200 | MIT (core) / Pro paid | Reference for multi-column desktop mega-menus and filter sidebars; reject Preline JS plugin (conflicts with React/Radix state). |
| | HyperUI | `https://www.hyperui.dev/` | 200 | MIT (pure Tailwind HTML) | Useful lightweight markup reference for accessible filter disclosures, breadcrumbs, and pagination. |
| | Flowbite | `https://flowbite.com/` | 200 | MIT (core) / Pro | Rejected as runtime library (jQuery-style DOM data attributes); reference only for form input group spacing. |
| | daisyUI | `https://daisyui.com/` | 200 | MIT | **Rejected** — competing Tailwind plugin theme system that conflicts with Property25's semantic CSS variable architecture. |
| | HeroUI | `https://www.heroui.com/` | 200 | MIT | **Rejected** — competing React Aria + Framer runtime framework; would duplicate Property25's 15 installed `@radix-ui` packages. |
| | Mantine | `https://mantine.dev/` | 200 | MIT | **Rejected** — competing CSS-modules full component framework; incompatible with Tailwind-first Property25 design system. |
| | Park UI | `https://park-ui.com/` | 200 | MIT | **Rejected** — built on Ark UI + Panda CSS; incompatible with Property25's Radix + Tailwind stack. |
| | hover.dev | `https://www.hover.dev/` | 200 | Paid Pro + free snippets | Micro-interaction reference only; avoid decorative SaaS button gimmicks. |
| **Visual & Product Research** | Mobbin | `https://mobbin.com/` | 200 (auth-gated full catalog) | Commercial subscription | Mobile app flow inspiration (search sheets, wishlist, bottom nav); unauthenticated access limited to landing overview. |
| | Refero | `https://refero.design/` | 200 (partial public) | Commercial | Web SaaS & marketplace layout reference. |
| | Godly (`recent.design`) | `https://godly.website/` → `https://recent.design/?ref=godly` | 200 | Public gallery | Editorial hero typography inspiration only; avoid agency-portfolio patterns. |
| | Dribbble | `https://dribbble.com/` | 202 (bot challenge on deep routes) | Public/Pro | Limited inspection due to 202 interstitial; real live marketplace benchmarks take precedence. |
| | Page Flows | `https://www.pageflows.com/` | 200 (paywalled recordings) | Commercial | Checkout/onboarding UX flow benchmark reference. |
| | Awwwards | `https://www.awwwards.com/` | **403 Blocked** | WAF/Bot restricted | Not bypassed; recorded as inaccessible. |
| | Land-book | `https://land-book.com/` | **403 Blocked** | Cloudflare challenge | Not bypassed; recorded as inaccessible. |
| | Behance | `https://www.behance.net/` | **403 Blocked** | Bot restricted | Not bypassed; recorded as inaccessible. |
| | Lapa Ninja | `https://www.lapa.ninja/` | **403 Blocked** | Cloudflare challenge | Not bypassed; recorded as inaccessible. |

---

## 4. Access Limitations & Verification Transparency

- **Zero WAF/paywall bypasses performed:** Paid blocks on `21st.dev Pro`, `Tailwind Plus`, `Untitled UI Pro`, `Aceternity Pro`, `Magic UI Pro`, `Cult UI Pro`, and Cloudflare/403 galleries (`Awwwards`, `Land-book`, `Behance`, `Lapa Ninja`) were respected strictly.
- **Registry source inspection coverage:** **95 of 104** structured-library candidates had live downloadable registry JSON source files inspected via automated AST/regex analysis. The remaining 9 (`Radix UI` primitives) are verified npm packages already documented via `radix-ui.com/primitives/docs/components/*` and 15 installed packages in `package.json`.
- **21st.dev inspection coverage:** 4 category catalog pages (`navbar`, `hero`, `search`, `card`) were visually captured via headless Chromium screenshots + 6 individual author pages (`@preetsuthar17/components/navbar-1`, `@shadcnspace/components/hero-01`, `@sensewood8/components/responsive-hero-banner`, `@santoshvarmaaddala/components/search-bar/search-bar`, `@codeandchill/components/vitra-glass-pricing`, `@ephraimduncan/components/stats-cards-with-links/stats-card-with-area-chart`) were HTTP-verified (all HTTP 200, flagged as community/Pro marketplace listings without unauthenticated raw registry JSON dumps).
- **Zero production mutations:** `package.json` and `src/` remain untouched in Phase 02.
