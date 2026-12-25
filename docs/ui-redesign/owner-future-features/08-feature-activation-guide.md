# 08 — Future Feature Activation Guide

**Target Audience:** Property25 platform engineers graduating an individual capability from `coming-soon` or `partial` to `available` in a future phase.

## Mandatory Pre-Activation Checklist (Never Simply Flip a Lock Icon)

Before activating any stable feature ID in `src/lib/owner/owner-feature-registry.ts`, ALL of the following must be complete and verified:

1. **Backend & Schema Readiness:** Implement and migrate required Prisma models, server services, audit logging, and third-party provider webhooks (with strict consent/DPDP/TRAI/Razorpay compliance where applicable).
2. **Server-Side Feature Flag & Rollout Gate:** Register and govern the module inside Property25's authoritative server feature system (`src/modules/features/registry.ts` / `isFeatureEnabledServer`) — never rely on frontend registry status for access control.
3. **Production App Route & Loading Skeleton:** Build the actual `/dashboard/owner/<module>/page.tsx` and `loading.tsx` with `getCurrentActor()`, `assertRole(actor, ["OWNER"])`, and `assertCanAccessProperty` ownership checks.
4. **Promote to Operational Navigation:** Add the live destination to `buildOwnerNavigationSections` and `resolveOwnerBreadcrumbs` inside `src/components/owner/owner-navigation-config.ts`.
5. **Update Centralized Registry Entry:**
   - Keep the stable `id` unchanged.
   - Change `status` to `"available"`.
   - Set `showInLockedNavigation: false` so the feature automatically disappears from `EXPLORE UPCOMING TOOLS` without duplicating the live route.
   - Populate `existingRoute` and `existingRouteLabel`.
6. **Verify Regression & Security:** Add unit, API IDOR, and responsive Playwright tests; confirm `npm run typecheck`, `npm run lint`, `npm run build`, and `npm test` pass cleanly.
