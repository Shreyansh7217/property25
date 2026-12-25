# 07 — Customer Journey Maps (Existing vs. Proposed)

**Principle:** Every journey below is anchored strictly to **verified existing Property25 routes, APIs, auth rules, and payment workflows** (never invented backend features). Both current operational states — **Launch Waitlist Mode (`PUBLIC_WAITLIST_MODE=true`)** and **Full Marketplace Mode (`PUBLIC_WAITLIST_MODE=false`)** — are accounted for cleanly.

---

## 1. Property Buyer Journey

- **Existing Journey:**
  `/` (`799px` hero with 18 visible pills; `No mini...` truncated) → Submit routes to `/search?intent=buy&...` (repeats hero form; no sidebar filters; badge collisions on cards; Burgundy text flood) → Must discover & click small `"Advanced Filters"` button to jump to `/properties` (different URL params & 550px stacked chrome!) → Click card to `/property/[slug]` → **Guest hits blank grey photo box** (`requiresPhoneVerification`) even though photo was visible on the card → Sees `"Sasti Properties Verified Desk"` + cross-city `"Similar Properties Nearby"` → Contact CTA is `[Locked]` in waitlist mode or opens `PropertyContactModal` (`POST /api/enquiries` / `contact-reveal`) in full mode.
- **Top Friction Points:**
  1. Two disconnected search experiences (`/search` vs `/properties`) with incompatible mental models.
  2. Visual shock when clicking a photographed card and seeing `"Architectural photos are pending upload"` for guests.
  3. Overloaded cards make comparing carpet area, price/sq.ft., and possession slow.
  4. Calculators exist (`/resources/emi-calculator`, `/resources/stamp-duty-calculator`) with prefill support, but are buried below the fold instead of paired with the asking price.
- **Proposed Journey (Redesign Target):**
  `/` (`430px` daylight hero; concise omnibox + 4 progressive popovers; featured listings peek above fold) → Unified SRP shell on `/search` & `/properties` (compact `56px` sticky filter bar, synchronized desktop `List/Grid + Map` split-view, zero-collision 4-spec cards, thumb-zone mobile filter bar) → `/property/[slug]` (1+2 gallery showing safe cover + clear value-prop overlay if phone verification is required for additional photos/exact pin; inline `Est. EMI` & `Stamp Duty` prefilled chips under asking price; clean sticky advertiser card + non-overlapping mobile CTA bar → `POST /api/enquiries` or `Schedule Site Visit` with clear consent & instant confirmation).

---

## 2. Tenant Journey (Residential Rent & PG / Co-living)

- **Existing Journey:**
  `/` → Select `Rent` or `PG / Co-living` tab (mobile quick pills omit `PG` completely — only show `Buy, Rent, Commercial, Plots`!) → `/search?intent=rent` or `/search?intent=pg` → Cards emphasize sale-oriented specs and truncate maintenance/sharing details → `/property/[slug]` → Enquire or save. In `/dashboard`, `TENANT` active role is currently redirected out of `/dashboard/tenant` back to `/properties` by `dashboard/layout.tsx:26`.
- **Top Friction Points:**
  1. Mobile quick pills hide `PG / Co-living` and `New Projects` behind the sheet.
  2. Rental cards don't foreground monthly rent + deposit + maintenance + furnishing + availability date cleanly, and PG cards don't foreground sharing type, gender policy, meals, and AC/Wi-Fi.
  3. Renters lack a clean visible shortlist/enquiry tracking path while `BUYER`/`TENANT` dashboard redirects remain active.
- **Proposed Journey:**
  `/` → All 6 intents reachable smoothly on desktop & mobile → Intent-aware search automatically switches budget brackets (`₹10k–₹2L/mo`) and swaps BHK for `Sharing Type` (`PG`) → Rental/PG-specific card templates (Monthly Rent + Maintenance + Furnishing/Sharing/Meals) → Fast enquiry / schedule-visit modal with transparent privacy note (`No spam; shared only with this advertiser`).

---

## 3. Commercial Customer Journey (Offices, Retail, Coworking, Warehouses)

- **Existing Journey:**
  `/` → `Commercial` tab → `/search?intent=commercial` or `/properties?category=commercial` → Cards reuse residential icons/layout; `/properties` supports `workstationsMin`, `cabinsMin`, `amenities`, and `dyn_*` dynamic fields, but they are buried deep in the sidebar.
- **Top Friction Points:**
  1. Commercial buyers/lessees evaluate **carpet/leasable sq.ft., rent/sq.ft., workstations/cabins, bare-shell vs. fitted status, washrooms, and parking** — not residential BHK phrasing.
  2. Separating Buy vs. Lease within Commercial is inconsistent between `/search` (single `commercial` tab) and `/properties` (`Buy | Rent | Lease` × `Commercial`).
- **Proposed Journey:**
  `/` → `Commercial` intent (with inline `Buy / Lease` toggle in popover) → Unified commercial SRP exposing commercial-first filters (`Asset Type`, `Area sq.ft.`, `Workstations`, `Cabins`, `Fitted Status`, `Budget`) → Commercial Property Card template (`₹X/mo` or `₹X Cr`, `₹/sq.ft.`, `Carpet Area`, `Workstations/Cabins`, `Fitted/Bare Shell`, `Parking`) → Direct corporate enquiry / site visit request.

---

## 4. Land & Plot Buyer Journey

- **Existing Journey:**
  `/` → `Plots / Land` tab → `/search?intent=plots` or `/properties?category=land-plots` → Map view exists on `/properties` (`SearchMapView`) and `roadWidthMinFt` / `ownershipType` (`FREEHOLD`/`LEASEHOLD`) filters exist, plus a live Indian `Area Converter` (`/resources/area-converter`), but plots aren't given a map-forward or parcel-spec presentation.
- **Top Friction Points:**
  1. Land buyers care first about **exact geography/corridor on a map**, **plot area in local Indian units (sq.yd., acres, bigha, guntha, sq.ft.)**, **frontage/road width**, **freehold/title status**, and **RERA/layout approval**.
  2. Map discovery is hidden behind a small secondary tab on `/properties` and absent on `/search`.
- **Proposed Journey (Inspired by 1acre + Property25's existing Leaflet/Area Converter):**
  `/` → `Plots / Land` intent with prominent Slate Blue `Explore on Map` button → Map-forward split view on `/properties?category=land-plots&view=map` → Land & Plot Card template (`Total Price`, `₹/sq.yd.`, `Plot Area`, `Road Width ft`, `Facing`, `Ownership Type`) → PDP with embedded Area Converter chip (`?area=...&areaType=PLOT`) + Locality map + RERA/approval disclosures + direct enquiry.

---

## 5. Property Owner Journey (Listing Submission & Payment)

- **Existing Journey:**
  - *In Waitlist Mode:* `/` → Click `Register Now` → `Claim Your ₹25 Offer` modal (`POST /api/launch-waitlist`); visiting `/post-property` shows `"Listing actions are locked"` card.
  - *In Full Mode:* `/` → `Post Property` (`/post-property`) → Auth gate (`/login` or `/register` + email verification + Brevo/Twilio phone OTP) → Multi-step `PropertyPostingWizard` → Draft saved via `POST /api/account/properties` → Owner Listing Checkout (`/dashboard/owner/listing-checkout`: **₹99 for 1 active slot / 30 days**, renewal ₹149 via Razorpay `create-order` → `verify`) → `PENDING_MODERATION` → Published live → Manage enquiries & analytics in `/dashboard/owner/**`.
- **Top Friction Points:**
  1. No clear upfront explanation on `/` or `/post-property` differentiating **Self Owner (₹99 / 1 slot / 30 days)** vs **Broker (₹25/listing, 5–100 pack)** before hitting the auth gate.
  2. Owner Dashboard (`/dashboard/owner/**`) still inherits the legacy `:root` Pitch Noir / Champagne Gold CSS variables instead of the approved Property25 palette.
  3. Mobile posting wizard needs clean step progress, save-draft confidence, and clear photo-upload guidance.
- **Proposed Journey:**
  `/` → Clear Owner card in dual-track Seller/Broker band (honestly disclosing ₹99 / 30-day self-owner plan, or Early Access registration in waitlist mode) → `/post-property` clean 3-step visual explainer + streamlined sign-in/OTP → Guided `PropertyPostingWizard` with live preview card → Transparent Razorpay checkout summary → Unified Property25-themed Owner Dashboard (Phase 31–38) for live status, enquiries, and renewal reminders.

---

## 6. Broker & Agency Journey

- **Existing Journey:**
  - *In Waitlist Mode:* `/broker/onboarding` redirects to `/?register=1` (`Claim Your ₹25 Offer` captures profession + number of properties to list + city).
  - *In Full Mode:* `/` → Broker entry point (`/broker/login` or `/broker/onboarding`) → Auto-approved `BROKER` role + phone OTP → `/dashboard/broker` (27 routes: batch listing builder, Razorpay **₹25/property min 5 max 100**, renewal ₹49, CRM Leads Kanban, notes, follow-ups, site visits, agency team invites & assignments).
- **Top Friction Points:**
  1. Broker entry point is buried inside footer/dropdowns rather than clearly positioned alongside Owner listing on `/` and `/pricing`.
  2. Broker Dashboard (`/dashboard/broker/**`) runs on legacy `:root` dark-noir/gold styling instead of the commercial Burgundy/Slate Blue/Deep Slate workspace theme.
  3. Batch checkout (5–100 listings) requires crystal-clear per-listing pricing math and draft readiness checklist.
- **Proposed Journey:**
  `/` → Clear `"For Brokers"` entry in header utility & dual-track Seller/Broker band (transparent ₹25/property introductory plan for 5–100 listings, 30 days) → Streamlined `/broker/onboarding` → Cohesive commercial Broker Dashboard (Phase 21–30) featuring clean sidebar navigation, high-contrast KPI cards, batch listing manager, CRM lead pipeline, and agency team workspace.

---

## 7. Returning Customer Journey (Shortlist, Compare & Saved Searches)

- **Existing Journey:**
  `/` → Saved properties & compare tray (`FloatingCompareTray` using `localStorage` keys `lsf_compare_selection_v1` [max 4] and `lsf_browser_shortlist_v1` [max 12]) → `/compare` (side-by-side matrix, works without login!) → Authenticated users also have `/api/account/saved-properties` and `/api/account/saved-searches`, though `SavedPropertiesControl` is hidden on `< lg` and locked in waitlist mode, and `/dashboard/buyer/saved-properties` is currently blocked by the `dashboard/layout.tsx:26` redirect for `BUYER` active roles.
- **Top Friction Points:**
  1. Split mental model between browser-local compare/shortlist and server-saved properties/searches.
  2. `Saved` access disappears on mobile/tablet headers (`hidden lg:inline-flex`).
  3. `FloatingCompareTray` and mobile sticky bars risk vertical overlap unless governed by a single bottom-slot manager.
- **Proposed Journey:**
  `/` or SRP → Accessible `Saved` trigger in desktop header & mobile bottom nav → Unified shortlist & compare drawer (smoothly linking local guest shortlist with server `/api/account/saved-properties` after sign-in, without altering APIs) → Crisp `/compare` matrix & `/localities/compare` workspace with direct prefilled calculator & enquiry actions.
