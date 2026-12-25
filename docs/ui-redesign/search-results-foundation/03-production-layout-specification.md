# 03 — Production Layout Specification (Phase 11)

## 1. Unified Grid Rail & Surface Palette
- **Page Canvas:** `bg-surface-muted/45` (clean light neutral surface over `#FFFFFF` — eliminates uniform beige background across entire search screen).
- **Container Width:** `max-w-[1280px]` (`px-4 sm:px-6 lg:px-8`), snapping Logo, Search Refinement Toolbar, Breadcrumbs, Heading, Filter Sidebar, Results Column, and Footer onto one exact vertical rail (`left: 112px` inner content edge at `1440px`).
- **Brand Color Discipline:**
  - **Deep Slate (`#1E2936` / `text-foreground`):** Page H1, result counts, property prices, property titles, filter labels, dropdown values, and unselected interactive controls.
  - **Slate Blue (`#2F4A64` / `text-slate-blue-700`):** Search & spec iconography, category badges, lister roles, secondary utility actions (`Contact Advertiser`, `All Tools`).
  - **Burgundy Prime (`#6B0F29` / `bg-primary`, `text-primary`):** Active purpose tab, active category tint, selected filter pills/BHK buttons, active view mode, active pagination page, and primary `Search` / `View Details` CTAs.
  - **Ivory Creme (`#F8F4EA` / `bg-warm`):** Selective warmth in purpose track, sidebar header, listing specification block, listing advertiser footer, and budget calculator strip.
  - **Soft Gray (`#D5D9DD` / `border-border`):** Crisp 1px borders, hairline dividers, and loading skeletons.

## 2. Desktop Architecture (`>= 1024px` / `xl: >= 1280px`)
1. **Global Header:** Existing Phase 06 `SiteHeader` (`77px` desktop height).
2. **Compact Search Refinement Toolbar (`bg-surface border-b border-border`):**
   - **Row 1 (`xl:flex-nowrap`):** Purpose segmented control (`Buy | Rent | Lease`) + City/Region `<Select>` + Pan-India `LocationAutocomplete` + Property Subtype `<Select>` + Keyword `<Input>` + Burgundy Prime Submit button.
   - **Row 2:** Horizontal Category tabs (`Residential`, `Commercial`, `PG / Co-living`, `Coworking`, `Land / Plots`, `Industrial`) + quiet inline Quick Presets on `xl+` (`Quick: 2 BHK Apartments · 3 BHK Homes · ...`).
   - Removed the baseline `160px` duplicate stock-photo decorative banner.
3. **Contextual Page Header:** Semantic `<Breadcrumb>` (`Home > Buy > Residential [> City]`), dynamic `<h1>` (`26–28px` Manrope ExtraBold), single-line contextual subtitle + alias/region disclosure badges, and quiet right-aligned search utilities (`Share Search`, `Recent`, `Sign in to Save Search` / `Save Search`).
4. **Two-Column Discovery Workspace (`lg:grid-cols-[272px_minmax(0,1fr)] gap-6`):**
   - **Left Column (`272px`):** Single unified sticky card (`top-[calc(var(--public-header-offset,68px)+1rem)]`, `max-h-[calc(100dvh-var(--public-header-offset,68px)-1.75rem)] overflow-y-auto`) with warm Ivory header (`Filters`, count badge, `Clear All`) and hairline-divided collapsible sections (`divide-y divide-border/75`) — zero nested floating cards.
   - **Right Column (`minmax(0,1fr)`):** Removable `ActiveFilterChips` strip → compact Results Toolbar (`5 properties found` + `· Showing X–Y` when paginated, `List | Grid | Map` switcher, server-backed Sort `<Select>`) → Listings Feed (`List` default, `Grid` 2-col, or `Map`) → Server-backed Pagination → Budget Calculators Strip & optional CMS Help/CTA.

## 3. Breakpoint Transition Rules (`320px`–`1920px`)

| Viewport Range | Search Refinement Bar | Filter Sidebar | Map Control | Listing Card Layout | Spec Grid |
|---|---|---|---|---|---|
| `>= 1280px` (`xl`) | Single inline Row 1 + Category/Quick Row 2 | Sticky `272px` left sidebar | In Results Toolbar | Horizontal (`288px` photo + right-aligned price) | `4-col` single row |
| `1024px–1279px` (`lg`) | Purpose row + full-width 4-field Row 2 | Sticky `272px` left sidebar | In Results Toolbar | Horizontal (`244px` photo + right-aligned price) | `2×2` grid (zero truncation) |
| `768px–1023px` (`md`) | Purpose row + full-width 4-field Row 2 | Bottom Sheet drawer via sticky bar | In sticky bar ONLY | Horizontal (`248px` photo + right-aligned price) | `2×2` grid (zero truncation) |
| `320px–767px` (`< md`) | `[Buy/Rent/Lease]` + `[📍 Location 🔍]` top Sheet trigger + Category scroll | Bottom Sheet drawer (staged `Apply / Cancel / Clear All`) | In sticky bar ONLY | Full-width stacked mobile card (`16:10` photo → Price → Title → Location → Specs → Footer) | `2×2` grid |

## 4. `/search` Intent Route Alignment
[src/app/(public)/search/page.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/(public)/search/page.tsx) and [search-results-grid-client.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/search-results-grid-client.tsx) share the identical `max-w-[1280px]` rail, `bg-surface-muted/45` canvas, Deep Slate/Slate Blue token hierarchy, compact Sort bar, and upgraded horizontal `PropertyCard` (`variant="list"`).
