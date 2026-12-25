# 13 — Submission and Moderation Integration (Phase 24)

## Preserved Multi-Role Submission Architecture
All role-based submission pathways and moderation status transitions remain strictly controlled by existing server rules:

| Actor Role | Step 9 CTA Label | Backend Submission Flow | Resulting Listing Status | Post-Submit Destination |
|---|---|---|---|---|
| **Self Property Owner (`OWNER`)** | `Save & continue` | Saves validated draft → checks `/api/account/properties/[id]/listing-entitlement` → creates single-listing batch (`/api/listing-batches`) → redirects to Razorpay checkout (`₹99 / 30 days`) | `DRAFT` → checkout → `PENDING_MODERATION` | `/dashboard/owner/listing-checkout?batch=<id>` → `/dashboard/owner/properties` |
| **Broker / Agency Admin (`BROKER`, `AGENCY_ADMIN`)** | `Save & add to listing batch` | Saves validated draft → checks entitlement → creates/appends batch (`₹25 / listing`, min 5 = `₹125`) → redirects to batch checkout | `DRAFT` → checkout → `PENDING_MODERATION` | `/dashboard/broker/listing-checkout?batch=<id>` → `/dashboard/broker/properties` |
| **Builder (`BUILDER`)** | `Submit Listing for Review` | Submits directly via `POST/PATCH /api/account/properties` (`mode: "SUBMIT"`) | `PENDING_MODERATION` | `/dashboard/builder/properties` |
| **Super Admin / Admin / Moderator** | `Submit Listing for Review` | Authorized direct publication via `POST/PATCH /api/account/properties` (`mode: "SUBMIT"`) | `ACTIVE` | `/admin/properties` + Live Public Page link |
| **Public Launch Request (`isPublicLaunchMode()`)** | `Submit Property Listing Request` | `POST /api/public/listing-requests` with honeypot + explicit consent | Moderation desk queue (`referenceCode`) | Confirmation card (never auto-publishes) |

## Submission Reliability & Confirmation UX
- **Pre-Submit Validation Sweep:** Submitting validates every step (`0..7`) sequentially before calling any endpoint, auto-jumping to the first invalid step with an explicit `role="alert"` error message.
- **Duplicate Prevention:** `if (saving || submitting) return;` paired with disabled buttons + spinner states prevents accidental duplicate submissions.
- **Confirmation Screen (`data-testid="wizard-submission-confirmation"`):** Displays exact backend `status` badge (`ACTIVE` vs `PENDING_MODERATION`), `Ref: <referenceCode>`, entered property headline, truthful next-step copy, and role-appropriate links (`Manage My Properties` / `Back to Property Inventory`, `Open Private Preview`, and `View Live Public Page` exclusively when `ACTIVE`).
- **Private Preview & Moderation Notes:** Existing drafts and `CHANGES_REQUESTED` / `REJECTED` properties display `PropertyStatusBadge`, `version`, moderator notes, and critical-edit re-review disclosures cleanly at the top of the wizard.
