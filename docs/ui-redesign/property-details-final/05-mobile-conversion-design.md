# 05 — Mobile Conversion & Sticky Bar Design

## Mobile-First Ergonomics (`< 1024px`, Verified down to `320×568`)
Indian real estate discovery is predominantly mobile. Phase 19 replaces the baseline floating modal box and generic mobile footer with a native-feeling sticky conversion bar and full-width bottom sheet.

### Sticky Mobile Conversion Bar (`MobilePropertyContactBar`)
- **Test Anchor:** `data-testid="mobile-sticky-contact-bar"`.
- **Position & Safe Area:** Fixed bottom bar (`lg:hidden`) with crisp `1px` `#D5D9DD` top divider, pure white `#FFFFFF` surface, subtle elevation, and `env(safe-area-inset-bottom)` padding so iOS home indicators never overlap tap targets.
- **Information & Controls:**
  - Left column: formatted property price (`tabular-nums`, `#1E2936`) + compact advertiser role caption (`Direct Owner`, `Broker`, or `Builder`).
  - Right controls: two accessible `44×44px` icon-plus-tooltip triggers (`Request Callback` and `Schedule Site Visit`) alongside the single `h-11` Burgundy Prime primary role CTA (`Contact Owner` / `Contact Broker` / `Enquire Now`).
- **Auto-Hide When Sheet Opens:** Verified via Playwright (`mobileBarHiddenWhenOpen: true`) — the bar cleanly steps aside when the conversion sheet is active so zero double-stacked footers obscure the screen.

### Mobile Bottom Sheet (`PropertyContactModal` `< sm`)
- **Geometry:** Full-width bottom-anchored sheet (`rounded-t-2xl`, `max-h-[92dvh]`) with a visual grabber handle, compact Ivory Creme header, segmented mode tabs, scrollable form region, and safe-area docked footer.
- **Immediate Submit Visibility:** Verified on `390×844` (`mobileSubmitVisibleImmediately: true`, `mobileSheetOpenMs: 148 ms`) and narrow `320×568` (`dialog320Ok: true`, `overflowX: false`).
- **One-Tap Visit Chips & Actionable Phone Desk:** Horizontal IST date chips and large `tel:` / `wa.me` action buttons minimize mobile keyboard typing.

### Mobile Visual Proof
- `docs/ui-redesign/property-details-final/screenshots/final/mobile-first-viewport.png`
- `docs/ui-redesign/property-details-final/screenshots/final/mobile-complete-page.png`
- `docs/ui-redesign/property-details-final/screenshots/final/mobile-enquiry-sheet.png`
- `docs/ui-redesign/property-details-final/screenshots/final/mobile-visit-sheet.png`
