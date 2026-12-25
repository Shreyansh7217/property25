# 03 — New Projects Architecture & Route Map

## Public Routes Redesigned
| Route | Page File | Loading File | Error / Not-Found |
|---|---|---|---|
| `/projects` | `src/app/(public)/projects/page.tsx` | `src/app/(public)/projects/loading.tsx` | `src/app/(public)/projects/error.tsx` |
| `/projects/[slug]` | `src/app/(public)/projects/[slug]/page.tsx` | `src/app/(public)/projects/[slug]/loading.tsx` | `src/app/(public)/projects/[slug]/error.tsx`, `not-found.tsx` |
| `/developers` | `src/app/(public)/developers/page.tsx` | `src/app/(public)/developers/loading.tsx` | Inherited public error boundary |
| `/developers/[slug]` | `src/app/(public)/developers/[slug]/page.tsx` | `src/app/(public)/developers/[slug]/loading.tsx` | `src/app/(public)/developers/[slug]/not-found.tsx` |

## Reusable Component Architecture
- `src/components/discovery/project-and-developer-ui.tsx`: `ProjectListCard`, `ProjectGridCard`, `FeaturedProjectCarousel`, `ProjectConfigurationPreview`, `ProjectFilterBar`, `DeveloperCard`, `DeveloperDirectory`, `SocietyCard`.
- `src/components/projects/projects-directory-workspace.tsx`: URL-synced filter bar, BHK/RERA chips, sort/view mode bar, active filter chips, pagination, context-aware empty states, and Radix mobile filter bottom sheet.
- `src/components/projects/developer-project-inventory.tsx`: Stage-filterable (`All`, `Ready to Move`, `Under Construction`, `New Launch`) developer project portfolio with List/Grid toggle.
- `src/components/projects/project-detail-client.tsx`: Complete `/projects/[slug]` orchestrator linking identity header, share action, media gallery, sticky section nav, configurations, floor plans, inline `PropertyEMICalculator`, towers, amenities, construction timeline, RERA, documents, locality, developer card, and sticky contact desk.
- `src/components/projects/project-gallery-lightbox.tsx`: Media category tabs, architectural mosaic, Radix fullscreen photo lightbox, and Radix on-demand video walkthrough modal.
- `src/components/projects/project-configurations-and-plans.tsx`: Configuration matrix (desktop table + mobile cards), Radix floor plan zoom/cycling viewer, and towers overview.
- `src/components/projects/project-trust-sections.tsx`: `ProjectSectionNav` (`IntersectionObserver`), `ProjectOverviewGrid`, `ProjectAmenitiesSection`, `ProjectConstructionSection`, `ProjectReraSection`, `ProjectDocumentsSection`.
- `src/components/projects/project-contact-panel.tsx`: Direct developer enquiry, site visit (IST quick slots), callback, and brochure request desk + Radix mobile bottom sheet + auto-hiding mobile sticky bar.
- `src/components/projects/project-compare-ready.tsx`: `ProjectComparisonTable` and `SocietyProfileSummary` aligned to Property25 brand tokens.
