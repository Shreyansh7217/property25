# Navigation Management & Redirect Architecture

## 1. Header & Footer Navigation (`src/lib/constants/navigation.ts`)
- `PRIMARY_HEADER_NAVIGATION`: Serves top-level marketplace links (`Buy`, `Rent`, `Projects`, `Commercial`, `Plots`, `Property Services`, `Insights`).
- `FOOTER_COLUMNS`: Organizes 23 live links across 5 structured columns (`Explore`, `Company`, `Services`, `Help`, `Legal`), ensuring zero dead `#` anchors and full coverage of all Prompt 15 corporate, role-landing, editorial, calculator, support, and policy routes.

## 2. Safe URL Redirects (`CmsRedirect` & `src/modules/website/service.ts`)
- Stored in PostgreSQL (`CmsRedirect`) with seed fallback (`SEED_CMS_REDIRECTS`):
  - `/about-us` → `/about` (`308`)
  - `/contact-us` → `/contact` (`308`)
  - `/terms` → `/terms-and-conditions` (`308`)
  - `/privacy` → `/privacy-policy` (`308`)
  - `/emi-calculator` → `/resources/emi-calculator` (`308`)
- `cmsRedirectInputSchema` and `upsertAdminCmsRedirect` enforce:
  - No self-redirects (`sourcePath === destinationPath`).
  - No 2-hop redirect cycles (`A -> B -> A`).
  - Protected application namespaces (`/api`, `/admin`, `/dashboard`, `/login`, `/register`, `/search`, `/property`, `/post-property`, `/_next`) can never be overridden.
