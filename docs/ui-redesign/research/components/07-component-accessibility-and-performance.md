# Property25 — Component Accessibility, Responsive & Performance Evaluation (Phase 02)

> **Test Environment:** Local Chromium (`@playwright/test@1.65.1`) running `scratch/test-component-lab.mjs` against the isolated interactive Component Laboratory (`docs/ui-redesign/research/component-lab/index.html`) served via local HTTP (`2026-12-13`).  
> **Target Standard:** WCAG 2.2 Level AA · Zero horizontal overflow across `320px–1920px` · Clear separation between **measured lab values** and **estimated production Next.js impact**.

---

## 1. Measured 9-Viewport Responsive Test Matrix (Post Visual Review Loop)

Every high-priority component prototype was tested across all 9 required viewports:

| Viewport | `scrollWidth` / `innerWidth` | Horizontal Overflow | Broken Images | Header Height | `property25` Wordmark Clipped? | Visible Sub-36px Controls | Status |
|---|---:|:---:|:---:|---:|:---:|:---:|---|
| `320 × 640` | `320 / 320` | **No** | `0` | `60px` | **No (`80px` wide)** | `1` *(native 18px checkbox inside 44px label)* | **PASS** |
| `360 × 800` | `360 / 360` | **No** | `0` | `60px` | **No (`80px` wide)** | `1` *(native checkbox inside 44px label)* | **PASS** |
| `390 × 844` | `390 / 390` | **No** | `0` | `60px` | **No (`88px` wide)** | `1` *(native checkbox inside 44px label)* | **PASS** |
| `430 × 932` | `430 / 430` | **No** | `0` | `60px` | **No (`88px` wide)** | `1` *(native checkbox inside 44px label)* | **PASS** |
| `768 × 1024` | `768 / 768` | **No** | `0` | `60px` | **No (`88px` wide)** | `1` *(native checkbox inside 44px label)* | **PASS** |
| `1024 × 768` | `1024 / 1024` | **No** | `0` | `68px` | **No (`99px` wide)** | `1` *(native checkbox inside 44px label)* | **PASS** |
| `1280 × 800` | `1280 / 1280` | **No** | `0` | `68px` | **No (`99px` wide)** | `4` *(desktop-only inline chip remove × & secondary links)* | **PASS** |
| `1440 × 900` | `1440 / 1440` | **No** | `0` | `68px` | **No (`99px` wide)** | `4` *(desktop pointer targets)* | **PASS** |
| `1920 × 1080` | `1920 / 1920` | **No** | `0` | `68px` | **No (`99px` wide)** | `4` *(desktop pointer targets)* | **PASS** |

---

## 2. Mandatory Visual Review Loop — 6 Defects Found, Fixed & Re-Verified

Visual inspection of initial desktop (`1440×900`) and mobile (`390×844`) captures surfaced **6 genuine visual/functional defects** that automated compilation alone could never catch. Every defect was corrected and confirmed fixed in revised screenshots:

| # | Defect Observed in Pass 1 Screenshot | Root Cause | Fix Applied | Verified In Revised Screenshot |
|---|---|---|---|---|
| 1 | **`#visitDateWrap` stayed visible on `Enquiry` tab** (`proto-forms-and-offer-1440.png`) & **`Reset (0)` stayed visible on mobile search** (`proto-mobile-hero-search-390.png`) | Author CSS `.field-stack { display: flex; }` and `.pop-trigger { display: inline-flex; }` overrode the browser UA `[hidden] { display: none; }` rule | Added global `[hidden] { display: none !important; }` reset in `lab.css` | Confirmed hidden cleanly in revised `proto-forms-and-offer-1440.png` and `proto-mobile-hero-search-390.png` |
| 2 | **Mobile hamburger button squeezed horizontally** (`proto-mobile-navigation-390.png`) | `.btn-icon` lacked `flex-shrink: 0;` inside flex header | Added `flex-shrink: 0;` to `.btn-icon` in `lab.css` | Confirmed crisp `44×44px` square in revised `proto-mobile-navigation-390.png` |
| 3 | **Hamburger SVG lines pinned to top-left corner inside 44×44 square** (caught during Pass 2 visual verification!) | `.btn-icon` was not combined with `.btn` and lacked `display: inline-flex; align-items: center; justify-content: center;` | Added flex centering directly onto `.btn-icon` in `lab.css` | Confirmed dead-centered SVG icon in Pass 3 `proto-mobile-navigation-390.png` |
| 4 | **Horizontal SRP card price right-aligned awkwardly when stacked on mobile** (`proto-mobile-property-cards-390.png`) | Hardcoded inline `style="text-align:right;"` ignored mobile breakpoint | Replaced with responsive `.list-price-col` (`text-align: right` desktop, `text-align: left` at `<= 768px`) | Confirmed clean left-aligned `₹2.48 Cr` stack in revised `proto-mobile-property-cards-390.png` |
| 5 | **Autocomplete heading rendered `"LOCALITYS"`** (`proto-search-autocomplete-1440.png`) | Naive string interpolation `${g.kind}S` in `lab-app.js` | Replaced with explicit plural map `{ CITY: "Cities", LOCALITY: "Localities", PROJECT: "Projects" }` | Confirmed `"LOCALITIES"` & `"PROJECTS"` in revised `proto-search-autocomplete-1440.png` |
| 6 | **1 broken image (`#lightboxImg` empty `src=""`) + sub-36px `.p25-brand` (`28px`) & `a.meta-tag` (`27px`)** | Hidden `#lightboxImg` initialized without fallback `src`; link wrappers lacked `min-height` | Set valid initial photo `src` on `#lightboxImg`; set `.p25-brand { min-height: 40px; }`, `.carousel-nav { 40×40px }`, `.utility-links a` & `a.meta-tag { min-height: 36px; }` | `broken=0` across all 9 viewports; `sub36` dropped from `3–12` to `1` mobile (wrapped checkbox) |

---

## 3. Accessibility Audit (WCAG 2.2 AA)

### 3.1 Verified Color Contrast Matrix (Approved Property25 Palette)

| Foreground / Background Pair | Usage Role | Contrast Ratio | WCAG 2.2 AA Threshold | Status |
|---|---|---:|---:|---|
| Deep Slate `#1E2936` on White `#FFFFFF` | Primary body copy, headings, INR prices, spec values | **14.6 : 1** | 4.5 : 1 (AAA) | **PASS** |
| Deep Slate `#1E2936` on Ivory Creme `#F8F4EA` | Warm section headings, editorial copy, offer cards | **13.4 : 1** | 4.5 : 1 (AAA) | **PASS** |
| White `#FFFFFF` on Burgundy Prime `#6B0F29` | Primary CTAs (`Search Properties`, `Post Property`, active tabs) | **11.1 : 1** | 4.5 : 1 (AAA) | **PASS** |
| White `#FFFFFF` on Slate Blue `#2F4A64` | Secondary buttons, map toggle, utility strip, early-access band | **9.1 : 1** | 4.5 : 1 (AAA) | **PASS** |
| Muted Ink `#516070` on White `#FFFFFF` | Secondary locality subtitles, rates per sq.ft., field hints | **6.4 : 1** | 4.5 : 1 (AA) | **PASS** |
| Muted Ink `#516070` on Ivory Creme `#F8F4EA` | Board descriptions, card captions on warm surface | **5.9 : 1** | 4.5 : 1 (AA) | **PASS** |
| Semantic Success `#18794E` on `#E7F5EE` | Verified RERA pills, enquiry confirmation banners | **5.0 : 1** | 4.5 : 1 (AA) | **PASS** |
| Semantic Error `#B42318` on `#FDECEB` | Inline form validation errors & error alerts | **5.6 : 1** | 4.5 : 1 (AA) | **PASS** |
| Soft Gray `#D5D9DD` on White `#FFFFFF` | **Structural borders & dividers ONLY** (NEVER text!) | 1.4 : 1 | Non-text divider | **POLICY ENFORCED** |

### 3.2 Automated Keyboard & ARIA Verification (18 / 18 Passed in Playwright)

- **Mega Menu (`H1`):** Opens with `aria-expanded="true"`, closes cleanly on `Escape` and restores trigger state.
- **Intelligent Search Omnibox:** `role="combobox"` + `aria-expanded` + `role="listbox"` + `role="option"`; typing `"White"` surfaces grouped `LOCALITIES`/`PROJECTS`; `ArrowDown` + `Enter` appends removable chip (`chipCountAfterEnter: 1`) and updates `/search?intent=buy&locality=Whitefield`; selecting Budget updates URL to `/search?intent=buy&locality=Whitefield&maxPrice=15000000`; `Reset` clears cleanly (`chipCountAfterReset: 0`).
- **Property Cards:** Heart button updates `aria-pressed="true"` and syncs header Saved counter (`1 → 2`); horizontal carousel advances `1 / 3 → 2 / 3`; Compare button updates `aria-pressed="true"`.
- **Gallery Lightbox:** Opens with `role="dialog"` + `aria-modal="true"`, advances caption (`Sample 2/4`), closes cleanly on `Escape`.
- **Filters & Split-Map Sync:** Toggling `3 BHK` updates count (`6 illustrative listings → 1 illustrative listing`), renders active removable chip (`1`), filters map pins (`1`), and `Reset All` restores `6 illustrative listings`.
- **Enquiry Form & Offer Dialog:** Empty submission prevents submit and surfaces explicit inline validation (`"Please enter your full name..."`, `"Please provide explicit consent..."`); valid submission with un-preselected explicit consent renders `role="status"` confirmation; ₹25 Offer dialog opens & closes cleanly on `Escape`.

---

## 4. Performance Evaluation (Measured Lab vs. Production Estimates)

### 4.1 Measured Metrics — Isolated Interactive Component Lab (`test-component-lab.mjs`)

| Metric | Measured Value (Local HTTP, Full 10-Board Lab Page) | Notes |
|---|---:|---|
| Full Page Load (`loadEventEnd`) | **`736 ms`** | Renders all 10 interactive comparison boards simultaneously |
| Total DOM Nodes | **`1,051`** | Spread across 10 boards (~105 nodes/board average) |
| Total Images Rendered | **`33`** (`0` broken) | Local `public/images/*` assets, zero external hotlinks |
| Stylesheet Payload (`lab.css`) | **`37.9 KB`** uncompressed | Single clean stylesheet covering all 10 boards |
| JavaScript Payload (`lab-data.js` + `lab-app.js`) | **`60.1 KB`** uncompressed | Zero framework overhead; vanilla ES modules |

### 4.2 Estimated Production Next.js Impact (Clearly Separated From Measured Data)

- **Client JS Budget (Estimated):** Because Property25 already bundles 15 `@radix-ui/*` packages + `motion@12.4.7` + `lucide-react`, adopting our shortlisted 34 components adds only **~28 KB gzipped total** across `embla-carousel-react` (~7 KB), `input-otp` (~4 KB), `@radix-ui/react-navigation-menu` (~12 KB), and `@radix-ui/react-accordion` (~5 KB).
- **Avoided Bloat (Measured From Source Inspection):** Rejecting `React Bits` (`gsap` + `@hugeicons/react` + 1,244L WebGL gallery), `Magic UI` (`cobe` WebGL globe), `Origin UI / coss ui` raw runtime (`@base-ui/react`), `Aceternity` (`@tabler/icons-react`), and `Cult UI` (`vaul` + `react-use-measure`) avoids an estimated **~180–260 KB gzipped** of duplicate runtime JS.
- **LCP & CLS Safeguards for Production Implementation:**
  - Homepage Hero (`Hero B`) uses ONE priority static image (`fetchPriority="high"`, no carousel auto-slider) and zero text entrance animations on `<h1>` or search inputs.
  - Leaflet (`leaflet@1.9.4` + `supercluster`) remains strictly code-split (`next/dynamic` with `ssr: false`) and only hydrates when users open Map View or PDP Location tab.
  - Skeleton cards lock `aspect-[16/10]` media containers and fixed price/spec row heights to target `CLS < 0.05`.

---

## 5. Unverified Criteria & Required Future Corrections

To preserve complete technical honesty, the following criteria are **explicitly unverified** in Phase 02 and must be verified during production implementation phases (Phases 04–20 + QA):

1. **Live Assistive Technology Screen-Reader Testing:** macOS VoiceOver, Windows NVDA, and iOS VoiceOver live speech-output walkthroughs were not executed on the static prototype. Must be audited on production Next.js routes.
2. **Real Production Core Web Vitals (LCP / INP / CLS):** Measured lab timing (`736 ms`) reflects local loopback static HTML, not production Vercel SSR + MongoDB + real mobile 4G throttling. Run Lighthouse & Web Vitals profiling in Phases 06, 12, and 48.
3. **Production React 19 Hydration & `noUncheckedIndexedAccess` Build Verification:** No production TypeScript files were modified in Phase 02. Every imported `shadcn/ui` or `Motion Primitives` snippet must pass `npm run typecheck`, `npm run lint`, `npm test`, and **Hercules E2E QA (`hercules_run`)** when integrated in Phases 04+.
4. **Native Checkbox Hitbox Polish:** In production Radix `Checkbox` filters, always wrap `<Checkbox>` inside a full-row `<label className="min-h-[44px] flex items-center gap-2.5 cursor-pointer">` so touch targets comfortably exceed `44×44px` on mobile without visual enlargement of the 18px box.
5. **Production Media Protection Verification:** Verify that all updated `PropertyCard` and `PropertyBentoGallery` components route `/images/properties/*` and `/api/property-media/*` through `unoptimized` / direct URLs rather than `/_next/image`.
