# Property25 — Weighted Component Comparison Matrix (Phase 02)

> **Scoring Rubric (100 Points Total — Internal Comparative Tool, Not Certification):**
> - **Visual Quality:** 20 pts
> - **Real Estate Marketplace Suitability:** 20 pts
> - **Functional Usability:** 15 pts
> - **Responsive Behavior (320px–1920px):** 10 pts
> - **Accessibility (WCAG 2.2 AA):** 10 pts
> - **Technical Compatibility (Next 15 / React 19 / TW 3.4 / Strict TS):** 10 pts
> - **Performance:** 5 pts
> - **Maintainability:** 5 pts
> - **Brand Customization (Exact 5-Color Property25 Palette):** 5 pts
>
> **Verification Legend:** `VI` = Visually Inspected (live demo/screenshot) · `SI` = Source Inspected (JSON/TSX) · `LP` = Locally Prototyped in Component Lab · `IT` = Interaction Tested (Playwright) · `AT` = Accessibility Tested (keyboard/ARIA/contrast) · `UV` = Unverified in production runtime.

---

## 1. Global Navigation & Header Family

| Candidate | Source Reference | Evidence | Vis (20) | RE (20) | Use (15) | Resp (10) | A11y (10) | Tech (10) | Perf (5) | Maint (5) | Brand (5) | **Total** | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **H1: Single-Row Commercial Sticky Header + Radix NavigationMenu Mega Menu + Sheet Drawer** | `shadcn/ui` (`navigation-menu`, `sheet`, `popover`, `dropdown-menu`) + Property Finder anatomy | `VI, SI, LP, IT, AT` | 18 | 19 | 14 | 10 | 9 | 9 | 5 | 5 | 5 | **94** | **ADOPT (Primary)** |
| **H2: Two-Tier Utility Marketplace Header** | Magicbricks top utility strip + `shadcn/ui` NavigationMenu | `VI, SI, LP, IT, AT` | 15 | 16 | 13 | 8 | 9 | 9 | 5 | 4 | 5 | **84** | **DEFER / REJECT AS DEFAULT** (100px vertical chrome pushes hero down on 1280×800) |
| **Aceternity Resizable Navbar** | `ui.aceternity.com/components/resizable-navbar` | `VI, SI` | 13 | 9 | 8 | 6 | 4 | 7 | 4 | 3 | 4 | **58** | **REJECT** (0 ARIA attributes, no reduced motion, clips right CTA in its own demo `ref-aceternity-resizable-navbar.png`, only fits 3–4 SaaS links) |
| **21st.dev Floating Pill Navbars** | `21st.dev/s/navbar`, `@preetsuthar17/components/navbar-1` | `VI` | 14 | 8 | 8 | 7 | 5 (UV) | 6 (UV) | 4 | 3 | 4 | **59** | **REJECT** (SaaS startup aesthetics; breaks down with 6 transaction verticals + City Picker + Saved + Post Property) |
| **Aceternity Floating Dock / React Bits Dock** | `ui.aceternity.com/components/floating-dock`, `reactbits.dev/components/dock` | `SI` | 10 | 4 | 5 | 4 | 5 | 5 | 3 | 2 | 3 | **41** | **REJECT** (1,236L magnification gimmick unsuitable for property search & mobile bottom tabs) |

**Winner Justification:** Prototype **H1** keeps desktop header height at `68px` and mobile at `60px`, permanently fixes Baseline Defect S1 (`property25` unclipped from `320px` to `1920px`), consolidates duplicate city pickers into a single header popover, and uses native WAI-ARIA Radix keyboard navigation (`Escape` + focus restoration tested in Playwright).

---

## 2. Homepage Hero Composition Family

| Candidate | Source Reference | Evidence | Vis (20) | RE (20) | Use (15) | Resp (10) | A11y (10) | Tech (10) | Perf (5) | Maint (5) | Brand (5) | **Total** | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Hero B: Daylight Commercial Architectural Hero + Detached Intent Rail + 2-Layer Search** | Property Finder + Direction B Hybrid + `motion-primitives` `animated-background` | `VI, SI, LP, IT, AT` | 19 | 19 | 14 | 10 | 9 | 10 | 5 | 5 | 5 | **96** | **ADOPT (Primary)** |
| **Hero A: Compact Utility Marketplace Hero (Ivory Tint)** | NoBroker / Magicbricks utility framing | `VI, LP, IT` | 15 | 17 | 14 | 10 | 9 | 10 | 5 | 5 | 5 | **90** | **ADAPT (City/Locality Landing Pages)** |
| **Hero C: Editorial Split Hero (60/40)** | Compass / The Modern House editorial framing | `VI, LP` | 17 | 13 | 11 | 8 | 9 | 10 | 5 | 4 | 5 | **82** | **DEFER (Editorial/Project Launches Only)** |
| **21st.dev SaaS / Shader Heroes** | `21st.dev/s/hero`, `@shadcnspace/components/hero-01`, `@sensewood8/components/responsive-hero-banner` | `VI` | 13 | 5 | 5 | 7 | 5 (UV) | 6 (UV) | 3 | 3 | 3 | **50** | **REJECT** (Dark space/AI SaaS aesthetics push property search below the fold; incompatible with real estate trust) |
| **Aceternity Background Lines / Images Slider** | `ui.aceternity.com/components/background-lines`, `images-slider` | `SI` | 12 | 8 | 7 | 7 | 4 | 7 | 3 | 3 | 4 | **55** | **REJECT** (SVG line noise competes with search omnibox; auto-sliding hero hurts LCP and accessibility) |

---

## 3. Intelligent Search & Location Autocomplete Family

| Candidate | Source Reference | Evidence | Vis (20) | RE (20) | Use (15) | Resp (10) | A11y (10) | Tech (10) | Perf (5) | Maint (5) | Brand (5) | **Total** | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **P25 Omnibox: Multi-Chip Combobox + Grouped Suggestions + 4 Filter Popovers (Radix + Origin UI Ergonomics)** | Existing `location-autocomplete.tsx` + `shadcn/ui` Popover/Command + `Origin UI / coss ui` `combobox`/`input-group` patterns | `VI, SI, LP, IT, AT` | 18 | 20 | 15 | 10 | 9 | 9 | 5 | 5 | 5 | **96** | **ADAPT / REIMPLEMENT ON RADIX (Primary)** |
| **shadcn/ui Command (`cmdk`) + Popover** | `ui.shadcn.com/docs/components/command`, `popover` | `VI, SI` | 16 | 17 | 13 | 9 | 9 | 9 | 5 | 5 | 5 | **88** | **ADOPT AS ALTERNATIVE** (Clean keyboard listbox, needs custom multi-chip wrapper and async debounce integration with `/api/locations/autocomplete`) |
| **Origin UI / coss ui Autocomplete & Combobox (Raw Install)** | `coss.com/ui/docs/components/combobox`, `autocomplete` | `VI, SI` | 18 | 18 | 14 | 9 | 9 | 4 | 4 | 3 | 5 | **84** | **REIMPLEMENT PATTERN ONLY** (Raw install pulls `@base-ui/react` + TW4 `shadow-xs`/`css-var` syntax — incompatible with Property25's Radix + TW3.4 stack) |
| **Aceternity Placeholders & Vanish Input** | `ui.aceternity.com/components/placeholders-and-vanish-input` | `SI` | 11 | 5 | 5 | 6 | 3 | 7 | 3 | 3 | 3 | **46** | **REJECT** (277L canvas particle vanish animation destroys query editing, breaks screen readers, and lacks multi-location chip support) |
| **21st.dev Border Beam Search / Apple Spotlight** | `21st.dev/s/search`, `@santoshvarmaaddala/components/search-bar/search-bar` | `VI` | 12 | 7 | 7 | 6 | 4 (UV) | 6 (UV) | 3 | 3 | 3 | **51** | **REJECT** (Neon dark glow bar built for doc search, not Indian city/locality/budget real estate filtering) |

---

## 4. Property Card System Family

| Candidate | Source Reference | Evidence | Vis (20) | RE (20) | Use (15) | Resp (10) | A11y (10) | Tech (10) | Perf (5) | Maint (5) | Brand (5) | **Total** | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Variant C1: Structured Commercial Discovery Card + Detailed Horizontal SRP List Card (with 2×3 Spec Grid & Inline Carousel)** | Property Finder + Magicbricks anatomy + `shadcn/ui` Card + Embla Carousel | `VI, SI, LP, IT, AT` | 19 | 20 | 15 | 10 | 9 | 10 | 5 | 5 | 5 | **98** | **ADOPT (Primary Standard + SRP List)** |
| **Variant C2: Indian 2×2 Spec Box Grid Card** | Magicbricks / 99acres structured card density | `VI, LP, IT, AT` | 17 | 19 | 14 | 10 | 9 | 10 | 5 | 5 | 5 | **94** | **ADOPT (Alternative / High-Density SRP Grid)** |
| **Variant C3: Airbnb-Style Image-First Minimal Card** | Airbnb visual restraint | `VI, LP` | 18 | 12 | 9 | 9 | 9 | 10 | 5 | 5 | 5 | **82** | **DEFER (Secondary Visual Carousels Only)** (Hides floor, facing, lister identity, and quick contact CTA needed by Indian homebuyers) |
| **Cult UI Expandable Card / Shift Card** | `cult-ui.com/docs/components/expandable`, `shift-card` | `VI, SI` | 13 | 8 | 7 | 6 | 6 | 5 | 3 | 3 | 4 | **55** | **REJECT** (556L + `react-use-measure`; hidden hover/click reveals impede side-by-side property comparison) |
| **React Bits Tilted Card / Spotlight Card** | `reactbits.dev/components/tilted-card`, `spotlight-card` | `VI, SI` | 11 | 5 | 5 | 4 | 7 | 7 | 2 | 3 | 3 | **47** | **REJECT** (694L 3D mouse-tracking wobble causes visual fatigue across 20-card search pages and fails touch parity) |
| **Aceternity Focus Cards / Direction Aware Hover / Card Hover Effect** | `ui.aceternity.com/components/focus-cards`, `direction-aware-hover` | `SI` | 12 | 6 | 6 | 5 | 4 | 7 | 3 | 3 | 3 | **49** | **REJECT** (Blurring non-hovered cards breaks price comparison across adjacent listings; zero ARIA) |

---

## 5. Property Media & Image Gallery Family

| Candidate | Source Reference | Evidence | Vis (20) | RE (20) | Use (15) | Resp (10) | A11y (10) | Tech (10) | Perf (5) | Maint (5) | Brand (5) | **Total** | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Asymmetric 1+2 Bento Gallery + `shadcn/ui` Embla Carousel + Accessible Radix Dialog Lightbox + Graceful Guest Gate** | `shadcn/ui` `carousel` (`embla-carousel-react`) + Radix `Dialog` + Airbnb/Property Finder Bento | `VI, SI, LP, IT, AT` | 19 | 20 | 15 | 10 | 9 | 9 | 5 | 5 | 5 | **97** | **ADOPT (Primary PDP & Card Gallery)** |
| **Motion Primitives Carousel** | `motion-primitives.com/docs/carousel` | `SI` | 16 | 15 | 12 | 9 | 8 | 10 | 4 | 4 | 5 | **83** | **ADAPT (Lightweight Alternative without Embla)** (352L native `motion/react`, zero TW4 issues, lacks Embla's battle-tested swipe inertia & loop plugins) |
| **Aceternity Layout Grid / Carousel** | `ui.aceternity.com/components/layout-grid`, `carousel` | `SI` | 13 | 9 | 8 | 7 | 5 | 6 | 4 | 3 | 4 | **59** | **REJECT** (Pulls `@tabler/icons-react`, TW4 `css-var` issue, weak keyboard navigation and no protected-media fallback) |
| **React Bits Circular Gallery / Masonry** | `reactbits.dev/components/circular-gallery`, `masonry` | `SI` | 11 | 4 | 4 | 5 | 6 | 5 | 2 | 2 | 3 | **42** | **REJECT** (1,244L WebGL / 1,171L `@hugeicons/react` gimmick unfit for inspecting apartment rooms or floor plans) |

---

## 6. Property Category & City Discovery Family

| Candidate | Source Reference | Evidence | Vis (20) | RE (20) | Use (15) | Resp (10) | A11y (10) | Tech (10) | Perf (5) | Maint (5) | Brand (5) | **Total** | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Balanced 4-Col Image Category Grid + 6-Col Metro City Grid (with Architectural Vector Fallback) + Monochrome Lucide Icon Rail** | Airbnb icon strip + Property Finder city tiles + `shadcn/ui` Embla horizontal snap on mobile | `VI, LP, IT, AT` | 18 | 20 | 14 | 10 | 9 | 10 | 5 | 5 | 5 | **96** | **ADOPT (Primary Homepage & SRP Sub-Bar)** |
| **Aceternity Bento Grid (Adapted 55L CSS Grid)** | `ui.aceternity.com/components/bento-grid` | `VI, SI` | 15 | 14 | 12 | 8 | 6 | 8 | 5 | 4 | 5 | **77** | **ADAPT CONCEPT ONLY** (Strip `@tabler/icons-react` and ensure balanced rows — never repeat Baseline's 1+5 asymmetric hole) |
| **Aceternity Apple Cards Carousel** | `ui.aceternity.com/components/apple-cards-carousel` | `VI, SI` | 16 | 13 | 10 | 8 | 5 | 7 | 4 | 3 | 4 | **70** | **REJECT AS-IS / ADAPT SCROLL SNAPPING ONLY** (323L + `@tabler/icons-react`, giant modal popouts distract from fast city search navigation) |
| **Magic UI Dotted Map / Globe** | `magicui.design/docs/components/dotted-map`, `globe` | `VI, SI` | 13 | 6 | 6 | 6 | 4 | 6 | 2 | 3 | 4 | **50** | **REJECT** (`ref-magicui-dotted-map.png` shows world dots with NYC/Seoul — decorative only; `globe` pulls WebGL `cobe` + unguarded index. Property25 already owns real `leaflet@1.9.4` + `supercluster`) |

---

## 7. Filter Workbench, Dual Budget Slider & Map Discovery Family

| Candidate | Source Reference | Evidence | Vis (20) | RE (20) | Use (15) | Resp (10) | A11y (10) | Tech (10) | Perf (5) | Maint (5) | Brand (5) | **Total** | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Compact Sticky Filter Ribbon + Collapsible Sidebar + Mobile Radix Sheet + Synced Dual INR Range Slider + Leaflet Split-Map** | Existing `leaflet@1.9.4` + `supercluster` + Radix `Slider`/`Sheet`/`Popover` + Origin UI slider/number-field ergonomics | `VI, SI, LP, IT, AT` | 18 | 20 | 15 | 10 | 9 | 10 | 5 | 5 | 5 | **97** | **ADOPT / ADAPT ON RADIX (Primary SRP)** |
| **Origin UI / coss ui Slider + NumberField + CheckboxGroup (Raw)** | `coss.com/ui/docs/components/slider`, `number-field`, `checkbox-group` | `VI, SI` | 18 | 18 | 14 | 9 | 9 | 4 | 4 | 3 | 5 | **84** | **REIMPLEMENT ON RADIX** (UX pattern is best-in-class; raw code requires `@base-ui/react` + TW4) |
| **shadcn/ui Drawer (`vaul`) for Mobile Filters** | `ui.shadcn.com/docs/components/drawer` | `SI` | 16 | 16 | 12 | 9 | 8 | 8 | 4 | 4 | 5 | **82** | **DEFER (Use Existing Radix `Sheet` Instead)** (Avoids adding `vaul` dependency while preserving full focus trap and smooth bottom/right sheet ergonomics) |
| **Cult UI Family Drawer** | `cult-ui.com/docs/components/family-drawer` | `SI` | 14 | 9 | 8 | 7 | 5 | 5 | 3 | 2 | 4 | **57** | **REJECT** (582L + `vaul` + `react-use-measure`; over-engineered for standard mobile filter drawer) |

---

## 8. Property Detail Summary Architecture Family

| Candidate | Source Reference | Evidence | Vis (20) | RE (20) | Use (15) | Resp (10) | A11y (10) | Tech (10) | Perf (5) | Maint (5) | Brand (5) | **Total** | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Grouped Commercial Summary (Price + Inline EMI/Stamp Duty Pills + 4-Col Key Facts + Sticky Advertiser Sidebar)** | Property Finder + Realtor.com + Radix `Tabs`/`Accordion` | `VI, LP, IT, AT` | 19 | 20 | 15 | 10 | 9 | 10 | 5 | 5 | 5 | **98** | **ADOPT (Primary PDP)** |
| **Dense Full Specification Table (All Attributes Immediately Visible)** | 99acres / Magicbricks legacy detail tables | `VI, LP, IT` | 14 | 16 | 12 | 7 | 9 | 10 | 5 | 5 | 5 | **83** | **ADAPT AS SECONDARY SECTION** (Place grouped full specs below fold inside collapsible sections rather than crowding the top hero summary) |
| **Editorial Progressive Disclosure (Minimal Specs Behind Accordions)** | The Modern House / Compass | `VI, LP, IT` | 17 | 12 | 10 | 9 | 9 | 10 | 5 | 5 | 5 | **82** | **REJECT FOR DEFAULT RESALE/COMMERCIAL** (Hides Carpet Area, RERA ID, and Floor/Facing behind extra clicks) |

---

## 9. Forms, Conversion, OTP & Genuine ₹25 Offer Family

| Candidate | Source Reference | Evidence | Vis (20) | RE (20) | Use (15) | Resp (10) | A11y (10) | Tech (10) | Perf (5) | Maint (5) | Brand (5) | **Total** | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Radix Field/Dialog + Origin UI `+91` InputGroup Ergonomics + `shadcn/ui` Input OTP + Non-Blocking ₹25 Banner & Dismissible Dialog** | `shadcn/ui` `input-otp`, `dialog` + `coss.com/ui` `input-group` pattern + existing `zod@3.24.2` | `VI, SI, LP, IT, AT` | 18 | 20 | 15 | 10 | 10 | 10 | 5 | 5 | 5 | **98** | **ADOPT / ADAPT (Primary Conversion System)** |
| **shadcn/ui Calendar + Popover (Site Visit Picker)** | `ui.shadcn.com/docs/components/calendar` | `SI` | 16 | 17 | 13 | 8 | 9 | 7 | 4 | 4 | 5 | **83** | **DEFER / USE NATIVE DATE + TIME SLOTS FIRST** (`calendar` adds `react-day-picker` + `date-fns` + TW4 `shadow-xs`; clean next-7-day slot chips + native date input convert faster on mobile) |
| **Cult UI Popover Form** | `cult-ui.com/docs/components/popover-form` | `SI` | 14 | 9 | 8 | 6 | 7 | 7 | 4 | 3 | 4 | **62** | **REJECT** (333L tiny floating popover cramps mobile enquiries, phone prefix, and mandatory legal consent copy) |
| **Aceternity Animated Modal** | `ui.aceternity.com/components/animated-modal` | `SI` | 13 | 9 | 8 | 7 | 4 | 7 | 4 | 3 | 4 | **59** | **REJECT** (244L custom modal without Radix focus trap, Escape management, or `aria-modal` restoration) |

---

## 10. Supporting Sections, States & Feedback Family

| Candidate | Source Reference | Evidence | Vis (20) | RE (20) | Use (15) | Resp (10) | A11y (10) | Tech (10) | Perf (5) | Maint (5) | Brand (5) | **Total** | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Dimension-Matched Skeletons + Concise Actionable Empty/Error States + Radix/Motion Accordion FAQ** | Existing `skeleton-patterns.tsx`, `empty-state.tsx`, `error-state.tsx` + `motion-primitives` `accordion`/`disclosure` | `VI, SI, LP, IT, AT` | 18 | 19 | 15 | 10 | 10 | 10 | 5 | 5 | 5 | **97** | **ADOPT / REFINE (Primary)** |
| **shadcn/ui Pagination + Breadcrumb + ScrollArea** | `ui.shadcn.com/docs/components/pagination`, `breadcrumb`, `scroll-area` | `SI` | 17 | 18 | 14 | 10 | 10 | 10 | 5 | 5 | 5 | **94** | **ADOPT (Zero TW4 Breaks)** |
| **shadcn/ui Sonner Toast** | `ui.shadcn.com/docs/components/sonner` | `SI` | 17 | 16 | 13 | 9 | 8 | 8 | 5 | 4 | 5 | **85** | **DEFER** (Property25 already ships `@radix-ui/react-toast` + `src/components/ui/toast.tsx`; avoid redundant toast runtime + `next-themes`) |

---

## 11. Motion & Micro-Interaction Primitives Family

| Candidate | Source Reference | Evidence | Vis (20) | RE (20) | Use (15) | Resp (10) | A11y (10) | Tech (10) | Perf (5) | Maint (5) | Brand (5) | **Total** | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Motion Primitives (`animated-background`, `transition-panel`, `disclosure`, `accordion`, `in-view`) + Mandatory `useReducedMotion()`** | `motion-primitives.com/docs/*` + native `motion@12.4.7` | `VI, SI, LP, IT, AT` | 18 | 18 | 14 | 10 | 9 | 10 | 5 | 5 | 5 | **94** | **ADOPT WITH REDUCED-MOTION GUARD (Primary)** |
| **Animate UI Radix Wrappers** | `animate-ui.com/docs/components/radix/*` | `VI, SI` | 16 | 15 | 12 | 9 | 7 | 6 | 4 | 4 | 5 | **78** | **DEFER / REIMPLEMENT** (Missing `'use client'`, TW4 `outline-hidden`/`rounded-xs`, no reduced-motion guard) |
| **Magic UI `number-ticker` & `blur-fade`** | `magicui.design/docs/components/number-ticker`, `blur-fade` | `SI` | 15 | 12 | 11 | 9 | 7 | 9 | 4 | 4 | 5 | **76** | **ADAPT RESTRICTED** (`number-ticker` ONLY on genuine verified live stats; `blur-fade` ONLY on below-fold editorial blocks; never on LCP hero/prices) |
| **Magic UI `border-beam` / `animated-shiny-text` / `marquee`** | `magicui.design/docs/components/border-beam`, `animated-shiny-text` | `SI` | 10 | 4 | 5 | 7 | 5 | 6 | 3 | 3 | 3 | **46** | **REJECT** (Continuous motion noise + TW4 `bg-linear-to-*` incompatibility; cheapens commercial credibility) |
| **React Bits `split-text` / `decrypted-text` / `blur-text` / `animated-content` / `fade-content` / `scroll-stack`** | `reactbits.dev/*` | `SI` | 11 | 4 | 4 | 6 | 7 | 5 | 2 | 2 | 3 | **44** | **REJECT** (Pulls `gsap@^3.13.0` alongside `motion@12.4.7`; animates critical readable headings/text) |

---

## 12. Visual Review Loop Update Note

Following Mandatory Visual Review Loop Step 15, after building and inspecting all 10 interactive comparison boards in the Component Lab (`docs/ui-redesign/research/component-lab/`) across 9 viewports (`320px`–`1920px`):
- **Confirmed winners:** Header H1, Hero B (Daylight Commercial), Multi-Chip Omnibox on Radix, Card Variant C1 (Discovery) + Horizontal List Card (SRP), 1+2 Bento Gallery + Embla Lightbox, Balanced 4-Col Category + 6-Col Metro City Grid, Split-Map Filter Workbench, Grouped Commercial Detail Summary, Accessible Enquiry Form + Non-Blocking ₹25 Banner/Dialog.
- **6 prototype defects caught during visual inspection and fixed before final sign-off** (documented in [07-component-accessibility-and-performance.md](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/research/components/07-component-accessibility-and-performance.md)): global `[hidden]` override fix (`#visitDateWrap` & `#resetHeroSearchBtn`), `.btn-icon` `flex-shrink: 0` + SVG flex centering, mobile horizontal card left-aligned price, pluralized autocomplete group labels (`LOCALITIES`), valid initial `#lightboxImg` `src` (`broken=0` across all 9 viewports), and `>= 36px` interactive target sizing on `.p25-brand`, `.utility-links a`, `a.meta-tag`, and `.carousel-nav`.
