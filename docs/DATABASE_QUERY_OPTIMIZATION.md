# Database Query Optimization (Super Prompt 18)

## 1. Migration 15 Composite Indexes Added
File: `prisma/migrations/20261118180000_add_seo_performance_observability_engine/migration.sql`

1. `Property_status_deletedAt_isFeatured_publishedAt_createdAt_idx`:
   - Columns: `("status", "deletedAt", "isFeatured", "publishedAt", "createdAt")`
   - Justification: Eliminates full-table sort scans on active property feeds ordered by `isFeatured DESC, publishedAt DESC, createdAt DESC`.
2. `Property_status_deletedAt_transactionType_price_idx`:
   - Columns: `("status", "deletedAt", "transactionType", "price")`
   - Justification: Accelerates Buy/Rent/Commercial searches filtered or sorted by `price`.
3. `PropertyMedia_propertyId_mediaType_moderationStatus_isPrima_idx`:
   - Columns: `("propertyId", "mediaType", "moderationStatus", "isPrimary", "sortOrder")`
   - Justification: Covers `PUBLIC_PROPERTY_INCLUDE.media` (`where: { mediaType: "IMAGE", moderationStatus: "APPROVED" }, orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }]`).
4. `Notification_userId_archivedAt_readAt_createdAt_idx`:
   - Covers `getBellNotificationsSummary` unread counts (`WHERE userId = ? AND readAt IS NULL AND archivedAt IS NULL`) and inbox pagination.
