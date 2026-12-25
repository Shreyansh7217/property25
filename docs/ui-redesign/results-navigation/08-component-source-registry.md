# Phase 14 — Component Source Registry & Architecture Map

All Phase 14 controls reuse the audited Radix UI / shadcn / Origin UI / Leaflet / Lucide foundations established in Phases 02 and 05 and consume Property25's semantic Phase 04 tokens exclusively. Zero new third-party dependencies or paid map services were added.

---

## 1. Component & Module Registry

| Component / Module | Source Pattern & Primitives | Production File Path | Brand & Accessibility Adaptation |
|---|---|---|---|
| `PropertyResultsToolbar` | Origin UI segmented toolbar + Property25 Phase 05 tokens | [`property-results-toolbar.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/property-results-toolbar.tsx) | Single-row desktop toolbar (`Showing X–Y of Z`, `Sort by:` prefix, `List / Grid / Map` switcher); responsive mobile action strip (`Filters`, `Sort`, `Map`). |
| `PropertyViewSwitcher` | Radix-style segmented group (`role="group"`) + Lucide icons | [`property-results-toolbar.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/property-results-toolbar.tsx) | Burgundy Prime (`bg-primary text-primary-foreground`) active pill, `aria-pressed`, keyboard focus rings, descriptive `title` & `aria-label`. |
| `PropertySortControl` | Radix UI `@radix-ui/react-select` (Phase 05 `Select`) | [`property-results-toolbar.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/property-results-toolbar.tsx) | Clean `h-10` trigger, `Slate Blue` (`text-slate-blue-700`) `"Sort by:"` label, keyboard arrow/Enter/Escape selection across the 6 real server sort options. |
| `MobileSortSheet` | Radix UI `@radix-ui/react-dialog` bottom sheet pattern | [`property-results-toolbar.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/property-results-toolbar.tsx) | Ivory Creme (`bg-warm/70`) sheet header, 48px touch-height `role="radio"` rows with Burgundy check indicator, `aria-modal`, Escape & backdrop close, instant selection. |
| `PropertyPagination` & `buildPaginationTokens` | Accessible marketplace pagination pattern (`nav[aria-label="Results pagination"]`) | [`property-pagination.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/property-pagination.tsx) | `h-10 min-w-[40px]` buttons (`>= 40px` touch target), Burgundy active page (`aria-current="page"`), ellipsis windowing, optional `Show: 12 | 24` when `totalCount > 12`, and explicit out-of-range page recovery (`Go to Page 1`). |
| `LeafletMapCanvas` | Open-source `leaflet` + `supercluster` + OSM/Carto Voyager tiles (lazy-loaded `ssr: false`) | [`leaflet-map-canvas.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/maps/leaflet-map-canvas.tsx) | Replaced all `#2563EB` / `bg-blue-600` / `bg-indigo-700` legacy styles with Property25 Burgundy Prime (`#6B0F29`), Deep Slate (`#1E2936`), Slate Blue (`#2F4A64`), and Ivory Creme (`#F8F4EA`). |
| `SearchMapView` & `PropertyMapPreview` | Split-view real estate map explorer + mobile fullscreen dialog | [`search-map-view.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/search-map-view.tsx) | Deep Slate listing titles (`text-foreground`), Burgundy CTAs & selected cards, Ivory status bar, Slate Blue icons, honest unavailable / verified-access notice without fake pins. |
| `PropertyMapAccessNotice` | Existing backend coordinate privacy gate | [`use-property-locations.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/maps/use-property-locations.tsx) | Preserved strict backend `401`/`403` privacy contract intact; replaced legacy `bg-accent` CTA & white card with Ivory surface (`bg-warm/65`) and Burgundy `bg-primary` action. |
| `PropertyCompareTray` & `PropertyCompareModal` | Sticky bottom comparison dock + Radix Dialog matrix | [`property-compare.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/property-compare.tsx) | Fixed maroon body-text readability defect: Deep Slate (`text-foreground`) specification values, Ivory price emphasis row, Burgundy prices & CTAs, clean horizontal scroll on mobile. |
| `scroll-restoration.ts` | Browser `sessionStorage` URL-keyed scroll memory | [`scroll-restoration.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/search/scroll-restoration.ts) | Privacy-safe per-URL scroll offset persistence (15-minute TTL, `SecurityError` resilient) restoring `/properties` scroll position on return from `/property/[slug]`. |
| `AdvancedSearchWorkspace` | Unified client orchestrator | [`advanced-search-workspace.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/advanced-search-workspace.tsx) | Connects toolbar, sort sheet, pagination, `?view=` URL sync (`replaceState` + `popstate`), stale-request sequence guards, and scroll restoration (`-109` net lines simplified). |

---

## 2. Token & Styling Compliance Audit

- **Forbidden Utility Check:** `0` occurrences of `text-secondary`, `shadow-xs`, `rounded-xs`, `backdrop-blur-xs`, or `outline-hidden` across all Phase 14 components.
- **Zero New Dependencies:** Reuses existing `leaflet`, `supercluster`, `@radix-ui/react-select`, `@radix-ui/react-dialog`, and `lucide-react` packages.
- **Lazy Code Splitting:** `LazySearchMapView` remains wrapped in `next/dynamic(..., { ssr: false })` so Leaflet JS & CSS are never parsed or loaded unless the customer explicitly activates Map view.
