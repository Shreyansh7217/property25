# Search Filters, Presets & Search Page CMS Admin Guide

## 1. Configuring Scope Filters (`/admin/search/filters`)

- **Access Permission**: Requires `admin:manage_search` (`ADMIN` or `SUPER_ADMIN`).
- **3-Panel Studio Workflow**:
  1. **Filter Scope (Left)**: Choose Listing Purpose (`BUY`, `RENT`, `LEASE`), Property Category, and optional Property Subtype (`__ALL__` edits the category-level default, e.g. `BUY:residential:*`).
  2. **Filter Groups & Ordering (Center)**: Reorder enabled groups with Up/Down arrows (`displayOrder`), enable/disable specific filters, or toggle whether a group renders immediately in the basic sidebar (`isVisibleInBasic`) vs behind **Show More Advanced Filters**.
  3. **Settings & Quick-Select Builder (Right)**: Customize `displayLabel`, tooltip `helpText`, `controlType`, expanded-by-default behavior, and INR/area quick-select brackets (`quickSelectRanges`).
- **Draft vs Publish Guarantee**:
  - Clicking **Save Draft** (`PUT /api/admin/search/filters`) writes edits strictly to `draftConfigJson` (`hasUnpublishedDraft = true`, or `isPublished = false` for newly created scope rows) and logs `DRAFT_SAVED` + `AuditLog`.
  - Public search (`/properties`, `GET /api/search/filters`, `GET /api/search/properties`) continues reading published columns only (`isPublished = true`) until an administrator clicks **Publish Live** (`POST /api/admin/search/filters/publish`).

## 2. Managing Quick Search Presets (`/admin/search/filters` -> Quick Presets tab)

- Presets appear in the quick-filter strip at the top of `/properties` (`GET /api/search/presets`).
- Admins can create presets with validated slugs, icons, purpose/category/subtype metadata, and JSON `filterParamsJson`, toggle `isEnabled` / `isPublished`, or delete obsolete presets.

## 3. Search Page Editorial & SEO CMS (`/admin/website/search` & `/admin/cms`)

- Manages CMS page slug `search-page` using section type `SEARCH_PAGE_CONFIG` plus `FAQ`.
- Controls heading template (`{purpose} {type} in {location}`), intro copy, curated architectural banner/OG photography from `/images/...`, empty-state title/guidance, bottom CTA card, FAQ blocks, and visibility switches (`showBanner`, `showFieldReadinessPanel`, `showHelpSection`, `showCta`).
- Supports full Draft -> Publish workflow and revalidates `/properties` on publish.
