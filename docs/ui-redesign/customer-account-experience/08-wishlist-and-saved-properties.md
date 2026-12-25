# 08 — Wishlist and Saved Properties (Phase 28)

## Files Upgraded

- `src/components/dashboard/saved-properties-view.tsx` (`SavedPropertiesView`)
- `src/app/dashboard/buyer/saved-properties/page.tsx` (loads saved properties, unavailable references, active saved searches & unread count in parallel)
- `src/components/navigation/saved-properties-control.tsx` (header shortlist modal upgraded with locality/price metadata + direct `Open full shortlist` & `Compare` footer links)

## Key Capabilities & Synchronization Guarantees

1. **Consistent Marketplace Card System:** Reuses production `PropertyCard` (`grid` and `list` variants) with accurate Indian currency formatting and category-aware specifications (residential BHK/carpet area for apartments/villas; commercial workspace specs without BHK for offices).
2. **Purpose, Category, City Filtering & Complete-Shortlist Sorting:**
   - Purpose segmented tabs: `All`, `Buy`, `Rent & PG`.
   - Conditional Category chips (`All types`, `Residential`, `Commercial`, `Plots & Land`) appear cleanly only when saved properties span multiple categories.
   - Conditional City dropdown appears when saved properties span multiple cities.
   - Price sorting (`Recently saved`, `Price: Low to High`, `Price: High to Low`) operates over the user's complete synced shortlist returned by `listUserSavedProperties` and places missing prices cleanly at the end.
3. **Reliable Removal with Duplicate-Click Guard, Rollback & Short Undo:**
   - Tracks in-flight property IDs (`pendingRemovalsRef`) to prevent duplicate `DELETE` requests on rapid clicks.
   - Restores exact snapshot and displays `<Alert tone="error">` if `DELETE /api/account/saved-properties/[propertyId]` fails.
   - On confirmed removal, displays an accessible `role="status"` Undo bar clarifying *"The listing itself is unaffected"* with an `Undo` button calling `POST /api/account/saved-properties` to restore the item reliably.
4. **Publication-Safe Unavailable Shortlisted Listings:**
   - Displays `Unavailable Shortlisted Listings (N)` with semantic warning styling, saved date, `Remove` button, and `Explore similar properties` CTA—never showing active enquiry buttons or private draft details.
5. **Collections Honesty:** Single synced wishlist preserved (`SavedProperty`); no fake named folders or unauthorized schema additions introduced.
