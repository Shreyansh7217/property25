# XML Sitemap & robots.txt Configuration (Super Prompt 18)

## 1. Dynamic XML Sitemap (`src/app/sitemap.ts`)
- **Included**:
  - Core public static routes (`/`, `/properties`, `/search`, `/about`, `/contact`, `/support`, `/help`, `/faq`, `/blog`, `/guides`, `/resources/*`, legal pages).
  - Published indexable `SeoLocationMetadata` discovery pages (`/properties?purpose=buy&city=gurugram`, `/properties?purpose=buy&category=residential`, etc.).
  - Published public CMS pages (`status = PUBLISHED`, `noIndex = false`, excluding internal config slugs).
  - Published Blog, Guide, and Help articles.
  - Active published properties (`buildPublicActivePropertyWhere()`).
- **Excluded**:
  - `/admin/*`, `/dashboard/*`, `/api/*`, authentication routes, drafts, unpublished properties, and faceted filter URLs.
  - Returns `[]` automatically when `isStagingNoindexEnvironment()` is true.

## 2. Environment-Aware `robots.txt` (`src/app/robots.ts`)
- **Production / Default**: Allows `/` and disallows `/api/`, `/admin/`, `/dashboard/`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/dev-mail`.
- **Staging / Forced Noindex**: Disallows `/` when `SEO_FORCE_NOINDEX=true` or `NEXT_PUBLIC_APP_ENV=staging` with `noindexStagingAndDemo=true`.
