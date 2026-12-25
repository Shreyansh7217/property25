# 07 — Role-Based Feature Isolation

**Implementation:** `allowedRoles: ["OWNER", "SUPER_ADMIN"]` + `canRoleDiscoverOwnerFutureFeature(feature, roles)` in `src/lib/owner/owner-feature-registry.ts`, enforced inside `src/components/owner/owner-shell.tsx`.

## Isolation Matrix

| Role / Workspace | Owner 38 Future Features Visible? | Broker 18 Future Features Visible? | Verification |
| --- | --- | --- | --- |
| **Property Owner (`OWNER`)** | **Yes** (`EXPLORE UPCOMING TOOLS`) | **No** | Verified in `tests/phase39-1-owner-future-features.test.tsx` & `tests/phase36-owner-dashboard-foundation.test.tsx` |
| **Super Admin (`SUPER_ADMIN`)** | **Yes** (Owner Workspace Preview) | **Yes** (Broker Workspace Preview) | Scoped per dashboard shell |
| **Broker (`BROKER` / `AGENCY_ADMIN`)** | **No** (Isolated strictly to `OwnerDashboardShell` + `OWNER` role check) | **Yes** (`Upcoming Capabilities` preserved 100%) | Verified in `tests/phase34-1-broker-upcoming-features.test.tsx` (`6/6 PASS`) |
| **Customer / Buyer (`BUYER`)** | **No** (`canRoleDiscoverOwnerFutureFeature(..., ["BUYER"]) === false`) | **No** | Explicitly asserted in `tests/phase39-1-owner-future-features.test.tsx` |

## Security Boundary Guarantee

Frontend sidebar visibility and Coming Soon states are presentation-only and NEVER replace server-side authentication (`getCurrentActor`), role guards (`assertRole`), ownership verification (`assertCanAccessProperty`), or backend feature rollout gates (`src/modules/features/registry.ts`, `src/modules/billing/rollout-gate.ts`).
