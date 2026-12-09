# Property Results Architecture (`/properties`, Prompt 07)

## Overview

The public property results workspace (`/properties`) integrates Server Component hydration with live client filtering, Grid/List layout switching, numbered pagination, browser history navigation (`pushState` / `popstate`), real PostgreSQL favorites (`SavedProperty`), and CMS-controlled editorial framing.

## Architecture & Flow

1. **Server Rendering (`src/app/(public)/properties/page.tsx`)**:
   - Parses incoming URL parameters using `parseAdvancedSearchUrl` (`src/validations/search-config.ts`).
   - Executes `executeAdvancedPropertySearch` (`src/modules/search/service.ts`) against PostgreSQL `Property` + `Location` + `SearchFilterConfiguration`.
   - Loads `getPublishedSearchPageConfig()` (`search-page` CMS document, `SEARCH_PAGE_CONFIG` + `FAQ` sections).
   - Hydrates `initialSavedIds` from `getUserSavedPropertyIds(actor)` (`src/modules/properties/saved-property-service.ts`) for signed-in users.
   - Computes dynamic SEO metadata (`generateMetadata`) with canonical URLs and optional CMS Open Graph images.
2. **Client Results Workspace (`src/components/search/advanced-search-workspace.tsx`)**:
   - **Breadcrumbs**: `Home / Properties / <Category> / <Location>`.
   - **Grid / List View Switcher**: Toggles layout (`viewMode: "grid" | "list"`) persisted locally in `localStorage` (`"bhumisetu_results_view"`) with **zero API refetch**.
   - **Browser History & Pagination**: Synchronizes filter and numbered page transitions via `window.history.pushState` and handles `popstate` cleanly.
   - **CMS Overrides**: Applies published `categoryDescriptions` and `locationHeadings` cleanly alongside dynamic heading templates without ever modifying operational price, location, verification, or listing status data.
   - **Prompt 08 & 09 Integration**: Cards link directly to canonical live `/property/[slug]` detail pages (while `/property/demo/[slug]` stays isolated for sample cards), real approved listings posted via `/post-property` appear automatically once approved to `ACTIVE`, and paused/draft/sold listings stay excluded. Direct enquiry/site-visit forms remain scoped to Prompt 13.
