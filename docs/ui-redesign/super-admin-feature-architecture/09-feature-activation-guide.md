# 09 — Super Admin Feature Activation & Rollout Guide

## 1. Purpose

This operational runbook defines the exact, safe engineering procedure to graduate any planned (`COMING_SOON`) or expanding (`PARTIAL`) Super Admin Command Center module to `AVAILABLE` once its backend, RBAC, audit logging, and QA gates are genuinely complete.

> **Hard Governance Rule:** NEVER change a panel's status from `COMING_SOON` to `AVAILABLE` in `super-admin-core-panels.ts` or `super-admin-advanced-features.ts` merely because a UI stub exists. A module may ONLY be activated when real production persistence, server-side RBAC, audit logging, and automated tests are verified passing.

## 2. Step-by-Step Module Activation Checklist

### Step 1 — Backend, Schema & Security Readiness
1. Implement required Prisma/MongoDB models, repository queries, and server-side validation (`zod`).
2. Enforce server-side `getCurrentActor()` + explicit `PermissionCode` checks on every API route handler and Server Component page (`src/lib/auth/rbac.ts`).
3. Record immutable `AuditLog` entries for all state-mutating administrative operations (previous state, next state, actor ID, timestamp, IP/user-agent).
4. For external provider capabilities (WhatsApp Business API, DLT SMS, TRAI-compliant Voice, Razorpay settlement sync, Google Search Console), verify live credentials, webhook signature verification, consent checks, and opt-out enforcement.

### Step 2 — Production App Router Page Implementation
1. Build the production route under `src/app/admin/<domain>/<module>/page.tsx` wrapped in `AdminShell`.
2. Verify server-side data loading, error boundaries, loading skeletons, and responsive layouts (`1920px` down to `320px`).

### Step 3 — Registry Activation (Single-File Atomic Flip)
1. Locate the exact panel definition in `src/lib/admin/super-admin-core-panels.ts` (Categories 01–11) or `src/lib/admin/super-admin-advanced-features.ts` (Categories 12–23).
2. Update:
   - `status: "AVAILABLE"`
   - `existingRoute: "/admin/<verified-route>"`
   - `existingRouteLabel: "Open <Module Name>"`
   - Remove `existingCapabilitiesSummary` (no longer partial).
3. If the capability is also governed by a platform release feature flag in `src/modules/features/registry.ts`, verify `relatedFeature` matches the canonical `FeatureKey` and activate it via `/admin/settings/features` with audit logging.

### Step 4 — Verification & Regression Gate
1. Update expected status counts in `tests/bonus-super-admin-architecture.test.tsx`.
2. Add dedicated API authorization, RBAC negative tests (confirming `403 Forbidden` for unauthorized roles), and UI workflow tests.
3. Run `npm run typecheck`, `npm run lint`, targeted Vitest suites, and `npm run build`.
4. Confirm in browser that the module renders as an unlocked live `<Link>` in the sidebar, rail Popover, Registry Sheet, and Command Center (`Cmd/Ctrl+K`).
