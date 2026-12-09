# BhumiSetu Real Estate Blog & Guides Architecture

## 1. Data Model (`prisma/schema.prisma`)
- `ContentCategory`: Categorizes `BLOG`, `GUIDE`, and `HELP` entries (`contentType`, `name`, `slug`, `description`, `icon`, `displayOrder`, `isVisible`).
- `ContentTag`: Reusable topic tags (`name`, `slug`) linked via `EditorialArticleTag`.
- `EditorialArticle`: Stores `contentType` (`BLOG` | `GUIDE` | `HELP`), `slug`, `title`, `excerpt`, `summary`, `structuredBlocks` (JSON array of schema-validated `EditorialBlockInput` items), `coverImageUrl`, `readingTimeMinutes`, `status` (`DRAFT` | `PUBLISHED` | `ARCHIVED`), `isFeatured`, `isDemoContent`, `helpfulCount`, `notHelpfulCount`, SEO fields, and `version`.
- `EditorialRevision`: Immutable revision snapshots recorded on creation, draft updates, publishing, and archiving.

## 2. Structured Block Renderer (`src/components/website/editorial-blocks-renderer.tsx`)
Instead of storing raw unsafe HTML strings, every article stores typed blocks (`heading`, `paragraph`, `list`, `quote`, `callout`, `checklist`, `table`, `image`, `cta`) validated by `editorialBlockSchema` and rendered by `EditorialBlocksRenderer` with automatic Table of Contents extraction (`extractArticleTableOfContents`).

## 3. Slug Changes & Automatic Redirects
When a published `BLOG`, `GUIDE`, or `HELP` article's slug is updated via `updateAdminEditorialArticle`, the service automatically records a permanent `308` `CmsRedirect` from the previous `/blog/[old-slug]` (or `/guides/[old-slug]` / `/help/[old-slug]`) path to the new slug.
