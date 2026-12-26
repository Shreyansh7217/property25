# Property25 — SEO audit

26 December 2026. Tested on a local production build with invented fixture data. Nothing here was tested on the live site, committed or deployed.

**239 addresses crawled: no problem on any page listed in the sitemap.**

| Item | Result |
|---|---|
| Title, description, one main heading | present on every page in the sitemap |
| Canonical address | every indexable page |
| Sitemap | only pages that may be indexed; cities with nothing to show are left out |
| Robots file | blocks API, admin, dashboards, account and sign-in pages |
| Private pages (`/saved`, `/my-enquiries`, dashboards) | `noindex` or blocked in the robots file |
| Results with extra filters, and pages 2 onward | `noindex`, pointing to the plain page |
| Structured data | organisation, breadcrumbs, listing, place and project, from real records. No ratings or reviews |
| Sharing picture | new brand, 1200 × 630 |

## Fixed in this phase

Doubled site name in titles, equal titles for rent and sale in a city, wrong canonical on CMS pages, empty cities in the sitemap, and "verified" claims in search descriptions.

## Open

| Item | Severity |
|---|---|
| An unknown property, city, project or builder answers with status 200, a "not found" message and `noindex`. Unknown top-level addresses give a proper 404 | P3 |
| Listings of the same type in the same locality share a title. Adding the building name or area would help | P3 |
| `/guides/how-to-post-and-verify-your-property-on-bhumisetu` carries an earlier brand. Rename it in the admin and add a redirect | P3 |
| Search Console and live indexing | not checked |
