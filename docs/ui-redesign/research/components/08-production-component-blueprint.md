# Property25 — Production Component Implementation Blueprint (Phases 03–20+)

> **Purpose:** Actionable engineering blueprint translating Phase 02 research into exact production implementation instructions for upcoming prompts so subsequent phases never repeat component discovery.  
> **Non-Negotiable Preservation Contracts:** Preserve dual search URL schemas (`/search` & `/properties`), `PUBLIC_WAITLIST_MODE` (HTTP 423 waitlist funnel AND full-launch mode), protected `/images/properties/*` & `/api/property-media/*` direct rendering, `POST /api/properties/[slug]/contact-reveal` (queries by `property.id`), rollout gates (`rollout-gate.ts`), and genuine ₹25 Broker / ₹99 Owner introductory pricing.  
> **QA Mandate (`AGENTS.md`):** Every production user-facing change implemented from this blueprint MUST be verified via `npm run typecheck`, `npm run lint`, `npm test`, AND end-to-end QA through the **`hercules` MCP server** (`hercules_run`).

---

## 1. Design System & Primitive Foundation Layer (Phases 03–05)

Before replacing page UIs, update semantic tokens and core primitives inside `src/app/globals.css`, `tailwind.config.*`, and `src/components/ui/`:

| Primitive / File | Action | Source Reference | Key Customization & Technical Requirements |
|---|---|---|---|
| `src/app/globals.css` & Tailwind tokens | **Refactor Tokens** | Phase 01/02 Locked Palette | Set `--foreground: #1E2936` (Deep Slate — NEVER Burgundy on body/headings!), `--primary: #6B0F29` (Burgundy CTAs/active states ONLY), `--secondary: #2F4A64` (Slate Blue), `--border: #D5D9DD` (Soft Gray), `--surface-warm: #F8F4EA` (Ivory Creme). Remove all legacy `#110D10`, `#6B1D2F`, and metallic gold tokens. Add global `@media (prefers-reduced-motion: reduce)` rule. |
| `src/components/layout/primitives.tsx` | **Normalize Container** | Internal | Unify `.p25-container` (`max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8`) across header, hero, grids, and footer. |
| `src/components/ui/button.tsx` | **Refine Variants** | `shadcn/ui` + Radix Slot | Enforce `min-h-[44px]` default (`min-h-[40px]` sm), `primary` (Burgundy), `secondary` (Slate Blue), `outline` (Deep Slate on White/Soft Gray), `outline-slate`, `ivory`. Never oversized pill buttons everywhere. |
| `src/components/ui/navigation-menu.tsx` | **Upgrade to Radix** | `shadcn/ui` `navigation-menu` | Install `@radix-ui/react-navigation-menu`, strip TW4 `css-var-shorthand`, add `'use client'`. |
| `src/components/ui/accordion.tsx` | **Upgrade to Radix + Motion** | `Motion Primitives` `accordion` + `@radix-ui/react-accordion` | Install `@radix-ui/react-accordion`, add `useReducedMotion()` guard, `48px` trigger rows. |
| `src/components/ui/carousel.tsx` *(new)* | **Add Embla Primitive** | `shadcn/ui` `carousel` (`embla-carousel-react`) | Install `embla-carousel-react`; build keyboard & touch-swipe wrapper with `40×40px` prev/next controls and `N / Total` counter slot. |
| `src/components/ui/input-otp.tsx` *(new)* | **Add OTP Primitive** | `shadcn/ui` `input-otp` (`input-otp`) | Install `input-otp`; 6-slot accessible OTP input with `autocomplete="one-time-code"` and Burgundy focus ring. |
| `src/components/ui/input-group.tsx` *(new)* | **Reimplement Origin UI Pattern** | `coss.com/ui` `input-group` (pattern only) | Pure Tailwind `3.4.17` + React 19 wrapper supporting `+91` phone prefix, `₹` currency prefix, and inline icon/action slots (zero `@base-ui/react`, zero TW4 `shadow-xs`). |
| `src/components/ui/motion-primitives.tsx` *(new)* | **Add Safe Motion Helpers** | `Motion Primitives` (`animated-background`, `transition-panel`, `in-view`, `animated-number`) | Native `motion/react` (`motion@12.4.7`); mandatory `useReducedMotion()` hook inside every export; wrap public layout in `<MotionConfig reducedMotion="user">`. |

---

## 2. Public-Facing Feature Component Blueprints (Phases 06–20)

### 2.1 Global Navigation & Header (Phase 06)
- **Existing Files Replaced/Refactored:** `src/components/layout/site-header.tsx`, `src/components/navigation/responsive-navigation.tsx`, `src/components/navigation/mega-menu.tsx`, `src/components/navigation/city-selector.tsx`, `src/components/navigation/mobile-navigation-drawer.tsx`, `src/components/navigation/account-menu.tsx`, `src/components/navigation/saved-properties-control.tsx`.
- **Target Architecture:** Prototype **H1 Single-Row Commercial Sticky Header** (`68px` desktop / `60px` mobile).
- **Props & Data Contracts:**
  - Preserve server-hydrated `session` / user role (`BUYER | OWNER | BROKER | SUPER_ADMIN`), `savedCount` (`GET /api/saved-properties`), active city state, and `PUBLIC_WAITLIST_MODE` flag.
  - Respect `rollout-gate.ts` so gated verticals (`Home Loans`, `Market Intelligence`, etc.) only appear when enabled.
- **Visual & Responsive Rules:** Official `public/branding/property25-mark.png` + `property25` wordmark (`min-h-[40px]`, `shrink-0`) guaranteed unclipped `320px–1920px`. Single City Picker popover (no duplicate hero `"All India"` dropdown). Mobile `Sheet` drawer + contextual 4-tab mobile bottom nav (`safe-area-inset-bottom`).
- **Tests:** Playwright 9-viewport unclipped logo check + Hercules E2E mega-menu & mobile drawer flow.

### 2.2 Homepage Hero & Intelligent Search Omnibox (Phases 07–08)
- **Existing Files Replaced/Refactored:** `src/components/home/hero-section.tsx`, `src/components/home/home-search-experience.tsx`, `src/components/search/hero-search.tsx`, `src/components/search/location-autocomplete.tsx`, `src/components/search/budget-selector.tsx`, `src/components/search/property-type-selector.tsx`.
- **Target Architecture:** Prototype **Hero B (Daylight Commercial)** (`420–440px` desktop) + `SearchIntentRail` (`AnimatedBackground` gliding Burgundy pill) + **P25 Multi-Chip Location Omnibox** on Radix `Popover` + 4 compact filter popovers (`Property Type`, `Budget ₹`, `BHK`, `Possession`) + Slate Blue `Explore on Map` CTA.
- **Props & API Contracts:**
  - Connect autocomplete input (`250ms` debounce) to existing `GET /api/locations/autocomplete` and empty-focus state to `GET /api/locations/popular` + `localStorage` recent searches (via `share-and-recent-search.tsx`).
  - Route search submissions to existing `/search` (preserving `intent`, `city`, `locality`, `project`, `propertyType`, `minPrice`, `maxPrice`, `bhk`, `possession`) OR `/properties?view=map` for Map CTA.
- **Visual, A11y & Perf Rules:** Single high-priority architectural hero image (`fetchPriority="high"`), `>= 7:1` white-on-scrim contrast, `role="combobox"` with Arrow/Enter/Escape/Backspace chip handling, max 3 location chips, honest zero-match copy. Featured Properties MUST begin visible above or immediately at the `1440×900` fold.

### 2.3 Category-Aware Property & Project Card System (Phases 09–10)
- **Existing Files Replaced/Refactored:** `src/components/property/property-card.tsx`, `src/components/property/project-card.tsx`, `src/components/property/price-display.tsx`, `src/components/property/property-specifications.tsx`, `src/components/property/property-status-badge.tsx`.
- **Target Architecture:**
  - `variant="grid"` (**Variant C1 Standard Discovery Card**) for Homepage & Grid SRP.
  - `variant="list"` (**Detailed Horizontal SRP List Card**) with inline Embla photo carousel (`1 / N`), `2×3` specification grid, and Compare/Contact/View Details CTAs.
  - `variant="map"` (**Compact 280px Map Preview Card**) for Leaflet popups & mobile map bottom peek.
  - **Asset-Class Spec Adapter:** Strictly swaps 4-slot spec rows per `propertyCategory`:
    - *Residential Sale:* Carpet Area, BHK + Baths, Possession, Parking/Floor.
    - *Rental / PG:* Monthly Rent + Maintenance + Deposit, BHK/Sharing, Carpet Area, Furnishing.
    - *Commercial:* Carpet Area, Seating/Cabins or Washrooms, Fit-out Status, Floor/Parking (NEVER `"0 BHK"`).
    - *Plots & Land:* Plot Area (`sq.yd.` + dimensions), Approach Road Width, Facing/Corner, Freehold/Approval status.
    - *New Projects:* Price Range (`₹X – ₹Y Cr`), Configurations (`2, 3 & 4 BHK`), Towers/Acres Scale, Possession Date, Developer Identity.
- **Preservation & Visual Rules:** Zero-Collision top overlay (max 1 left badge + 1 right `40px` heart), **Deep Slate `#1E2936` `tabular-nums`** prices, safe media rendering via `src/components/shared/marketplace-media.tsx` (never `/_next/image`, never use bad asset `godrej-woods.jpg`), preserve `POST/DELETE /api/saved-properties` and `property-compare.tsx` context.

### 2.4 Homepage Discovery Sections, Categories, Cities & Footer (Phases 11–12)
- **Existing Files Replaced/Refactored:** `src/components/home/curated-properties-explorer.tsx`, `src/components/home/featured-property-spotlight.tsx`, `src/components/home/residential-commercial-section.tsx`, `src/components/home/homepage-sections.tsx`, `src/components/home/faq-accordion.tsx`, `src/components/discovery/{category-and-browse-ui,city-discovery-ui}.tsx`, `src/components/layout/site-footer.tsx`.
- **Target Architecture:** Alternate crisp White (`#FFFFFF`) and Ivory Creme (`#F8F4EA`) section cadence; Balanced 4-col Category Photo Grid; 6-col Metro City Grid with clean Slate-Blue architectural pin fallback for unphotographed towns (zero fabricated counts); Slate Blue Seller/Broker conversion band with honest ₹25/₹99 fee summary; upgraded FAQ Accordion; authoritative Deep Slate (`#1E2936`) Footer.

### 2.5 Unified Search Results, Filter Workbench & Split-Map Discovery (Phases 13–15)
- **Existing Files Replaced/Refactored:** `src/components/search/advanced-search-workspace.tsx`, `src/components/search/advanced-filter-panel.tsx`, `src/components/search/active-filter-chips.tsx`, `src/components/search/search-results-grid-client.tsx`, `src/components/search/search-map-view.tsx`, `src/components/maps/leaflet-map-canvas.tsx`.
- **Target Architecture:** Compress `550–630px` stacked chrome to a single `<= 140px` sticky filter ribbon + Category Icon Rail + collapsible desktop sidebar (`DualBudgetRangeSlider` + synced Min/Max INR inputs) + Mobile Radix `Sheet` (`Filters (N)`) + Desktop `Grid | List | Split Map` toggle.
- **Preservation Contract:** Maintain **100% compatibility with both** `/search` (`intent`, `sort=PRICE_ASC`) AND `/properties` (`purpose`, `sort=price_asc`, `bounds`, `dyn_*` dynamic taxonomy attributes), `saved-searches-control.tsx`, and `Leaflet` + `Supercluster` dynamic `ssr: false` loading with graceful missing-coordinate UI.

### 2.6 Property Detail Page, Bento Gallery, Lightbox & Financial Linkage (Phases 16–18)
- **Existing Files Replaced/Refactored:** `src/components/property/property-image-gallery.tsx`, `src/components/property/detail/{property-detail-view,property-detail-hero,property-media-showcase,property-highlights-and-overview,property-price-area-breakdown,property-specifications-section,property-advertiser-sidebar,property-location-section,property-related-and-faq}.tsx`, `src/components/projects/{project-detail-client,project-gallery-lightbox,project-contact-panel}.tsx`.
- **Target Architecture:** 1+2 Asymmetric Bento Gallery with **graceful Guest Phone-Gate cover preview** (never a blank grey error box!) + keyboard-accessible Radix `Dialog` + Embla Lightbox; **Grouped Commercial Summary** with inline prefilled `Est. EMI →` (`/calculators/emi`) and `Stamp Duty →` (`/calculators/stamp-duty`) pills; progressive specification accordions; sticky desktop advertiser sidebar; safe-area-aware sticky mobile bottom CTA bar; city-matched similar properties.
- **Critical API Contract:** Preserve `POST /api/properties/[slug]/contact-reveal` passing `property.id` (not slug!).

### 2.7 Enquiries, Auth OTP, Property Posting Entry & ₹25 Early Access Offer (Phases 19–20)
- **Existing Files Replaced/Refactored:** `src/components/property/detail/property-contact-modal.tsx`, `src/components/search/card-contact-modal.tsx`, `src/components/auth/{auth-flow-form,auth-screen,phone-completion,launch-waitlist-gate}.tsx`, `src/components/posting/public-listing-request-form.tsx`.
- **Target Architecture:** `+91` `InputGroup` + `TransitionPanel` (`Enquiry` ↔ `Schedule Visit`) + `InputOTP` (`autocomplete="one-time-code"`) + non-blocking ₹25 Early Access banner & dismissible Radix `Dialog`.
- **Preservation Contract:** Explicit un-preselected consent checkbox preserving `consentVersion`, Zod inline validation, full dual-mode QA in BOTH `PUBLIC_WAITLIST_MODE=true` (HTTP 423 waitlist capture) AND `PUBLIC_WAITLIST_MODE=false` (live auth/OTP/enquiry/Razorpay ₹25 & ₹99 payment flows).

---

## 3. Future Prompt Assignment Schedule (Public Website Phases 03–20)

| Phase(s) | Scope | Primary Deliverables Built From This Blueprint |
|---|---|---|
| **Prompt 03** | Creative Direction, Visual Design System Spec & Typography Lock | Lock `Manrope + Inter` scale, spacing, elevation, surface alternation, iconography, and accessibility spec |
| **Prompts 04–05** | Production Token Remediation & Core UI Primitives | Update `globals.css`, `tailwind.config.*`, install 2–4 approved MIT packages, upgrade `src/components/ui/*` |
| **Prompt 06** | Global Header, Mega Menu, City Picker, Mobile Drawer & Footer | Production H1 Header + Navigation + Deep Slate Footer |
| **Prompts 07–08** | Homepage Hero B & Multi-Chip Intelligent Search Omnibox | Production Hero + Autocomplete + 4 Filter Popovers |
| **Prompts 09–10** | Category-Aware Property & Project Card Architecture | Production Grid, Horizontal List, Map Popup, Commercial, Land, Rental & Project Cards |
| **Prompts 11–12** | Homepage Discovery Bands, Category/City Directories & Calculators | Full Production Homepage Composition + Directory Polish |
| **Prompts 13–15** | Unified `/search` & `/properties` Filter Workbench + Split-Map | Sticky Ribbon, Sidebar, Dual INR Slider, Mobile Filter Sheet, Leaflet Price-Pin Sync |
| **Prompts 16–18** | Property Detail Page, Bento Gallery, Lightbox & Project Details | Production PDP Summary, Guest Gate Preview, Lightbox, Sticky Contact |
| **Prompts 19–20** | Conversion Forms, Auth OTP, Posting Entry & Public QA Gate | Enquiry/Visit, `InputOTP`, Waitlist/₹25 Offer, Full Hercules E2E & Lighthouse Audit |
| **Prompts 21–46** | Broker, Owner & Super Admin Dashboards | See [09-deferred-dashboard-components.md](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/research/components/09-deferred-dashboard-components.md) |
| **Prompts 47–50** | Cross-Platform Integration, Performance & Production Release QA | Full Regression Verification across all 4 interfaces |
