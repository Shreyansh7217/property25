# 09 — Saved Searches and Alerts (Phase 28)

## Files Upgraded

- `src/components/dashboard/saved-searches-manager.tsx` (`SavedSearchesManager`)
- `src/components/customer-account/customer-account-utils.ts` (`parseSavedSearchCriteria`, `formatAlertFrequencyLabel`)

## Key UX & Functional Enhancements

1. **Human-Readable Filter Chips (Zero Raw Query Strings):**
   - `parseSavedSearchCriteria` translates stored `/properties?...` or `/search?...` URLs into compact chips (`Buy`/`Rent`/`PG / Co-living`/`Commercial`/`New Projects`, `Locality, City`, `Property Type / Category`, `BHK`, formatted Indian budget range `₹1.2 Cr – ₹2.5 Cr`, `Furnishing`).
   - Preserves original `serializedQuery` verbatim when running the search (`Run search`) without silently altering criteria or creating duplicate saved search records.
2. **Inline Saved Search Editor (`PATCH /api/account/saved-searches/[id]`):**
   - Supports renaming (`>= 2` chars, max `80`) and switching alert cadence across the exact four backend-supported frequencies (`OFF`, `INSTANT`, `DAILY`, `WEEKLY`) with a custom-chevron select, `Save` (Burgundy primary), and `Cancel`.
   - Preserves the original saved search ID and only updates confirmed state after a `200 OK` server response.
3. **Safe Deletion with Rollback (`DELETE /api/account/saved-searches/[id]`):**
   - Prevents duplicate submissions while busy and rolls back cleanly with an inline error alert if deletion fails.
4. **Consent Honesty:**
   - Saved searches and search alert cadences remain strictly decoupled from marketing opt-in consent managed in `/dashboard/settings/notifications`.
5. **Integrated Access Points:**
   - Surfaced seamlessly inside both `CustomerAccountOverview` and `/dashboard/buyer/saved-properties#saved-searches`, complementing `SavedSearchesControl` on property search pages.
