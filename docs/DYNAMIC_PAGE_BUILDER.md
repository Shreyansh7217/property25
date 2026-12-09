# Dynamic Page Builder CMS Architecture

## 1. Overview
The BhumiSetu Dynamic Page Builder (`/admin/website/pages`, `/admin/website/pages/new`, `/admin/website/pages/[id]`) enables authorized CMS administrators (`admin:manage_cms_content`) to create, edit, reorder, preview, publish, unpublish, and restore revisions of website pages without code changes.

## 2. Three-Panel Studio Layout (`src/components/admin/page-builder-studio.tsx`)
1. **Left Panel**:
   - Page selector across all corporate, role-landing, legal, and custom CMS pages.
   - Section stack manager with Up/Down reordering, section duplication, visibility toggle (`isEnabled`), deletion, and a 16+ template library.
2. **Center Panel**:
   - Schema-validated section payload editor.
   - Live Visual Preview mode rendering `<CmsDynamicPageRenderer />` directly inside the studio.
   - Safe URL Redirects manager (`/api/admin/cms/redirects`).
3. **Right Panel**:
   - Page metadata & SEO controls (`title`, `slug`, `seoTitle`, `seoDescription`, `noIndex`).
   - Draft / Publish / Unpublish actions with optimistic concurrency (`expectedVersion`).
   - Revision history list with 1-click restore.

## 3. Reserved Path Protection
`RESERVED_CMS_PAGE_SLUGS` in `src/validations/cms.ts` prevents custom CMS pages from colliding with core application namespaces (`search`, `admin`, `api`, `property`, `properties`, `post-property`, `dashboard`, `login`, `register`, `blog`, `guides`, `help`, `faq`, `support`, `contact`, `report-listing`, `resources`).
