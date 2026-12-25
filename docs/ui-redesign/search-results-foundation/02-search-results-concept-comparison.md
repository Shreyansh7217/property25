# 02 — Search Results Concept Comparison & Architecture Selection

## 1. Three Rendered Concepts Evaluated
All three concepts were rendered in real Chromium at Desktop (`1440×900`) and Mobile (`390×844`) using approved Property25 brand tokens (`#6B0F29`, `#2F4A64`, `#D5D9DD`, `#F8F4EA`, `#1E2936`) inside [search-concepts.html](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-results-foundation/concepts/search-concepts.html).

| Concept | Inspiration | Core Architecture | Desktop Preview | Mobile Preview |
|---|---|---|---|---|
| **Concept A** — Professional Indian Marketplace | 99acres, Housing.com, Magicbricks | Compact top search bar + 272px left sidebar + dense horizontal listing cards with inline bullet specs | [concept-a-desktop-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-results-foundation/screenshots/concepts/concept-a-desktop-1440.png) | [concept-a-mobile-390.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-results-foundation/screenshots/concepts/concept-a-mobile-390.png) |
| **Concept B** — International Commercial Marketplace | Property Finder, Bayut, Realtor, Zillow | Filter drawer button + inline chip ribbon + full-width 3-column photography grid | [concept-b-desktop-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-results-foundation/screenshots/concepts/concept-b-desktop-1440.png) | [concept-b-mobile-390.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-results-foundation/screenshots/concepts/concept-b-mobile-390.png) |
| **Concept C (Selected)** — Signature Property25 Marketplace | Combined Indian practicality + International editorial finish | Compact unified refinement bar + semantic breadcrumbs & contextual H1 + calm unified 272px sticky sidebar + executive horizontal cards (`List` default, `Grid` & `Map` supported) | [concept-c-desktop-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-results-foundation/screenshots/concepts/concept-c-desktop-1440.png) | [concept-c-mobile-390.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-results-foundation/screenshots/concepts/concept-c-mobile-390.png) |

## 2. Evaluation Matrix (1–10 Scale)

| Evaluation Criterion | Concept A | Concept B | Concept C (Selected) |
|---|---|---|---|
| Property Comparison Efficiency | 9.0 | 7.2 | **9.4** |
| Search & Refinement Usability | 8.6 | 8.0 | **9.4** |
| Information Hierarchy (INR + Specs) | 8.2 | 7.8 | **9.5** |
| Commercial Credibility | 8.0 | 9.2 | **9.5** |
| Visual Distinctiveness (Property25 Identity) | 7.8 | 8.6 | **9.4** |
| Photography Quality & Proportions | 8.0 | 9.4 | **9.2** |
| Brand Token Discipline (No Burgundy Flood) | 8.6 | 8.8 | **9.5** |
| Mobile Usability (`320px`–`430px`) | 8.2 | 8.4 | **9.4** |
| Accessibility & Touch Targets | 8.5 | 8.6 | **9.4** |
| Performance & Layout Stability | 9.0 | 8.8 | **9.4** |
| **Composite Average** | **8.39** | **8.48** | **9.41** |

## 3. Selection Rationale
- **Why Concept B was not chosen as default:** Hiding core Indian filters (Budget, BHK, Possession, Furnishing) behind a top-ribbon drawer adds extra clicks on desktop, and a 3-column photo grid truncates multi-spec Indian residential/commercial metadata. (Grid mode remains available on one click via the `List | Grid | Map` switcher.)
- **Why Concept A was refined into Concept C:** Concept A's dense inline bullet specs and tight card rhythm made multi-attribute scanning slightly flat. **Concept C** retains Concept A's persistent `272px` filter sidebar and rapid comparison speed while elevating visual craft with a single-surface calm sidebar (Ivory header + hairline dividers), right-aligned tabular Deep Slate prices, a structured 4-cell Ivory Creme specification panel, warm Ivory advertiser footer, and a `1280px` layout rail aligned flush with Property25's Global Header and Footer.
