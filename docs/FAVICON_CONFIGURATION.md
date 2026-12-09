# BhumiSetu Favicon & Brand Icon Configuration

## Brand Icon Design

Represents **BhumiSetu — Property Exchange** using crisp geometric shapes readable down to `16x16` without tiny text:

- Rounded square Deep Navy base (`#0F172A`, `--primary`)
- Clean White & Slate dual-tower skyline silhouette (`#FFFFFF`, `#E2E8F0`)
- Royal Blue connecting foundation bar (`#2563EB`, `--accent`)

## Files Created & Served

- `src/app/icon.svg`: Primary scalable vector icon (`64x64` viewBox, `image/svg+xml`).
- `src/app/favicon.ico`: Multi-resolution ICO container packing antialiased `16x16`, `32x32`, and `48x48` PNG frames (`1226` bytes, `image/x-icon`). Note: `public/favicon.ico` is omitted intentionally to avoid Next.js App Router `/favicon.ico` route conflicts.
- `src/app/icon.png`: `192x192` PNG icon (`1677` bytes, `image/png`).
- `src/app/apple-icon.png`: `180x180` Apple touch icon (`1679` bytes, `image/png`).
- `src/app/manifest.ts`: Next.js `MetadataRoute.Manifest` (`/manifest.webmanifest`, `application/manifest+json`) declaring `name: "BhumiSetu — Property Exchange"`, `theme_color: "#0f172a"`, and `background_color: "#f8fafc"`.
- `public/images/brand/bhumisetu-icon.svg`: Static brand icon copy usable inside CMS branding settings.

## Metadata & CMS Branding Integration

- **`src/app/layout.tsx`**: Sets `metadata.icons` referencing `/icon.svg?v=bhumisetu1`, `/icon.png?v=bhumisetu1`, `/favicon.ico?v=bhumisetu1`, and `/apple-icon.png?v=bhumisetu1` with explicit cache-busting query tokens.
- **CMS Override (`src/validations/cms.ts`, `src/components/admin/cms-console.tsx`, `src/app/(public)/layout.tsx`)**: Added validated optional `faviconUrl` (safe local path `/` or `https://`, plus empty-string coercion for `ogImageUrl` and `faviconUrl`) to `cmsSettingsSchema` and `SettingsManager`, forwarded into `PublicLayout.generateMetadata()`.

## Verified Responses

- `GET /favicon.ico?v=bhumisetu1` -> `200`, `Content-Type: image/x-icon` (`1226` bytes)
- `GET /icon.svg?v=bhumisetu1` -> `200`, `Content-Type: image/svg+xml` (`1021` bytes)
- `GET /icon.png?v=bhumisetu1` -> `200`, `Content-Type: image/png` (`1677` bytes)
- `GET /apple-icon.png?v=bhumisetu1` -> `200`, `Content-Type: image/png` (`1679` bytes)
- `GET /manifest.webmanifest` -> `200`, `Content-Type: application/manifest+json` (`504` bytes)
