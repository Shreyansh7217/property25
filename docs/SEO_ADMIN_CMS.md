# Technical SEO Admin & CMS Studio Guide (Super Prompt 18)

## 1. Admin Routes
- **`/admin/seo`** (`src/app/admin/seo/page.tsx`):
  - Live database-driven Technical SEO Audit (published CMS pages, active properties, missing meta descriptions, duplicate titles, redirect health, and JSON-LD schema validation).
  - Honest Google Search Console connection status banner (never fabricates rankings or SEO scores).
- **`/admin/website/seo`** (`src/app/admin/website/seo/page.tsx`):
  - Global SEO & Indexing CMS (`SeoGlobalConfig`) with Save Draft, Publish Live, Revision History, and Rollback.
  - Dynamic Property, Category, City, and Locality template editor with live Google SERP snippet preview.
  - City & Category SEO Overrides (`SeoLocationMetadata`) editor.
  - Safe Redirects manager with cycle detection and protected-route guards.
