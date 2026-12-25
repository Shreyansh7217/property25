# 14 — Component Source Registry (Phase 24)

## Adopted Production Primitives & Verified Sources
All Phase 24 components consume Property25's locked production design system (Phase 04/05) with zero unvetted third-party form or upload dependencies added:

| Component / Primitive | Local Production Path | Upstream / Architecture Reference |
|---|---|---|
| **Radix UI Dialog** (Mobile Live Preview Dialog & ₹25 Modal) | `src/components/ui/dialog.tsx` | https://www.radix-ui.com/primitives/docs/components/dialog |
| **Radix UI Select** (Location, Pricing Frequency, Furnishing, Facing, Photo Category) | `src/components/ui/select.tsx` | https://www.radix-ui.com/primitives/docs/components/select |
| **Radix UI Checkbox** (Amenities, Negotiable Price, Dynamic Toggles) | `src/components/ui/checkbox.tsx` | https://www.radix-ui.com/primitives/docs/components/checkbox |
| **Button System** (`primary`, `secondary`, `outline`, `ghost`) | `src/components/ui/button.tsx` | https://cva.style/docs (Class Variance Authority + Radix Slot) |
| **Zod Schema Validation** (`propertyPostingMutationSchema`) | `src/validations/property-posting.ts` | https://zod.dev/ |
| **Lucide Icons** (Semantic purpose, category, upload & verification icons) | `lucide-react` | https://lucide.dev/icons/ |
| **Native HTML5 File & Drag-Drop + XHR Progress** | `src/components/posting/property-media-uploader.tsx` | https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest/upload |
| **Editorial Breadcrumbs & FAQ Accordion** | `src/components/website/editorial-primitives.tsx` | Property25 Production Design System (Phase 05/09) |
| **Global Navigation Progress & Skeletons** | `src/app/(public)/post-property/loading.tsx` | Property25 Loading Architecture (Phase 15.1) |

## New & Upgraded Phase 24 Production Components
1. **`src/components/posting/post-property-landing.tsx`** *(NEW)* — `PostPropertyHero`, `ListingRoleSelection`, `SupportedPropertyCategoriesStrip`, `ListingProcessSteps`, `Offer25Presentation`, `DEFAULT_POST_PROPERTY_FAQS`.
2. **`src/components/posting/property-listing-preview.tsx`** *(NEW)* — `PropertyListingPreview`, `ListingCompletenessIndicator`, `MobileListingPreviewDialog`.
3. **`src/components/posting/property-posting-wizard.tsx`** *(UPGRADED)* — 3-zone guided studio (`xl:grid-cols-12`), category-safe payload pruning, live char counters, Review step per-section Edit buttons, honest checkout/moderation disclosure, Burgundy Prime CTAs.
4. **`src/components/posting/property-media-uploader.tsx`** *(UPGRADED)* — Warm Ivory Creme dropzone, Burgundy Prime upload CTA, real accessible `role="progressbar"` upload progress bar, `4:3` uploaded grid with Burgundy Cover Photo badge, reorder & cover swap controls.
5. **`src/components/posting/dynamic-property-fields-step.tsx`** *(UPGRADED)* — 2-column spacious grid inside wizard workspace, live `sq.yd.` & `acres` Plot Area helper, Burgundy Prime multi-select tokens.
6. **`src/components/posting/public-listing-request-form.tsx`** *(REFINED)* — Aligned to locked Property25 Burgundy Prime & Ivory Creme palette.
7. **`src/app/(public)/post-property/page.tsx` & `loading.tsx`** *(UPGRADED)* — Integrated landing, live ₹25 campaign config, compact authenticated wizard workspace header, and layout-matched skeleton.
