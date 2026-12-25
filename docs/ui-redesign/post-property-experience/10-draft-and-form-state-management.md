# 10 — Draft Persistence and Form State Management (Phase 24)

## Real Backend Draft Persistence (Zero Fake Persistence)
Property25 supports real database-backed property drafts via `POST /api/account/properties` and `PATCH /api/account/properties/[id]` with optimistic concurrency (`expectedVersion` / `version`):
- Clicking **Save Draft** (available inside the step header on all viewports and inside the mobile sticky bar) persists the current listing payload with `mode: "DRAFT"` once Category, Subtype, City/Town, and Locality/Area are present.
- Returning response updates `propertyId`, `propertySlug`, `referenceCode`, `version`, and `status`, resets `isDirty = false`, and immediately reveals the `data-testid="wizard-saved-draft-banner"` banner with `PropertyStatusBadge`, reference code (`Ref: P25-... · vN`), and a direct **Private Preview** link.

## Authoritative Save-State Indicator (`data-testid="property-editor-save-state"`)
Single accessible `aria-live="polite"` status pill visible across every viewport:
1. `New draft` — before first backend save.
2. `Unsaved changes` — amber dot pill whenever any field changes (`isDirty === true`).
3. `Saving...` / `Publishing...` — Burgundy Prime spinner pill while a network request is active.
4. `Saved · vN` — green checkmark pill upon verified HTTP `200`/`201` persistence.
5. `Save Failed` — red alert pill accompanied by actionable `role="alert"` error message on network or validation failure.

## Unsaved-Changes & Duplicate-Submission Protection
- `beforeunload` browser guard prevents accidental data loss when `isDirty && !submittedComplete`.
- `if (saving || submitting) return;` guard plus `disabled={submitting || saving}` on Save Draft, desktop Submit, and mobile Submit buttons prevent duplicate property records from rapid double-clicks.
- Editing an existing draft (`initialDraft` prop from Owner/Broker/Admin dashboard) hydrates all 9 steps cleanly, surfaces moderator feedback (`moderationReason`) for `CHANGES_REQUESTED` / `REJECTED` listings, and discloses moderation re-review rules for critical edits on `ACTIVE` listings.
