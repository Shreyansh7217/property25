# 07 — Performance & Dependency Footprint Report

## 1. Net Dependency Delta
- **Packages Added to `package.json`:** **0** (`0 KB` net-new third-party dependency footprint).
- **Packages Removed:** **0** (all existing functionality preserved).
- **How Zero-Dependency Growth Was Achieved:**
  - Reused Property25's already-installed 15 `@radix-ui/*` packages, `motion@12.4.7`, `lucide-react@0.475.0`, `class-variance-authority@0.7.1`, `zod@3.24.2`, and Tailwind CSS `3.4.17`.
  - Authored `OtpInputGroup`, `ImageCarousel`, `SegmentedControl`, `TransactionTabs`, `AccordionGroup`, `SearchableCombobox`, and `MarketplaceLocationAutocomplete` directly on native React 19 + existing Radix primitives instead of adding external carousel/OTP/Base-UI packages.

## 2. Rendering & Runtime Optimizations
- **Server Component Preservation:** `PropertyPrice`, `PropertySpecification`, `PropertySpecificationList`, `PropertyCardFoundation` subcomponents, `FormField`/`Label`/`FieldError`, `Table`/`EmptyTableRow`/`TableSkeleton`, and `Skeleton` patterns contain zero `"use client"` hooks and stay Server-Component-safe.
- **Leaf-Level Client Boundaries:** Only stateful/interactive widgets (`IconButton`, `OtpInputGroup`, `SearchableCombobox`, `BudgetRange`, `EnquiryFormFoundation`, `PropertyImage`, `ImageCarousel`, `FullscreenGallery`, `WishlistButton`, `ShareButton`) declare `"use client"`.
- **CLS & Media Discipline:** `PropertyImage` locks aspect ratio (`16/10`, `16/9`, `4/3`, `square`) with neutral skeletons and lazy loading (`loading="lazy"`) on non-priority images while preserving direct rendering for protected `/api/property-media/*` & `/images/properties/*` routes.
- **Async Network Hygiene:** `SearchableCombobox` and `MarketplaceLocationAutocomplete` debounce keystrokes (`220ms`) and abort superseded in-flight requests via `AbortController`.
- **Production Bundle Impact:** Exact measured `next build` First Load JS numbers are recorded in [`10-phase-05-executive-summary.md`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/production-components/10-phase-05-executive-summary.md) (dev-only `/design-system/showroom` uses dynamic `import("./showroom-client")` gated behind `NODE_ENV === "development"` so zero showroom bytes execute in production).
