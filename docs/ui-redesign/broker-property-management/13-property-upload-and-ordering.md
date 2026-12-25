# 13 — Property Upload & Ordering

## 1. Preserved Upload Pipeline (`MediaUploadManager`)

All photo uploads, drag-and-drop queues, upload progress/pending states, cover image selection (`isPrimary`), sort-order adjustments (`sortOrder`), and media deletions continue to operate through the audited production media pipeline inside `/dashboard/broker/properties/new` and `/dashboard/broker/properties/[id]/edit`:

- **Protected Storage Preservation:** Existing `/api/protected-property-file` authentication enforcement remains untouched (confirmed live during Phase 32 Playwright testing, which verified `401 Unauthorized` when unauthenticated clients attempt direct access to `/images/properties/*`).
- **Cover Image Clarity:** Both the editor (`MediaUploadManager`) and cockpit gallery (`BrokerPropertyCockpit`) clearly mark the active primary photograph with a Burgundy Prime `Cover` badge so brokers know which photo represents their property in search results and inventory rows.
- **Missing Media Safeguard:** Both `PropertyCompletenessChecklist` and the empty Media tab call out that a cover photograph is required before submitting a listing for moderation review.
