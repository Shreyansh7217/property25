# Phase 13 — Component Source Registry

All Phase 13 search components build directly on Property25's existing MIT-licensed Radix UI, shadcn/ui, Lucide, and WAI-ARIA 1.2 Combobox foundations (`0` new npm packages installed).

---

## 1. Adopted Primitives & Production Search Components

| Component / Module | File Path | Verified Source / Reference | License | Customizations for Property25 |
|---|---|---|---|---|
| **Combobox Primitives** | `src/components/ui/combobox.tsx` | `https://www.w3.org/WAI/ARIA/apg/patterns/combobox/` & `https://ui.shadcn.com/docs/components/combobox` | MIT / W3C | Accessible `role="combobox"`, `aria-autocomplete="list"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`, `role="listbox"`, `role="option"`. |
| **Sheet / Mobile Overlay** | `src/components/ui/sheet.tsx` & `src/components/search/mobile-search-overlay.tsx` | `@radix-ui/react-dialog` (`https://ui.shadcn.com/docs/components/sheet`) | MIT | `96dvh` full-screen mobile overlay with `60px` Back header, transaction tabs, non-duplicated geography chips, inline auto-focused autocomplete, safe-area sticky footer, and trigger focus restoration. |
| **Select (City & Subtype)** | `src/components/ui/select.tsx` | `@radix-ui/react-select` (`https://ui.shadcn.com/docs/components/select`) | MIT | Case-insensitive canonical city slug matching (`matchedPopularCitySlug`) so mixed-case URLs always display the active city cleanly. |
| **Dialog (Recent / Saved)** | `src/components/ui/dialog.tsx` & `src/components/search/share-and-recent-search.tsx` | `@radix-ui/react-dialog` (`https://ui.shadcn.com/docs/components/dialog`) | MIT | Synchronized with `recent-searches.ts`; added per-item remove actions alongside `Clear History` / `Clear`. |
| **Skeleton (Loading State)** | `src/components/ui/skeleton.tsx` & `src/components/search/search-states.tsx` | `https://ui.shadcn.com/docs/components/skeleton` | MIT | Restrained 3-row compact suggestion skeleton (`SearchLoadingState`) plus recoverable `SearchEmptyState` and `SearchErrorState`. |
| **SearchSuggestionRow & Highlight** | `src/components/search/search-suggestion-row.tsx` | Custom Phase 13 React primitive using `lucide-react` & Phase 04 tokens | Internal / MIT icons | Safe JSX match highlighter (zero `dangerouslySetInnerHTML`), entity-specific icons (`Compass`, `MapPin`, `Building2`, `Landmark`), geographic disambiguation subtitles, title-case badges, zero internal IDs. |
| **LocationAutocomplete** | `src/components/search/location-autocomplete.tsx` | Unified Phase 13 Combobox | Internal | Context-keyed LRU cache (`location-cache.ts`), `220ms` debounce, `AbortController` + monotonic stale guard, dual popover / `inlineResults` modes, bounded `380px` desktop popover scroll. |
| **Location Cache & Recent History** | `src/lib/search/location-cache.ts`, `src/lib/search/recent-searches.ts` | Custom TypeScript services | Internal | Zero external dependencies; query normalization, `60`-entry `3 min` TTL cache, privacy-minimized bounded localStorage with `SecurityError` fallback. |
