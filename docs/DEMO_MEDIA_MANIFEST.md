# Demo Media Collection & Seeded Asset Manifest

## 1. Seeded Summary (`src/modules/media/demo-seed.ts`)

Running `NODE_ENV=development ALLOW_DEV_SEED=true npm run db:seed` deterministically populates:
- **28 `CmsAsset` records**:
  - **25 Curated Architectural, Interior & City Photographs** (`provider = "SYSTEM_STATIC"`, `isDemoAsset = true`) from `MARKETPLACE_MEDIA_CATALOG` (`public/images/...`), with real SHA-256 checksums, byte sizes, and parsed JPEG dimensions (`width`, `height`).
  - **1 Official Brand Emblem** (`/images/brand/bhumisetu-icon.svg`, `type = "LOGO"`, `provider = "SYSTEM_STATIC"`).
  - **2 Deterministic Vector PDF Samples** (`public/images/documents/`):
    - `/images/documents/demo-floor-plan-3bhk.pdf` (`purpose = "FLOOR_PLAN"`, `type = "DOCUMENT"`, `isDemoAsset = true`) — 3 BHK architectural floor plan schematic with labeled room dimensions.
    - `/images/documents/demo-property-brochure.pdf` (`purpose = "BROCHURE"`, `type = "DOCUMENT"`, `isDemoAsset = true`) — Sample project brochure clearly labeled as a demonstration document.
- **14 `MediaFolder` records**:
  - `property-images`, `residential-properties`, `commercial-properties`, `project-media`, `homepage`, `blog`, `guides`, `city-images`, `category-images`, `branding`, `user-profiles`, `agency-logos`, `brochures`, `floor-plans`.
- **15 `MediaTag` records**:
  - `luxury`, `apartment`, `villa`, `interior`, `commercial`, `homepage`, `gurugram`, `mumbai`, `bengaluru`, `residential`, `plots`, `rera`, `floor-plan`, `brochure`, `brand`.
- **39 `MediaReference` records**:
  - Linked across `13/13` `PropertyMedia` rows, `26/26` `EditorialArticle` covers, `PropertyCategoryDefinition` showcase images, and `CmsSection` records.

## 2. Licensing & Attribution Policy

Every seeded demo asset carries `isDemoAsset: true` and `licenseSource` attribution in PostgreSQL so administrators can distinguish demonstration assets from live advertiser uploads in `/admin/media`.
