# Phase 13 — Search Design Concept Comparison

**Interactive Prototype:** `docs/ui-redesign/intelligent-search/concepts/search-concepts.html`  
**Rendered Screenshots:**
- `docs/ui-redesign/intelligent-search/screenshots/concepts/concept-a.png`
- `docs/ui-redesign/intelligent-search/screenshots/concepts/concept-b.png`
- `docs/ui-redesign/intelligent-search/screenshots/concepts/concept-c.png`

---

## 1. Side-by-Side Concept Evaluation

| Criterion | Concept A — Traditional Indian Portal | Concept B — International Editorial Single Input | Concept C — Signature Property25 Intelligent Search (Selected) |
|---|---|---|---|
| **Desktop Architecture** | High-density multi-dropdown row with cramped Budget select | Minimal pill single-field search hiding city/BHK scope | Balanced City selector + Pan-India grouped combobox + primary Burgundy Search CTA + calm refinement row |
| **Suggestion Grouping & Disambiguation** | Flat ungrouped rows with uppercase badges & pincode noise | Grouped Cities/Localities, minimal metadata | Grouped (`Cities & Search Regions`, `Localities & Sectors`, `Published Projects`, `Districts & States`) with parent District/State hierarchy, alias chips (`Alias: Gurgaon`), and safe JSX match highlight |
| **Recent Searches** | Absent from dropdown | Minimal recent hint | Unified browser-local Recent Searches + Recent Locations on empty focus only, with individual `×` removal & `Clear Recent`, hidden automatically while typing |
| **Mobile Experience** | Narrow top dropdown clipping keyboard | Compact modal sheet | Dedicated full-screen `96dvh` `MobileSearchOverlay` with `60px` Back header, transaction tabs, non-duplicated city/locality chips, inline scrollable autocomplete (zero nested popover clipping), and safe-area CTA |
| **Error & Empty Recovery** | Generic plain text | Minimal empty message | Distinct 3-row skeleton loading, `No matching locations` with `Search across All India` + `Clear query`, and `role="alert"` error state with `Retry` preserving typed query |

---

## 2. Selection Decision

**Selected Architecture: Concept C — Signature Property25 Intelligent Search.**  
Concept C preserves Property25's exact brand tokens (Burgundy Prime `#6B0F29`, Slate Blue `#2F4A64`, Ivory Creme `#F8F4EA`, Soft Gray `#D5D9DD`, Deep Slate `#1E2936`), eliminates the tablet placeholder clipping and cramped mobile `side="top"` sheet observed in baseline captures, and unifies Homepage, Search Results Toolbar, and Mobile search onto one shared caching and history engine.
