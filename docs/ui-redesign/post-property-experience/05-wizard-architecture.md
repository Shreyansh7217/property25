# 05 — Multi-Step Wizard Architecture (Phase 24)

## Guided 3-Zone Workspace (`src/components/posting/property-posting-wizard.tsx`)
Retains the complete 9-step taxonomy-backed submission contract (`WIZARD_STEPS`) while elevating the desktop, tablet, and mobile user experience into a structured studio:

1. **Purpose (`stepIndex = 0`):** Sell Property (`BUY`), Rent / PG Accommodation (`RENT`), Commercial / Land Lease (`LEASE`).
2. **Category (`stepIndex = 1`):** Dynamic categories & exact subtypes filtered by `allowedPurposes`.
3. **Location (`stepIndex = 2`):** Pan-India 36 States/UTs → District → City/Town/PIN search → Locality/Sub-locality + private street address.
4. **Specs (`stepIndex = 3`):** Asset-adapted `DynamicPropertyFieldsStep` + live taxonomy fields from `/api/taxonomy/fields`.
5. **Pricing (`stepIndex = 4`):** INR asking price / rent with live `₹ Cr / Lakh` & `₹/sq.ft.` calculation, payment frequency, deposit, maintenance, possession, RERA ID, negotiable toggle.
6. **Amenities (`stepIndex = 5`):** Verified society/property amenity catalog + up to 8 custom key highlights.
7. **Media (`stepIndex = 6`):** Persistent `PropertyMediaUploader` (`IMAGE`, `FLOOR_PLAN`, `VIDEO`, `BROCHURE`).
8. **Details (`stepIndex = 7`):** Property headline (10–160 chars with live counter), detailed description (30–6000 chars with live counter), advertiser display name, contact preference, verified agency & agent assignment, and broker documentation editor.
9. **Submit (`stepIndex = 8`):** Comprehensive listing summary, 6-section review grid with direct per-section **Edit** jump buttons, transparent Owner/Broker/Admin checkout & moderation disclosure, and Burgundy Prime primary CTA.

## Responsive Layout Zones
- **Desktop (`xl:grid-cols-12`, >= 1280px):**
  - Left Sticky Vertical Progress Rail (`xl:col-span-3`, `top-24`): Shows step index, percentage, active Burgundy Prime step state, completed checkmarks, and keyboard-accessible step jump buttons.
  - Center Form Workspace (`xl:col-span-6`): Clean step card with single authoritative `data-testid="property-editor-save-state"` badge (`New draft`, `Unsaved changes`, `Saving...`, `Saved · vX`, `Save Failed`), `Save Draft` button, contextual helper tip, inline `role="alert"` validation banner, and `Previous` / `Next Step` navigation.
  - Right Sticky Live Preview & Readiness Rail (`xl:col-span-3`, `top-24`): Hosts `PropertyListingPreview` + `ListingCompletenessIndicator`.
- **Tablet (`640px–1279px`):** Compact top step bar with interactive horizontal step buttons, single-column focused form card, and `Preview` dialog trigger (`MobileListingPreviewDialog`).
- **Mobile (`320px–639px`):** Compact progress bar with Burgundy Prime fill, `Preview` dialog trigger in header, spacious single-column inputs, and safe-area sticky bottom bar (`Back`, `Save Draft`, `Next`/`Submit`, `44px` minimum tap targets).

## Validation & Navigation Safety
- `navigateToStep(target)` validates every preceding step (`validateStepBeforeNext`) when moving forward, jumping directly to the first invalid step with a clear `role="alert"` message.
- Moving backward or clicking any Review **Edit** button preserves all entered form values with zero data loss.
- Unsaved-changes guard (`beforeunload` listener when `isDirty && !submittedComplete`) protects against accidental tab closure.
