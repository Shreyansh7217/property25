# Phase 14 — Results Toolbar & Intelligent Sorting Specification

**Production Module:** [`src/components/search/property-results-toolbar.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/property-results-toolbar.tsx)

---

## 1. Results Toolbar Architecture

The Results Toolbar acts as the unified browsing command bar positioned directly above the property results feed and below the active search summary & applied filter chips.

### 1.1 Desktop Layout (`>= lg`)
- **Left Anchor:** Accurate server-backed range indicator (`"Showing 1–5 of 5 properties"` or `"Showing 1–2 of 5 properties"` when paginated; `"Updating results…"` inline spinner during in-flight fetches without removing visible controls).
- **Right Cluster:**
  1. **`PropertySortControl`:** Clean `h-10` Radix `Select` prefixed with Slate Blue (`text-slate-blue-700`) `"Sort by:"` label and Deep Slate active value (`aria-label="Sort property results"`).
  2. **`PropertyViewSwitcher`:** Segmented `role="group"` control with explicit `List`, `Grid`, and `Map` buttons (`aria-pressed`, descriptive `title` tooltips, Burgundy Prime `bg-primary text-primary-foreground` active pill, Soft Gray divider shell).

### 1.2 Mobile & Tablet Action Bar (`< lg`)
- Prevents inline dropdown cramping and horizontal overflow down to `320px`:
  1. **`Filters` button** (opens the Phase 12 mobile filter drawer with active filter badge count).
  2. **`Sort` button** (`aria-label="Sort results mobile"`, displays the currently active sort shorthand and opens `MobileSortSheet`).
  3. **`Map` / `List` quick toggle** (`aria-label="Toggle map view"`, switches cleanly between Map and List without dropping filters).
- Mutual exclusion: Opening `MobileSortSheet` cleanly closes the mobile filter drawer and mobile search overlay so two overlays never collide on small screens.

---

## 2. Sorting Architecture & Server Alignment

### 2.1 Verified Server Options
| Option Key | Visible Label | Behavior |
|---|---|---|
| `relevance` | `Relevance` | Default server ranking; omitted from URL when default to keep shareable URLs clean |
| `newest` | `Newest Listings` | Most recently published properties first |
| `price_asc` | `Price: Low to High` | Ascending total INR price |
| `price_desc` | `Price: High to Low` | Descending total INR price |
| `area_desc` | `Area: Largest First` | Descending area matching active `areaMetric` (`nulls: "last"`) |
| `area_asc` | `Area: Smallest First` | Ascending area matching active `areaMetric` (`nulls: "last"`) |

### 2.2 State Preservation Rules
- Changing sort **preserves** every active query parameter (`purpose`, `category`, `city`, `locality`, `q`, `bhk`, `minPrice`, `maxPrice`, `minArea`, `maxArea`, `furnishing`, `view`, `pageSize`).
- Changing sort **resets** `page` to `1` so visitors see the top of the newly ordered result set.
- Rapid successive sort changes increment the workspace request sequence counter and abort/ignore stale in-flight responses so slow responses never overwrite the latest selection.

---

## 3. Mobile Sort Bottom Sheet (`MobileSortSheet`)

- Implemented using Radix-compatible accessible modal dialog (`role="dialog"`, `aria-modal="true"`, `aria-label="Sort Properties"`).
- **Surface Hierarchy:** Ivory Creme (`bg-warm/70`) header bar with `"Sort Properties"` heading and close button; crisp white radio option list (`role="radiogroup"`).
- **Ergonomics:** Every option row uses `min-h-[48px]` touch targets (`role="radio"`, `aria-checked`), Burgundy Prime highlight and checkmark for the active option, instant selection + close on tap, and full keyboard `Escape` + backdrop dismissal.
