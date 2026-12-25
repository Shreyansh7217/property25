# 08 — Visual Quality Review (Phase 09)

## 1. Visual Critique Passes & Concrete Defects Corrected

### Pass 1 — Baseline Audit (`before-*.png` vs `category-concepts-comparison-1440.png`)
1. **Empty Row-2 Hole in Property Category Mosaic (`before-categories-desktop-1440.png`):** 6 active DB categories left 5 supporting cards in a 3-column grid with an awkward empty bottom-right slot.
   - **Fix:** Added responsive `lg:grid-cols-6` split (`col-span-2` × 3 top + `col-span-3` × 2 bottom) when `supportingCategories.length === 5` and upgraded card footers to Concept C warm Ivory Creme panels (`final-categories-desktop-1440.png`).
2. **Missing City Photos + Duplicate Labels (`before-cities-desktop-1440.png`):** `Ghaziabad` and `Faridabad` rendered gray placeholder boxes smeared with a dark bottom gradient and duplicated city labels, while `Bengaluru` (2 active listings) and `Pune` (real photography) were pushed off the homepage. Furthermore, `"Gurgaon"` / `"Bangalore"` active counts didn't map to `"Gurugram"` / `"Bengaluru"`.
   - **Fix:** Added alias-normalized count matching and verified-photography prioritization (`final-cities-desktop-1440.png`), plus clean Ivory/Slate typographic fallback for cities without images.
3. **Burgundy-on-Burgundy CTA Collision (`before-seller-cta-desktop-1440.png`):** Legacy `SellerCTA` placed a Burgundy `Post Property Free` button on a solid Burgundy background.
   - **Fix:** Redesigned `SellerCTA` into a bright Ivory architectural split card with high-contrast Burgundy `Post Your Property` CTA (`final-owner-conversion-desktop-1440.png`) and built a distinct Burgundy `BrokerPromotionalSection` housing an Ivory ₹25 card (`final-broker-promo-desktop-1440.png`).
4. **Unsupported First-Access Copy in ₹25 Popup (`before-promo-popup-desktop-1440.png`):** Removed `"sabse pehle"` claim, elevated ₹25 offer card to Burgundy Prime surface with crisp white contrast, added Terms link to consent box, and explicitly clarified zero payment collected (`final-promo-popup-offer-1440.png`, `final-promo-popup-form-1440.png`, `final-promo-popup-validation-1440.png`, `final-promo-popup-confirmed-1440.png`).
5. **Missing Active Localities Section & Raw `/api/health` Footer Link:** Enabled `NeighborhoodDiscoverySection` on `/` (`final-localities-desktop-1440.png`), removed `/api/health` from the public footer, and added a concise crawlable `Explore Cities` footer row (`final-footer-desktop-1440.png`).

### Pass 2 — Post-Redesign Pixel Review
6. **5-Locality Orphan Card in 4-Column Grid (`final-localities-desktop-1440.png`):** 5 active localities rendered `4 + 1` on `1440px`.
   - **Fix:** Updated `NeighborhoodDiscoverySection` grid to `lg:grid-cols-3 xl:grid-cols-5` when `displayLocalities.length === 5` so all 5 localities align in one clean horizontal row on wide desktop screens.

## 2. Screenshot Evidence Inventory (`docs/ui-redesign/homepage-discovery-conversion/screenshots/`)
- `category-concepts-comparison-1440.png`
- `before-categories-desktop-1440.png` -> `final-categories-desktop-1440.png`
- `before-cities-desktop-1440.png` -> `final-cities-desktop-1440.png`
- `final-localities-desktop-1440.png`
- `before-tools-desktop-1440.png` -> `final-tools-desktop-1440.png`
- `before-seller-cta-desktop-1440.png` -> `final-owner-conversion-desktop-1440.png` & `final-broker-promo-desktop-1440.png`
- `before-promo-popup-desktop-1440.png` -> `final-promo-popup-offer-1440.png`, `final-promo-popup-form-1440.png`, `final-promo-popup-validation-1440.png`, `final-promo-popup-confirmed-1440.png`, `final-promo-popup-mobile-390.png`
- `final-faq-desktop-1440.png`
- `before-footer-desktop-1440.png` -> `final-footer-desktop-1440.png` & `final-footer-mobile-390.png`
- `final-homepage-complete-desktop-1440.png` & `final-homepage-complete-mobile-390.png`
