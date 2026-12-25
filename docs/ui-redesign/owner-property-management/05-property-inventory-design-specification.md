# 05 — Property Inventory Design Specification (`OwnerPropertiesWorkspace`)

Implemented in `src/components/owner/owner-properties-workspace.tsx` and mounted at `src/app/dashboard/owner/properties/page.tsx`.

## 1. Visual & Functional Structure
1. **Page Header:** Eyebrow `Property Portfolio`, live count badge (`3 Properties`), `<h1>My properties</h1>`, approachable supporting copy, and full-width mobile / compact desktop Burgundy `Post Property` CTA.
2. **Compact 4-Card Summary:** `Total Properties`, `Published Live`, `Under Review`, `Needs Attention` (`tabular-nums`, computed strictly from complete server `statusCounts`, with grammatically accurate singular/plural copy).
3. **Accessible Status Tabs:** Horizontally scrollable pill bar (`All Properties`, `Published`, `Under Review`, `Changes Needed`, `Drafts`, `Paused`, `Sold`, `Rented`, `Archived`) with real count badges and `aria-pressed` states.
4. **Search, Filters, Sort & View Toggle:**
   - Debounced `Search your properties` input (`320ms`, stale-response sequence guard, clear `×` button)
   - Desktop Category (`Residential`, `Commercial`, `Plots & Land`) & Sort (`Recently Updated`, `Price: Low to High`, `Price: High to Low`, `Most Viewed`) selects
   - Accessible Mobile `Filters & Sort` bottom `Sheet` (`Category`, `City`, `Sort Order`, `Reset` / `Apply Filters`) with active count badge
   - `Cards` vs. `Compact List` toggle (automatically hidden when owner has only `1` property)
   - Dismissible active filter chips + `Clear all`
5. **Adaptive Content States:**
   - `0` total properties → First-time onboarding card (`Your first property starts here`, 3-step guide, `Post Property`)
   - `0` matching filtered results → `No matching properties found` with `Clear all filters`
   - `1` total property → Wide `OwnerPropertyCard variant="spotlight"`
   - `2+` properties → Photography-first `1 / 2 / 3`-column grid OR compact `80×60px`-thumbnail list view
   - Pagination bar when `totalPages > 1` + recoverable `role="alert"` error banner with `Retry`.
