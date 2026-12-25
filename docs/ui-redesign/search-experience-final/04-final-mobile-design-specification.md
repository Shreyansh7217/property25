# Phase 15 — Final Mobile & Tablet Design Specification

**Reference Captures:**
- Tablet: [`final-tablet-1024.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/final-tablet/final-tablet-1024.png), [`final-tablet-820.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/final-tablet/final-tablet-820.png), [`final-tablet-768.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/final-tablet/final-tablet-768.png)
- Mobile: [`final-mobile-430.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/final-mobile/final-mobile-430.png), [`final-mobile-390.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/final-mobile/final-mobile-390.png), [`final-mobile-390-full.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/final-mobile/final-mobile-390-full.png), [`final-mobile-360.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/final-mobile/final-mobile-360.png), [`final-mobile-320.png`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/search-experience-final/screenshots/final-mobile/final-mobile-320.png)

---

## 1. Tablet Architecture (`768px`, `820px`, `1024px`)

- **`1024×768` (`lg`):** Unified 1-row search bar (`Buy/Rent/Lease` + 12-col inline fields) + 1-row category pills, sticky 272px filter sidebar, and full Lead Card visible above the fold (**`firstCardTop = 373px`**, improved `-130px` from `503px` baseline!).
- **`768×1024` & `820×1180` (`md`):** Compact 12-column search row (no longer stacked across 2 extra rows), inline heading + utility buttons, single sticky action bar (`Filters`, `Sort`, `Map`), flush count + `List | Grid` strip (**`firstCardTop = 469px`**, improved `-109px` from `578px` baseline!).

---

## 2. Mobile First-Viewport Architecture (`320px`, `360px`, `390px`, `430px`)

- **Sticky Budget Discipline:** Global mobile header (`65px`) + compact sticky `[Filters] [Sort] [Map]` bar (`52px`, `z-20`) leaves `> 86%` of the viewport height open for scrolling property listings (`0` overlapping sticky headers).
- **First-Viewport Elevation:** Compact search trigger (`Buy/Rent/Lease` + location pill) + horizontal category rail + Breadcrumb + `22px` H1 (hiding verbose 2-line intro copy on `< sm`) lifts **`firstCardTop` from `431px` → `360px`** (`+71px` reclaimed!).
  - On `390×844`: Full cover photo, status chips, INR price (`₹14.85 Cr`), title, locality, **and** specification grid render cleanly in the first viewport.
  - On `320×640`: `"Relevance"` displays in full with zero truncation (`hidden min-[360px]:inline-block` on leading icon), and the full cover photo, badges, and price sit above the fold with **`0px` horizontal overflow**.

---

## 3. Coordinated Mobile Overlays (Zero Stacking Collisions)

| Overlay | Trigger | Stacking & Safe Area | Mutual Exclusion |
|---|---|---|---|
| **Mobile Search Overlay** (`mobile-search-overlay.tsx`) | Location trigger pill (`Edit search location and keywords`) | Full-screen dialog, `safe-bottom` footer | Closes mobile Filter Drawer & Sort Sheet on open |
| **Mobile Filter Drawer** (`advanced-search-workspace.tsx`) | `Filters` button | `90dvh` bottom sheet, draft state with `Cancel` / `Clear All` / `Apply Filters` | Closes Mobile Search Overlay & Sort Sheet on open |
| **Mobile Sort Sheet** (`MobileSortSheet`) | `Sort results mobile` button | `75dvh` bottom sheet, Ivory header, `48px` radio rows, immediate tap-apply | Closes Mobile Search Overlay & Filter Drawer on open |
| **Mobile Map Explorer** (`SearchMapView`) | `Map` button | Smooth-scrolls to results top; supports fullscreen map modal when geocoded | Explicit `Return to Property Listings` button |
