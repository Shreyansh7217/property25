# BhumiSetu — MongoDB Indexes & Geospatial Optimization (`MONGODB_INDEXES.md`)

## 1. Index Architecture (`src/models/registry.ts`)

Every Mongoose model automatically registers its unique constraints, compound query indexes, and geospatial `2dsphere` indexes:

### A. Geospatial `2dsphere` Indexes (Phase 10)
- `properties`: `{ locationPoint: "2dsphere" }` (`sparse: true`), where `locationPoint = { type: "Point", coordinates: [longitude, latitude] }`
- `projects`: `{ locationPoint: "2dsphere" }` (`sparse: true`)
- `cities`: `{ locationPoint: "2dsphere" }` (`sparse: true`)
- `localities`: `{ locationPoint: "2dsphere" }` (`sparse: true`)
- `sub_localities`: `{ locationPoint: "2dsphere" }` (`sparse: true`)
- `locations`: `{ locationPoint: "2dsphere" }` (`sparse: true`)

### B. Property Search & Discovery Compound Indexes (Phase 9 & 15)
- `properties`:
  - `{ slug: 1 }` (`unique: true`)
  - `{ referenceCode: 1 }` (`unique: true`)
  - `{ status: 1, deletedAt: 1, purpose: 1, category: 1, cityId: 1, price: 1 }`
  - `{ status: 1, deletedAt: 1, isFeatured: -1, publishedAt: -1 }`
  - `{ ownerId: 1, status: 1 }`
  - `{ organizationId: 1, status: 1 }`

### C. Authentication, Users & Sessions Indexes
- `users`: `{ email: 1 }` (`unique: true`), `{ phone: 1 }` (`unique: true, sparse: true`)
- `authentication_sessions`: `{ tokenHash: 1 }` (`unique: true`), `{ userId: 1, revokedAt: 1, expiresAt: 1 }`
- `auth_tokens`: `{ tokenHash: 1 }` (`unique: true`)
- `role_assignments`: `{ userId: 1, role: 1 }` (`unique: true`)

### D. CMS, Editorial & SEO Indexes
- `cms_pages`: `{ slug: 1 }` (`unique: true`), `{ publishedSlug: 1 }` (`unique: true, sparse: true`)
- `cms_sections`: `{ pageId: 1, key: 1 }` (`unique: true`)
- `cms_revisions`: `{ pageId: 1, revisionNumber: 1 }` (`unique: true`)
- `editorial_articles`: `{ slug: 1 }` (`unique: true`), `{ contentType: 1, status: 1, publishedAt: -1 }`
- `seo_location_metadatas`: `{ targetType: 1, targetSlug: 1 }` (`unique: true`)

### E. Feature Lock Governance & Audit Indexes
- `platform_feature_flags`: `{ featureKey: 1, environment: 1 }` (`unique: true`), `{ environment: 1, state: 1 }`
- `audit_logs`: `{ action: 1, createdAt: -1 }`, `{ entityType: 1, entityId: 1, createdAt: -1 }`
