# 07 — Component Source Registry & Reusable Architecture

**Phase:** Super Master Prompt 16/50
**Policy:** Zero unnecessary external UI library bloat; strictly reuses verified Property25 production primitives (`src/components/ui/`, `src/components/loading/`, `src/components/property/`) grounded in audited open-source foundations (MIT License, React 18.3 + Tailwind CSS 3.4 + Radix UI compatible).

---

## 1. Audited Component Source References

| Component Pattern | Official Reference URL | License & Primitive Base | Production File in Property25 |
|---|---|---|---|
| **Breadcrumb** | `https://ui.shadcn.com/docs/components/breadcrumb` · `https://originui.com/` | MIT / Semantic `<nav><ol><li>` + Lucide `ChevronRight` | `src/components/property/detail/property-breadcrumbs.tsx` |
| **Gallery & Lightbox Dialog** | `https://ui.shadcn.com/docs/components/dialog` · `https://ui.shadcn.com/docs/components/carousel` | MIT / `@radix-ui/react-dialog` + native swipe/keyboard handlers | `src/components/property/detail/property-media-showcase.tsx` · `src/components/ui/dialog.tsx` |
| **Tabs / Section Navigation** | `https://ui.shadcn.com/docs/components/tabs` · `https://originui.com/` | MIT / Accessible `role="tablist"` + `IntersectionObserver` anchor nav | `src/components/property/detail/property-section-nav.tsx` |
| **Accordion (FAQs)** | `https://ui.shadcn.com/docs/components/accordion` | MIT / Production `FAQAccordion` (`aria-expanded`) | `src/components/home/faq-accordion.tsx` · `src/components/property/detail/property-related-and-faq.tsx` |
| **Badge & Status Indicators** | `https://ui.shadcn.com/docs/components/badge` | MIT / CVA token-driven `Badge` + `PropertyStatusBadge` | `src/components/ui/badge.tsx` · `src/components/property/property-status-badge.tsx` |
| **Button & Loading Controls** | `https://ui.shadcn.com/docs/components/button` | MIT / `@radix-ui/react-slot` + CVA + `LoadingButton` | `src/components/ui/button.tsx` · `src/components/loading/loading-primitives.tsx` |
| **Skeleton & Shimmer** | `https://ui.shadcn.com/docs/components/skeleton` | MIT / Restrained 1.7s GPU `.p25-skeleton` shimmer (reduced-motion safe) | `src/components/ui/skeleton.tsx` · `src/components/loading/property-skeletons.tsx` |
| **Separator / Hairline Rules** | `https://ui.shadcn.com/docs/components/separator` | MIT / Tokenized `border-border` / `divide-border` | Used throughout `src/components/property/detail/*` |
| **Sheet / Drawer / Contact Modal** | `https://ui.shadcn.com/docs/components/sheet` · `https://ui.shadcn.com/docs/components/dialog` | MIT / `@radix-ui/react-dialog` | `src/components/property/detail/property-contact-modal.tsx` |

---

## 2. Production PDP Component Map (Created & Refined in Phase 16)

| Component | Path | Status |
|---|---|---|
| `PropertyDetailView` | `src/components/property/detail/property-detail-view.tsx` | Redesigned — clean white canvas, `1360px` container, gallery-first 2-col split + Warm Ivory Similar Properties band |
| `PropertyBreadcrumbs` | `src/components/property/detail/property-breadcrumbs.tsx` | Refined — added mobile `← Back` trigger + Slate Blue links |
| `PropertyMediaShowcase` | `src/components/property/detail/property-media-showcase.tsx` | Redesigned — frameless `364px/382px` bento mosaic, adaptive 1/2/3+ layout, dignified Privacy-Protected Guest Gate, mobile swipe gallery |
| `PropertyDetailHero` | `src/components/property/detail/property-detail-hero.tsx` | Redesigned — borderless identity composition, mobile price-first order, inline prefilled financial tool pills, restrained neutral utility buttons |
| `PropertyHighlightsGrid` & `PropertyOverviewSection` | `src/components/property/detail/property-highlights-and-overview.tsx` | Redesigned — Warm Ivory Key Decision Facts strip + Deep Slate non-truncating values + `68ch` prose |
| `PropertySectionNavigation` | `src/components/property/detail/property-section-nav.tsx` | **New** — compact sticky in-column section anchor bar with `IntersectionObserver` + Burgundy underline |
| `PropertyPriceAreaBreakdown` | `src/components/property/detail/property-price-area-breakdown.tsx` | Refined — Deep Slate tabular INR & multi-unit (`sq.ft./sq.yd./sq.m.`) conversions, zero burgundy data misuse |
| `PropertySpecificationsSection`, `PropertyAmenitiesSection`, `PropertyFloorPlansSection` | `src/components/property/detail/property-specifications-section.tsx` | Redesigned — clean 2-col hairline specification matrix + Deep Slate grouped attributes + clean 3-col amenities + interactive floor plans |
| `PropertyLocationSection` | `src/components/property/detail/property-location-section.tsx` | Refined — clean hierarchy, `xl:flex-row` non-wrapping header, project card, `PropertyDetailMap`, honest privacy notice |
| `PropertyAdvertiserSidebar` | `src/components/property/detail/property-advertiser-sidebar.tsx` | Redesigned — elevated sticky white rail, Warm Ivory price header, Deep Slate metrics, Burgundy primary CTA, safe-area mobile bar |
| `PropertyRelatedSection` & `PropertyFaqsAndCompliance` | `src/components/property/detail/property-related-and-faq.tsx` | Refined — orphan-free 4-column desktop grid + clean FAQ/compliance layout |
| `PropertyDetailsSkeleton` & `PropertyGallerySkeleton` | `src/components/loading/property-skeletons.tsx` | Updated 1:1 to match Phase 16 PDP layout & `364px/382px` gallery height |
| `PropertyNotFoundPage` | `src/app/(public)/property/[slug]/not-found.tsx` | Refined — Warm Ivory canvas, Deep Slate H1, Burgundy primary `Back to Search` |
