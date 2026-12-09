# Development Rules

- Preserve the modular monolith boundaries: route handlers parse/authorize, `src/modules` implements domain behavior, and `src/validations` defines request contracts.
- Use server components by default. CMS writes are route handlers with server-side permission checks; public content is rendered from published snapshots.
- Do not fabricate property, user, lead, transaction, or media records. CMS starter copy is first-party site copy and is inserted only by the guarded development seed.
- Keep database changes additive. Update Prisma schema, add a committed migration, validate/generate the Prisma client, and document whether the target database actually received it.
- Preserve optimistic concurrency and transaction boundaries for any CMS mutation. A version conflict must not partially update page sections or logs.
- Keep user-generated content as structured text. Any future HTML block requires a reviewed sanitizer and explicit schema.
- Do not add upload UI/API success states until a provider adapter can upload, verify, and persist the returned object.
- Record feature scope and known prerequisites in `docs/IMPLEMENTATION_LOG.md`.
- Keep taxonomy, location, and dynamic property field logic strictly declarative: validate field definitions and visibility conditions against Zod AST schemas (`fieldVisibilityConditionSchema`), and never evaluate executable code strings from the database.
- Enforce referential integrity for location and taxonomy lifecycles: prohibit destructive deletion of records attached to children or listings (use `ARCHIVED` or `isActive = false` instead), validate Indian pincodes (`^[1-9][0-9]{5}$`) and paired coordinates when provided, and never invent default coordinates or listing counts.
- Validate CMS showcase entity references (`CATEGORY_SHOWCASE`, `LOCATION_SHOWCASE`) server-side on draft save and publish so unpublished pages cannot link inactive or nonexistent taxonomy/location IDs.
- Keep PropertyCard and public result payloads strictly separated from private advertiser PII (`email`, `phone`, `passwordHash`) and never invent demo counts or active listings when PostgreSQL inventory is `0`.
- Enforce strict state-machine validation (`ALLOWED_PROPERTY_TRANSITIONS`) and audit logging on every listing status transition, and block non-active listings from being favorited or leaked publicly.
- Synchronize overlapping Step 4/5 core property fields into `dynamicAttributes` server-side before `validateDynamicFieldValues` on `SUBMIT` so taxonomy validation and public detail displays stay consistent without requiring duplicate data entry.
- Keep temporary development uploaded property media inside the gitignored `storage/property-media/` directory via `CmsAsset` metadata and never treat unverified data URIs or client-only preview URLs as persisted media.
- Preserve strict separation between legal listing ownership (`Property.ownerId` / `listedById`) and operational agency assignment (`PropertyAssignment` / `EnquiryAssignment`); never invent sample team rosters, fake agency verification states, fake invitations, or fake brokerage leads when PostgreSQL tables are empty.
- Never synthesize fake enquiries, fake site visit confirmations, or fake WhatsApp/email deliveries; record external transport states honestly (`NOT_CONFIGURED`, `DEV_CAPTURED`, `FAILED`, `SENT`), persist all timestamps in UTC while rendering IST (`Asia/Kolkata`) consistently in UI/filters, and strictly isolate buyer-safe status summaries from private internal agency notes (`LeadNote`).


---

## Prompt 18: Performance & SEO Engineering Rules
- Wrap shared server-component page/metadata loaders in `React.cache()` to prevent duplicate database queries between `generateMetadata()` and `Page()`.
- Never block initial HTML response rendering on non-critical analytics writes (`recordQualifiedPublicPropertyVisit`).
- Keep `"use client"` components free of server-only imports (`next/headers`) by placing shared schemas and default constants in `src/validations/*`.
