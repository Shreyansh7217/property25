# 10 — Component Source Registry (Phase 25)

Every component created or refined during Phase 25 builds directly on Property25's approved design system (`src/design-system/tokens.css`, `src/styles/globals.css`), Radix UI / Lucide React primitives, and reusable architecture established in Prompts 02–05 — with zero unvetted third-party UI kits or parallel styling systems.

## 1. Adopted Open-Source Foundation Primitives

| Primitive / Pattern | Exact Source Reference | Usage in Phase 25 |
| --- | --- | --- |
| **WAI-ARIA Disclosure & Accordion Pattern** | https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/ and https://www.w3.org/WAI/ARIA/apg/patterns/accordion/ | `FooterColumnsNav` mobile footer accordions (`aria-expanded`, `aria-controls`), `EditorialFaqAccordion` |
| **Radix UI Slot & Button Composition** | https://www.radix-ui.com/primitives/docs/utilities/slot (`@radix-ui/react-slot`) | `Button asChild` across `CmsDynamicPageRenderer`, `NotFound`, and `GlobalErrorBoundary` |
| **Lucide React Iconography** | https://lucide.dev/icons (`lucide-react`) | Contextual Help Center category icons (`Compass`, `ShieldCheck`, `Search`, `FileCheck2`, `Briefcase`, `LifeBuoy`), 404 recovery icons, chevron disclosure indicators |
| **Next.js App Router Navigation & Metadata API** | https://nextjs.org/docs/app/api-reference/functions/generate-metadata | Canonical metadata deduplication (`{ absolute }`), `Link prefetch={false}` on high-density footer links, `not-found.tsx` / `error.tsx` boundaries |

## 2. Production Components Created or Refined in Phase 25

| Component / Module | File Path | Action | Key Responsibilities |
| --- | --- | --- | --- |
| `FooterColumnsNav` | `src/components/layout/footer-columns-nav.tsx` | **Created** | Single-DOM 5-column desktop grid + accessible `< 768px` mobile accordion |
| `SiteFooter` | `src/components/layout/site-footer.tsx` | **Refined** | Integrates `FooterColumnsNav` while preserving server component purity, RERA note, city strip, and legal bar |
| `EditorialPageHero`, `EditorialFaqAccordion`, `ArticleTableOfContents`, `EditorialCTASection`, `ContactInfoCard`, `ContentSkeleton` | `src/components/website/editorial-primitives.tsx` | **Refined** | Unified `max-w-[1280px]` container, Deep Slate heading/body contrast, Burgundy Prime micro-badges & primary CTAs |
| `CmsDynamicPageRenderer` & `CmsSectionView` | `src/components/cms/cms-sections.tsx` | **Refined** | Deep Slate H1–H3 hierarchy, `supplementalNotice` slot inside legal flow, `LEGAL_POLICY_LINKS` cross-nav, reordered About capability grid above closing dark CTA |
| `PublicContactSupportView` | `src/components/website/contact-support-views.tsx` | **Refined** | 60/40 workspace split, Deep Slate form controls (`h-12`), live character counter, explicit functional consent scope |
| `HelpCenterLandingView`, `BlogLandingView`, `GuidesLandingView`, `EditorialArticleDetailView` | `src/components/website/editorial-hub-views.tsx` | **Refined** | Unified `1280px` grid, Help category icons + `aria-pressed`, honest `Featured Insight` / `Latest Insight` logic, Burgundy card actions |
| `FaqExplorerView` | `src/components/website/faq-explorer-view.tsx` | **Refined** | Deep Slate search input, Burgundy active topic tabs, Ivory Creme category banner |
| `EditorialBlocksRenderer` | `src/components/website/editorial-blocks-renderer.tsx` | **Refined** | `break-words` overflow protection, Burgundy blockquotes, Ivory Creme table headers, Deep Slate inline CTAs |
| `CalculatorPageShell` | `src/components/calculators/calculator-primitives.tsx` | **Refined** | Converted duplicate print-only `<h1>` to `<p>` across all 7 financial calculators |
| `NotFound` & `GlobalErrorBoundary` | `src/app/not-found.tsx`, `src/app/error.tsx` | **Rebuilt** | Applied `.property25-theme`, branded recovery header, Burgundy Prime CTA, 6 marketplace shortcuts, and `SiteFooter` |
