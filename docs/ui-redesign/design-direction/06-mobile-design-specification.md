# Property25 — Mobile Design Specification (Phase 03)

> **Primary Mobile Review Viewport:** `390 × 844` (plus verified zero-overflow across `320px`, `360px`, `390px`, `430px`, and `768px` tablet).  
> **Mobile Screenshots:** [home-mobile-390.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/mobile/home-mobile-390.png) · [nav-drawer-mobile-390.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/mobile/nav-drawer-mobile-390.png) · [srp-mobile-390.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/mobile/srp-mobile-390.png) · [srp-mobile-filters-sheet-390.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/mobile/srp-mobile-filters-sheet-390.png) · [pdp-mobile-390.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/mobile/pdp-mobile-390.png) · [auth-mobile-390.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/mobile/auth-mobile-390.png) · [account-mobile-390.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/mobile/account-mobile-390.png)

---

## 1. Intentional Mobile Adaptations (Not Compressed Desktop)

1. **Mobile Header (`60px` height, `16px` horizontal padding):**
   - Left: Dead-centered `44×44px` (`flex-shrink: 0`) hamburger menu trigger + `28×28px` official mark + **`17px` unclipped `property25` wordmark** (`15.5px` at `<= 375px` so even `320px` iPhone SE never clips!).
   - Right: Compact Burgundy `+ Post Property` CTA (`40px` min-height). Secondary desktop items (`All India`, `Saved`, `Sign In`) move cleanly into the full-height slide-over Radix `Sheet` drawer so header controls never collide.
2. **Mobile Hero & Search (`home-mobile-390.png`):**
   - Compact `24px` vertical padding; `28–32px` Manrope H1; concise 2–3 line subtitle.
   - Intent pill rail switches from centered to **`justify-content: flex-start`** with native horizontal momentum scroll so `Buy` is ALWAYS visible first (fixes Concept A's left-clip defect).
   - Omnibox keeps `[search icon + chips + input]` inline on one horizontal row while stacking the full-width `44px` Burgundy `Search Properties` button directly beneath it.
   - Quick Category Lucide Icon Rail and the Featured Inventory heading peek immediately at the bottom of the `390×844` viewport.
3. **Mobile Search Results & Full-Parity Filter Sheet (`srp-mobile-390.png`, `srp-mobile-filters-sheet-390.png`):**
   - Sticky toolbar (`top: 60px`) hides redundant desktop `Grid` mode (leaving `List | Split Map`), keeps `Filters (N)` and `Sort` thumb-accessible.
   - Tapping `Filters (N)` opens a full-height Radix `Sheet` (`width: min(370px, 92vw)`) with **100% desktop filter parity**: Asset Category chips, Max Budget Slider (`₹40L–₹7.00 Cr`), BHK chips, Furnishing chips, RERA Recorded Only checkbox (`44px` row label), and sticky bottom `Reset` + Burgundy `Show Results` footer.
   - Horizontal SRP cards stack cleanly into single-column cards with **left-aligned price** (`.price-align { text-align: left }`), `2×3` compact spec grid, `40×40px` photo carousel prev/next arrows, and full-width touch CTAs.
4. **Mobile Property Details & Safe-Area Sticky Contact Bar (`pdp-mobile-390.png`):**
   - `1+2` Bento converts to full-width `16:10` primary photo stacked above a 2-column thumbnail strip with compact `32px` `"View All 4 Photos"` pill (`bottom: 8px; right: 8px`).
   - Key decision facts (`Carpet Area`, `Configuration`, `Floor & Facing`, `Furnishing`) flow cleanly as a `2×2` Ivory grid.
   - **Intentional Sticky Bottom Bar (PDP ONLY):** Fixed bottom bar (`padding-bottom: calc(10px + env(safe-area-inset-bottom))`) displaying `₹2.48 Cr · Direct Owner · 3 BHK` left + `Visit` & Burgundy `Enquire Now` right, with `body.on-pdp { padding-bottom: 76px; }` so it never obscures footer links or form inputs.
   - **Bottom Navigation Policy Decision (Section 42):** We intentionally **omit a global persistent 4-tab mobile bottom nav on PDP and Filter views** to eliminate sticky-bar collision with the PDP Contact Bar and Mobile Filter Sheet footer; mobile navigation stays crisp and predictable inside the `60px` header + Radix `Sheet` drawer.

---

## 2. Measured 9-Viewport Verification Results (`320px` – `1920px`)

Verified via Playwright (`scratch/verify-recommended-prototype.mjs` across Homepage, SRP, and PDP):

| Viewport | Home Overflow | SRP Overflow | PDP Overflow | Broken Images | Header Height | Wordmark Clipped? |
|---|:---:|:---:|:---:|---:|---:|:---:|
| `320 × 640` | `false` | `false` | `false` | `0` | `61px` | `false` |
| `360 × 800` | `false` | `false` | `false` | `0` | `61px` | `false` |
| `390 × 844` | `false` | `false` | `false` | `0` | `61px` | `false` |
| `430 × 932` | `false` | `false` | `false` | `0` | `61px` | `false` |
| `768 × 1024` | `false` | `false` | `false` | `0` | `61px` | `false` |
| `1024 × 768` | `false` | `false` | `false` | `0` | `69px` | `false` |
| `1280 × 800` | `false` | `false` | `false` | `0` | `69px` | `false` |
| `1440 × 900` | `false` | `false` | `false` | `0` | `69px` | `false` |
| `1920 × 1080` | `false` | `false` | `false` | `0` | `69px` | `false` |
