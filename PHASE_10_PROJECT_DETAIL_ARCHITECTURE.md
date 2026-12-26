# Phase 10 — Project detail architecture

For developers.

| Section | File |
|---|---|
| Page and contact panel | [project-detail-client.tsx](src/components/projects/project-detail-client.tsx), [project-contact-panel.tsx](src/components/projects/project-contact-panel.tsx) |
| Home sizes, prices, floor plans, towers | [project-configurations-and-plans.tsx](src/components/projects/project-configurations-and-plans.tsx) |
| Facts, amenities, construction, RERA, documents | [project-trust-sections.tsx](src/components/projects/project-trust-sections.tsx) |

- Sections without records are not rendered.
- Plot area is shown as plot area. It used to be passed on as super built-up area.
- Listings inside a project use the shared card and the same photo rules.
- Visit times are Indian time wherever the visitor is.
