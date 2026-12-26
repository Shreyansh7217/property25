# Performance root cause register

26 December 2026. Fixes are in the working tree, verified locally, **not committed and not deployed**. Measurements: [before/after matrix](PERFORMANCE_BEFORE_AFTER_MATRIX.md).

## Fixed

| # | Root cause | Evidence | Affected | Fix |
|---|---|---|---|---|
| 1 | **Every signed-in request downloaded all accounts.** The data layer loads whole collections and filters in memory. Accounts, sessions, roles and organisations are never cached, so one sign-in check read all of them. | 4.2 MB read per signed-in page with 3,000 accounts; grows with each new user | [mongoose-adapter.ts](src/lib/db/mongoose-adapter.ts) | Lookups by a known key now read only the matching records. The existing matcher still decides the result. |
| 2 | **Every public listing query downloaded all accounts** to check that each owner is active. | 970 KB read per guest page, same data | Same file; called through `buildPublicActivePropertyWhere` | The owners and organisations of the candidate listings are read together in one query. |
| 3 | **Every recorded property view emptied the whole shared cache.** Any finished transaction cleared all of it. | Next visitor reloaded cities, property types, media and listings (8.6 MB per signed-in detail view) | Same file, `withMongoTransaction` | Only collections the transaction wrote are dropped. |
| 4 | **One visitor a minute waited for the city directory to reload.** | First page after 60 s: 430–488 ms | Same file | The loaded copy keeps answering, for up to 5 minutes, while one reload runs. |
| 5 | **React discarded server-rendered pages at random** (error #418), then rendered them again in the browser. React resumes a paused element one level too deep when page data is still streaming. Fixed by React upstream, but only shipped in Next 16. | 8 of 120 loads; instrumented React named the element each time | Any page; React inside Next 15.5 | [react-hydration-replay-fix.cjs](scripts/webpack/react-hydration-replay-fix.cjs) applies React's own correction while bundling. It does nothing if the source is not exactly the affected code. |
| 6 | **Favicon of 246 KB, downloaded twice per visit**: a large picture inside an SVG. | Network log of every page | [icon.svg](src/app/icon.svg) | Same artwork at icon size: 19 KB |
| 7 | **Header logo of 184 KB** shown at about 36 px, competing with the hero image. | Network log | [brand.ts](src/lib/constants/brand.ts) | 256 px copy: 16 KB. The original file is kept. |
| 8 | **1.04 MB of uncompressed TTF fonts** preloaded on every page. | 529 KB transferred | [layout.tsx](src/app/layout.tsx) | WOFF2, limited to the weights in use: 176 KB. Every character used in the source is still covered. |
| 9 | **The largest image was lazy-loaded** on `/cities`, `/categories`, `/guides` and project search. | LCP element had `loading="lazy"` | City, category, project and editorial components | The first image loads at once. The rest stay lazy. |
| 10 | **Article covers were served as full-size JPEGs.** | Plain `<img>` tags | [editorial-hub-views.tsx](src/components/website/editorial-hub-views.tsx) | Resized AVIF or WebP. Fixed proportions also prevent layout shift. |
| 11 | **Layout queries ran one after another**, including a database write on every signed-in page view. | Six sequential waits | [(public)/layout.tsx](<src/app/(public)/layout.tsx>) | Reads run together. The write happens after the page is sent. |
| 12 | **The city list was rebuilt from the full directory** for every page. | Uncached call in the layout | [cached-directory.ts](src/modules/locations/cached-directory.ts) | Cached for 5 minutes. Failed reads are not cached. |
| 13 | **The registration dialog loaded on every page.** | In the shared layout bundle | [early-access-prompt.tsx](src/components/auth/early-access-prompt.tsx) | Loads when the browser is idle. A click before then still opens it. |
| 14 | **Resized images were kept for only 60 seconds** by the image optimizer. | `minimumCacheTTL` not set | [next.config.ts](next.config.ts) | 4 hours, the default in Next 16. |
| 15 | **A 4.1 MB listing photo**, which also contained the phone's **GPS position**. | File metadata | `public/images/properties/lodha-world-towers.jpg` | 298 KB, metadata removed. The original is still in Git history. |

## Open

| # | Root cause | Why it is not fixed here |
|---|---|---|
| A | **Cold start on Vercel: 3.4 s** for the first visitor after idle time. | Local profiling puts the app's own share at about 0.8 s, of which about 0.3 s is a step Vercel does not run. The rest is most likely function boot and the first database connection, which only Vercel's own logs can confirm. Keeping an instance warm is a hosting change and needs your approval. |
| B | **Public pages cannot be cached at the edge**: the header shows account state, so each page is rendered per visitor. | Needs the header's account area moved to the browser. That is a larger change to signed-in behaviour. |
| C | **Other collections are still loaded whole**, including the view history that grows with every visit. | Needs database-side queries across the data layer. Do this before listings reach the thousands. |
| D | Large homepage HTML (about 460 KB, 99 KB compressed). | Mostly the content of 16 sections and their streaming data. |
| E | Tailwind stylesheet: 78% unused on the homepage (34 KB compressed). | It covers the whole product, dashboards included. Splitting it risks style regressions for a small gain. |

## Checked and healthy

- `/api/locations/suggest` is cached by Vercel's edge: 2.99 s on the first request, 0.10 s after.
- The homepage, results page and property page do not load the map, chart, payment or animation libraries.
- Search input is debounced, and stale requests are cancelled.
