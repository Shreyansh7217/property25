# 08 — Search, Filter & Sort Architecture

## 1. Race-Safe Debounced Server Search

- Input exposes `role="searchbox"` (`aria-label="Search properties"`) with instant clear button (`Clear property search`) and `Enter` key immediate submission.
- 300ms debounce timer triggers `loadInventory({ q, page: 1 })` against `GET /api/broker/properties?q=...`.
- Protected against out-of-order network responses via dual guards: `AbortController` (`abortRef`) cancels superseded in-flight HTTP requests AND an incrementing `reqSeqRef` sequence check discards stale resolutions.

---

## 2. Server-Backed Lifecycle & Payment Status Filtering

- **Primary Status Tabs:** `All Properties` (`ALL`), `Published` (`PUBLISHED`), `Pending Review` (`PENDING_APPROVAL`), `Draft` (`DRAFT`), `Rejected` (`REJECTED`), `Paused` (`PAUSED`), `Expired` (`EXPIRED`).
- **Full Status Dropdown (14 server-supported values):** Adds `Pending Payment`, `Payment Failed`, `Payment Completed`, `Changes Requested`, `Sold`, `Rented`, `Archived`.
- **Honest Scope Disclosure:** `brokerInventory()` (`GET /api/broker/properties`) does not forward `category`, `city`, `priceMin`, `priceMax`, `dateFrom`, `dateTo`, or `transactionType`. Those filters were deliberately **omitted** rather than faking misleading client-only filters over a 20-item paginated page.

---

## 3. Server Sorting & Active Filter Chips

- **5 Verified Server Sorts (`sort` query param):**
  1. `updated_desc` — Recently Updated (default)
  2. `created_desc` — Newest Created
  3. `price_asc` — Price: Low to High
  4. `price_desc` — Price: High to Low
  5. `views_desc` — Most Viewed
- **Active Filter Chips:** Any active search query, non-`ALL` status, or non-default sort renders a removable burgundy pill chip (`aria-label="Remove filter ..."`) plus a one-click `Clear all` reset button.
- **Responsive Toolbar Layout (refined in Pass 2):** Uses `xl:flex-row` so `1024px–1279px` tablet landscape displays a full-width search bar above aligned filter/sort/columns/view controls without squashing the input.
