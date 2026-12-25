# 10 — Final Property Details Page Architecture (Prompts 16–19 Complete)

## End-to-End Public PDP Composition (`/property/[slug]`)
With Prompts 16, 17, 18, and 19 complete, the public Property Details Page forms one cohesive, commercially mature real estate discovery and conversion product:

1. **Global Chrome & Instant Navigation Feedback (Prompts 06 & 15.1):**
   - Production Property25 header (`SiteHeader`), Burgundy top route progress indicator, and high-fidelity `PropertyDetailsSkeleton` route loading boundary (`src/app/(public)/property/[slug]/loading.tsx`).
2. **Editorial Breadcrumbs, Identity Header & Price Band (Prompt 16):**
   - Breadcrumb trail, listing status/RERA badges (strictly factual), crisp serif/sans hierarchy, formatted INR price (`tabular-nums`), price-per-sq.ft, and Save / Compare / Share quick controls.
3. **Photography-First Media Gallery & Fullscreen Lightbox (Prompt 17):**
   - Architectural multi-photo grid, zero-stretch framing, category tabs (`Photos`, `Floor Plans`, `Videos`, `Virtual Tour` shown strictly when real media exists), zoomable fullscreen lightbox, keyboard/swipe navigation, and high-priority LCP hero image.
4. **Sticky Section Navigation & Structured Information Architecture (Prompt 18):**
   - `PropertySectionNav` anchor bar jumping cleanly to Overview, Specifications, Amenities (categorized icons), Project & Developer spotlight (`/projects/[slug]`, `/developers/[slug]`), Location & Nearby Facilities (interactive Leaflet/OSM map strictly when coordinates exist + verified POIs), Locality Insights, and inline EMI Calculator (`PropertyEmiCalculator`).
5. **High-Trust Conversion Layer — Desktop Sticky Rail, Mobile Bar & Responsive Sheet (Prompt 19):**
   - Right-column `PropertyAdvertiserSidebar` with `PropertyContactIdentity` (authentic logo/monogram, role, RERA, active count), single Burgundy primary role CTA (`Contact Owner` / `Contact Broker` / `Enquire Now`), compact `Request Callback` & `Schedule Site Visit` secondary actions, and `PropertyAvailabilityState` for Sold/inactive listings.
   - Mobile `MobilePropertyContactBar` pinned cleanly above iOS safe-area insets and hidden whenever `PropertyContactModal` opens as a `92dvh` bottom sheet.
6. **Similar Properties & Global Footer (Prompts 08–09 & 16):**
   - Curated `#related` comparable listings grid and production Deep Slate `#1E2936` footer.

## Visual Proof of Complete Final Page
- Desktop full-page render: `docs/ui-redesign/property-details-final/screenshots/final/desktop-complete-page.png`
- Mobile full-page render: `docs/ui-redesign/property-details-final/screenshots/final/mobile-complete-page.png`
