# Structured Data (JSON-LD) Validation (Super Prompt 18)

## 1. Implemented Schema Types (`src/modules/seo/structured-data.ts`)
1. **Homepage (`src/app/(public)/page.tsx`)**:
   - `Organization` + `WebSite` with `SearchAction` (`/properties?q={search_term_string}`).
2. **Property Detail (`src/app/(public)/property/[slug]/page.tsx`)**:
   - `RealEstateListing` (factual `INR` offer price, `PostalAddress` with locality/city/state/pincode, room counts, floorSize) + `BreadcrumbList`.
3. **Editorial Articles (`src/app/(public)/blog/[slug]/page.tsx`, `src/app/(public)/guides/[slug]/page.tsx`)**:
   - `BlogPosting` and `Article` with headline, excerpt, publication/modification timestamps, author, and publisher.
4. **FAQ & Location Discovery (`src/app/(public)/faq/page.tsx`, `src/app/(public)/properties/page.tsx`)**:
   - `FAQPage` generated from verified published Q&A items.

## 2. Anti-Fabrication Validator (`validateJsonLdDocument`)
Enforces `@context === "https://schema.org"`, required fields per type, absence of `javascript:` URLs, prohibition of synthetic `AggregateRating` / `Review` markup, and prohibition of `streetAddress` leaks on `RealEstateListing`.
