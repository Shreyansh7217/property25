# Property25 quality and release standards

Apply these proposed standards to redesigned public routes, including functional states and shared components used by private dashboards. The Phase 01 baseline included source, archived captures, type checking and lint. The thresholds below are release targets for future implementation. [Baseline](04-ui-ux-audit.md), [functional checklist](09-functional-preservation-checklist.md).

## Accessibility target

Target WCAG 2.2 AA. Combine automated checks with keyboard and assistive technology review on actual route and state combinations. [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/).

| Area | Acceptance standard |
| --- | --- |
| Structure and navigation | One main landmark, logical headings, named navigation regions, meaningfully named links and consistent page titles. Public shell includes a working skip link. Announce count, status and errors without moving focus unnecessarily. |
| Contrast and meaning | At least 4.5:1 for normal text and 3:1 for large text. Essential non-text boundaries and focus indicators remain distinguishable at 3:1 where the criterion applies. Status uses visible words and appropriate semantics. Test overlays on representative photographs. |
| Keyboard and focus | Complete search, filter, sort, card actions, gallery, compare, form submission and exit without pointer. Visible focus remains in viewport under sticky headers, mobile CTA, trays and keyboard. Hover interactions have keyboard equivalents. |
| Control targets and reflow | Product target is 44×44 CSS px for common touch interactions. WCAG 2.2 AA target minimum is 24×24 CSS px with defined exceptions, including spacing. Test at 320 CSS px and 200% text resize. At 400% zoom, content reflows with a scoped region for genuinely two-dimensional tables or maps. |
| Form fields and account flows | Persistent text labels, explicit units, autocomplete hints, error identification and correction guidance. Keep values on submit failure. Accept password managers and pasted verification codes. Meet Accessible Authentication and Redundant Entry where applicable. |
| Menus, comboboxes and overlays | Keyboard arrows, Esc, state names and focus return match the selected ARIA pattern. A modal traps focus only while open. The map has an equivalent list for discovery. [APG Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), [APG Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/). |
| Media and motion | Listing photos use meaningful alt text when they convey content. Decorative image treatment has an empty alt or CSS presentation. Gallery controls are named and images open with an appropriate dialog title. Respect `prefers-reduced-motion`. [APG Carousel](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/). |
| Manual assistive tech | On at least one desktop and one mobile assistive stack, verify accessible name/state and announcement for location suggestions, focus return, favourite, comparison updates, form errors and confirmation. Record specific browser, viewport and assistive technology. |

## Responsive and visual coverage

| Width | Required review |
| ---: | --- |
| 360 / 390 | Header, search, type chip overflow, multi-line locality, first result, filter sheet, iOS/Android safe areas, on-screen keyboard and sticky detail/contact. |
| 768 | Tablet header and filter transition, useful city/card density, long inputs and modal heights. |
| 1024 | Compact-to-desktop nav, list/filter/sidebar arrangement, no truncated control labels, compare table within its region. |
| 1280 / 1440 | Shared max widths and alignment, image crop and gallery, price and specs, detail and search sticky behavior. |
| 1920 | Container cap and content hierarchy. Header spacing and wide hero imagery stay coherent. |

For every major template review empty, loading, error, restricted, and data-rich states. Include long names and reference labels, high ₹ values, one/no/multiple photos, limited inventory, unknown locations and protected media. Check orientation, native zoom and long text on Chromium, Firefox and WebKit with representative mobile Safari and Android Chrome behavior. Document known browser-specific differences. Page-level overflow has no unintended width gain. Locally scrollable content remains reachable and obvious.

Use visual snapshots after unit and functional passes. Capture stable fixtures with their route, width, theme, role, content state and browser. Compare normal, focus, busy, error, lock and responsive cards. Token/style review covers contrast pairs, rounding, typography, spacing, property price/area format, appropriate actions and icon names. Avoid releasing purely decorative notices, fabricated data or dead CTAs. [Design system](05-design-direction.md).

## Performance thresholds and evidence

| Metric | Target | How to verify |
| --- | ---: | --- |
| Largest Contentful Paint (LCP) | ≤ 2.5 s | Field p75 on mobile and desktop. Test the likely hero or first useful photo in lab traces on cold cache. |
| Interaction to Next Paint (INP) | ≤ 200 ms | Field p75. Record real query selection, filter apply, gallery and compare interactions in lab traces for diagnosis. |
| Cumulative Layout Shift (CLS) | ≤ 0.1 | Field p75. Compare pre/post content change and catch unreserved image, font, skeleton and sticky CTA shifts in lab. |

Report Core Web Vitals at the 75th percentile where there is enough representative traffic, segmented by device and route family when sample sizes support it. Vercel/production builds, mobile throttling and multiple run samples inform lab diagnosis. Use Lighthouse or equivalent for repeatable lab comparisons. Lab TBT helps identify blocked main thread, and field INP documents real interaction outcomes. Record sample, profile, deployed revision, route and time window. Thin or absent traffic receives a documented pending field result with a lab baseline. [Core Web Vitals definitions and thresholds](https://web.dev/articles/vitals).

| Optimization | Repository starting point and release check |
| --- | --- |
| Images | `next/image` supports responsive `sizes` and AVIF/WebP for allowlisted sources. Measure actual loaded dimensions and transferred bytes at mobile/desktop. Prioritize the actual LCP asset and lazy-load below fold. Keep authenticated handlers, approved cache policy and layout reservations. Audit hero/video and repeated inventory imagery. [Next.js 15 Image documentation](https://nextjs.org/docs/15/app/api-reference/components/image). |
| Fonts | Keep local Inter/Manrope variable fonts and fallback metrics. Record transferred font bytes and first render. Subset only if script, currency and font licenses allow it. |
| Render and data | Public layout is dynamic. Measure server latency, cache hits and query fan-out first. Tag-aware caching stays scoped to publish/invalidations and public data. Profile map, contact, filter and large client-side controls. [Next.js 15 caching](https://nextjs.org/docs/15/app/guides/caching). |
| Interaction | Favor Server Components and defer heavy gallery/map code to use. Debounce and cancel stale search/suggestion requests. Measure client JS for home, both search results routes and detail against the approved baseline. Escalate unexplained route bundle growth. |
| Stability | Reserve card/media/skeleton size and keep active focus visible on arrival or update. Cancel stale responses and keep user input across recoverable errors. |
| Observability | Existing `WebVitalsReporter` posts to the monitoring endpoint in configured conditions. Verify coverage, dimensions, sampling, consent and redaction before adopting it as a field source. Run comparison over equivalent cohorts. [Reporter source](../../src/components/monitoring/web-vitals-reporter.tsx). |

## Testing sequence and release evidence

1. Freeze the source route/query/role baseline and approved fixture inventory. Run typecheck, lint and the relevant repository unit/integration suites on the supported Node 22 runtime. Keep production integrations out of staging test actions.
2. Run UI and end-to-end cases through the [Hercules skill](../../.agents/skills/hercules-test/SKILL.md). Check environment once, use explicit visible action labels and expectations, poll result, read failures and rerun failed steps after fixes. Use the documented CLI only where MCP is unavailable. Capture reflow, focus, a11y and visual evidence in addition to positive journeys. Existing Playwright specs remain useful as contract/fixture references.
3. Verify each touched item in the [preservation checklist](09-functional-preservation-checklist.md), including mode and role combinations, SEO route status, approved content and every changed public entry point. Use end-to-end assertions for request idempotency, successful redirects and adverse paths on test data. Record checks that cannot run and the owner of each approval.
4. Review responsive and accessibility findings with the release team. Fix critical user-path regressions, critical accessibility failures, inaccurate trust labels and exposed restricted data before release. Measure lab deltas, confirm targets where field data exists and ask product to accept any documented remaining release risk.

Phase 01 tooling status is documented in the [technical audit](01-codebase-audit.md). Typecheck and lint passed. The selected Vitest command stopped at native Rollup module loading under local macOS policy before cases executed. The configured Hercules executable was unavailable and the browser host was unreachable. Restore Hercules and run `hercules doctor` before fresh browser acceptance tests. Archived manifest numbers serve layout triage. No live feature certification, WCAG conformance claim, field benchmark or production release decision follows from this audit.
