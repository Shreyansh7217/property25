# Property25 — Core Marketplace Screen Specifications (Phase 03)

> **Covers:** Search Results & Split-Map (`/search`, `/properties`), Property Details (`/properties/[slug]`), Media Gallery & Lightbox, Enquiry/Site-Visit Conversion, Authentication & SMS OTP (`/login`, `/register`), and Customer Account (`/dashboard` buyer views).

---

## 1. Search Results & Split-Map Discovery (`/search` & `/properties`)

- **Screenshots:** [srp-list-sidebar-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/desktop/srp-list-sidebar-1440.png) · [srp-split-map-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/desktop/srp-split-map-1440.png)
- **Container:** `.container-wide` (`1400px` max-width).
- **Sticky Top Filter Ribbon (`top: 68px`, height `~64px`):**
  - Left cluster: `Filters (N)` toggle button + active removable Burgundy-tint filter chips (`3 BHK ×`, `Up to ₹2.50 Cr ×`).
  - Right cluster: Live `tabular-nums` result count + `Sort` select (`Relevance`, `Price: Low to High`, `Price: High to Low`, `Newest`) + `List | Grid | Split Map` segmented mode switcher.
  - Compresses Baseline's `550–630px` stacked header/filter chrome down to **`<= 135px` total** (header + ribbon).
- **Three Desktop View Modes:**
  1. **List Mode (Default on Desktop):** `270px` sticky left Filter Sidebar (`Asset Category`, synced `Min/Max ₹ L` inputs + dual-thumb `Slider`, `BHK`, `Furnishing`, `Possession`, `RERA Recorded`, plus dynamic `dyn_*` attributes when present) alongside wide Horizontal Listing Cards (`310px` Embla photo carousel with `1 / N` counter + right-aligned tabular price + `2×3` specification grid + Lister chip + `Compare` / `Enquire` / `View Details →`).
  2. **Grid Mode:** `270px` Filter Sidebar + `3-col` Variant C1 discovery cards.
  3. **Split-Map Mode:** **Automatically collapses the `270px` left sidebar** (accessible on demand via `Filters (N)`) to allocate `1.35fr` (`2-col` compact discovery cards) alongside `0.85fr` (`580px` sticky Leaflet + Supercluster map canvas). Hovering any listing card highlights its synchronized `₹` pill marker in Burgundy `#6B0F29` (`scale(1.08)`). Missing coordinates show a clean informational banner instead of fake markers.
- **Dual URL Preservation Contract:** Both `/search` (`intent`, `sort=PRICE_ASC`) and `/properties` (`purpose`, `sort=price_asc`, `bounds`, `dyn_*`) share this exact unified visual shell while preserving their respective query parameters.

---

## 2. Property Details Page & Media Gallery (`/properties/[slug]`)

- **Screenshots:** [pdp-desktop-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/desktop/pdp-desktop-1440.png) · [gallery-guest-gate-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/interaction-states/gallery-guest-gate-1440.png) · [gallery-lightbox-open-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/interaction-states/gallery-lightbox-open-1440.png) · [enquiry-validation-and-success-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/interaction-states/enquiry-validation-and-success-1440.png)
- **Top Breadcrumb & `1+2` Asymmetric Bento Gallery:**
  - `1280px` container, `410px` desktop gallery height, `1.75fr : 1fr` split, right column strictly `grid-template-rows: minmax(0, 1fr) minmax(0, 1fr)` with `min-height: 0; overflow: hidden` (guarantees balanced 50/50 side tiles with crisp `"View All N Photos"` CTA).
  - **Guest Phone-Gate State:** Displays authentic primary exterior cover + Slate Blue unlock card (`"Verify Mobile to Unlock"`) + softly blurred interior preview — permanently replacing Baseline's empty grey error box.
  - **Missing Photo State:** Clean Ivory Creme architectural placeholder with honest copy — zero broken icons or fake room stock.
  - **Fullscreen Lightbox:** Deep Slate `#1E2936` Radix `Dialog`, `object-contain` `16:10` viewport, `40×40px` prev/next controls, live `N / Total` caption, `ArrowLeft`/`ArrowRight`/`Escape` keyboard support with focus restoration.
- **Two-Column Content & Conversion Architecture (`1.55fr : 0.85fr`, `28px` gap):**
  - **Left Column:** Category/Status eyebrow → `30–32px` Manrope H1 → Location + `Save`/`Share` controls → **`30px` Deep Slate tabular asking price** + rate per sq.ft. + **inline prefilled `Est. EMI →` & `Stamp Duty Estimator →` pills** → `4-col` Ivory Creme Key Decision Facts (`Carpet Area`, `Configuration`, `Floor & Facing`, `Furnishing` — zero truncation) → Overview → `3-col` Amenities Grid → Progressive Technical Specifications Accordion → Location Map & City-Matched Similar Properties.
  - **Right Column (`position: sticky; top: 88px`):** Advertiser Identity (`Direct Owner` / `Registered Broker`) + `Enquiry | Schedule Visit` segmented toggle (`TransitionPanel`) + `+91` `InputGroup` + optional Visit Date field (shown ONLY on `Schedule Visit` tab) + **explicit un-preselected consent checkbox (`consentVersion`)** + Burgundy submit CTA + inline error/loading/confirmation/retry states. Preserves `POST /api/properties/[slug]/contact-reveal` (`property.id` lookup).

---

## 3. Authentication & SMS OTP (`/login`, `/register`, `/verify-phone`)

- **Screenshots:** [auth-register-desktop-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/desktop/auth-register-desktop-1440.png) · [auth-otp-desktop-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/desktop/auth-otp-desktop-1440.png)
- **Layout:** Clean `0.95fr : 1.05fr` marketplace-integrated card (`border-radius: 20px`) using existing `public/images/auth/auth-architecture.jpg` on Deep Slate overlay left + crisp White form right.
- **Modes & Roles:** `Sign In | Register | SMS OTP (6-Digit)` supporting Property25's genuine account choices (`Buyer / Tenant`, `Self Owner — ₹99 · 30 days`, `Broker — ₹25/listing · min 5`), `+91` phone input group, and 6-slot `shadcn/ui` `InputOTP` (`48px` tall tabular boxes, `inputmode="numeric"`, `autocomplete="one-time-code"`).
- **Guardrail:** Render Google sign-in button ONLY when `isFirebaseGoogleConfigured()` is true — never render non-functional social icons.

---

## 4. Customer Account Experience (Consumer-Facing, Non-Admin)

- **Screenshot:** [account-desktop-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-direction/screenshots/recommended/desktop/account-desktop-1440.png)
- **Visual Identity:** Warm Ivory Creme (`#F8F4EA`) customer header banner with Burgundy monogram avatar, city context, and clean horizontal pill tabs (`Saved Properties (N)`, `Saved Searches`, `My Enquiries`, `Profile & Settings`).
- **Behavior:** Uses the exact same Variant C1 discovery cards in `Saved Properties` (live synced with header heart counter) and calm actionable empty states when no items are saved — feeling seamlessly continuous with the public marketplace rather than an internal admin table.
