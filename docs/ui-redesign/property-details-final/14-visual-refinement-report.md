# 14 — Visual Refinement Audit & Before/After Evidence (Prompt 19)

## Iterative Visual QA Cycle (Baseline → Pass 1 → Pass 2 → Final)

### Baseline Issues Captured Before Code Changes
- `docs/ui-redesign/property-details-final/screenshots/baseline/original-desktop-first-viewport.png`
- `docs/ui-redesign/property-details-final/screenshots/baseline/original-desktop-enquiry-modal.png`
- `docs/ui-redesign/property-details-final/screenshots/baseline/original-mobile-first-viewport.png`
- `docs/ui-redesign/property-details-final/screenshots/baseline/original-mobile-enquiry-modal.png`

Observed baseline gaps: clipped primary submit button on both desktop (`1440×900`) and mobile (`390×844`), awkward centered floating box on mobile instead of a bottom sheet, generic `"Contact Advertiser"` button across all roles, and raw non-trapped dialog markup.

### Pass 1 Live Browser Audit → 3 Concrete Catches Fixed in Pass 2
1. **HTTP 500 Error Alert Scrolled Out of View in Site Visit Mode:** In Pass 1, placing the server error alert inside the scrollable body meant long Site Visit forms hid the failure notice below the fold.
   - **Fix Applied:** Relocated `data-testid="enquiry-error-state"` into the **sticky bottom footer** directly above the submit CTA (`errorVisibleInViewport: true` confirmed in Pass 2).
2. **Preferred Time Window Dropdown Tight Width:** A balanced 50/50 split (`grid-cols-2`) cramped longer time-window strings on `500px` desktop dialogs.
   - **Fix Applied:** Rebalanced to `sm:grid-cols-[165px_minmax(0,1fr)]`, keeping `Custom Date` crisp while giving `Preferred Time Window` full unclipped readability.
3. **Escape Focus Competition After Success Confirmation:** After `submittedResult` mounted and unmounted the form fields, a timed promotional modal rendered behind the dialog could intercept the `Escape` key.
   - **Fix Applied:** Added `doneButtonRef` focus placement on `submittedResult` mount so keyboard focus stays strictly inside the Radix Dialog (`closedByEscape: true` confirmed in Pass 2).

### Visual Polish Note Reviewed in Final Inspection
- In `desktop-submission-loading.png`, the disabled submitting button resolves cleanly with neutral muted surface and dark Deep Slate (`#1E2936`) `"Requesting visit..."` text (>6:1 contrast, crisp spinner alignment, zero layout jitter).

### Complete Final Visual Evidence Set (`docs/ui-redesign/property-details-final/screenshots/final/`)
- Desktop First Viewport: `desktop-first-viewport.png`
- Desktop Complete Page: `desktop-complete-page.png`
- Desktop Broker Contact Variant: `desktop-broker-contact.png`
- Desktop Enquiry Dialog: `desktop-enquiry-dialog.png`
- Desktop Inline Validation: `desktop-form-validation.png`
- Desktop Site Visit Request (IST Quick Chips + Time Window): `desktop-visit-request.png`
- Desktop Loading State: `desktop-submission-loading.png`
- Desktop Sticky Error Recovery: `desktop-error-recovery.png`
- Desktop Confirmation State: `desktop-success-confirmation.png`
- Mobile First Viewport (`390×844`): `mobile-first-viewport.png`
- Mobile Complete Page: `mobile-complete-page.png`
- Mobile Enquiry Bottom Sheet: `mobile-enquiry-sheet.png`
- Mobile Site Visit Bottom Sheet: `mobile-visit-sheet.png`
