# 08 — Account Verification Experience (Phase 27)

## Honesty & Server-Truth Policy

All verification indicators in Property25 are strictly bound to real PostgreSQL fields returned by `getOwnAccount`:
- **Email Verification:** `User.emailVerifiedAt !== null`
- **Mobile Verification:** `User.phoneVerifiedAt !== null` (distinct from `User.phone !== null` unverified)
- **Business Verification (`BROKER` / `BUILDER`):** `BusinessVerification` record (`type`, `status`, `submittedAt`, `reviewedAt`, `decisionReason`)

No decorative trust shields, fake KYC checkmarks, fake Aadhaar/PAN badges, or fabricated verification percentages were introduced.

## Semantic Verification Status System (`VerificationStatusBadge`)

| Backend Status | Visual Variant | Icon | Accessible Meaning |
| --- | --- | --- | --- |
| `VERIFIED` / `ACTIVE` | `success` (green `#18794E`) | `CheckCircle2` | Confirmed on account |
| `PENDING_REVIEW` / `PENDING_VERIFICATION` | `warning` (amber `#935500`) | `Clock3` | Submitted or awaiting user/admin confirmation |
| `REJECTED` / `SUSPENDED` | `destructive` (red `#B42318`) | `XCircle` | Action required or paused; displays `decisionReason` when present |
| `NOT_SUBMITTED` | `secondary` (Soft Slate) | `Circle` | Ready to submit once business fields are complete |

Every status indicator pairs an icon, semantic border/tint, and readable text label so status is never conveyed by color alone (WCAG 1.4.1).

## Business Verification Workflow Integration

- Shown cleanly in `ProfileEditor` when `accountType` is `BROKER` or `BUILDER`.
- Surfaces reviewer feedback (`decisionReason`) and review/submission dates (`formatAccountDate`) directly inside the `Business verification` row.
- Calls `POST /api/account/business-verification` and updates UI state cleanly (`VERIFIED` for auto-approved eligible brokers, `PENDING_REVIEW` for builders) while preventing duplicate submission while `PENDING_REVIEW` or `VERIFIED`.
- Displays an explicit `Alert tone="warning"` inside the Developer Organization block explaining that updating registered builder business fields resets verification status and requires a fresh review.
