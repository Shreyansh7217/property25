# Property25 technical audit

**Verified baseline · 11 December 2026 · commit `444f751`.** Repository inventory used tracked paths, locked package metadata and source inspection across web entry points, components, domain services, models, web/mobile configuration, scripts and test infrastructure. Source declarations establish capability. Deployed availability depends on policy, configuration and data. The earlier workspace draft is retained at the end of this file for provenance. Use the verified baseline and cross-references below for current decisions.

## Technical stack and scope

| Area | Findings and source |
| --- | --- |
| Web | Next.js **15.5.29** App Router, React/React DOM **19.3.1** from the lockfile, TypeScript **5.9.3**. Shared Server Components and client boundaries. TypeScript strict checks and path aliases. [Manifest](../../package.json), [TypeScript configuration](../../tsconfig.json). |
| Toolchain | npm lockfile v3, Node **22.x** declared for deployment, CI and `.nvmrc`. Active local toolchain Node **20.20.2** and npm **10.8.2**. Tests should be repeated on the supported runtime. [Lockfile](../../package-lock.json), [runtime declaration](../../.nvmrc). |
| Styling | Tailwind CSS **3.4.19**, PostCSS, Autoprefixer and `tailwindcss-animate`. `components.json` describes local shadcn-style Radix wrappers with CSS variables. CVA, `clsx` and `tailwind-merge` implement variants and composition. [Tailwind](../../tailwind.config.ts), [shadcn configuration](../../components.json). |
| Typeface, icons and motion | Self-hosted Inter and Manrope variable fonts via `next/font/local`, with OFL files alongside the fonts. Lucide React **0.475.0** provides iconography. Motion **12.43.0** is declared and locked. A static import search found no Motion imports in `src` or `scripts`. Local CSS transitions and reduced-motion behavior already exist. [Root layout](../../src/app/layout.tsx), [global CSS](../../src/styles/globals.css). |
| Backend | Modular Next monolith. 40 domain directories in `src/modules`, Route Handlers for HTTP clients and server components calling services directly. MongoDB via Mongoose **9.12.3** behind a Prisma-shaped adapter and schema metadata. The application imports `prisma`, which is the adapter singleton. [Modules](../../src/modules), [database client](../../src/lib/db/client.ts), [model registry](../../src/models/registry.ts). |
| Public UI routing | App Router groups public pages in `(public)`. Six layouts include root, public, dashboard, broker, builder and admin. Counts show 221 `page.tsx` patterns and 342 `route.ts` handlers, with 340 under `/api` and two app-association paths. Segment error/loading and metadata are separate. [Complete route register](02-route-inventory.md). |
| State | React hooks/local state, URL-query state for search, browser storage for recent searches/view mode and compare, React compare context and account APIs for persisted saves. Server loaders and tag invalidation back shared public cache. The separate mobile app uses TanStack Query. [Compare context](../../src/components/compare/compare-context.tsx), [cache helpers](../../src/lib/cache/public-cache.ts). |
| Forms | Controlled client forms and server validation with Zod **3.25.76**. 25 tracked files under `src/validations`. Dedicated validation for auth, search, taxonomy, enquiries, CMS, upload and posting. Domain services apply permissions, validation and retry/idempotency as applicable. [Validation source](../../src/validations), [posting wizard](../../src/components/posting/property-posting-wizard.tsx). |
| Auth and permissions | Session/cookie/CSRF layer, email-password account flows and Firebase Google integration. Phone save or OTP depends on account context. Twelve platform roles including Guest and five organization roles. App launcher, billing/loans/societies/market feature gates and resource-level checks affect availability. [Auth](../../src/lib/auth), [account role types](../../src/types/index.ts), [launch mode](../../src/lib/config/launch-mode.ts). |
| Integrations | Firebase **13.4.0**, Razorpay **2.9.8**, Resend email and local development capture, a Brevo SMS/OTP adapter, Cloudinary/S3/local media, Leaflet **1.9.4** and Supercluster **9.1.0**, configured map tiles and WhatsApp/CRM modules. Configuration and service presence do not establish live readiness. [Auth services](../../src/modules/auth), [messaging and CRM modules](../../src/modules), [media provider code](../../src/modules/media/providers.ts), [map provider](../../src/lib/maps/provider-config.ts). |
| Mobile | Separate Expo **54** / React Native **0.81.5** package with Expo Router, React Query, secure storage, maps and notification dependencies. Uses web API and app association contracts. Mobile visual redesign is outside the public web phase. [Mobile manifest](../../mobile/package.json), [app routes](../../mobile/app). |
| Deploy and operations | Vercel `bom1` region, `npm ci`, Next production build, API max duration and scheduled notification/CRM jobs. Dockerfile uses Node 22 Alpine with a Next build/start path. CI runs environment validation, an ephemeral Mongo replica set, typecheck, lint, Vitest and build. Health, CSP reporting and Web Vitals endpoints exist. [Vercel](../../vercel.json), [Dockerfile](../../Dockerfile), [CI workflow](../../.github/workflows/ci-and-staging.yml). |

The 27 runtime and 21 development dependencies are enumerated in the manifest and resolved in the lockfile. Radix wrappers cover avatar, checkbox, dialog, dropdown, label dependency, radio, select, separator, slot, tabs, toast and tooltip. Dev tooling includes Vitest **3.2.7**, Testing Library, jsdom, Playwright **1.65.1**, ESLint and `mongodb-memory-server`. Lock metadata marks ESLint **9.39.5** and the `whatwg-encoding` **3.1.1** transitive package deprecated. Handle lifecycle changes through an independent toolchain task. No fresh vulnerability scan was performed for this verification. [Manifest](../../package.json), [lockfile](../../package-lock.json).

| Reproducible measure | Count and interpretation |
| --- | --- |
| Tracked project paths at audit start | 1,616. Includes web/mobile code, source assets, location data, scripts, configuration and previous audits. |
| `src` TypeScript files | 539 `.tsx` and 600 `.ts`. 215 `.tsx` files carry a `use client` directive. File counts do not measure shipped JS. |
| Reusable component module proxy | **255 tracked files** in `src/components`, including 253 `.tsx` and two `.ts` across 33 folders. Includes domain components, helpers and multiple exports per file. **22 modules** are under `src/components/ui`. |
| Test code | 94 Vitest-pattern test files within 96 tracked `tests/` files, 12 Playwright specs and 25 tracked Hercules case files. These are file counts. [Vitest](../../vitest.config.ts), [Playwright](../../playwright.config.ts), [Hercules cases](../../.hercules/cases). |

## Data and runtime flows

```mermaid
flowchart LR
    Public[Public App Router pages] --> Services[Domain services]
    Private[Dashboard and admin pages] --> Services
    Clients[Browser interactions and Expo] --> API[Next.js Route Handlers]
    API --> Services
    Services --> Adapter[Mongoose adapter]
    Adapter --> Mongo[(MongoDB)]
    Services --> Providers[Media, payments, messaging and map configuration]
```

| Flow | Source facts and redesign implications |
| --- | --- |
| Published website | Public layout gathers CMS navigation, settings, branding, cities and session. Public homepage reads featured/recent properties, active taxonomy, locations, projects and editorial/CMS sections. Public cache helpers use `unstable_cache` with tags and revalidation. Preserve publish, reorder, draft preview, safe fallbacks and invalidation. [Public layout](<../../src/app/(public)/layout.tsx>), [home](<../../src/app/(public)/page.tsx>), [cache](../../src/lib/cache/public-cache.ts). |
| Listing model | Mongoose property model is backed by schema metadata with indexing and related media, property history, amenities, projects/towers/units, saved listings and searches. `PropertySummary` supplies lifecycle/intent, price/rent, types, areas, location, media, lister attribution and review/promotion booleans. `PropertyDetailDto` includes media categories, dynamic specs and advertiser context. Preserve nullable and category-specific fields, including `carpetAreaSqft`, `plotAreaSqft`, `listerType` and `reraRegistrationNo` when genuinely present. [Property model exports](../../src/models/Property.ts), [summary types](../../src/types/index.ts), [detail types](../../src/types/property-detail.ts). |
| Search and location | `/search` resolves legacy query/intent and property/project services. Homepage hero sends projects to `/search` and other supported intents to `/properties` with purpose/category mappings. `/properties` runs scoped search, configuration-driven filters, geo query, bounds/geometry, sorting and page state. The client refreshes results and filter schema via `/api/search/*`. Typed autocomplete uses hierarchy/aliases, Indian location data, and `/api/locations/suggest`. `dbStatus` distinguishes connected, unconfigured and unreachable. [Hero navigation](../../src/components/search/hero-search.tsx), [advanced search modules](../../src/modules/search), [location service](../../src/modules/locations). |
| Media | `next.config.ts` permits AVIF/WebP plus permitted local/remote patterns and traces bundled image files used by authenticated delivery. Hero uses an optimized local image path and a separate remote-image path, with optional CMS video. Public feeds may render approved card imagery, while restricted photo categories and exact location are cleared in listing detail for ineligible viewers. Protected media is served through authorized routes and some public display records lack distinct inventory images. Preserve cache and access rules. [Next config](../../next.config.ts), [hero](../../src/components/home/hero-section.tsx), [protected detail service](../../src/modules/property-access/service.ts). |
| Account | Shared session service, credential/Google flows and return-path logic evaluate intended role, suspension and broker/owner conflicts. Viewer context can access after valid phone completion without OTP in the current design. Other qualifying flows can send and verify OTP. Buyer/tenant dashboard layout can redirect to browse or completion despite nested pages. Public-launch default gates parts of the account and dashboard ecosystem, with actual exceptions expressed in individual surfaces. [Destination resolver](../../src/modules/auth/destination.ts), [phone module](../../src/modules/accounts/phone.ts), [dashboard guard](../../src/app/dashboard/layout.tsx). |
| Lead and listing supply | Contact reveal is separately gated from enquiry. Guest rules and consent come from CRM settings. Enquiry creates listing-scoped lead/visit context. Viewing a detail can record analytics. Posting can create a launch-mode request or a guided role-specific draft, media upload, entitlement, moderation and publish flow where enabled. Checkout status and callbacks remain in the payment modules. [Enquiry service](../../src/modules/enquiries/service.ts), [appointments](../../src/modules/appointments/service.ts), [posting service](../../src/modules/properties/posting-service.ts), [listing payments](../../src/modules/listing-payments). |

## Design implementation findings

| Area | Current implementation and implication |
| --- | --- |
| Global tokens | Noir `#110D10`, merlot `#6B1D2F`, gold `#D4AF37`, cream/warm surfaces, border/semantic HSL tokens. Radius base `0.625rem`, named elevation, motion 140/200/320 ms, safe-area and z-index tokens, global reduced-motion. Typography utilities are richer than their use across screens. Sampled cards, detail and auth use direct variants and hard-coded colors or small sizes. [Global CSS](../../src/styles/globals.css), [visual audit](04-ui-ux-audit.md). |
| Responsive architecture | Tailwind default breakpoints remain `sm` 640, `md` 768, `lg` 1024, `xl` 1280 and `2xl` 1536. Container rule caps at 1320 in the named `2xl` treatment, while individual surfaces set custom max widths and grid variants. Mobile search and nav have different component branches from desktop. [Tailwind config](../../tailwind.config.ts), [viewport research](04-ui-ux-audit.md). |
| Reusable foundations | Local button/input/dialog/sheet/select/tabs/pagination/table/skeleton and status wrappers, `SectionHeading`, brand primitives, Lucide, Indian price formatters, large `PropertyCard` with four explicit variants. Reuse those in their normal entry points before adding UI frameworks. [UI primitives](../../src/components/ui), [card](../../src/components/property/property-card.tsx), [formatting](../../src/lib/utils/format.ts). |
| Overlap | Legacy and advanced search present different form/results hierarchy. `ProjectCard`, `ProjectGridCard` and `ProjectListCard` duplicate project surface decisions. Header uses CMS navigation plus fixed responsive/mega menu logic, and mobile/desktop contact affordances differ. Standardize shared presentation with contract-specific logic. [Search workspaces](../../src/components/search), [project UI](../../src/components/discovery/project-and-developer-ui.tsx), [navigation](../../src/components/navigation). |
| Runtime cost | 57 of 63 public pages and 211 of 221 total explicitly export `force-dynamic`. The public layout is dynamic. Public cached loaders can still reuse data across requests. Large advanced search, filter and city client modules make isolated refactoring and route traces valuable. Map view already has a dynamic import. Assess cache hits, server fan-out and actual bundle size with a measured baseline. [Search workspace](../../src/components/search/advanced-search-workspace.tsx), [Next.js 15 caching guide](https://nextjs.org/docs/15/app/guides/caching). |
| Documentation and brand drift | README references PostgreSQL/Prisma. The active adapter runs MongoDB/Mongoose. Prior design docs describe an earlier navy/blue brand. Legacy brand strings survive in files, URLs and public content. Verify whether values are intentional business names or mutable content before replacing them. [README](../../README.md), [existing design system](../DESIGN_SYSTEM.md), [rendered audit](04-ui-ux-audit.md). |

## Checks and evidence

| Check | Result |
| --- | --- |
| `npm run typecheck` and `npm run lint` | Both exited 0 on the existing local Node 20 install. |
| Four focused Vitest files | Attempted advanced search, search availability, taxonomy fields and comparison. The macOS loader rejected the installed Rollup native binary under system library policy. Vitest stopped before executing test cases. |
| Isolated development boot | Next reported ready in a temporary loopback workspace without local environment files or a DB connection. Process was stopped after the boot check. This verifies startup only. |
| Rendered and responsive evidence | Reviewed existing local/deployed screenshots and three metrics manifests. A deployment homepage reachability request returned 200. No fresh interactive browser run, auth/CRM transaction, live database audit, build or field-performance measurement. |
| Hercules | No tool was exposed in the session. The configured executable path was unavailable and `hercules` was absent from `PATH`. The workspace uses the [Hercules skill](../../.agents/skills/hercules-test/SKILL.md) for UI tests. Restore the installation and run `hercules doctor` before collecting a new acceptance baseline. |

The main redesign constraints are query parity, scoped media and account access, data quality, published CMS paths, and the shop-to-lead chain. Preserve private dashboard contracts when changing any shared primitives. The [roadmap](08-redesign-roadmap.md) places these constraints in the order the public redesign can address them.

<details>
<summary>Pre-existing workspace draft retained for provenance</summary>

# 01 — Codebase Audit (Phase 01)

> **Scope:** read-only technical audit of the Property25 repository (`/Users/sumitthakur/Desktop/99 Acres Replica`).
> **Method:** direct inspection of `package.json`, `next.config.ts`, `tailwind.config.ts`, `src/styles/globals.css`, `src/app/**`, `src/components/**`, `src/lib/**`, `src/modules/**`, CI/Docker/Vercel config, plus `grep`/`find` counts. Counts below were produced by commands run on 2026-12-11 and are reproducible.
> **Security note:** No environment-variable *values*, keys, tokens, connection strings or customer data are reproduced here. Only variable-name families are mentioned where relevant.
> **Nothing in the repo was modified** other than creating `docs/ui-redesign/`. (One side effect to disclose: before this phase, `@next/swc-darwin-arm64@15.5.29` was re-installed with `--no-save` so the local dev server could start; `package.json` / lockfile are unchanged.)

---

## 1. Verified technology stack

| Area | Finding (verified) | Evidence |
| :-- | :-- | :-- |
| Framework | **Next.js 15.5.29**, App Router, React **19**, TypeScript 5.9 (`strict`, `noUncheckedIndexedAccess`) | `package.json`, `tsconfig.json` |
| Runtime | Node **22.x** required (`engines`, `.nvmrc`, Dockerfile `node:22-alpine`). The local machine runs Node 20.20.2 — a mismatch to fix on the dev machine | `package.json`, `node -v` |
| Package manager | **npm** (`package-lock.json`, `npm ci` in CI/Vercel) | `vercel.json`, CI |
| Styling | **Tailwind CSS 3.4.19** (not v4) + CSS custom properties (HSL triplets) + `tailwindcss-animate`; shadcn-style primitives with `class-variance-authority`, `clsx`, `tailwind-merge` | `tailwind.config.ts`, `globals.css` |
| UI primitives | Radix UI (avatar, checkbox, dialog, dropdown-menu, label, radio-group, select, separator, slot, tabs, toast, tooltip) wrapped in `src/components/ui/` (22 files) | `package.json`, `src/components/ui` |
| Icons | `lucide-react` 0.475 only | imports |
| Animation | `motion` 12 is **declared but no import of it was found** in `src/` or `scripts/` (verify, then remove or adopt). Motion is otherwise CSS transitions + `tailwindcss-animate`; a reduced-motion hook and global `prefers-reduced-motion` rule exist | grep, `globals.css` |
| Fonts | Self-hosted variable fonts via `next/font/local`: **Inter** (body, `--font-sans`) and **Manrope** (display, `--font-display`). Licences (OFL) are shipped in `src/app/fonts` | `src/app/layout.tsx` |
| Maps | `leaflet` + `supercluster` (clustered markers, draw/search tooling); tile provider is configurable (`maptiler` / `mapbox` / `custom` / `osm_dev`) via `src/lib/maps/provider-config.ts` | `search-map-view.tsx`, `provider-config.ts` |
| State management | No Redux/Zustand/React-Query/SWR. React local state + URL search-params + a `CompareProvider` context (`src/lib/compare`) + server components. | `package.json`, grep |
| Forms / validation | **Zod 3.25** schemas in `src/validations/` (24 files). No react-hook-form; forms are hand-wired controlled components. | `package.json`, `src/validations` |
| Database | **MongoDB via Mongoose 9** (`MONGODB_URI`). **Important:** code still calls `prisma.*`, but `src/lib/db/client.ts` exports a *Mongoose adapter that imitates the Prisma client* (`mongoose-adapter.ts` 1,653 lines, `types.ts` 4,141 lines, `schema-metadata.ts` 27,369 lines). 100 model registrations in `src/models/`. | `src/lib/db/*` |
| Auth | Cookie sessions (`src/lib/auth/session.ts`, `cookie.ts`, `csrf.ts`), password login/registration/reset/verify-email API routes, **Firebase** (Google sign-in + phone verification; `firebase` imported in 1 file), MFA module, RBAC with 12 platform roles and 5 organisation roles | `src/lib/auth`, `src/app/api/auth`, `rbac.ts` |
| Payments | Razorpay (checkout + webhook) | `package.json`, `api/webhooks/razorpay` |
| Media | Cloudinary / S3 / CloudFront remote patterns in `next/image`; authenticated delivery for protected property media through `src/middleware.ts` → `/api/protected-property-file` | `next.config.ts`, `middleware.ts` |
| Messaging | Email (Resend / Brevo), SMS (MSG91 / Twilio / Brevo), WhatsApp Cloud API + AI CRM module (env families only) | `.env.example` (names only) |
| Observability | `WebVitalsReporter` → `POST /api/monitoring/vitals`; CSP report endpoint `/api/security/csp-report` | `(public)/layout.tsx`, `api/` |
| Hosting | **Vercel** (region `bom1`, two crons) and an alternative **Dockerfile** for AWS. Deployed URL: `https://property25-new-476a7f.vercel.app` | `vercel.json`, `Dockerfile` |
| Testing | **Vitest 3** + Testing Library + jsdom (`tests/`, **96 files**), **Playwright** (`e2e/`, 11 specs; default base URL `:3005`), `mongodb-memory-server`, Hercules cases (`.hercules/cases`, 12 cases) | repo tree |
| CI | `.github/workflows/ci-and-staging.yml`: env validate → typecheck → lint → unit tests → production build | workflow file |

### Size of the codebase (counted)

| Metric | Count |
| :-- | --: |
| `.tsx` files in `src/` | 539 |
| `.ts` files in `src/` | 600 |
| Lines (ts/tsx/css in `src/`) | ≈ 286,000 (of which ≈ 27k is the generated `schema-metadata.ts`) |
| `page.tsx` routes | **221** (63 public, 65 dashboard, 90 admin, 1 checkout, 2 dev/internal) |
| API `route.ts` handlers | **340** |
| `loading.tsx` files / `error.tsx`+`not-found.tsx`+`global-error.tsx` files | 40 / 19 |
| Client components (`"use client"`) | 215 of 539 `.tsx` (≈ 40%) |
| Component folders | 35 under `src/components/` (admin 66 files, property 23, ui 22, broker 17, search 15, owner 10, dashboard 10 …) |

---

## 2. Architecture overview

```mermaid
flowchart LR
  subgraph Next["Next.js 15 App Router (single deployable)"]
    PUB["(public) route group<br/>63 pages"]
    DASH["/dashboard/** (buyer, broker,<br/>builder, owner, tenant) 65 pages"]
    ADM["/admin/** 90 pages"]
    API["/api/** 340 route handlers"]
    MW["middleware.ts<br/>(protected media only)"]
  end
  PUB --> MOD["src/modules/** (domain services)"]
  DASH --> MOD
  ADM --> MOD
  API --> MOD
  MOD --> ADP["Mongoose adapter<br/>imitating Prisma API"]
  ADP --> MDB[("MongoDB")]
  PUB --> CMS["CMS-driven copy / nav / sections<br/>(modules/cms, modules/website)"]
  API --> EXT["Razorpay, Firebase, Cloudinary,<br/>email/SMS/WhatsApp"]
```

* **Modular monolith.** `src/modules/*` (≈ 40 domain folders) hold services; `src/app/api` exposes them; pages call services directly in Server Components.
* **Four surfaces in one app:** public site `(public)`, role dashboards `/dashboard/*`, super-admin `/admin/*`, and a `/design-system` page.
* **CMS-driven public shell.** Header menu, footer columns, site name/tagline, logo, hero copy, homepage sections and FAQs are loaded from the database (`getCachedPublishedNavigation`, `getCachedPublishedBrandingConfiguration`, `resolveHomepageShowcases`). *Design implication:* a redesign must keep these CMS contracts or provide equivalent admin controls.
* **Launch mode flag.** `isPublicLaunchMode()` (`src/lib/config/launch-mode.ts`) implements a "two-surface launch" (public website + super-admin only; buyer/owner/broker/builder dashboards and public registration can be switched off). Its default is `true` outside tests. Several public pages (contact, support, post-property, auth) branch on it. **The effective production value must be confirmed with the team** — it decides which journeys (register, post property, saved items) are visible to users.
* **Rendering strategy.** Almost every public page exports `dynamic = "force-dynamic"` (no static generation/ISR on the homepage, search, categories, cities, etc.), with an application-level cache (`createPublicCachedLoader`, tag-based) in front of the DB. Consequence: TTFB is tied to DB latency on every request (see §6 and `10-quality-standards.md`).

---

## 3. Design-token and styling inventory (actual)

### 3.1 Tokens that exist

`src/styles/globals.css` (276 lines) + `tailwind.config.ts`:

* **Palette — "Pitch Noir + Velvet Merlot + Champagne Gold + Silk Cream"** (comment header in `globals.css`):
  `--primary #110D10` (near-black), `--accent #6B1D2F` (merlot), brand gold `#D4AF37`, cream `#FAF6F0`, warm cream `#F3EADA`, border `#E6DDD0`, muted text `#7B656C`, ink-slate `#584148`.
* **Semantic**: success `#15803D`, warning `#B45309`, destructive `#DC2626`, info = merlot.
* **Radius**: `--radius: 0.625rem` → `lg 10px`, `xl 14px`, `md 8px`, `sm 6px`.
* **Shadows**: `subtle, card, architectural, elevated, dropdown, floating, modal, focus-brand` (all hard-coded to `rgba(16,31,52,…)` — a *navy* tint left over from an earlier brand, while the brand is now warm/merlot).
* **Motion tokens**: 140 / 200 / 320 ms, `cubic-bezier(0.22,1,0.36,1)`; global reduced-motion override present.
* **Z-index & safe-area tokens** (`--z-header` … `--z-toast`, `--safe-*`) and a `.touch-target` utility (44 px) exist.
* **Typography utilities** (`.lsf-hero-display`, `.lsf-h1`, `.lsf-h2`, `.lsf-card-title`, `.lsf-body`, `.lsf-label`, `.lsf-price-figure`, …). Only **55** usages of the `lsf-*` classes exist across `src/` — the scale is largely bypassed (see §3.2).
* **Container**: centred, 1 rem → 1.5 rem → 2 rem padding, `2xl` max 1320 px, but the header uses its own `max-w-[1440px]` wrapper.
* **Dark mode:** `darkMode: ["class"]` configured, `color-scheme: light` forced, **no dark tokens defined**, yet 37 `dark:` class occurrences exist in components (dead styling).

### 3.2 Evidence of token bypass (counts across `src/`)

| Signal | Count | Why it matters |
| :-- | --: | :-- |
| Raw hex literals in `.tsx` (`#RRGGBB`) | **219 in 48 files** | Colours not driven by tokens; cannot be re-themed centrally |
| Tailwind palette-scale colour classes (`text/bg/border-(slate|gray|zinc|neutral|stone)-NNN`) | **966** | Cool-grey utilities clash with the warm brand palette |
| Other palette-scale colour classes (`blue|indigo|purple|…|green|red|yellow|orange-NNN`) | **1,100** | Off-brand hues for status/info; inconsistent semantics |
| `text-[11px]` | **778** | Sub-12 px text is the de-facto "small" size |
| `text-[10px]` | **314** | 10 px text is below common legibility minimums |
| `text-[9px]` | 4 | — |
| `rounded-xl` / `rounded-lg` / `rounded-2xl` / `rounded-full` / `rounded-md` | 1,200 / 809 / 493 / 225 / 165 | Five competing radii with no documented rule |
| `lsf-*` typography/surface classes | 55 | Defined scale barely used |
| Legacy-brand strings (`bhumisetu`, `land space finder`, `sasti`) | **35 files** | Brand has been renamed at least 3 times (see §5) |
| Raw `<img>` vs `next/image` | 43 `<img>` occurrences vs 32 files using `next/image` | Bypasses optimisation / CLS safeguards |

### 3.3 Documentation drift

* `docs/DESIGN_SYSTEM.md` still describes the **BhumiSetu** identity (navy `--primary: 222 47% 14%`, royal-blue accent, *Plus Jakarta Sans*). The shipped system is merlot/gold/noir with Inter + Manrope. The document is **stale and must be superseded** by Phase 02.
* `README.md` states **PostgreSQL + Prisma ORM 6** and `prisma/migrations`; the code runs on **MongoDB + Mongoose** behind a Prisma-shaped adapter. New contributors will be misled.
* `Dockerfile` header comment and `public/branding/*` filenames still say "Land Space Finder".
* `docs/UI_DEFECT_REGISTER.md`, `UI_FINAL_AUDIT.md`, `UI_STABILITY_AUDIT.md`, `UI_RELEASE_READINESS.md`, `UI_UX_REPAIR_REPORT.md` exist from earlier UI passes (titled "Land Space Finder"). They are useful history (e.g. D-01 contrast bug, D-02 soft-404) but their claims were **not re-verified** here.

---

## 4. Shared components — reuse, duplication, debt

### 4.1 Reusable foundations (keep)

* `components/ui/*` — button (cva; 8 variants × 4 sizes), badge, card, dialog, sheet, dropdown-menu, select, tabs, tooltip, toast, table, pagination, breadcrumb, skeleton (+`skeleton-patterns`), `empty-state`, `error-state`, `loading-state`, avatar, checkbox, radio-group, input. **No** textarea, switch, popover, combobox/command, accordion, slider, label wrapper, form-field, date-picker or carousel primitive exists in `ui/` (some are re-implemented ad hoc elsewhere, e.g. `faq-accordion.tsx`, `location-autocomplete.tsx` 758 lines, `budget-selector.tsx`).
* `components/property/property-card.tsx` (551 lines) — a **single `PropertyCard` with `grid | list | featured | compact` variants** used in 10 files (home, search, saved properties, societies, related listings, discovery). This is the best existing foundation for the universal card.
* `lib/utils/format.ts` — `formatIndianPrice` (Lakh/Crore), `formatPricePerSqft`, `formatAreaSqft`.
* `components/shared/section-heading.tsx`, `components/brand/architectural-primitives.tsx`, `components/ui/skeleton-patterns.tsx`.
* `hooks/use-reduced-motion.ts`, `use-mobile-viewport.ts`, `use-toast.ts`.

### 4.2 Duplication / inconsistency

| Finding | Location | Impact |
| :-- | :-- | :-- |
| **Three project cards** — `ProjectCard`, `ProjectGridCard`, `ProjectListCard` | `components/property/project-card.tsx`, `components/discovery/project-and-developer-ui.tsx` | Divergent styling for the same entity |
| Separate `CityCard`, `LocalityCard`, `DeveloperCard`, `SocietyCard`, `PropertyCategoryCard`, broker/owner/agency profile cards | `discovery/*`, `societies/*`, `broker/*`, `owner/*` | Each re-invents image/overlay/badge treatments |
| Price & number formatting scattered: `toLocaleString("en-IN")` / `Intl.NumberFormat` in ≥ 30 files alongside `formatIndianPrice` | `modules/*`, `components/admin/*`, `lib/property/detail-helpers.ts` | Inconsistent price display risk |
| Very large client components | `advanced-search-workspace.tsx` **2,288** lines, `advanced-filter-panel.tsx` 1,227, `city-selector.tsx` 1,040, `search-map-view.tsx` 798, `location-autocomplete.tsx` 758, `hero-search.tsx` 676, `search/page.tsx` 628 | Hard to restyle safely; large JS payload; testing/regression risk |
| Two search entry points with overlapping UIs: `/search` (`hero-search` + results grid) and `/properties` (`advanced-search-workspace`) | `app/(public)/search`, `app/(public)/properties` | Competing "results" experiences — the single biggest IA problem (see `02-route-inventory.md`) |
| Header nav built from CMS items **and** hard-coded mega-menu/mobile nav (468 + 505 lines) | `components/navigation/*` | Two sources of truth |
| Admin and public share `components/ui` but the admin has its own design doc (`docs/ADMIN_DESIGN_SYSTEM.md`) | — | Dashboards will need a shared token layer |

---

## 5. Brand, naming and content debt

* Brand history visible in code: **BhumiSetu → Sasti Properties → Land Space Finder → property25** (35 source files still contain a legacy name; `layout.tsx` and `(public)/layout.tsx` contain runtime regexes that *filter out* legacy names coming from CMS/env — a workaround, not a fix).
* Logo asset filenames: `public/branding/land-space-finder-*.svg`; CSS class prefix `lsf-`.
* Visible *internal* copy on the live site: "…every imported Indian state…" (homepage locations section), listing reference "SP-REAL-001 / Direct Owner" on cards.

---

## 6. Performance-relevant architecture facts (static; no measurements claimed)

* `force-dynamic` on essentially all public pages → no CDN-cacheable HTML; every request renders on the server and (on the homepage) executes up to ~8 DB-backed loaders.
* Hero uses `next/image` with `priority` for local images, but a raw `<img>` (with `fetchPriority="high"`) when the CMS provides a non-`/images/` URL — loses responsive `srcset`/AVIF.
* Hero optionally autoplays a muted video on `md+` (`preload="metadata"`), CMS-controlled.
* 215 client components and large client bundles on search (see §4.2) — candidates for code-splitting/lazy loading (map, compare, filter panel).
* `optimizePackageImports` is configured for lucide + Radix. `images.formats` = AVIF/WebP.
* **No bundle analysis, Lighthouse or field data was collected in Phase 01.** The dev server (`next dev`) was used for local screenshots, so no timing from it is a valid performance claim.

---

## 7. Security / quality observations relevant to redesign (non-exhaustive)

* `npm audit --omit=dev` reports **9 vulnerabilities (3 moderate, 6 high)** including `zod < 4.6.6` (high, memory exhaustion in constrained collections). Upgrading `zod` 3→4 is a breaking change → needs an approved, separate task.
* `npm outdated`: Next 15.5.29 → 16.5.1 available, Tailwind 3.4 → 4.3, lucide-react 0.475 → 1.90, zod 3 → 4, TypeScript 5.9 → 7. None should be bundled into the UI redesign; treat as separate upgrade tracks. (Tailwind v3 → v4 materially affects which component libraries can be copied in — see `06-component-reference-library.md`.)
* CSP is **report-only** unless `CSP_ENFORCE=true`; `script-src` allows `'unsafe-inline'`. Not a UI matter but relevant for any third-party widget/embed added later.
* Role permission matrix is explicit and typed (`rbac.ts`) — *do not alter* during redesign.

---

## 8. Technical constraints the redesign must respect

1. **Tailwind 3.4 + shadcn/Radix.** Any copied component must be Tailwind-v3 compatible (or be ported). A Tailwind v4 migration is out of scope for the redesign.
2. **CMS-driven shell.** Header/footer/hero/home sections are admin-editable; keep or extend those contracts rather than hard-coding.
3. **Server Components first.** Keep data loading in server components; push interactivity to small client islands.
4. **Prisma-shaped adapter.** Do not touch `src/lib/db/*`; components must keep consuming existing `modules/*` services and types in `src/types`.
5. **Auth/RBAC/launch-mode logic stays untouched.** UI may only re-skin; routes guarded by `getCurrentActor`/`isPublicLaunchMode` keep their guard code.
6. **Existing test suites** (96 Vitest files, 11 Playwright specs, 12 Hercules cases) assert on current markup/text in places; expect selector updates per phase and re-run after each.
7. **Protected media** URLs (`/images/properties/*`, `/api/property-media/*`) must continue to flow through the existing authenticated handlers.
8. **Indian conventions:** ₹ Lakh/Crore formatting, sq.ft. (with carpet / super built-up), RERA, BHK, "Ready to Move / Under Construction / New Launch" statuses — retain.

---

## 9. Items needing confirmation (not assumed)

| # | Question |
| :-- | :-- |
| 1 | Effective value of `PUBLIC_LAUNCH_MODE` in production (affects which journeys exist for end users). |
| 2 | Is MongoDB the long-term database (README says Postgres/Prisma)? |
| 3 | Is `motion` intended to be used (premium motion) or should it be removed? |
| 4 | Is the merlot / gold / noir identity approved and final, or is a rebrand open? (see `05-design-direction.md`) |
| 5 | Is the data on the deployed site seed/demo data? (all 5 featured listings share one photo, owner ref `SP-REAL-00x`) |
</parameter>
</invoke>

</details>
