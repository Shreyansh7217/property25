# Property Listing Administration Workflow (`/admin/properties`)

## Access & Permissions
- Requires permission `property:moderate` (`ADMIN`, `MODERATOR`, `SUPER_ADMIN`).
- SSR Route: `src/app/admin/properties/page.tsx` renders `<AdminPropertiesConsole />` or `<AdminAccessNotice />`.

## Backend Service & APIs (`src/modules/properties/admin-service.ts`, `src/validations/property-admin.ts`)
- `GET /api/admin/properties`: Paginated, searchable (`q`: title, reference code, city, locality, owner) & filterable (`status`, `category`, `city`, `verifiedOnly`) inventory list + live PostgreSQL `statusCounts` summary.
- `GET /api/admin/properties/[id]`: Detailed property review payload including uploaded images and `AuditLog` moderation history.
- `PATCH /api/admin/properties/[id]/status`:
  - Enforces `assertSameOrigin` CSRF guard and `property:moderate`.
  - Validates state machine transitions via `ALLOWED_PROPERTY_TRANSITIONS` (`DRAFT`, `PENDING_MODERATION`, `ACTIVE`, `UNDER_OFFER`, `SOLD`, `RENTED`, `EXPIRED`, `REJECTED`, `ARCHIVED`).
  - Requires a moderation reason (`>= 5` chars) when setting `REJECTED` or `ARCHIVED`.
  - Populates `publishedAt` on initial approval to `ACTIVE`, updates optional `isVerified` / `isFeatured` flags, records `AuditLog` (`admin.property.status_transition` / `admin.property.flags_update`), and revalidates `/properties` & `/`.

## Honest Empty State
- Until Prompt 09 introduces full owner/broker/builder listing creation, `/admin/properties` displays `0` counts and an explicit empty state without fabricated rows or dummy actions.
