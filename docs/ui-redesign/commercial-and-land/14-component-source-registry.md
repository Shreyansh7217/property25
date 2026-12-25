# 14 — Component Source Registry

Exact source lineage for all primitives and components used or created in Phase 22 (zero new third-party UI libraries installed; strict continuity with Prompts 02–21):

| Component / Primitive | Local Production Path | Upstream Source Reference | Role in Phase 22 |
|---|---|---|---|
| `Button`, `Badge`, `Breadcrumb`, `Dialog` / `Sheet` | `src/components/ui/*` | Radix UI (`https://www.radix-ui.com/primitives`) & shadcn/ui architecture (`https://ui.shadcn.com/`) customized to Property25 design tokens | Accessible mobile filter drawer (`Escape` dismiss, focus trap), buttons, semantic breadcrumbs |
| `MarketplaceImage` | `src/components/ui/marketplace-image.tsx` | Custom Property25 resilient image wrapper built on `next/image` (`https://nextjs.org/docs/app/api-reference/components/image`) | `4:3` architectural subtype cards and category hero imagery with safe fallback |
| `Lucide Icons` | `lucide-react` | `https://lucide.dev/` | Semantic architectural/commercial/land iconography (`Building2`, `Warehouse`, `Ruler`, `MapPin`, `ShieldCheck`, `ArrowUpRight`) |
| `Category Capabilities Engine` | `src/lib/marketplace/category-capabilities.ts` | Custom Property25 TypeScript module | Single source of truth for asset profiles, recurring lease detection, landing config, and contextual search links |
| `LandAreaQuickConverter` | `src/components/discovery/land-area-quick-converter.tsx` | Custom Property25 client component powered by `src/lib/calculators/area-and-yield-engine.ts` | Live verified land unit conversion preview with state-explicit regional advisories |
| `CategoryQuickFilters`, `BrowseByBudget`, `PropertyCategoryCard` | `src/components/discovery/category-and-browse-ui.tsx` | Upgraded Property25 discovery primitives | Segmented Buy/Rent/Lease controls, custom-chevron selects, category-aware budget bands |
| `CommercialDetailsSkeleton`, `PlotDetailsSkeleton` | `src/components/loading/category-skeletons.tsx` | Custom Property25 skeleton system | Asset-matched loading placeholders for commercial and plot detail views |
| `PriceDisplay` | `src/components/property/price-display.tsx` | Upgraded Property25 pricing primitive | Accurate sale vs recurring lease/rent tariff display and `"Price on Request"` handling |
| `PropertySpecificationsSection` & `PropertyPriceAreaBreakdown` | `src/components/property/detail/*` | Upgraded Property25 PDP components | Semantic commercial/industrial/plot spec grouping, lease terms breakdown, plot dimensions & regulatory advisories |
