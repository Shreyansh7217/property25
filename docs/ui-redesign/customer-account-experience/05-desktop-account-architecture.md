# 05 — Desktop Account Architecture (Phase 28)

## Layout Structure

- **Outer Frame:** Existing authenticated `DashboardFrame` (`max-w-[1400px]`) paired with `.property25-theme` via `CustomerAccountLayout` (`max-w-[1040px]`), ensuring exact Property25 visual tokens across every customer workspace while keeping untouched operational dashboards isolated until Phases 29–47.
- **Header Band:** Compact white card containing eyebrow badge, count pill, `h1` (`30px` `Manrope`), concise description, right-aligned contextual CTAs (`Explore properties`, `Compare`, `Mark All Read`, etc.), and a unified horizontal navigation bar (`Overview`, `Saved Properties`, `My Enquiries`, `Notifications [N]`, `Compare`, `Account Settings`).
- **Workspace Hierarchy:**
  - **Overview (`CustomerAccountOverview`):** 4-column `CustomerActivitySummary` → `AccountProfileSummary` → 2-column `PropertyCard` Shortlist Preview → 2-column `SavedSearchesManager` → Compact `Recent Enquiries` list → `ContinueBrowserSearchCard` → Account Settings footer bridge.
  - **Saved Properties (`SavedPropertiesView`):** Filter & Sort toolbar → Undo bar (contextual) → 2-column Grid / 1-column List `PropertyCard` collection → Publication-safe `Unavailable Shortlisted Listings` → Integrated `SavedSearchesManager` → `ContinueBrowserSearchCard`.
  - **My Enquiries (`BuyerEnquiriesView`):** Purpose + Status filter toolbar with honesty note → Structured enquiry cards with `112×80px` property thumbnails, message summary, inline site visit cards & customer-safe `Details` dialog.
  - **Notifications (`NotificationCenterWorkspace`):** Read-state tabs + search form + category chips → Chronologically grouped (`Today`, `Yesterday`, `This week`, `Earlier`) white notification cards with 40px icon wells and Read/Unread/Archive actions.

## Desktop Visual Evidence

- `screenshots/desktop/customer-overview-desktop.png`
- `screenshots/desktop/saved-properties-desktop.png`
- `screenshots/desktop/buyer-enquiries-desktop.png`
- `screenshots/desktop/notification-center-desktop.png`
- `screenshots/desktop/compare-desktop.png`
