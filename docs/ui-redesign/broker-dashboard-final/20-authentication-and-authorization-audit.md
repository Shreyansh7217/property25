# 20 — Authentication and Authorization Audit

## 1. Multi-Layer Server Enforcement
- **Layout Gate (`src/app/dashboard/layout.tsx` & `src/app/dashboard/broker/layout.tsx`):** Unauthenticated requests receive `307` redirects to `/login?redirectTo=...`; `BUYER` / `TENANT` roles are redirected to their authorized account destination; broker feature flags remain checked server-side.
- **Per-Page & Per-API Broker Scope:** Every broker SSR page and `/api/broker/*` handler enforces `getCurrentActor()`, `requireVerifiedBrokerOrOnboardingUser(actor)`, and `resolveBrokerPropertyScope(actor)` / agency role checks (`OWNER` / `ADMIN` / `MANAGER` / `AGENT` / `VIEWER`).
- **Cross-Broker Isolation (IDOR Protection):** Verified across `tests/broker-agency.test.ts` (Tests A–G, K–L PASS) and `tests/listing-payments-database.test.ts` (`63/63 PASS`) — cross-agency mutations, suspended-agency mutations, unauthorized property checkout batches, and cross-broker order/analytics reads are rejected server-side.
- **Dev Showrooms Sealed:** All `/design-system/showroom/*` routes execute `if (process.env.NODE_ENV !== "development") notFound();` and return `HTTP 404` in production builds (`next start`).
- **Rollout Gate Unchanged:** `isWhatsappAiModuleEnabled()` remains default-deny in production (`rollout-gate.ts` untouched).
