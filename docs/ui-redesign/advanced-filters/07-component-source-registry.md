# Phase 12 — Component Source Registry

All Phase 12 filter controls reuse Property25's approved Radix UI + shadcn/ui + Tailwind CSS 3.4 foundation established in Phases 04–05—zero external UI kits or unvetted dependencies were added.

---

## 1. Adopted Primitives & Production Filter Components

| Component | File Path | Underlying Primitive / Source | Property25 Customizations |
|---|---|---|---|
| **Slider** | `src/components/ui/slider.tsx` | `@radix-ui/react-slider` (MIT) / `https://ui.shadcn.com/docs/components/slider` | Dual-thumb support, custom `thumbLabels` (`aria-label`), `thumbValueTexts` (`aria-valuetext` for non-linear Lakh/Crore & Sq. Ft. milestones), `min-h-10` hit target, Soft Gray track + Burgundy Prime `#6B0F29` active range + crisp `size-5` thumbs with `focus-visible:ring-2`. |
| **Checkbox** | `src/components/ui/checkbox.tsx` | `@radix-ui/react-checkbox` (MIT) / `https://ui.shadcn.com/docs/components/checkbox` | Pass 2 visual refinement: crisp rounded-square `rounded-[4px]` geometry (preventing radio-like circle rendering) with Burgundy Prime `#6B0F29` checked state (`data-[state=checked]:bg-primary`). |
| **Sheet (Mobile Drawer)** | `src/components/ui/sheet.tsx` | `@radix-ui/react-dialog` (MIT) / `https://ui.shadcn.com/docs/components/sheet` | Bottom-docked `88dvh` staged filter drawer with Ivory Creme header, `overscroll-contain` body, and `var(--safe-bottom)` sticky action footer (`Cancel` / `Clear All` / `Apply Filters (N)`). |
| **Input** | `src/components/ui/input.tsx` | Native semantic HTML `<input>` styled with Phase 04 tokens | `inputMode="numeric"` / `"decimal"`, spinner-free appearance utilities, tabular numerals (`tabular-nums`), explicit `aria-invalid`, and WCAG 1.4.11 (`>= 3.63:1`) borders. |
| **FilterGroupSection** | `src/components/search/filter-group-section.tsx` | Native accessible disclosure (`aria-expanded` / `aria-controls`) + `lucide-react` | Manrope Bold `13.5px` Deep Slate header, compact `18px` circular Burgundy active counter (preventing title truncation), collapsed active-value summary line in Slate Blue, and per-group `Reset <Title>` action. |
| **PropertyTypeFilter** | `src/components/search/property-type-filter.tsx` | Composes `Checkbox` + taxonomy `PublicPropertyTypeDto` | Multi-select subtypes synced to `types`/`type`, progressive `"Show More Types (+N)"` disclosure beyond 5 subtypes. |
| **BudgetRangeFilter** | `src/components/search/budget-range-filter.tsx` | Composes `Slider` + `Input` + `formatBudgetLabel` | Non-linear `SALE_BUDGET_STOPS` (22 stops) & `RENT_BUDGET_STOPS` (15 stops) with open maximum, commit-only `onValueCommit`, debounced exact INR entry, live Lakh/Crore helper readouts, invalid range `role="alert"`, and backend quick-select ranges. |
| **AreaRangeFilter** | `src/components/search/area-range-filter.tsx` | Composes `Slider` + `Input` + `AREA_TO_SQFT_MULTIPLIER` | Measurement Basis selector (`Carpet`, `Built-up`, `Super Built-up`, locked `Plot Area`), multi-unit toggle (`Sq. Ft.`, `Sq. Mtr.`, `Sq. Yd.`, `Acres`, `Hectares`), Sq. Ft. slider, spinner-free Min/Max inputs, and live Sq. Ft. conversion preview. |
| **ActiveFilterChips** | `src/components/search/active-filter-chips.tsx` | Semantic chip bar + `lucide-react` (`X`, `RotateCcw`) | `ACTIVE (N)` count, individually removable chips, progressive `maxVisibleChips = 6` collapse (`+N more` / `Show less`), and `Clear all`. |
| **AdvancedFilterPanel** | `src/components/search/advanced-filter-panel.tsx` | Schema-driven orchestrator | Level 1/2/3 progressive disclosure (`More Filters (+N)`), unique `idPrefix` (`desktop-filter` vs `mobile-filter`), searchable Amenities list (when present), `loadingSchema` skeleton, and `schemaError` retry banner. |

---

## 2. Dependency Hygiene

- **New npm packages installed:** `0` (zero bloat; `/properties` First Load JS remained steady at `268 kB`).
- **License compliance:** 100% MIT open-source primitives (`@radix-ui/*`, `lucide-react`, `tailwindcss`).
