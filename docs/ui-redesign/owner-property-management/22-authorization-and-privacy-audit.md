# 22 — Authorization, Security & Privacy Audit

## 1. Server-Side Ownership & Route Isolation
- **Inventory & Detail Guards:** `/dashboard/owner/properties`, `/properties/[id]`, `/properties/[id]/edit`, and `/properties/[id]/preview` enforce server-side authentication (`redirect` to `/login`), feature enablement, and ownership scoping (`listManagedProperties()`, `getOwnerPropertyDetail()`, `getEditablePropertyDraft()`, `getPublicPropertyDetailBySlug({ actor, allowDraftPreview: true })`).
- **Mutation Authorization & CSRF:** `POST /api/account/properties` and `PATCH /api/account/properties/[id]/status` enforce `assertSameOrigin()`, `assertPropertyMutationAccess()`, `expectedVersion` optimistic concurrency (`409` on conflict), and `assertOwnerSubmission()` entitlement checks server-side.
- **Cross-Owner IDOR Protection:** Mutating URL `[id]` parameters cannot load or modify another owner's property, draft preview, or media asset (`AuthorizationError` / `PropertyNotFoundError`).

## 2. Privacy & Document Protection
- **Private Address & Verification Documents:** Private street addresses and verification documents never appear in public cards or public previews (`PropertyListingPreview` shows locality/city only while explicitly indicating private address stays hidden).
- **Protected Property Media:** `src/middleware.ts` continues gating `/images/properties/*`; dev showroom uses strictly public architectural photography (`/images/categories/*`, `/images/hero/*`) and synthetic non-customer fixture names, returning `404` outside `NODE_ENV=development`.
- **No Raw Server Error Leakage:** Error banners show clean human-readable recovery copy without stack traces or internal DB payloads.
