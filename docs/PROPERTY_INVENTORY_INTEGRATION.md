# Property Inventory Integration (Discovery, Search, Detail & Favorites)

## Canonical Visibility Gate (`buildPublicActivePropertyWhere`)

Implemented in `src/modules/properties/service.ts` and shared by homepage discovery, `/properties` search results, `/api/properties/search`, `/property/[slug]` detail resolution, and `SavedProperty` actions:

- Requires `status: "ACTIVE"`, `deletedAt: null`, `owner.status === "ACTIVE"`, `owner.deletedAt: null`, and active non-expired (`expiresAt === null || expiresAt > now`) state.
- Any listing in `DRAFT`, `PENDING_MODERATION`, `CHANGES_REQUESTED`, `PAUSED`, `REJECTED`, `SOLD`, `RENTED`, or `ARCHIVED` is automatically excluded from public pages and APIs.
- Listings uploaded under a `VERIFIED` `Organization` require `organization.status === "VERIFIED"` and `deletedAt: null`.

## Privacy & Data Sanitization

- `PUBLIC_PROPERTY_INCLUDE` and `DETAIL_PROPERTY_INCLUDE` explicitly omit `privateAddress`, internal moderation notes, and owner `email`, `phone`, or `passwordHash`.
- Public pages display only coarse location (`city`, `locality`, `subLocality`, `pincode`, approximate coordinates if saved) and advertiser role/company summary (`sanitizePublicAdvertiser`).
- Attached media on public queries is restricted to `moderationStatus: "APPROVED"`.

## End-to-End Integration Points

- **Homepage & Category Discovery**: `getRecommendedProperties` and `getLatestPublishedProperties` automatically surface admin-approved `ACTIVE` listings while keeping unapproved/seeded inventory count at zero.
- **Advanced Search & Results (`/properties`)**: `searchActiveProperties` filters live approved `Property` records by purpose/transaction, category, subtype, city, locality query, BHK, budget, furnishing, possession, verified flag, and lister type.
- **Property Detail (`/property/[slug]`)**: `getPublicPropertyDetailBySlug` loads live approved images, floor plans, videos, dynamic specs (`hydrateDynamicAttributesFromCore` synced with `PropertyTypeField`), amenities, and related active listings. Non-`ACTIVE` listings return `404` publicly unless viewed via `/dashboard/properties/[id]/preview` by an authorized owner, agency member, or moderator.
- **Favorites (`SavedProperty`)**: `savePropertyForUser` permits saving only publicly `ACTIVE` properties.
- **Sitemap (`src/app/sitemap.ts`)**: Indexes only `ACTIVE` property slugs (`buildPublicActivePropertyWhere`).
