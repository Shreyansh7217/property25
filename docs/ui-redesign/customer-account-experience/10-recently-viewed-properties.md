# 10 — Recently Viewed Properties & Browser Search History (Phase 28)

## Audit Finding (Strict Non-Fabrication)

A full repository search confirmed that Property25 does **not** have a server-side `recentlyViewedProperties` database table, API endpoint, or viewing-history tracking store. Per Section 31 & 78 execution boundaries, no unauthorized behavioral tracking infrastructure or fake viewing timestamps were invented.

## Existing Persistence Supported & Elevated

Property25 **does** provide a privacy-safe, browser-local recent search persistence module (`src/lib/search/recent-searches.ts`, synced via `RECENT_SEARCHES_UPDATED_EVENT`).

In Phase 28, we built `ContinueBrowserSearchCard` (`src/components/customer-account/customer-account-layout.tsx`) and integrated it into both `CustomerAccountOverview` and `SavedPropertiesView`:
- **Honest Scope Disclosure:** Explicitly titled **"Recent searches on this browser"** with subtext: *"Stored locally on this device only. Clearing this list never removes your synced saved searches."*
- **Real Actions Supported:**
  - `Resume` — restores the exact previous search URL (`entry.url`).
  - Individual remove (`X` button with accessible `aria-label`) — calls `removeRecentSearch(url)`.
  - `Clear browser history` — calls `clearRecentSearches()`, leaving all server-synced saved searches and saved properties 100% untouched (verified by unit test in `tests/phase28-customer-account.test.tsx`).
- **Clean Empty State:** When no local searches exist on this browser, offers a neutral `Explore properties` CTA without fabricating prior searches.
