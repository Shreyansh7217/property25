# 04 — Desktop Enquiry & Right-Rail Conversion Design

## Visual Hierarchy & Spatial Architecture
The desktop (`lg+`, `≥ 1024px`) conversion experience lives in the sticky right column of the Property Details two-column grid (`PropertyAdvertiserSidebar` in `src/components/property/detail/property-advertiser-sidebar.tsx`), paired with `PropertyContactIdentity` (`src/components/property/detail/property-contact-identity.tsx`) and the `@radix-ui/react-dialog` `PropertyContactModal` (`src/components/property/detail/property-contact-modal.tsx`).

### Sticky Conversion Rail Composition
1. **Warm Ivory Advertiser Identity Header (`#F8F4EA`):**
   - Authentic logo (`advertiser.logoUrl`) or initials monogram framed on a hairline `#D5D9DD` badge.
   - Real advertiser display name, explicit role badge (`Property Owner`, `Verified Broker`, `Developer / Builder`), and conditional RERA/verification badges rendered strictly from real backend fields.
   - Supporting metadata row: company name, operating base city, established year, active listings count, and `/developers/[slug]` link when the advertiser is a builder with a slug.
2. **Clear CTA Stack (Single Primary Action):**
   - **Primary CTA (`h-12`, Burgundy Prime `#6B0F29`, white label):** Role-specific label (`Contact Owner` / `Contact Broker` / `Enquire Now`) opening the `GENERAL_ENQUIRY` mode.
   - **Secondary Quick Actions (2-column compact row, `#D5D9DD` border, `#1E2936` text):** `Request Callback` (`CALLBACK_REQUEST`) and `Schedule Site Visit` (`SITE_VISIT_REQUEST`).
   - **Utility Actions:** Save/Shortlist, Compare, and Share controls harmonized without competing with the primary CTA.
3. **Sold / Inactive Listing State (`PropertyAvailabilityState`):**
   - Replaces active enquiry controls with a dignified Sold / Rented / Expired / Unavailable banner and a direct anchor link (`#related`) to explore comparable active listings.

### Desktop Enquiry Dialog (`max-w-[500px]`, `sm+`)
- **Structure:** Flex column capped at `max-h-[88dvh]` wrapping an Ivory Creme header (compact advertiser summary + property title/price recap), mode switcher tabs (`Enquire`, `Callback`, `Site Visit`), independently scrollable body (`overflow-y-auto`), and a **permanently docked bottom footer** containing inline error feedback + `h-12` Burgundy Prime submit button.
- **Above-the-Fold Guarantee:** Verified at `1440×900` (`submitVisibleImmediately: true` in `qa-report.json`) — customers immediately see the form fields, mode tabs, and primary submit CTA without scrolling.
- **Visual Proof:**
  - `docs/ui-redesign/property-details-final/screenshots/final/desktop-first-viewport.png`
  - `docs/ui-redesign/property-details-final/screenshots/final/desktop-broker-contact.png`
  - `docs/ui-redesign/property-details-final/screenshots/final/desktop-enquiry-dialog.png`
  - `docs/ui-redesign/property-details-final/screenshots/final/desktop-visit-request.png`
