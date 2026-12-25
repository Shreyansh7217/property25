# Phase 14 — Pagination & Results Navigation Specification

**Production Module:** [`src/components/search/property-pagination.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/property-pagination.tsx)

---

## 1. Pagination Design Principles

Property25 uses traditional numbered server-backed pagination rather than infinite scroll because Indian property buyers routinely compare specific pages, bookmark filtered searches, share URLs (`?page=2&sort=price_desc`), and reach footer navigation cleanly.

### 1.1 Control Ergonomics & Accessibility
- **Navigation Landmark:** `<nav aria-label="Results pagination">`.
- **Touch & Click Targets:** Every `Previous`, numbered page, and `Next` button enforces `h-10 min-w-[40px]` (`>= 40px`) height/width with clear Burgundy Prime (`bg-primary text-primary-foreground`) active page state (`aria-current="page"`).
- **Boundary States:** `Previous` is strictly `disabled` on page `1`; `Next` is strictly `disabled` on `page === totalPages`.
- **Windowing Algorithm (`buildPaginationTokens`):**
  - Displays all pages directly when `totalPages <= 7`.
  - Uses balanced first/last + current-neighbor ellipsis windowing (`1 … 4 5 6 … 12`) for large inventories so the pagination row never wraps excessively or overflows.
- **Range Summary:** Always displays exact server range (`"Showing 3–4 of 5 properties"` / `"Page 2 of 3"`) in crisp Deep Slate / Slate Blue typography.
- **Optional Per-Page Selector:** Displays `Show: 12 | 24` only when `totalCount > 12`, keeping small result sets uncluttered while allowing larger result browsing to scale cleanly.

---

## 2. Edge-Case & Error Resilience

| Scenario | URL / Input | Verified System Behavior |
|---|---|---|
| **Invalid page param** | `/properties?page=abc` or `?page=-3` | `parseAdvancedSearchUrl` safely clamps `page` to `1` without breaking rendering or throwing errors. |
| **Out-of-range page** | `/properties?page=99&pageSize=2` (`totalCount = 5`, `totalPages = 3`) | Renders explicit recovery banner (`"Page 99 exceeds the 3 available pages"`) with a primary Burgundy **`Go to Page 1`** CTA rather than showing a false `"No properties found"` empty state. |
| **Filter or Sort change from Page 2+** | User clicks `3 BHK` or changes sort while on `?page=2` | Automatically resets `page` to `1` and removes stale `page=2` from URL so visitors never land on an invalid page. |
| **Page Change Scroll Behavior** | User clicks `Page 2`, `Next`, or `Previous` | Smoothly scrolls to the top of the results section (`resultsTopRef`) without jumping past the sticky search header. |
| **Mobile Pagination (`320px–430px`)** | Narrow mobile viewports | Displays compact `Previous` / `Page X of Y` / `Next` controls with `>= 40px` touch targets and `0px` horizontal overflow. |
