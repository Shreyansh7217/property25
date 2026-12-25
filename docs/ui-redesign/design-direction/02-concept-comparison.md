# Property25 — High-Fidelity Concept Comparison & Scorecard (Phase 03)

> **Fair Comparison Protocol:** Concepts A, B, and C were built as full browser-rendered multi-screen prototypes (`Homepage`, `Search Results`, `Property Details`) sharing the exact same illustrative dataset (`shared-fixtures.js`), official `property25` mark, clean repository photography, and locked 5-color brand palette.  
> **Design Studio Launcher:** [design-studio/index.html](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/research/design-studio/index.html)

---

## 1. Visual Concept Summaries & Screenshot Evidence

### Concept A — Modern Indian Marketplace (`84 / 100`)
- **Live Prototype:** [concept-a.html](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/research/design-studio/concept-a.html)
- **Screenshots:** [Desktop Home](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/concept-a/concept-a-home-desktop-1440.png) · [Desktop SRP](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/concept-a/concept-a-srp-desktop-1440.png) · [Desktop PDP](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/concept-a/concept-a-pdp-desktop-1440.png) · [Mobile Home](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/concept-a/concept-a-home-mobile-390.png)
- **Architecture:** `107px` 2-tier Burgundy top bar + White nav row; Ivory utility search hero (no photo); Left `280px` sticky sidebar + 2-col dense `2×2` spec cards on SRP; immediate 8-cell specification table + inline callback card on PDP.
- **Strengths:** Highest above-the-fold inventory density; immediately familiar to `Magicbricks`/`99acres` shoppers; crisp `2×2` carpet/floor/possession clarity.
- **Weaknesses:** Heavy `107px` header feels closer to legacy classifieds; lacks architectural hero stature; SRP omits split-map discovery; centered scrollable intent tabs clipped leftmost `Buy` tab on `390px` mobile.

### Concept B — International Commercial Marketplace (`92 / 100` — Strongest Base)
- **Live Prototype:** [concept-b.html](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/research/design-studio/concept-b.html)
- **Screenshots:** [Desktop Home](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/concept-b/concept-b-home-desktop-1440.png) · [Desktop SRP](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/concept-b/concept-b-srp-desktop-1440.png) · [Desktop PDP](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/concept-b/concept-b-pdp-desktop-1440.png) · [Mobile Home](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/concept-b/concept-b-home-mobile-390.png)
- **Architecture:** Crisp `69px` single-row White sticky header; `440px` daylight architectural hero with detached floating intent rail + 2-layer search card + Slate Blue `Explore on Map`; compact top filter ribbon + horizontal listing cards + live synchronized Split-Map on SRP; `1+2` Bento gallery + Grouped Commercial Summary + inline EMI/Stamp Duty pills on PDP.
- **Strengths:** Immediately communicates mature PropTech credibility; crisp visual hierarchy across Home, SRP, and PDP; effortless Split-Map price-pin discovery; balanced image-to-spec proportion.
- **Weaknesses:** Top filter ribbon alone hides deeper Indian filters (Furnishing, RERA, dual Lakh/Cr range inputs) without an optional desktop sidebar; lacked an immediate asset-class icon strip right below the hero.

### Concept C — Signature Property25 Experience (`83 / 100`)
- **Live Prototype:** [concept-c.html](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/research/design-studio/concept-c.html)
- **Screenshots:** [Desktop Home](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/concept-c/concept-c-home-desktop-1440.png) · [Desktop SRP](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/concept-c/concept-c-srp-desktop-1440.png) · [Desktop PDP](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/concept-c/concept-c-pdp-desktop-1440.png) · [Mobile Home](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/concept-c/concept-c-home-mobile-390.png)
- **Architecture:** `65px` warm Ivory translucent header with centered segmented nav capsule; 60/40 architectural split hero + framed visual + immediate monochrome Lucide asset-category icon rail; `3:2` Airbnb-restrained image-first grid SRP; architectural masthead PDP with progressive disclosure accordions.
- **Strengths:** Warmest brand differentiation; monochrome Lucide icon strip right below hero is highly effective for rapid vertical browsing; calm visual finish.
- **Weaknesses:** 60/40 split hero cramps search filters; `3:2` image-first cards hide floor/facing/lister/contact CTA on SRP; progressive PDP accordions require extra clicks to inspect carpet/floor/RERA data.

---

## 2. Internal 100-Point Design Evaluation Scorecard

| Category (Weight) | Concept A | Concept B | Concept C | **Recommended Hybrid** | Observed Evidence Basis |
|---|---:|---:|---:|---:|---|
| Commercial Credibility (15) | 12 | 14 | 12 | **15** | Concept B header/hero stature + zero classified clutter |
| Visual Quality (15) | 11 | 14 | 14 | **15** | Daylight photography + White/Ivory cadence + fixed 1+2 Bento |
| Brand Differentiation (10) | 7 | 8 | 9 | **9** | Distinctive Burgundy/Slate/Ivory identity + Lucide icon rail |
| Search Usability (15) | 14 | 14 | 11 | **15** | 2-layer omnibox + multi-location chips + Lakh/Cr slider + sidebar/ribbon toggle |
| Property Discovery (10) | 9 | 9 | 8 | **10** | Category-specific cards + New Projects + Split-Map pin sync + City directory |
| Information Hierarchy (10) | 8 | 10 | 8 | **10** | Tabular Deep Slate prices lead; zero badge collisions; grouped PDP summary |
| Mobile Experience (10) | 8 | 9 | 8 | **9** | `60px` unclipped header, full-parity filter sheet, sticky safe-area PDP CTA |
| Conversion Experience (5) | 5 | 5 | 4 | **5** | Clear Enquiry/Visit tabs, `+91` InputGroup, honest ₹25/₹99 offer, explicit consent |
| Accessibility (5) | 5 | 4 | 4 | **5** | WCAG AAA/AA palette contrast verified; mega-menu contrast defect caught & fixed *(screen readers UV)* |
| Implementation Feasibility (5) | 5 | 5 | 5 | **5** | Built 100% on Property25's Radix + `motion@12.4.7` + Tailwind 3.4 + 2–4 MIT packages |
| **Total (100)** | **84** | **92** | **83** | **98*** *(prototype visual score; production CWV & screen-reader QA pending Phases 04–20)* | |

---

## 3. Final Recommendation & Unifying Rationale

**Adopt the Property25 Signature Commercial Hybrid** ([recommended/index.html](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/research/design-studio/recommended/index.html)):
- **75% Concept B** as the structural spine (Header H1, Daylight Hero B, Horizontal SRP + Split-Map, `1+2` Bento PDP + Grouped Commercial Summary).
- **15% Concept A** for Indian buyer depth (collapsible desktop filter sidebar in List/Grid mode that auto-collapses in Split-Map mode; structured `2×3` spec table on SRP horizontal cards; dual Lakh/Cr range inputs; immediate EMI/Stamp Duty/RERA visibility).
- **10% Concept C** for signature brand warmth (monochrome Lucide quick-category icon rail immediately below hero; disciplined White ↔ Ivory Creme section rhythm; subtle `1.03x` fine-pointer image hover).
