# Property Moderation Workflow & Admin Controls

## Admin Routes & Workspaces

- `/admin/properties` (`src/app/admin/properties/page.tsx`): Full inventory console (`AdminPropertiesConsole`) filterable across all 11 lifecycle statuses including `PENDING_MODERATION`, `CHANGES_REQUESTED`, `PAUSED`, `ACTIVE`, `SOLD`, `RENTED`, `REJECTED`, `ARCHIVED`.
- `/admin/properties/pending` (`src/app/admin/properties/pending/page.tsx`): Focused moderation queue defaulting to `initialStatus="PENDING_MODERATION"`.
- `/admin/properties/[id]` (`src/app/admin/properties/[id]/page.tsx` & `AdminPropertyDetailInspector`): Full inspection view showing:
  - Internal `privateAddress` & `societyName` (admin-only).
  - Advertiser user identity & organization verification status.
  - Per-asset media moderation (`Approve` / `Reject`) calling `PATCH /api/admin/properties/[id]/media/[mediaId]` (rejected primary images automatically clear `isPrimary`).
  - Quick status actions (`Approve & Publish`, `Request Changes`, `Reject`) and manual transition controls via `PATCH /api/admin/properties/[id]/status`.
  - Dedicated `PropertyModerationHistory` timeline alongside chronological `AuditLog` entries.
- `/admin/properties/settings` (`src/app/admin/properties/settings/page.tsx` & `AdminPostingSettingsConsole`): System settings (`SUPER_ADMIN` / `admin:manage_system_settings`) managing upload counts/size caps, `requireCoverImage`, `requireModeration`, `reReviewOnCriticalEdit`, `allowPausePublished`, `allowedPurposes`, `allowedRoles`, and `submissionGuidance` persisted in `PropertyPostingSettings`.
- `/admin/website/post-property` (`src/app/admin/website/post-property/page.tsx` & `PostPropertyCmsEditor`) & CMS Studio tab `"Post Property"`: Edits and publishes `POST_PROPERTY_CONFIG` + `FAQ` sections for CMS page slug `"post-property-guide"`.

## Admin Status Transitions (`transitionAdminPropertyStatus`)

Defined in `src/modules/properties/admin-service.ts` and `ALLOWED_PROPERTY_TRANSITIONS` (`src/validations/property-admin.ts`):

- Mandatory moderation rationale (`reason` >= 5 characters) enforced server-side when transitioning to `REJECTED`, `CHANGES_REQUESTED`, or `ARCHIVED`.
- Writes atomic records to `Property`, `PropertyModerationHistory`, `PropertyStatusHistory`, and `AuditLog`.
- Public APIs (`PUBLIC_PROPERTY_INCLUDE`, `DETAIL_PROPERTY_INCLUDE`) filter attached media to `moderationStatus: "APPROVED"`.
