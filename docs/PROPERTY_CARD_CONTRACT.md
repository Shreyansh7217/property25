# PropertyCard Contract & Type-Aware Specifications (`PropertySummary`)

## Read Model (`src/types/index.ts` & `src/modules/properties/service.ts`)

`PUBLIC_PROPERTY_INCLUDE` and `mapPropertyToSummary` expose a strict sanitized `PropertySummary` payload containing:
- Identity & Classification: `id`, `slug`, `referenceCode`, `title`, `transactionType`, `category`, `categoryName`, `propertyType`, `propertyTypeName`, `listingPurposeCode`, `status`.
- Pricing (INR): `price`, `pricePerSqft`, `securityDeposit`, `maintenanceMonthly`, `isPriceNegotiable`.
- Dimensions & Specifications: `bedrooms`, `bathrooms`, `balconies`, `carpetAreaSqft`, `builtUpAreaSqft`, `superBuiltUpAreaSqft`, `plotAreaSqft`, `furnishingStatus`, `facing`, `possessionStatus`, `availableFrom`, `propertyAgeYears`, `coveredParkingCount`, `openParkingCount`, `floorNumber`, `totalFloors`, `projectName`, `amenities`, and whitelisted non-PII `publicSpecs` (`roadWidthFt`, `workstations`, `cabins`, `pgGender`, `pgSharing`, `foodIncluded`, `acAvailable`, `wifiAvailable`, `ownershipType`).
- Integrity Flags: `reraRegistrationNo`, `isVerified`, `isFeatured`, `isExclusive`, `publishedAt`, `createdAt`.
- Public Attribution & Media: `location` (public city/locality/coordinates), ordered `media` images, `listerName`, `listerType`, `organizationName`.
- Explicitly excluded: owner `email`, `phone`, `passwordHash`, moderation notes, internal IDs, and non-`ACTIVE` / deleted records.

## UI Components
- `src/lib/property/card-specs.ts`: Type-aware `resolveCardSpecifications(property)` prevents displaying irrelevant metrics (e.g., omits BHK/furnishing on Plots, highlights seats/cabins on Offices and meals/sharing on PG).
- `src/components/property/property-card.tsx`: Supports `variant="grid" | "list"`, `isSaved` / `onToggleSave`, clipboard `Share`, `PropertyImageGallery` multi-photo carousel & loading/fallback surface, and Quick Specs modal (`Quick Specs`).
- `src/components/property/property-specifications.tsx`: Renders specification lists consistently inside cards.

## Prompt 08 Linking Updates
- `PropertyCard` (`src/components/property/property-card.tsx`) links card titles and **View Details** buttons directly to `/property/${property.slug}` for live listings (preserving `onSelectProperty` override when supplied) and **Sample Detail** buttons directly to `/property/demo/${property.slug}` (while keeping **Inspect Sample Card** Quick Specs modal for quick inspection). Share action copies the canonical `/property/${property.slug}` URL.
