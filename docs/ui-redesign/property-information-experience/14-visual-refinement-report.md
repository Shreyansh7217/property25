# 14 — Visual Refinement Report (Three-Pass Browser Audit)

**Phase:** Super Master Prompt 18/50

---

## 1. Pass 1 — Baseline vs. First Redesign (`screenshots/baseline/` → `screenshots/pass1/`)

**Major Architectural Upgrades Verified in Pass 1:**
- Transformed the flat 13-row specification list into semantic hairline-divided groups (`Property Details`, `Interior & Building Details`, `Construction & Ownership`, deduplicated taxonomy groups) with Slate Blue labels and Deep Slate `tabular-nums` values.
- Embedded the inline interactive **Estimated Monthly EMI Calculator** with Burgundy Prime `#6B0F29` sliders, instant `29–32 ms` recalculation, proportional Principal vs Interest bar, and explicit basis labels (`Carpet basis`, `Built-up basis`, `Super Built-up basis`) on all derived area rates.
- Fixed the cramped, wrapped `Location & Connectivity` heading & misaligned action chips spotted in `original-demo-desktop-amenities.png`.
- Added understated 5-column **Additional Listing Information** metadata footer (`SP-REAL-004`, `Property Owner`, `3 Dec 2026`, `property25 Verified`).

**Concrete Visual & Functional Weaknesses Caught by Inspecting Pass 1 Screenshots:**
1. **Amenity Icon Collision (`pass1-demo-desktop-amenities.png`):** `"Landscaped Central Green"` (code `PARK`) rendered a **Car icon** because `/park|car|ev.../i` matched `PARK` before the `Trees` rule!
2. **Fragmented Single-Item Amenity Categories (`pass1-demo-desktop-amenities.png`):** When every amenity belonged to a unique 1-item category, rendering 6 separate category headings looked fragmented.
3. **Scroll-Spy Offset (`pass1-live-desktop-specs.png` & `pass1-live-desktop-location.png`):** Scrolling to `#specifications` left `Price & Financials` highlighted, and `#location` left `Details` highlighted (`156px` threshold was slightly too shallow).
4. **Single-Listing Locality Median (`pass1-live-desktop-location.png`):** Displayed `Median Asking Rate: ₹67,500 / sq.ft.` derived from a sample of `1` active listing in Worli — statistically weak for a market median.
5. **Commercial Terminology (`pass1-demo-commercial-specs.png`):** Showed `"Bathrooms"` instead of `"Washrooms"` on commercial office spaces.

---

## 2. Pass 2 — Concrete Fixes Applied & Rebuilt

1. Fixed `ICON_MATCHERS` ordering in `property-amenity-icon.tsx` (`\bpark\b` → `Trees`, `parking|car|ev|charging` → `Car`) and locked it in `tests/phase18-property-information.test.tsx`.
2. Refined `PropertyAmenitiesSection` so category sub-headers appear when categories genuinely cluster (`>= 2` items in at least one category) and inside `AllAmenitiesDialog`, while single-item lists render cleanly as a 3-column hairline grid with crisp category subtitles.
3. Updated `PropertySectionNavigation` scroll-spy threshold to `280px` + bottom-of-page fallback.
4. Enforced `sampleCount >= 2` guard in `LocalityInformationSection` before displaying locality asking-rate medians, substituting an explicit, honest transparency note when sample size is `< 2`.
5. Switched commercial property bathrooms label to `"Washrooms"` and locked `timeZone: "Asia/Kolkata"` on date formatters.

---

## 3. Pass 3 — Final Desktop & Mobile Verification (`screenshots/final/`)

- **`desktop-demo-amenities.png` & `mobile-demo-amenities.png`:** *Landscaped Central Green* displays crisp **Trees** icon, *EV Charging Bays* displays **Car**, all 6 facilities sit in an airy balanced hairline grid, and sticky nav accurately highlights **`Amenities`**.
- **`desktop-live-specs-grouped.png` & `desktop-live-location-locality.png`:** Scroll-spy accurately highlights **`Details`** and **`Location`**; `About Worli, Mumbai` displays `1 Property` with an honest sample-sufficiency disclosure instead of a 1-listing median.
- **`desktop-demo-commercial-specs.png`:** Displays **`Washrooms: 2`** alongside `Workstations`, `Private Cabins`, `Fit-out Status`, and `Commercial Readiness` with zero residential bedroom leakage.
- **`mobile-live-full.png`, `mobile-live-emi.png`, `mobile-live-specs.png`, `mobile-demo-amenities.png` + 10-Viewport Sweep:** Zero horizontal overflow (`overflowX: false`) from `1920px` down to `320px`, legible single-column specification rows, clean EMI controls, and zero overlapping sticky elements.
