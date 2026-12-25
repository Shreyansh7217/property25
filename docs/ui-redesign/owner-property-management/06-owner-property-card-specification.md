# 06 — Owner Property Card Specification (Phase 37 Refinement)

Refined in `src/components/owner/owner-property-card.tsx` for unified reuse across `/dashboard/owner` and `/dashboard/owner/properties`.

## 1. Phase 37 Enhancements
- **Owner-Shell Edit Link:** `Edit` routes directly to `/dashboard/owner/properties/${property.id}/edit` so owners never exit `OwnerDashboardShell`.
- **Private Preview Entry Point:** Contextual menu includes `Private Preview` (`/dashboard/owner/properties/${property.id}/preview`) for every status (draft, under review, or published).
- **Real Expiry Surface:** Uses `evaluateListingExpiry(property.expiresAt, property.status)` to display accurate visibility expiry (`Visible until ...`, amber `Expires on ... (6d left)` within 7 days, or destructive `Expired on ...`) — never fabricating expiry dates or countdown timers.
- **Permitted Lifecycle Actions Inside Contextual Menu:** When wired to `OwnerPropertiesWorkspace`, appends a clean divider and **only permitted actions** (`Submit for Approval`, `Resubmit for Review`, `Pause Listing`, `Resume Public Listing`, `Mark as Sold` / `Mark as Rented`, `Archive Listing`) triggering `AlertDialog` confirmations — replacing the legacy card's broken 8-button horizontal bar.
- **Public Link Gate:** `View Public Listing` (`/property/${slug}`) appears **only** when `status === "ACTIVE"`.
