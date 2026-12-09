# API Contracts

## Authentication, account, and admin APIs

Auth mutations require an exact same-origin `Origin`, strict Zod payloads, a request body no larger than 20 KB, and database-backed rate limits. Session cookies are set by server route handlers. Admin APIs additionally require the named server permission.

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create a pending account and request email verification. Returns actual delivery state; it never returns the token. |
| `POST` | `/api/auth/login` | Verify credentials, rotate/create an opaque server session, set HttpOnly cookie. |
| `POST` | `/api/auth/logout` | Revoke current server session and clear the cookie. |
| `POST` | `/api/auth/verify-email` | Consume email verification or change-email token from the request body. |
| `POST` | `/api/auth/resend-verification` | Generic resend response for pending or imported unverified accounts. |
| `POST` | `/api/auth/forgot-password` | Generic recovery response; eligible account receives one-time reset link. |
| `POST` | `/api/auth/reset-password` | Consume single-use reset token and revoke active sessions. |
| `GET` | `/api/auth/session` | Return the current actor and own account summary. |
| `GET`, `PUT` | `/api/account/profile` | Read or update the caller's profile only. |
| `PUT` | `/api/account/preferences` | Update the caller's notification preferences. |
| `PUT` | `/api/account/password` | Reauthenticate, change password, revoke sessions. |
| `POST` | `/api/account/email` | Request confirmation of a new email address. |
| `GET` | `/api/account/sessions` | List the caller's active sessions. |
| `DELETE` | `/api/account/sessions/:sessionId` | Revoke one of the caller's sessions. |
| `POST` | `/api/account/role` | Select a role already active on the caller's account. |
| `POST` | `/api/account/business-verification` | Submit a completed broker or builder profile for review. |
| `GET` | `/api/admin/users` | Search and paginate accounts; requires `admin:view_users`. |
| `GET` | `/api/admin/users/:id` | Read an account detail; requires `admin:view_users`. |
| `PUT` | `/api/admin/users/:id/status` | Suspend/reactivate an account; suspension revokes sessions. Requires `admin:suspend_users`. |
| `PUT` | `/api/admin/users/:id/roles` | Grant/revoke a role; requires `admin:manage_roles` and business approval for broker/builder roles. |
| `GET` | `/api/admin/verifications` | List pending broker/builder business reviews. |
| `PUT` | `/api/admin/verifications/:id` | Approve, reject, or suspend with an audit record and role update in one transaction. |

Password reset errors are intentionally generic at the request stage. Provider/database details and tokens are not returned in API errors. Admin role changes and business decisions are audited. See [`AUTHENTICATION_FLOW.md`](./AUTHENTICATION_FLOW.md) and [`ROLE_PERMISSION_MATRIX.md`](./ROLE_PERMISSION_MATRIX.md).

## CMS API Contracts

All admin endpoints require the matching server permission. Without a verified administrator session, protected requests return 401. Payload validation is strict Zod validation; version conflicts return 409; duplicate unique values return 409; missing records return 404. Errors never include raw Prisma query details.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET`, `POST` | `/api/admin/cms/pages` | Search/paginate page drafts; create a page draft |
| `GET`, `PUT` | `/api/admin/cms/pages/:pageId` | Read or update a draft with `expectedVersion` |
| `GET` | `/api/admin/cms/pages/:pageId/revisions` | Read up to 100 numbered snapshots |
| `POST` | `/api/admin/cms/pages/:pageId/revisions/:revisionId/restore` | Restore a snapshot as a new draft version |
| `POST` | `/api/admin/cms/pages/:pageId/publish` | Atomically publish the expected draft version |
| `POST` | `/api/admin/cms/pages/:pageId/unpublish` | Remove a page from public resolution |
| `GET`, `PUT` | `/api/admin/cms/settings` | Read/save global settings draft |
| `POST` | `/api/admin/cms/settings/publish` | Publish global settings at expected version |
| `GET`, `PUT` | `/api/admin/cms/navigation` | Read/save header or footer menu draft |
| `POST` | `/api/admin/cms/navigation/:placement/publish` | Publish a menu at expected version |
| `GET`, `POST` | `/api/admin/cms/media` | List asset metadata and storage readiness; POST returns 503 until an upload adapter is installed |
| `GET` | `/api/admin/cms/audit-logs` | Filter and paginate CMS audit records |

Public resolution uses server-rendered routes and does not expose a draft API. Public pages only read `status = PUBLISHED` and the corresponding published snapshot.

---

## Prompt 05 API Endpoints

### Public Taxonomy & Location Endpoints

- `GET /api/taxonomy/categories` — Active visible categories with allowed `ListingPurpose` rules and subtype counts.
- `GET /api/taxonomy/types?category=&purpose=` — Active subtypes matching primary or cross-category contexts and purpose eligibility.
- `GET /api/taxonomy/purposes` — Enabled `ListingPurpose` definitions (`BUY`, `RENT`, `LEASE`).
- `GET /api/taxonomy/fields?propertyTypeId=...&purpose=...` (or `?type=<slug|code>&purpose=...`) — Resolved `ResolvedPropertyField[]` schema and `schemaVersion`.
- `GET /api/locations/cities` — Active canonical `City` records + active `SearchRegion` entries (`Delhi NCR`).
- `GET /api/locations/localities?city=&q=` — Active localities resolved by canonical `City` ID, slug, or alias.
- `GET /api/locations/hierarchy` — Country -> State/UT -> City hierarchy alongside active search regions.
- `GET /api/locations/resolve?q=` — Canonical alias/region/city/locality resolver returning matched alias metadata.
- `GET /api/locations/suggest?q=&limit=` — Upgraded grouped autocomplete returning `LocationSuggestionItem[]` (`kind`, `slug`, `matchedAlias`).

### Admin Taxonomy & Location Endpoints (CSRF + RBAC + AuditLog)

Require `ADMIN` or `SUPER_ADMIN` (`admin:manage_taxonomy` or `admin:manage_locations`) and same-origin `Origin`/`Referer` validation:

- Categories: `GET/POST /api/admin/taxonomy/categories`, `PATCH/DELETE /api/admin/taxonomy/categories/[id]`, `POST /api/admin/taxonomy/categories/reorder`
- Property Types: `GET/POST /api/admin/taxonomy/types`, `PATCH/DELETE /api/admin/taxonomy/types/[id]`, `POST /api/admin/taxonomy/types/reorder`
- Listing Purposes: `GET/POST /api/admin/taxonomy/purposes`, `PATCH/DELETE /api/admin/taxonomy/purposes/[id]`
- Dynamic Fields: `GET/POST /api/admin/taxonomy/fields/definitions`, `PATCH/DELETE /api/admin/taxonomy/fields/definitions/[id]`, `GET/PUT /api/admin/taxonomy/fields/configurations/[propertyTypeId]`, `POST /api/admin/taxonomy/fields/validate-preview`
- Locations: `GET/POST /api/admin/locations`, `PATCH/DELETE /api/admin/locations/[level]/[id]`


## Prompt 06 — Search, Saved Searches & Admin Search Configuration APIs

- **Public Search APIs (`Cache-Control: no-store`)**:
  - `GET /api/search/properties`: Strict Zod validation (`parseAdvancedSearchUrl`) + `resolveSearchLocationScope` + `validateFiltersAgainstSchema`. Rejects invalid ranges/sorts/mismatched city-localities with HTTP `400`; returns `{ items, totalCount, page, pageSize, totalPages, filterSchema, locationScope, canonicalUrl, dbStatus }` with HTTP `200`.
  - `GET /api/search/filters`: Returns published filter schema (`includeDraftForAdmin: false`) scoped by `purpose`, `category`, and `type`.
  - `GET /api/search/presets`: Returns published & enabled quick search presets (`isPublished: true`, `isEnabled: true`).
- **Authenticated User Saved Searches (`assertSameOrigin` on writes, strictly user-scoped)**:
  - `GET /api/account/saved-searches`, `POST /api/account/saved-searches` (`201` max 50 active per user), `DELETE /api/account/saved-searches/[id]`.
- **Admin Search Studio (`admin:manage_search`, `assertSameOrigin` on writes)**:
  - `GET /api/admin/search/filters`: Returns admin workspace (draft + published schema, revisions, all presets).
  - `PUT /api/admin/search/filters`: Saves staged Draft changes (`draftConfigJson` / `hasUnpublishedDraft = true`) without modifying live public filters.
  - `POST /api/admin/search/filters/publish`: Promotes draft config to live columns, increments `configVersion`, creates `SearchConfigRevision`, writes `AuditLog`, and revalidates `/properties` & `/`.
  - `GET/POST /api/admin/search/presets`, `PATCH/DELETE /api/admin/search/presets/[id]`.


## Prompt 07 — Favorites & Property Listing Administration APIs

- **Authenticated User Favorites (`assertSameOrigin` on writes, `property:save`)**:
  - `GET /api/account/saved-properties`: Lists caller's saved active public properties (`PropertySummary[]`).
  - `POST /api/account/saved-properties`: Validates `propertyId`, confirms active public property exists (`404` otherwise), idempotently saves favorite (`201`, limit 100), writes `AuditLog`.
  - `DELETE /api/account/saved-properties/[propertyId]`: Strictly user-scoped deletion (`404` if missing or owned by another user), writes `AuditLog`.
- **Admin Property Inventory & Moderation (`property:moderate`, `assertSameOrigin` on writes)**:
  - `GET /api/admin/properties`: Paginated list with search (`q`), `status`, `category`, `city`, `verifiedOnly` filters and `statusCounts`.
  - `GET /api/admin/properties/[id]`: Detailed listing operational inspection + media + `AuditLog` history.
  - `PATCH /api/admin/properties/[id]/status`: Validated `ListingStatus` transitions (`ALLOWED_PROPERTY_TRANSITIONS`), requires reason (`>= 5` chars) for `REJECTED` / `ARCHIVED`, logs `AuditLog`, revalidates `/properties` and `/`.


## Prompt 08 — Public Property Detail & Admin Metadata APIs

- **Public Property Detail Endpoints**:
  - `GET /api/properties/[slug]`: Returns `PropertyDetailDto` for `ACTIVE`, non-deleted, unexpired properties. Returns `404` for unpublished/missing listings unless `?preview=true` is requested by an authorized `property:moderate` moderator, owner, lister, or active organization member (`Cache-Control: no-store`).
  - `GET /api/properties/[slug]/related?limit=4`: Returns active matched similar properties (`PropertySummary[]`) excluding the source listing.
- **Admin Inspector Endpoints (`property:moderate`, `assertSameOrigin` on writes)**:
  - `GET /api/admin/properties/[id]` (plus `?scope=inspector`): Returns full listing breakdown, taxonomy attributes, categorized media, owner/organization attribution, allowed status transitions, and `AuditLog` history.
  - `PATCH /api/admin/properties/[id]`: Validates permitted metadata (`title`, `description`, `price`, `isPriceNegotiable`, `isVerified`, `isFeatured`, `reraRegistrationNo`, `reason`), recalculates `pricePerSqft`, writes `AuditLog` (`PROPERTY_ADMIN_METADATA_UPDATED`), and revalidates `/`, `/properties`, `/property/[slug]`, and `/admin/properties/[id]`.


## Prompt 09 — Property Posting, Media Upload & Moderation APIs

- **Seller Inventory & Posting APIs (`property:create_draft`, `assertSameOrigin` on writes)**:
  - `GET /api/account/properties`: Returns paginated listings scoped strictly to caller (`ownerId`, `listedById`, or active verified org inventory) with `statusCounts` and city/category/search filters (`Cache-Control: no-store`).
  - `POST /api/account/properties`: Validates `propertyPostingMutationSchema`, verifies purpose/category/subtype/city-locality consistency, hydrates overlapping core specs into taxonomy attributes, runs `validateDynamicFieldValues` on `SUBMIT`, enforces cover/media limits and `CmsAsset` ownership, never allows seller self-approval when `requireModeration = true`, writes `Property`, `PropertyMedia`, `PropertyStatusHistory`, and `AuditLog`, and returns `201`.
  - `GET /api/account/properties/[id]`: Owner/org/moderator read access returning `WizardEditableDraft` (rejects unrelated owners with `403`).
  - `PATCH /api/account/properties/[id]`: Enforces `expectedVersion` optimistic concurrency (`409` on mismatch) and optional `reReviewOnCriticalEdit` moderation reset when editing published properties.
  - `PATCH /api/account/properties/[id]/status`: Executes validated owner lifecycle actions (`SUBMIT`, `RESUBMIT`, `PAUSE`, `RESUME`, `MARK_SOLD`, `MARK_RENTED`, `REOPEN_DRAFT`, `ARCHIVE`).
- **Property Media Upload & Serving APIs**:
  - `GET /api/media/upload`: Authenticated check returning `getPropertyMediaStorageStatus()` (`401` if unauthenticated).
  - `POST /api/media/upload`: Same-origin CSRF + `property:create_draft` permission + honest storage availability check (`503 STORAGE_UNAVAILABLE` if unconfigured in production) + magic-byte/MIME/size validation -> persists `CmsAsset` and returns `201 { asset }`.
  - `DELETE /api/media/upload/[assetId]`: Deletes unattached `CmsAsset` records owned by caller (`assertSameOrigin`).
  - `GET /api/media/file/[assetId]`: Streams `LOCAL_DEV` assets with `X-Content-Type-Options: nosniff` and safe inline caching headers.
- **Amenities & Operational Settings & Media Moderation**:
  - `GET /api/properties/amenities`: Public reference list `{ amenities, limits }`.
  - `GET/PUT /api/admin/properties/settings`: Restricted to `admin:manage_system_settings` (`SUPER_ADMIN`; returns `403` to non-super admins), persists `PropertyPostingSettings` + `AuditLog`.
  - `PATCH /api/admin/properties/[id]/media/[mediaId]`: Restricted to `property:moderate`; approves or rejects individual `PropertyMedia` rows (`moderationStatus`, `moderationNote`), clears `isPrimary` if rejected, writes `AuditLog`, and revalidates listing paths.

## Prompt 11 — Property Owner Dashboard, Analytics, Enquiries, Notifications & Admin Operations

- **Owner Dashboard Overview & Property Endpoints**:
  - `GET /api/owner/overview`: Returns real listing counts across all lifecycle states, recent listings, pending actions, recent enquiries, 30-day account analytics trend, unread notifications, owner account summary, and published `"owner-dashboard"` CMS configuration (`Cache-Control: no-store`).
  - `GET /api/owner/properties/[id]`: Strictly ownership-scoped (`ownerId` / `listedById` / org inventory permission); returns complete property specs, media, moderation/status timeline (`PropertyModerationHistory`, `PropertyStatusHistory`), `pendingRevision`, and live engagement metrics.
  - `GET /api/account/properties`: Extended with `sort` (`updated_desc`, `price_asc`, `price_desc`, `views_desc`), `viewsTotal`, `uniqueViewsTotal`, `enquiryCount`, `favoriteCount`, and `hasPendingRevision`.
- **Owner Analytics Endpoints**:
  - `GET /api/owner/analytics?rangeDays=7|30|90`: Aggregates daily view & unique visitor series plus top properties owned by the actor.
  - `GET /api/owner/properties/[id]/analytics?rangeDays=7|30|90`: Returns privacy-safe view totals, daily series, enquiry count, favorite count, and site visit count for an owned property (`404` for unauthorized access).
- **Owner Enquiries, Notifications & Profile Endpoints**:
  - `GET /api/owner/enquiries` and `GET /api/owner/enquiries/[id]`: Strictly ownership-scoped read views backed directly by the `Enquiry` PostgreSQL model (`Cache-Control: no-store`).
  - `GET /api/owner/notifications`, `PATCH /api/owner/notifications`, and `PATCH /api/owner/notifications/[id]`: Authenticated notification inbox supporting `ALL`/`UNREAD` filtering and `MARK_READ`/`MARK_ALL_READ` mutations with same-origin CSRF check.
  - `GET/PUT /api/owner/profile` and `GET/PUT /api/owner/settings`: Updates `OwnerProfile`, `User`, `UserProfile`, and `UserNotificationPreference` with strict Zod validation (zero role/status escalation) and automatic `phoneVerifiedAt` reset if the phone number changes.
- **Admin Owner Operations & Pending Revisions**:
  - `GET /api/admin/users/owners`: Restricted to `admin:view_users`; searches verified/pending owners with real live/pending/draft/paused counts.
  - `PATCH /api/admin/users/owners/[id]/status`: Restricted to `admin:suspend_users`; suspends or reactivates owner accounts, revokes active sessions on suspension, optionally pauses active listings, notifies the owner, and records `AuditLog`.
  - `PATCH /api/admin/properties/[id]/revision`: Restricted to `property:moderate`; approves (`APPROVE`) or declines (`REJECT`) queued `pendingRevision` changes on active properties without taking live properties offline.

## Prompt 12 — Broker & Multi-Agent Agency APIs

- **Broker Overview, Inventory, Analytics, Leads & Profile (`requireVerifiedBrokerOrOnboardingUser`)**:
  - `GET /api/broker/overview`: Returns Independent/Agency mode, real KPI counts, active agency context, assigned inventory summary, recent enquiries, analytics summary, and published `"broker-dashboard"` CMS config (`Cache-Control: no-store`).
  - `GET /api/broker/properties/[id]`: Strictly scoped property detail cockpit with active agent assignment, historical assignments, and mutation capability flags (`403` across agencies).
  - `GET /api/account/properties`: Extended with `scope` (`all`, `mine`, `assigned`, `agency`) and `assignedToUserId` filtering alongside `organizationName` / `assignedToName` metadata.
  - `GET /api/broker/analytics?rangeDays=7|30|90`: Portfolio-wide brokerage analytics and by-agent view attribution (`byAgentSummary`).
  - `GET /api/broker/leads` & `PATCH /api/broker/leads`: Enquiry pipeline queries and manager lead assignment via `EnquiryAssignment` + `AuditLog`.
  - `GET/PUT /api/broker/profile` & `GET/PUT /api/broker/settings`: Broker RERA/profile updates (triggers compliance re-review on RERA/firm changes without role escalation) and notification/privacy controls.
- **Agency Governance, Team, Invitations & Assignments**:
  - `GET/POST/PUT /api/broker/agency`: Retrieve caller's agency workspace, create `BROKER_AGENCY` organization (`OWNER`), or update corporate profile (`expectedVersion` optimistic concurrency + re-review trigger).
  - `GET /api/broker/agency/team`: Agency directory and manager-only pending invitations view.
  - `GET/POST /api/broker/agency/invitations` & `DELETE /api/broker/agency/invitations/[invitationId]`: List incoming invites for signed-in user, dispatch expiring hashed invitations with honest `deliveryStatus`, or revoke pending invites.
  - `POST /api/broker/agency/invitations/accept`: Atomically claim valid single-use email-matched invitation token.
  - `PATCH /api/broker/agency/members/[memberId]`: Promote/demote member roles (`ADMIN`/`MANAGER`/`AGENT`/`STAFF`), suspend, or revoke membership with automatic deactivation of active `PropertyAssignment` and `EnquiryAssignment` rows.
  - `GET/POST /api/broker/agency/assignments`: Inspect assignable agency inventory and assign/reassign listings to active team members (`AuditLog` + `Notification`).
- **Admin Brokers & Agencies**:
  - `GET /api/admin/users/brokers`: Search/filter registered brokers and their verification/agency affiliation metrics (`admin:view_users`).
  - `GET /api/admin/agencies` & `GET /api/admin/agencies/[id]`: Search/paginate real estate agencies and inspect members, properties, verification status, and audit logs (`admin:view_users`).
  - `PATCH /api/admin/agencies/[id]/status`: Verify (`VERIFIED`), reject (`REJECTED`), suspend (`SUSPENDED`), or reactivate (`REACTIVATE`) agencies (`admin:review_business_verifications`).

### Prompt 13 Enquiry, Lead CRM, Site Visits & Notification Endpoints
- **Public Enquiry Intake & Contact Reveal**:
  - `POST /api/enquiries`: Validate enquiry/callback/site-visit submission against Zod + `CrmPlatformSettings`, prevent demo/draft/self enquiries, enforce IP throttling, `idempotencyKey` replay (`200`), and cooldown deduplication (`409`), persisting `Enquiry`, `Lead`, `ContactConsentRecord`, `SiteVisit`, and `NotificationOutboxEvent`.
  - `POST /api/properties/[id]/contact-reveal`: Consent-gated reveal of authorized business desk phone respecting `Property.contactPreference` and recording `ContactRevealLog` + `AuditLog`.
- **Buyer & Owner Enquiries**:
  - `GET /api/buyer/enquiries`: Signed-in buyer enquiry tracker returning `BUYER_SAFE_STATUS_LABELS` and site visits (omitting internal CRM notes/scores).
  - `PATCH /api/buyer/site-visits/[visitId]`: Signed-in buyer visit cancellation (`CANCELLED` + reason + advertiser notification).
  - `GET /api/owner/enquiries` & `PATCH /api/owner/enquiries/[id]`: Scoped owner inbox supporting `UPDATE_STATUS`, `SCHEDULE_FOLLOW_UP`, and `RESPOND_VISIT` (`CONFIRM` | `RESCHEDULE_REQUEST` | `DECLINE` | `COMPLETE`).
- **Broker Agency CRM & Analytics**:
  - `GET /api/broker/leads?view=crm`: Filtered, paginated agency CRM lead list with `statusCounts` and `dueSummary` (`STAFF` phone/email masked).
  - `GET / PATCH /api/broker/leads/[id]`: Lead detail inspection (`LeadNote`, `LeadFollowUp`, `SiteVisit`, `LeadActivity`) and actions `STATUS` (validated transition + optimistic `expectedVersion`), `PRIORITY`, `QUALIFICATION`, `ASSIGN`.
  - `POST / PATCH /api/broker/leads/[id]/notes`: Create/edit own internal agency notes (`STAFF` blocked `403`).
  - `POST /api/broker/leads/[id]/follow-ups` & `PATCH /api/broker/leads/[id]/follow-ups/[followUpId]`: Schedule, complete, reschedule, or cancel follow-ups in UTC/IST.
  - `GET /api/broker/follow-ups`: Overdue, due-today (IST), upcoming, and completed follow-up buckets.
  - `PATCH /api/broker/site-visits/[visitId]`: Confirm, reschedule, decline, complete, or mark no-show on site visits.
  - `GET /api/broker/crm-analytics`: Funnel counts, conversion rates, site visit metrics, and per-agent breakdown.
- **Super Admin CRM, Outbox Jobs & WhatsApp Webhook**:
  - `GET / POST /api/admin/crm`: Masked CRM oversight overview + `SUPER_ADMIN` audited contact reveal (`REVEAL_CONTACT`) and outbox batch retry (`RETRY_OUTBOX`).
  - `GET / PUT /api/admin/crm/settings`: Manage `CrmPlatformSettings`.
  - `POST /api/crm/jobs/reminders`: Cron-secret (`x-crm-cron-secret`) or Admin-authenticated idempotent follow-up reminder & outbox dispatch job.
  - `GET / POST /api/webhooks/whatsapp`: Meta webhook hub verification and HMAC-SHA256 verified delivery status callback.


## Prompt 16 — Centralized Media Management & Branding APIs

- **Media Upload & Lifecycle**:
  - `POST /api/media/upload-signature`: Pre-upload authorization, quota & rate-limit check, `PENDING_UPLOAD` row creation, and SHA-1 signed Cloudinary upload parameters (never exposes `CLOUDINARY_API_SECRET`).
  - `POST /api/media/finalize`: Verifies direct-to-Cloudinary upload via Cloudinary Admin Resource API before marking `CmsAsset` as `AVAILABLE`.
  - `POST /api/media/upload` & `DELETE /api/media/upload/[assetId]`: Server-mediated multipart upload with binary magic-byte verification and unattached asset cleanup.
- **Media Library, Folders, Tags & Safe Replacement**:
  - `GET / POST /api/media/assets`: Paginated, role-scoped asset query (`ADMIN_LIBRARY`, `CMS_PICKER`, `MY_ASSETS`) and multipart upload intake.
  - `GET / PATCH / DELETE /api/media/assets/[assetId]`: Detailed asset inspection (with active `references` and `hasRetainedRevisionDependency`), metadata/transformation updates, archive/restore, and reference-protected permanent deletion (`SUPER_ADMIN`).
  - `POST /api/media/assets/[assetId]/replace`: Safe global or targeted asset replacement across `PropertyMedia`, `CmsSection`, `EditorialArticle`, and `MediaReference`.
  - `GET / POST /api/media/folders` & `PATCH /api/media/folders/[folderId]`: Folder listing, creation, rename, parent move (with cycle detection), and non-empty archive protection.
  - `POST /api/media/bulk-move`: Bulk move assets into a target folder.
  - `GET / POST /api/media/tags`: List and create reusable media tags.
- **Public & Private Media Delivery**:
  - `GET /api/media/file/[assetId]`: Streams `PUBLIC` `LOCAL_DEV` assets (`X-Content-Type-Options: nosniff`, `?download=1` attachment support); blocks `PRIVATE` assets (`403`).
  - `POST /api/media/private-token`: Issues a 5-minute HMAC-SHA256 signed access token for authorized `PRIVATE` verification documents.
  - `GET /api/media/private/[assetId]?token=...`: Verifies session + HMAC token and streams private documents with `Cache-Control: private, no-store, no-cache, must-revalidate` and `X-Robots-Tag: noindex, nofollow`.
- **Admin Storage Overview, Media Settings & Website Branding**:
  - `GET / POST /api/admin/media/overview`: Storage usage breakdown by type/purpose and dry-run or confirmed orphan media reconciliation.
  - `GET / PUT /api/admin/media/settings`: Read/update `MediaPlatformSettings` (`SUPER_ADMIN`).
  - `GET / PUT / POST /api/admin/website/branding`: Read branding config, save branding draft (`PUT`), and publish branding configuration (`POST`).


## Prompt 17 — Notification Center, Preferences & Admin Communication APIs

- **User Notification & Preference APIs**:
  - `GET / PATCH /api/notifications`: Paginated Notification Center query (`ALL`, `UNREAD`, `READ`, `ARCHIVED`, category, search `q`, date range) and `Mark All Read`.
  - `PATCH /api/notifications/[id]`: Mutate single notification state (`READ`, `UNREAD`, `ARCHIVE`, `UNARCHIVE`) strictly scoped to `actor.userId`.
  - `GET /api/notifications/bell`: Bounded recent notification summary (`take: 8`) + `unreadCount` + `serverTimestamp`.
  - `GET / PUT /api/notifications/preferences`: Read and update multi-channel user notification preferences + CMS guidance copy.
- **Admin Notification & Queue APIs**:
  - `GET / POST /api/admin/notifications/overview`: Genuine notification/delivery metrics, provider health, and on-demand background worker execution (`OUTBOX_WORKER`, `DUE_REMINDERS`, `SAVED_SEARCH_DIGEST`, `ALL`).
  - `GET /api/admin/notifications/templates` & `PUT / POST /api/admin/notifications/templates/[templateId]`: List templates, save draft, publish version, restore revision, and dispatch authorized test email.
  - `GET /api/admin/notifications/delivery-logs`: Paginated, privacy-masked external delivery audit logs.
  - `GET / POST /api/admin/notifications/queue`: Inspect outbox queue & scheduled reminders, retry eligible failed jobs, or cancel pending jobs/reminders.
  - `GET / PUT /api/admin/settings/notifications`: Read and update `NotificationPlatformSettings`.


---

## Prompt 18: Technical SEO & System Performance APIs
- `POST /api/monitoring/vitals`: Ingests browser Core Web Vitals (`LCP`, `INP`, `CLS`, `TTFB`, `FCP`).
- `GET /api/admin/seo/overview`: Runs live Technical SEO Audit + returns SEO workspace state.
- `GET | PUT | POST /api/admin/seo/settings`: Save draft, publish live, or restore revision for `SeoGlobalConfig`.
- `GET | POST /api/admin/seo/locations`: List and upsert/publish `SeoLocationMetadata` overrides.
- `GET | POST | DELETE /api/admin/seo/redirects`: Manage safe redirect rules with loop/cycle detection.
- `GET | POST /api/admin/system/performance`: Retrieve system performance telemetry and execute live DB diagnostic probes.
