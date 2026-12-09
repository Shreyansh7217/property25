# Owner Property Inventory & Lifecycle Management

## Inventory Filtering & Views
`listManagedProperties` in `src/modules/properties/posting-service.ts` powers `/dashboard/owner/properties` and `/api/account/properties`:
- Status filtering (`ALL`, `DRAFT`, `PENDING_MODERATION`, `CHANGES_REQUESTED`, `ACTIVE`, `PAUSED`, `REJECTED`, `SOLD`, `RENTED`, `ARCHIVED`)
- Category, City, and Reference Code (`BHM-...`) / Title search
- Sorting (`updated_desc`, `price_asc`, `price_desc`, `views_desc`)
- Cards view vs Tabular summary view with viewsTotal, enquiryCount, and `hasPendingRevision` badges

## Safe Published-Listing Revision Workflow
When an owner submits critical edits (`title`, `price`, `propertyTypeDefinitionId`, `listingPurposeCode`, `bedrooms`, `description`, `media.length`) to an already-`ACTIVE` property while `PropertyPostingSettings.reReviewOnCriticalEdit` is enabled (`true`):
1. `saveOrSubmitPropertyListing` writes proposed updates into `Property.pendingRevision`, `Property.pendingRevisionSubmittedAt`, and `Property.pendingRevisionNote` instead of taking the live listing offline.
2. Public discovery (`/properties`, `/search`, `/property/[slug]`) continues displaying the previously approved live fields seamlessly.
3. A `LISTING_MODERATION` notification and `REVISION_SUBMITTED` entry in `PropertyModerationHistory` are recorded.
4. Administrators review queued changes inside `AdminPropertyDetailInspector` via `PATCH /api/admin/properties/[id]/revision` (`decideAdminPropertyRevision`), either approving (`APPROVE` applies fields & media live) or declining (`REJECT` discards the draft revision while keeping the published property intact).
