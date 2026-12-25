# Phase 15 — Final Desktop Design Specification

**Reference Captures:** [`final-desktop-1920.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/final-desktop/final-desktop-1920.png), [`final-desktop-1440.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/final-desktop/final-desktop-1440.png), [`final-desktop-1440-full.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/final-desktop/final-desktop-1440-full.png), [`final-desktop-1280.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/final-desktop/final-desktop-1280.png)

---

## 1. Page Architecture & Geometry

| Region | Desktop Specification (`1280px–1920px`) |
|---|---|
| **Page Canvas** | Warm Ivory Creme wash (`bg-warm/25`) seamlessly aligned with Homepage `/` and secondary `/search` |
| **Content Container** | `max-w-[1280px]` centered, horizontal padding `px-4 sm:px-6 lg:px-8` (`32px` on desktop) |
| **Global Sticky Header** | Single sticky bar (`77px` height on desktop, `z-40`), clean white surface, hairline Soft Gray bottom border |
| **Search Refinement Band** | Non-sticky below header (`bg-surface border-b border-border py-2`), 2 compact rows: Row 1 (`h-10` Buy/Rent/Lease tabs + `h-10` 12-col City / Location Autocomplete / Property Subtype / Keyword + Burgundy Search CTA), Row 2 (`h-8` Category pills + quiet Quick presets) |
| **Context Heading Row** | Semantic Breadcrumb (`12px`) + `<h1>` (`28px` bold Deep Slate `-0.02em`) + subtitle (`13px`) paired inline with `Share Search`, `Recent`, and `Sign in to Save Search` |
| **Workspace Grid** | `lg:grid-cols-[272px_minmax(0,1fr)]` with `24px` (`gap-6`) column gutter |
| **Sticky Filter Sidebar** | `272px` wide, sticky below header (`top: header + 16px`), unified `rounded-xl` white card with Ivory Creme header (`bg-warm/70`) and compact `FilterGroupSection` rows (`min-h-10 py-2`) |
| **Results Toolbar** | Single `rounded-xl` white bar (`Showing X–Y of Z` left; segmented Burgundy `List / Grid / Map` + `"Sort by:"` select right) |
| **First Card Vertical Position** | **`firstCardTop = 356px`** (`724px` visible at `1920×1080`, `544px` at `1440×900`, `444px` at `1280×800`) |
| **Property Cards** | Unified `rounded-xl` (`12px`), `16px` (`gap-4`) vertical spacing in List view, `20px` (`gap-5`) 2-column Grid view, restrained `hover:border-border-strong hover:shadow-card` (no jumpy vertical bounce) |
| **Pagination & Footer** | `40px` touch-target numbered `PropertyPagination`, quiet anonymous calculator bar (`EMI Calculator`, `Buying Cost & Stamp Duty`), and full Deep Slate `PublicFooter` |

---

## 2. Locked Brand Palette Usage

- **Burgundy Prime (`#6B0F29`):** Active purpose tab, search CTA, active view button, active pagination page, `Featured` badge, primary `View Details` CTA, selected map pins/polygons, and focus rings.
- **Slate Blue (`#2F4A64` via `text-slate-blue-700`):** `"Sort by:"` prefix, supporting icons, filter spec labels, category icons, secondary `Contact Advertiser` border/text, and Quick preset links.
- **Deep Slate (`#1E2936`):** Primary headings, property prices (`14.73:1` WCAG AAA on white), listing titles, comparison values, and footer surface.
- **Ivory Creme (`#F8F4EA`):** Page background wash, sidebar header, card specification container, card footer band, map status header, and comparison price highlight row.
- **Soft Gray (`#D5D9DD`):** Hairline `1px` borders, dividers, inactive control outlines, and `MediaFallbackSurface`.
