# 02 — Competitor Onboarding & Form Research (Phase 24)

## Benchmarked Marketplaces & Design Systems
Research conducted against established Indian real estate portals and international product form benchmarks:

| Reference | Observed Onboarding Strengths | Adopted for Property25 | Deliberately Avoided |
|---|---|---|---|
| **NoBroker** | Clear role distinction at landing entry, simple purpose/category toggle before heavy forms, crisp progress indicator | Upfront Owner vs Broker role cards with transparent rules before authentication | "Free Listing" promotional claims (contradicts Property25's ₹99 Owner / ₹25×min 5 Broker model) |
| **99acres** | Comprehensive Indian asset taxonomy (Residential, Commercial, Plots/Land, PG), INR Crore/Lakh price helper, RERA field support | 36-State Pan-India location hierarchy, live `₹ Cr / Lakh` + `₹/sq.ft.` helper, adapted core + taxonomy specs | Dense cluttered multi-column classifieds boxes & aggressive call-back popups |
| **Housing.com** | Clean architectural imagery, clear seller journey steps, visual property type tiles | 4-step editorial How Listing Works grid, visual category strip, clean architectural hero with illustrative preview | Fake lead count claims or countdown timers |
| **Magicbricks** | Category-specific field swapping (Plot area in sq.yd./acres, Commercial washrooms & fit-out) | Live `sq.yd.` & `acres` readout on Plot/Land, automatic pruning of Residential `bedrooms` on Commercial/Land | Overloaded 40-field single-screen form dumps |
| **Airbnb Host Onboarding** | Step-by-step guided calm canvas, visual live card preview showing how guests will see the listing, cover photo emphasis | Sticky desktop `PropertyListingPreview` + `ListingCompletenessIndicator` + mobile `Preview` dialog + explicit `Cover Photo` badge | Oversized marketing hero pushing form below the fold for authenticated sellers |
| **Stripe Forms & Validation** | Unambiguous field hierarchy, restrained color palette, explicit inline validation, transparent fee disclosure before checkout | Burgundy Prime `#6B0F29` primary actions, inline `role="alert"` step validation, explicit checkout fee notice on Step 9 Review | Generic SaaS neon gradients or pill overload |

## Creative Direction Decision
**"Structured Editorial Listing Studio"** — aligned 100% with the locked Property25 brand system:
- **Burgundy Prime (`#6B0F29`)** reserved strictly for primary CTAs (`Start Listing`, `Continue as Property Owner`, `Next Step`, `Submit`, `Choose Files`), active wizard step state, and Cover Photo badge.
- **Slate Blue (`#2F4A64`)** used for Broker/Agency secondary authority button, section kickers, and specification icons.
- **Ivory Creme (`#F8F4EA`)** used for subtle pricing breakdown bands, dropzone fill, preview frame header, and helpful tips.
- **Deep Slate (`#1E2936`)** for primary typography and crisp tabular pricing figures.
- **Soft Gray (`#D5D9DD`)** for structural borders and dividers.
