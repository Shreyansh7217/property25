# Favorites & Saved Properties Integration

## Database Schema
Uses canonical PostgreSQL model `SavedProperty` (`prisma/schema.prisma`):
- Columns: `id`, `userId`, `propertyId`, `notes`, `createdAt`.
- Constraint: `@@unique([userId, propertyId])`, `@@index([userId, createdAt])`.
- Relations: Cascades on `User` or `Property` deletion; joins strictly with `buildPublicActivePropertyWhere()` so unpublished or removed listings cannot be favorited or surfaced.

## Backend Service & APIs
- Service: `src/modules/properties/saved-property-service.ts` (`getUserSavedPropertyIds`, `listUserSavedProperties`, `savePropertyForUser`, `removeSavedPropertyForUser`).
- Endpoints:
  - `GET /api/account/saved-properties` — Returns signed-in user's active saved properties.
  - `POST /api/account/saved-properties` — Validates `property:save` permission + `assertSameOrigin`, checks active public property existence (404 otherwise), upserts idempotently (limit 100 per user), records `AuditLog` (`property.saved.create`).
  - `DELETE /api/account/saved-properties/[propertyId]` — Enforces `assertSameOrigin` and strict `userId` ownership check, records `AuditLog` (`property.saved.remove`).
- UI Routes: `/dashboard/buyer/saved-properties` (`SavedPropertiesView` with Grid/List view toggle + Remove action + honest empty state) and Save Heart toggle inside `/properties`. Guests clicking Save are routed to `/login?next=...` without claiming a local save.
- Current Inventory Note: PostgreSQL currently has `0` seeded properties until Prompt 09 property posting is added; tests verify live DB persistence using ephemeral records cleaned up after verification.
