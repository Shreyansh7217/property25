# 07 — Blog, Guides & Editorial Architecture

**Routes:** `/blog`, `/blog/[slug]`, `/blog/category/[slug]`, `/blog/tag/[slug]`, `/guides`, `/guides/[slug]`  
**Files Modified:**
- `src/components/website/editorial-hub-views.tsx`
- `src/components/website/editorial-blocks-renderer.tsx`
- `src/components/website/editorial-primitives.tsx`
- `src/app/(public)/blog/[slug]/page.tsx`, `src/app/(public)/blog/category/[slug]/page.tsx`, `src/app/(public)/blog/tag/[slug]/page.tsx`, `src/app/(public)/guides/[slug]/page.tsx`

## 1. Blog & Guides Landing Architecture

- **Editorial Header:** `max-w-[1280px]` container with warm Ivory Creme hero, Burgundy Prime micro-badge (`REAL ESTATE JOURNAL` / `PROPERTY PLAYBOOKS`), Deep Slate `<h1>`, and inline search input.
- **Rectangular Category Filter Tabs:** Unified `rounded-lg` topic filters (`All Topics`, `Home Buying`, `Renting & Co-Living`, `Home Loans & Finance`, `Property Documentation`, `Commercial Real Estate`, `Property Investment`) with exact live counts and Burgundy Prime active styling.
- **Honest Spotlight Card:** Displays `"Featured Insight"` **only** when `featuredArticle.isFeatured === true`, otherwise honestly displays `"Latest Insight"` — eliminating fabricated featured designations. Paired with `16:10` architectural cover imagery, reading time, publication date, author desk credit, and Burgundy Prime `Read Full Article` button.
- **Article & Playbook Grids:** Clean 3-column desktop / 2-column tablet / 1-column mobile cards with `16:10` cover frames, consistent `hover:border-primary/40` and Burgundy Prime `Read Article ->` / `Open Playbook ->` actions, plus topic tag navigation and pagination.

## 2. Article Reading Template (`/blog/[slug]`, `/guides/[slug]`, `/help/[slug]`)

- **Readable Typography & Structure:** Hero breadcrumbs, category badge, Deep Slate `<h1>`, reading time, published & last-reviewed dates, optional `Editorial Reference` tag, and wide `16:9` cover frame.
- **Two-Column Desktop Workspace (`max-w-[1280px]`):**
  - **Main Reading Column:** `Key Takeaways` box (`border-l-4 border-l-primary bg-warm/65`), structured `EditorialBlocksRenderer` supporting H2/H3 section headings with slugified anchor IDs, readable `15px–16px` body prose (`break-words` overflow protection), responsive comparison tables with Ivory Creme headers, info/tip callouts, verification checklists, and inline Deep Slate CTA cards (`Open Area Converter ->`), followed by topic tags and persisted helpfulness feedback (`POST /api/website/help-feedback`).
  - **Sticky Right Sidebar:** Interactive `On This Page` (`ArticleTableOfContents`) with Burgundy active highlight, `Property Planning Tools` quick links (`/resources/emi-calculator`, `/resources/affordability-calculator`, `/resources/area-converter`, `/resources/rental-yield-calculator`), and a Deep Slate `Explore Active Listings Across India` conversion card.
  - **Related Reading:** Matched editorial cards at article close.

## 3. SEO Metadata Cleanup

Eliminated duplicate `| property25 | property25` suffixes in `generateMetadata()` across `/blog/[slug]`, `/blog/category/[slug]`, `/blog/tag/[slug]`, `/guides/[slug]`, and `/help/[slug]` while preserving existing JSON-LD `Article` structured data and canonical URLs.

## 4. Verification Evidence

- Desktop before/after: `screenshots/before-after/baseline-blog-1440.png` -> `screenshots/before-after/after-blog-1440.png`, `screenshots/before-after/baseline-article-1440.png` -> `screenshots/before-after/after-article-1440.png`
- Guides: `screenshots/desktop/guides.png`
- Tablet & Mobile: `screenshots/tablet/blog-768.png`, `screenshots/mobile/blog-390.png`, `screenshots/mobile/article-detail-390.png`.
