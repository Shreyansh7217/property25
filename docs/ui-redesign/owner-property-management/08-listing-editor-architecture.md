# 08 — Listing Editor Architecture (Owner-Scoped Integration)

Implemented at `src/app/dashboard/owner/properties/[id]/edit/page.tsx` wrapping the battle-tested `PropertyPostingWizard` (`src/components/posting/property-posting-wizard.tsx`) directly inside `OwnerDashboardShell`.

## 1. Key Architectural Improvements
- **No Shell Escape:** Previously `/dashboard/owner/properties/[id]/edit` redirected to `/dashboard/properties/[id]/edit`, dropping owners out of `OwnerDashboardShell` into the legacy generic dashboard frame. Owners now edit seamlessly inside `/dashboard/owner/*` with `"Back to Property Details"` and `"Open Private Preview"` controls.
- **9-Step Guided Section Navigation:** `Purpose`, `Category`, `Location`, `Specs`, `Pricing`, `Amenities`, `Media`, `Details`, and `Submit` with sticky side `PropertyListingPreview` + `ListingCompletenessIndicator` on desktop and compact step bar + `MobileListingPreviewDialog` on mobile.
- **Zero Duplicate Workflows:** Creation (`/post-property` and `/dashboard/owner/properties/new`) and Editing (`/dashboard/owner/properties/[id]/edit`) share the exact same Zod schema (`propertyPostingMutationSchema`), category field engine, media uploader, and server API (`POST /api/account/properties`).
- **Owner-Scoped Preview Routing:** Updated `PropertyPostingWizard` so `userContext.activeRole === "OWNER"` directs preview links to `/dashboard/owner/properties/${propertyId}/preview`.
