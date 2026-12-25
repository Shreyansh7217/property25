# 09 — Property Performance Comparison

**Implementation:** `src/components/owner/owner-performance-workspace.tsx` (`Property Performance Comparison` section).

## 1. Adaptive Display Logic

- **0 or 1 Property:** Comparison section is intentionally hidden to keep single-homeowner workspaces focused and uncluttered.
- **2+ Properties:** Displays every owned listing side by side with client-side sorting by:
  - `Sort by Views` (default — highest `viewsTotal` first)
  - `Sort by Enquiries` (highest `enquiryCount` first)
  - `Sort by Saved` (highest `favoriteCount` first)

## 2. Columns & Responsive Layout

- **Desktop (`>= 1280px`, `xl:block`):** Crisp 6-column comparison table showing Property thumbnail + title + locality/city, `PropertyStatusBadge` + live `evaluateListingExpiry` countdown/expiry label, All-Time Views (with daily unique subtitle), Enquiries, Saved shortlists, and direct `Report` + `Enquiries` action buttons.
- **Tablet & Mobile (`< 1280px`, `xl:hidden`):** Upgraded in Pass 2 from `< md` to `< xl` after visual inspection at `1024px` showed desktop table actions clipping off-frame beside the `244px` sidebar. Renders clean full-width comparison cards displaying status pill, 3-cell tabular metric bar (`Views` / `Enquiries` / `Saved`), and full-width `View Performance` + `Enquiries` buttons.
- **Direct Scoped Deep-Links:** Clicking `Report` navigates to `/dashboard/owner/properties/[id]/analytics`; clicking `Enquiries` navigates to `/dashboard/owner/enquiries?propertyId=[id]`.
