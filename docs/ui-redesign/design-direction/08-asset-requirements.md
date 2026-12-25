# Property25 — Photography, Branding & Asset Requirements (Phase 03)

> **Audit Scope:** Complete inventory of `public/` and `src/app/fonts/` verified on `2026-12-13`, distinguishing usable existing assets, defective/legacy files to remove or quarantine, and missing production assets required before national launch.

---

## 1. Existing Usable Production Assets (Verified Clean)

| Asset Category | Verified File Paths | Count | Usage Role & Ratio | Status |
|---|---|---:|---|---|
| **Official Brand Mark & Icons** | `public/branding/property25-mark.png`, `icon-192x192.png`, `icon-512x512.png`, `favicon-{16,32}x*.png`, `public/favicon.ico`, `public/apple-touch-icon.png` | 7 | Preserve official mark across Header (`32px` desktop / `28px` mobile), Footer, Auth, and PWA manifest. | **USABLE — PRESERVE** |
| **Bundled Fonts (SIL OFL)** | `src/app/fonts/Manrope-Variable.ttf` (`161 KB`, `Manrope-OFL.txt`), `src/app/fonts/Inter-Variable.ttf` (`856 KB`, `Inter-OFL.txt`) | 2 | Complete locked typography system; zero external font CDN latency or licensing risk. | **USABLE — LOCKED** |
| **Hero & Auth Photography** | `public/images/marketplace-hero.jpg`, `public/images/hero/luxury-living-interior.jpg`, `public/images/auth/auth-architecture.jpg` | 3 | Daylight homepage hero (`430px` wide landscape), interior architectural accent, auth split panel (`0.95fr`). | **USABLE** |
| **Category Photography** | `public/images/categories/{residential-apartments,independent-villas,builder-floors,commercial-offices,retail-showrooms,coworking-spaces,industrial-warehouses,land-plots,pg-coliving}.jpg` | 9 | Covers **100%** of supported Property25 categories (`175px` card height / `16:10` representative banners). Clearly label as representative category imagery. | **USABLE** |
| **Indian Metro City Photos** | `public/images/cities/{ahmedabad,bengaluru,chennai,delhi-ncr,greater-noida,gurugram,hyderabad,kolkata,mumbai,navi-mumbai,noida,pune,thane}.jpg` | 13 | Used in `64×64px` / `16:10` City Discovery cards across 13 major metro markets. | **USABLE** |
| **Clean Sample Property Photos** | `public/images/properties/{prestige-lakeside-habitat,sobha-dream-acres,lodha-world-towers,dlf-the-camellias}.jpg` | 4 | Clean architectural renders/photos used for existing seeded properties & prototypes. | **USABLE** |

---

## 2. Defective & Legacy Assets Flagged for Remediation (Do Not Display)

| Asset Path | Defect Observed | Required Action (Future Phase) |
|---|---|---|
| `public/images/properties/godrej-woods.jpg` | **Defective third-party watermark image** (`Mr. PropAdvisor` logo rather than a property photograph — discovered in Phase 01 baseline audit). | **QUARANTINE / REPLACE** before production showcase; excluded from all Phase 02 & Phase 03 prototypes. |
| `public/branding/land-space-finder-*.svg` & `land-space-finder-og.png` (8 legacy files) | Leftover assets from pre-rebrand `Land Space Finder` identity. | Audit references in future cleanup phase; ensure OG share card (`og:image`) uses official **Property25** branding rather than legacy `land-space-finder-og.png`. |

---

## 3. Missing Assets & Production Sourcing Requirements

| Missing Asset Need | Recommended Aspect Ratio & Resolution | Priority | Sourcing & Licensing Rule |
|---|---|---|---|
| **Official Property25 OpenGraph / Social Share Card (`property25-og.png`)** | `1200 × 630` PNG/WebP (`< 200 KB`) | **High (Pre-Launch)** | Brand-authored using locked `#6B0F29` / `#1E2936` / `#F8F4EA` palette and official mark. |
| **Tier-2 Indian City Photography (10–15 cities: Jaipur, Chandigarh, Kochi, Lucknow, Indore, Surat, Nagpur, Coimbatore, Vadodara, Visakhapatnam)** | `800 × 500` (`16:10`) WebP/AVIF (`< 60 KB` each) | **Medium** | Commercially licensed photography (Unsplash/Pexels editorial-cleared or paid stock license). Until sourced, use the designed **Slate Blue architectural pin vector fallback** — never broken boxes or misleading stock. |
| **Verified New Project Developer Renders** | `1600 × 1000` (`16:10`) WebP | **High (when `/projects` populates)** | Must come exclusively from genuine builder/developer submissions or authorized partner feeds. Never substitute AI renders or unrelated stock photos for real project listings. |
| **Real Multi-Angle Listing Uploads (4–8 photos per listing)** | Min `1200 × 750` (`16:10` / `4:3`) | **Ongoing (User/Broker Uploads)** | Enforced via `property-media-uploader.tsx` quality guidelines (exterior, living, kitchen, floor plan). Missing-photo listings render the clean Ivory Creme placeholder state. |
| **SVG Wordmark & Monochrome Mark (`property25-mark.svg`)** | Vector SVG (`< 4 KB`) | **Medium** | Optional vector companion to `property25-mark.png` for ultra-crisp Retina/4K rendering in header and Deep Slate footer. |

---

## 4. Strict Representative Imagery Policy

- Representative category and city photography may **only** appear on category tiles, city directories, hero backgrounds, and auth backdrops.
- **Never** display generic stock or AI-generated room interiors as factual photographs of an active for-sale/for-rent property listing.
- **Never** proxy protected `/images/properties/*` or `/api/property-media/*` through `/_next/image`.
