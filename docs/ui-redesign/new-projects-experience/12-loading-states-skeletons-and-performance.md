# 12 — Loading States, Skeletons & Performance

## Instant Navigation Feedback
- Wired `startNavigationProgress()` (`@/components/loading/navigation-progress`) into:
  - `ProjectListCard` and `ProjectGridCard` links (`View Project`, title, cover media, developer links, locality links)
  - `ProjectsDirectoryWorkspace` filter submissions, BHK/RERA toggles, sort changes, reset actions, and pagination
  - `DeveloperCard` profile and project directory links
  - `ProjectDetailClient` and `ProjectConfigurationsSection` outgoing links (`View Unit`, developer profile, city explorer, related projects)

## Dedicated Route Skeletons (All `max-w-[1360px]`, `aria-busy="true"`, `motion-reduce:animate-none`)
- `src/app/(public)/projects/loading.tsx`: Editorial hero + filter console + 3 horizontal project card skeletons.
- `src/app/(public)/projects/[slug]/loading.tsx`: Breadcrumb + identity header + `8 + 4` architectural gallery mosaic + `8 + 4` content rail & sticky enquiry desk skeleton.
- `src/app/(public)/developers/loading.tsx`: Editorial hero + search bar + 6-card developer grid skeleton.
- `src/app/(public)/developers/[slug]/loading.tsx`: Organization header card + portfolio list card skeletons.

## Production Bundle Sizes (Verified via `next build`)
| Route | Route JS | First Load JS |
|---|---:|---:|
| `/projects` | 13.8 kB | 179 kB |
| `/projects/[slug]` | 3.11 kB | 199 kB |
| `/developers` | 9.04 kB | 135 kB |
| `/developers/[slug]` | 6.96 kB | 165 kB |
| Shared baseline | — | 103 kB |
