# 01 — Existing Conversion Workflow Audit (Prompt 19)

## Scope & Method
Audited the pre-Phase-19 Property25 conversion layer across UI components, API routes, CRM services, validation schemas, and live browser renders (`1440×900` desktop & `390×844` mobile) captured before making any code edits.

## Audited Files
- UI Sidebar & Mobile Bar: `src/components/property/detail/property-advertiser-sidebar.tsx`
- UI Contact & Visit Modal: `src/components/property/detail/property-contact-modal.tsx`
- Enquiry API Route: `src/app/api/enquiries/route.ts`
- Contact Reveal API Route: `src/app/api/properties/[slug]/contact-reveal/route.ts`
- CRM Service & Lead Routing: `src/modules/crm/enquiry-service.ts`
- Validation Schemas: `src/validations/crm.ts`
- Privacy & Detail Projection: `src/modules/properties/property-detail-service.ts`

## Baseline Evidence Captured
- `docs/ui-redesign/property-details-final/screenshots/baseline/original-desktop-first-viewport.png`
- `docs/ui-redesign/property-details-final/screenshots/baseline/original-desktop-enquiry-modal.png`
- `docs/ui-redesign/property-details-final/screenshots/baseline/original-mobile-first-viewport.png`
- `docs/ui-redesign/property-details-final/screenshots/baseline/original-mobile-enquiry-modal.png`

## Concrete Baseline Defects Identified
1. **Submit CTA Clipped Below Fold (Desktop & Mobile):** On both `1440×900` desktop and `390×844` mobile, opening the enquiry dialog clipped the primary submit button off-screen inside an unpinned scroll area, forcing extra scrolling to submit an enquiry.
2. **Non-Native Mobile Modal Pattern:** Mobile (`390×844`) rendered a centered floating dialog box rather than a thumb-friendly bottom sheet with safe-area padding and a persistent docked submit footer.
3. **Generic Advertiser CTA Copy:** Owner, Broker, and Builder listings all rendered the identical generic label `"Contact Advertiser"` instead of clear, role-specific marketplace copy (`Contact Owner`, `Contact Broker`, `Enquire Now`).
4. **Accessible Dialog Gaps:** The previous modal relied on a raw `<div role="dialog">` without `@radix-ui/react-dialog` focus trapping, inert background handling, or reliable Escape/focus-restoration semantics.
5. **Static Authorized Phone Disclosure:** Revealing a business desk phone via `/api/properties/[slug]/contact-reveal` rendered plain text with no one-tap `tel:` call action or safe pre-filled WhatsApp action.
6. **Weak Visit & Form Ergonomics:** Site visit scheduling offered only a bare native date input (no IST quick-select date chips), time-window dropdown risked clipping on narrow grids, and client-side inline field errors (`aria-invalid` / `aria-describedby`) were absent prior to server round-trip.

## Working Backend Capabilities Preserved
- Transactional lead & site-visit persistence via `submitPropertyEnquiry()`.
- Consent-gated & rate-limited business phone reveal (`25/hr`) via `revealAuthorizedContactInfo()`.
- Account-authenticated contact prefill and non-blocking enquiry-interest tracking (`trackAccountInterest()`).
- Inactive/Sold listing safeguards disabling public enquiry submission.
