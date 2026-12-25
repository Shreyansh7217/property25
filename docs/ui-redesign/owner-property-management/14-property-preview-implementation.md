# 14 — Property Preview Implementation

Owners now have two synchronized, honest preview experiences — both strictly inside `OwnerDashboardShell`:

1. **In-Editor Live Card Preview (`PropertyListingPreview` + `ListingCompletenessIndicator` + `MobileListingPreviewDialog`):**
   - Renders live unsaved form values in the exact public marketplace card format with an explicit `"LISTING PREVIEW — DRAFT"` badge and `"Enquiry actions stay disabled until approved & published"` notice.
   - Displays exact 5-item `Submission Readiness` checklist (`Category & subtype`, `Location & private address`, `Asking price / rent`, `Property photos (optional)`, `Headline & description`) without inventing approval percentages.
2. **Full-Page Private Owner Preview (`/dashboard/owner/properties/[id]/preview`):**
   - Added in Phase 37 using `getPublicPropertyDetailBySlug(slug, { actor, allowDraftPreview: true })` and `PropertyDetailView (isDraftPreview)`.
   - Top status bar clearly distinguishes `"Private Draft Preview — Not Publicly Visible"` from `"Owner Preview (Published Listing)"`, offering `Back to Property`, `Continue Editing`, and `Open Public URL` (strictly when `ACTIVE`).
