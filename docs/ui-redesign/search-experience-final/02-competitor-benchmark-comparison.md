# Phase 15 — Final Competitor Benchmark Comparison

Property25's completed search & property listing experience was evaluated against verified architectural patterns from established Indian and international real estate marketplaces without copying competitor branding or full layouts.

---

## 1. Benchmark Matrix (Verified Marketplace Principles)

| Dimension | Indian Leaders (99acres, Housing.com, Magicbricks, Square Yards, NoBroker) | International Leaders (Property Finder, Bayut, Zillow, Redfin, Airbnb) | Property25 Final Implementation |
|---|---|---|---|
| **First Viewport** | Fast access to transaction tabs, location, and lead listing within 350–400px | Restraint above the fold; zero promotional clutter pushing inventory down | `firstCardTop = 356px` on `1280–1920px`, `373px` on `1024px`, `360px` on `320–430px` mobile |
| **Search Refinement** | City + locality/project autocomplete + property type + keyword in one strip | Unified, calm controls without duplicate search bars | Single `40px` (`h-10`) inline search strip at `1024px+` with Pan-India autocomplete & recent searches |
| **Filter Organization** | Persistent left sidebar on desktop; bottom sheet with Apply/Clear on mobile | Clean collapsible sections; visible active chips with single-click removal | 272px sticky desktop sidebar + `MobileFilterDrawer` draft/apply sheet + compact `ActiveFilterChips` |
| **Property Card Composition** | Structured specs (BHK, Carpet/Built-up area, Baths, Furnishing, Floor, Facing) + INR pricing | Consistent 16:10 photography, generous typography, calm surfaces, restrained hover | Unified `rounded-xl` horizontal & grid cards, Ivory spec grid, honest `MediaFallbackSurface`, Deep Slate pricing |
| **Sorting & Views** | Inline `"Sort by:"` + List/Grid/Map toggle + accurate range counts | Mobile bottom sort sheet with `>= 48px` radio rows | `PropertyResultsToolbar` + `MobileSortSheet` + URL-synced zero-refetch `List / Grid / Map` |
| **Pagination & History** | Numbered pages for comparison & shareable URLs | Scroll restoration on back-navigation from PDP | 40px numbered `PropertyPagination`, `?pageSize=` persistence, out-of-range recovery, `sessionStorage` scroll restoration |
| **Map Exploration** | Optional toggle where coordinates exist; never blocks list browsing | High-contrast price-pill markers synced with preview cards | Lazy-loaded Leaflet + Supercluster with Burgundy/Deep Slate price pills + honest fallback when 0 coordinates exist |
| **Commercial Credibility** | Genuine RERA/Verified flags, clear lister type (`Direct Owner`, `Channel Partner`, `Builder Direct`) | Zero fake urgency, zero fabricated counts, clear contact disclosures | Strict real-data rendering, zero fake inventory/ratings/pins, unlocked browsing + one-time ₹25 offer |
