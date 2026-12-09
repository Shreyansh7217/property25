# CSS & Intermittent Server Error Root-Cause Report

## Executive Summary

Investigation of `http://localhost:3000/search?intent=projects` proved two distinct root causes behind raw unstyled HTML, broken `/_next/static/css/` delivery, intermittent HTTP `500` responses, and `/favicon.ico` HTML responses:

1. **Build Artifact Directory Collision (`next dev` vs `next build`)**:
   - Both development (`npm run dev`) and production builds (`npm run build` / `rm -rf .next`) wrote into the same `.next/` directory (`distDir` default).
   - A pre-existing `next-server (v15.5.29)` process (`PID 9825`, started at `11:19:48`) remained bound to port `3000` in memory while `.next/` was deleted and rebuilt on disk.
   - Direct probing against `http://localhost:3000/search?intent=projects` captured `STATUS: 500`, `CSS LINKS: []`, and `ICON /favicon.ico -> STATUS 500`, whereas previously rendered browser tabs holding stale hashed stylesheet tags (`/_next/static/css/*.css`) failed to load missing chunk files and rendered raw HTML (white page background, purple underlined links, plain HTML `<button>`s, and raw `<ol>` breadcrumbs).
   - Because Tailwind utility classes control `hidden xl:flex` vs `xl:hidden` visibility in `ResponsiveNavigation`, missing CSS also caused both desktop and mobile `"Post Property"` buttons to appear simultaneously.

2. **Root Catch-All `[slug]` Intercepting Missing Icons & Uncached Layout Queries**:
   - Prior to this repair, zero icon files existed under `src/app/` or `public/`. Requests to `/favicon.ico`, `/icon.svg`, `/icon.png`, and `/manifest.webmanifest` fell into `src/app/(public)/[slug]/page.tsx`, queried PostgreSQL `CmsPage`, threw `notFound()` inside the streaming layout, and returned `200 text/html` (~33 KB).
   - `PublicLayout` (`src/app/(public)/layout.tsx`) and `HomePage` (`src/app/(public)/page.tsx`) also invoked `getPublishedSiteSettings()`, `getPublishedCmsPage()`, and `getCurrentActor()` redundantly inside `generateMetadata()` and page render passes.

## Applied Configuration & Code Repairs

- **`next.config.ts` & `.gitignore`**:
  - Switched `next.config.ts` to function export using `PHASE_DEVELOPMENT_SERVER` so `next dev` writes strictly to `.next-dev` while `next build` / `next start` writes to `.next`. Added `.next-dev/` to `.gitignore`.
  - Added `images.localPatterns` permitting `/images/**` and `/api/media/file/**`.
- **Tailwind / PostCSS / Global CSS Verification**:
  - Verified installed Tailwind `^3.4.17`, `postcss ^8.5.3`, `autoprefixer ^10.4.20`, `postcss.config.mjs`, `tailwind.config.ts` content globs (`./src/app/**`, `./src/components/**`, `./src/modules/**`), and `src/app/layout.tsx` importing `@/styles/globals.css` with `@tailwind base; @tailwind components; @tailwind utilities;` and CSS custom properties (`--background`, `--primary`, `--accent`).
- **Route Isolation & Asset Short-Circuit**:
  - Updated `src/app/(public)/[slug]/page.tsx` (`if (slug === "home" || slug.includes(".")) notFound()`) so dot-suffixed paths never trigger unnecessary PostgreSQL `CmsPage` lookups.
  - Added per-request React `cache` helpers (`getCachedPublishedSiteSettings`, `getCachedPublishedNavigation`, `getCachedPublishedCmsPage`, `getCachedCurrentActor`) in `src/modules/cms/service.ts` and `src/lib/auth/session.ts`, wired across `(public)/layout.tsx`, `(public)/page.tsx`, and `dashboard/layout.tsx`.
- **Verification**:
  - Live `http://localhost:3000/search?intent=projects` verified returning HTTP `200`, valid CSS link `/_next/static/css/app/layout.css` (`200`, `text/css; charset=UTF-8`, `100992` bytes, CSS tokens present), and zero server errors.
