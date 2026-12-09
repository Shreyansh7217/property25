# Demo Preview Mode Governance & Isolation Rules

## Purpose
Allows developers and stakeholders to inspect responsive Grid & Horizontal List `PropertyCard` designs across 6 Indian real estate asset classes (`Apartment`, `Villa`, `Independent House`, `Commercial Office`, `Residential Plot`, `PG Accommodation`) prior to Prompt 09 property posting.

## Strict Safety Rules
1. **Explicit Opt-In & Non-Production Guard**: `DemoListingPreviewPanel` (`src/components/property/demo-listing-preview.tsx`) renders ONLY when `NODE_ENV !== "production" || NEXT_PUBLIC_ENABLE_DEMO_PREVIEW === "true"`, and sample cards remain collapsed behind an explicit **Preview Card Design** button.
2. **Zero Database / API Mixing**: Deterministic fixtures live strictly in `ISOLATED_SAMPLE_PROPERTY_CARDS` (`src/lib/constants/media-assets.ts`). Public APIs (`/api/search/properties`, `/api/properties/search`) NEVER return demo fixtures.
3. **Unmistakable Sample Labeling**: Every sample card carries `status: "DRAFT"`, `isVerified: false`, `isFeatured: false`, `publishedAt: null`, `SAMPLE-*` reference codes, `Sample / Demo Preview` header ribbons, and a `Demo Fixture` pill.
4. **Disabled Action Safety**: Heart/Save, Share, real enquiries, and sponsorship indicators are omitted or disabled (`Inspect Sample Card` opens a clearly marked illustrative preview dialog only).
5. **Curated Architectural Photography Only**: Uses verified local `/images/categories/*` assets; genuine uploaded property photography is never substituted with stock imagery when a real property record exists.
