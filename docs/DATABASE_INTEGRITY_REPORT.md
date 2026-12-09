# BhumiSetu — Database Integrity & Performance Report

**Database Engine**: PostgreSQL 16 (`bhumisetu_dev` via Prisma `6.19.3`)  
**Migrations State**: `15 migrations found in prisma/migrations — Database schema is up to date!`

---

## 1. Live Table Inventory & Referential Integrity Check

Executed non-destructively against PostgreSQL:

| Entity / Table | Row Count | Integrity Finding |
|---|---:|---|
| `User` | 8 | All demo/role accounts active & email-verified as seeded |
| `Property` | 8 | 7 `ACTIVE`, 1 `PENDING_MODERATION` (moderation workflow intact) |
| `PropertyMedia` | 13 | **0 missing local files**, **0 active properties without media** |
| `Organization` | 2 | Verified broker agency (`malhotra-prime-realty`) + builder org |
| `Enquiry` | 5 | Linked cleanly to properties & recipients |
| `Lead` | 5 | **0 orphan leads** (`propertyId: null` count = 0) |
| `SiteVisit` | 2 | Valid visitor, property & lead relations |
| `Notification` | 24 | Indexed by `(userId, archivedAt, readAt, createdAt)` |
| `CmsPage` | 33 | Versioned draft/published snapshots intact |
| `CmsAsset` | 28 | 26 `SYSTEM_STATIC` + 2 `LOCAL_DEV` — all assets valid |
| `EditorialArticle` | 26 | **0 missing cover images** |
| `FaqItem` | 20 | Published & ordered by category |
| `SavedProperty` / `SavedSearch` | 5 / 4 | User-scoped cleanly |
| `AuditLog` | 42 | Immutable actor/entity history |
| `SeoLocationMetadata` / `CmsRedirect` | 6 / 5 | Validated loop-free redirect rules |
| `SystemTelemetryEvent` | 53 | Indexed by `(kind, createdAt)` and `(metricName, createdAt)` |
| Expired active listings (`expiresAt < now`) | 0 | Clean |

---

## 2. Query Optimizations & Repairs Applied

1. **Eliminated Unbounded `findMany` Memory Risks (7 Services Hardened)**:
   - [src/modules/admin/users-service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/admin/users-service.ts): Added `take: 200` on `listBusinessVerifications`.
   - [src/modules/crm/lead-crm-service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/crm/lead-crm-service.ts): Added `orderBy: { createdAt: "desc" }, take: 2000` on CRM analytics `lead` & `siteVisit` scans.
   - [src/modules/moderation/service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/moderation/service.ts): Added `take: 200` on `getPendingModerationListings`.
   - [src/modules/appointments/service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/appointments/service.ts): Added `take: 100` on `getUpcomingSiteVisitsForActor`.
   - [src/modules/properties/saved-property-service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/properties/saved-property-service.ts): Added `take: 500` on `getUserSavedPropertyIds`.
   - [src/modules/support/service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/support/service.ts): Added `take: 100` on `listUserSupportTickets`.
   - [src/modules/seo/service.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/seo/service.ts): Added `take: 300–500` caps on SEO audit scans (`cmsPage`, `editorialArticle`, `cmsRedirect`, `seoLocationMetadata`).

2. **Eliminated Sequential Layout DB Waterfall**:
   - [src/app/dashboard/layout.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/layout.tsx): Parallelized `getOwnAccount`, `notification.count`, and `organizationMembership.findFirst` into a single `Promise.all(...)`.

3. **Eliminated Duplicate Per-Request Auth Session DB Lookups**:
   - [src/lib/auth/session.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/auth/session.ts): Deduplicated `getCurrentActor()` via React's per-request `cache()` so `layout.tsx`, `generateMetadata()`, and `page.tsx` execute **1** session query per HTTP request instead of 2–3 across 85 RSC pages.

4. **Hardened Prisma Singleton Client Lifecycle**:
   - [src/lib/db/client.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/db/client.ts): Always persists singleton on `globalThis` across module chunks and disconnects stale dev clients cleanly before replacement.

---

## 3. PostgreSQL `EXPLAIN ANALYZE` Verification

Core active property listing query (`status = 'ACTIVE' AND deletedAt IS NULL ORDER BY isFeatured DESC, publishedAt DESC LIMIT 12`):
- **Planning Time**: `2.081 ms`
- **Execution Time**: `0.150 ms`
- **Composite Indexes Confirmed Active**:
  - `Property(status, deletedAt, isFeatured, publishedAt, createdAt)`
  - `Property(status, deletedAt, transactionType, price)`
  - `Property(locationId, status, transactionType)`
  - `PropertyMedia(propertyId, mediaType, moderationStatus, isPrimary, sortOrder)`
  - `Notification(userId, archivedAt, readAt, createdAt)`
  - `Lead(organizationId, status, lastActivityAt)` & `Lead(assignedAgentId, status, nextFollowUpAt)`
  - `Enquiry(recipientUserId, status)` & `Enquiry(senderId, createdAt)`
