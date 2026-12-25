# Phase 12 — Filter Design Concept Comparison

**Concept Prototype File:** `docs/ui-redesign/advanced-filters/concepts/filter-concepts.html`  
**Rendered Concept Captures:**
- `docs/ui-redesign/advanced-filters/screenshots/concepts/concept-a.png`
- `docs/ui-redesign/advanced-filters/screenshots/concepts/concept-b.png`
- `docs/ui-redesign/advanced-filters/screenshots/concepts/concept-c.png`

---

## 1. Competitor Benchmarks Applied

Insights from verified Indian and international marketplace audits (Phases 01, 11, and 12) directly guided the 3 concepts:
- **99acres / Magicbricks:** Strong Indian Lakh/Crore presets, explicit Carpet vs. Built-up vs. Super Built-up vs. Plot area units, and clear BHK selectors—but often suffer from heavy multi-border clutter and excessive pill bloat.
- **Housing.com / Property Finder:** Clean calm surfaces, scannable progressive disclosure, and high visual contrast—while avoiding unlabelled sliders or missing exact numeric entry.
- **Zillow / Redfin / Airbnb:** Disciplined desktop-vs-mobile parity, explicit active filter counts, safe-area mobile drawers with clear staged Apply/Reset controls, and zero mid-drag request storms.

---

## 2. Side-by-Side Comparison of the 3 Rendered Concepts

| Criterion | Concept A — Classic Vertical Checklist | Concept B — Ultra-Compact Tile Panel | Concept C — Signature Property25 System (Selected) |
|---|---|---|---|
| **Visual Structure** | Traditional stacked checkboxes with basic dropdown Min/Max selectors | Dense multi-column chip walls with no exact numeric inputs | Calm single-surface `272px` white sidebar with Soft Gray hairlines & Ivory Creme summary pills |
| **Budget Usability** | Slow dropdown scrolling for Indian Crore/Lakh ranges | Fast tap presets, but impossible to enter custom exact INR bounds (e.g., `₹1.35 Cr`) | Non-linear dual slider (`Any` → `₹50 Cr+` / `₹5 L+/mo`) + synced exact INR inputs + live Lakh/Crore helpers + presets |
| **Area & Units** | Text inputs only; unclear Carpet vs. Plot basis | Chip-only Sq. Ft. brackets; no Sq. Yd./Acre support | Explicit Measurement Basis + Unit Toggle (`Sq. Ft.`, `Sq. Mtr.`, `Sq. Yd.`, `Acres`, `Hectares`) + live Sq. Ft. conversion preview |
| **Visual Density** | Long vertical scroll; low scannability | Overly pill-heavy; fails anti-template standard | Progressive 3-level disclosure (`Essential` → `Refinement` → `More Filters (+N)`); zero fake counts or histograms |
| **Mobile Adaptation** | Clumsy full-form scroll | Tight chip wrap on `320px` | Staged bottom sheet (`88dvh`) with Ivory header, `Cancel` / `Clear All` / `Apply Filters (N)` sticky safe-area footer |
| **Brand Harmony** | Utilitarian, under-branded | Too noisy with competing active tones | Exact Property25 palette: Burgundy Prime `#6B0F29` active states, Slate Blue `#2F4A64` meta/units, Ivory Creme `#F8F4EA` summaries, Deep Slate `#1E2936` titles, Soft Gray `#D5D9DD` hairlines |

---

## 3. Selection Decision

**Selected Direction: Concept C — Signature Property25 Filter System.**  
Concept C uniquely balances Indian real estate precision (Lakh/Crore + exact INR, Carpet/Built-up/Plot area + unit conversion, contextual category pruning) with international marketplace restraint (calm single container, compact numeric group badges, progressive `More Filters` disclosure, and full WCAG 2.1 AA keyboard/touch accessibility).
