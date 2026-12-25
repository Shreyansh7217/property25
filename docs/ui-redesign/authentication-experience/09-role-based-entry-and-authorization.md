# 09 — Role-Based Entry & Authorization Architecture

## 1. Supported Public vs Server-Only Roles

| Role Identifier | Publicly Selectable? | Onboarding / Redirection Behavior |
| --- | --- | --- |
| `BUYER` (Property Viewer) | **Yes** (via `Property Viewer`) | Redirects to requested `/property/*` or `/properties` (via `/complete-profile` if phone missing — no OTP required). |
| `OWNER` (Self Owner) | **Yes** (via `Property Lister` -> `Self Owner`) | Redirects to `/dashboard/owner` (`₹99/30d` listing plan). |
| `BROKER` | **Yes** (via `Property Lister` -> `Broker`) | Auto-approved; redirects to `/dashboard/broker` (`₹25×min 5` plan). Existing non-broker accounts can activate via `/broker/onboarding`. |
| `BUILDER` | **Parameterized (`?accountType=BUILDER`)** | Redirects to `/dashboard/builder` once verified, else `/dashboard/profile`. |
| `TENANT` | Existing DB role | Treated as Viewer context when active. |
| `SUPER_ADMIN`, `ADMIN`, `MODERATOR`, `SUPPORT_STAFF`, `AGENCY_ADMIN` | **NEVER publicly selectable** | Server-only role assignment; verified by `tests/phase26-authentication.test.tsx`, `tests/master-account-policy.test.ts`, and `tests/listing-payments-database.test.ts`. |

## 2. Account Status & Access Boundary Screens Upgraded

- **`/broker/onboarding` (`src/app/(public)/broker/onboarding/page.tsx` + `BrokerApplicationForm`):** Authenticated upgrade path from Viewer/existing account to Broker workspace inside `AuthPageLayout variant="centered"`. Shows `AccountStatusNotice` for `VERIFIED` and `REJECTED`/`SUSPENDED` states.
- **`/broker/status` (`src/app/(public)/broker/status/page.tsx`):** Displays `PENDING_REVIEW` (preserving `BrokerStatusRefresh` auto-poll), decision reasons, and recovery links inside `AccountStatusNotice`.
- **`/account/access-review` & `/account/restricted`:** Upgraded from 2-line bare boxes into branded `AccountStatusNotice` recovery screens with explicit metadata titles, clear explanation that existing records remain preserved, and primary `Contact support` CTA (`/support`).
- **Role Conflict Guard:** `listingAccountConflict()` continues routing Owner+Broker role conflicts cleanly to `/account/access-review` (`tests/master-account-policy.test.ts` — 21/21 PASS).
