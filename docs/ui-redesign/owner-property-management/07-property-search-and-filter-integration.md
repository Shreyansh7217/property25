# 07 — Property Search, Filter & Sort Integration

All inventory queries hit the authoritative server endpoint `GET /api/account/properties` (`listManagedProperties(actor, filters)`), preserving full-portfolio server-side search, filtering, sorting, and pagination (`Cache-Control: no-store`).

| Control | Query Param | Supported Values / Behavior |
| --- | --- | --- |
| Search Input | `q` | Debounced (`320ms`) full-portfolio search across title, locality, city, and reference code; sequence counter (`requestCounterRef`) prevents stale response overwrites |
| Status Tabs | `status` | `ALL`, `ACTIVE`, `PENDING_MODERATION`, `CHANGES_REQUESTED`, `DRAFT`, `PAUSED`, `SOLD`, `RENTED`, `ARCHIVED` |
| Category Filter | `category` | `ALL`, `residential`, `commercial`, `plots-land` |
| City Filter (Mobile Sheet) | `city` | Free-text city match against owner's authorized inventory |
| Sort Order | `sort` | `updated_desc` (Recently Updated), `price_asc`, `price_desc`, `views_desc` (Most Viewed — backed by real complete DB view counts) |
| Pagination | `page`, `pageSize=12` | Server-paginated slices while `statusCounts` always returns complete authorized portfolio totals |
