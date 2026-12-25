# Phase 15 — Shared Component Consistency & Source Audit

All components across Homepage (`/`), Primary Search (`/properties`), and Secondary Intent Search (`/search`) share one unified design language sourced from Radix UI, shadcn/ui, Origin UI, Lucide React, and open-source Leaflet + Supercluster (all MIT / BSD-2-Clause compatible, zero new dependencies introduced).

---

## 1. Cross-Page Shared Component Audit

| Component | Consumers | Inconsistency Found in Phase 15 Audit | Correction Applied |
|---|---|---|---|
| `PropertyViewSwitcher` (`property-results-toolbar.tsx`) | `/properties` AND `/search` (`search-results-grid-client.tsx`) | `search-results-grid-client.tsx` duplicated 55 lines of standalone List/Grid/Map buttons on a separate row below `/search`'s sort pills | Removed duplicate markup (`-30` net lines) and reused canonical `PropertyViewSwitcher` integrated inline via `toolbarLeft` inside ONE unified `/search` toolbar |
| `PropertyCard` (`property-card.tsx`) | Homepage (`/`), `/properties`, `/search` | Grid cards used `rounded-2xl` while List cards/Toolbar/Sidebar used `rounded-xl`; hover caused `-translate-y-0.5` bounce on clickable list cards; Grid footer `"Contact Advertiser"` wrapped tightly | Unified radius to `rounded-xl` (`12px`), refined hover to calm `border-border-strong shadow-card`, used compact `"Enquire"` on Grid cards while preserving `aria-label="Contact Advertiser"` |
| `PropertyImageGallery` (`property-image-gallery.tsx`) | `PropertyCard` across all pages | Empty-string `media[i].url` could remain stuck behind `Skeleton` instead of `MediaFallbackSurface` | Treated `!mediaUrl || hasError` identically (`showFallback`) so missing/broken photography always renders honest `MediaFallbackSurface` |
| `HeroSearch` (`hero-search.tsx`) | Homepage (`/`) & `/search` | Horizontal `PropertyTypeSelector` chip rail clipped abruptly behind `Advanced Filters` | Added right-edge fade mask (`bg-gradient-to-l from-warm via-warm/85 to-transparent`) for clean scroll indication |
| `PropertyTypeFilter` & `AdvancedFilterPanel` | Desktop Filter Sidebar & Mobile Filter Drawer | Radix `<Checkbox>` (`<button role="checkbox">`) relied on implicit `<label>` wrapping without explicit `aria-label` | Added explicit `aria-label` to every Radix `<Checkbox>` across `property-type-filter.tsx` and `advanced-filter-panel.tsx` |
| `FilterGroupSection` (`filter-group-section.tsx`) | Desktop Filter Sidebar & Mobile Filter Drawer | Slightly tall vertical padding (`min-h-11 py-2.5 pb-4`) clipped `BHK Configuration` inside desktop viewport | Refined compact spacing (`min-h-10 px-3.5 py-2 pb-3`) so core Level 1 filter groups fit comfortably |
| `SearchResultsPage` (`/search`) | Secondary intent search route | Cool gray canvas (`bg-surface-muted/45`) & `"Newest First"` label diverged from `/properties` | Aligned canvas to warm Ivory wash (`bg-warm/25`) and standardized `"Newest Listings"` / `"Area: Largest First"` / `"Area: Smallest First"` |
