# 09 — Future Feature Activation Guide

Because the broker sidebar, command palette, directory, and Coming Soon dialog all consume [`src/lib/broker/broker-feature-registry.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/broker/broker-feature-registry.ts), activating a future module requires **zero sidebar rewrites** once engineering and compliance prerequisites are met.

## Mandatory Pre-Activation Checklist (Every Module)
Before changing any feature's `availability` from `"COMING_SOON"` to `"AVAILABLE"`:
1. **Backend & Data Implementation:** Schema migrations, Prisma/MongoDB models, service layer, and Zod-validated API contracts completed and reviewed.
2. **Server Authorization & Isolation:** Every page and API handler enforces `getCurrentActor()`, `requireVerifiedBrokerOrOnboardingUser(actor)`, `resolveBrokerPropertyScope(actor)`, and explicit RBAC / entitlement guards. *(Frontend availability NEVER grants access.)*
3. **Production Route Registration:** Real Next.js App Router page + `loading.tsx` + error boundary + empty state created under `/dashboard/broker/<route>`.
4. **Breadcrumbs & Active Nav Matching:** Register exact path and label in `resolveBrokerBreadcrumbs()` inside [`broker-navigation-config.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-navigation-config.ts).
5. **Security, Privacy & Compliance Sign-Off:** Consent, opt-out, telecom/Meta compliance (for communication/voice), and human-in-the-loop auditability (for AI) verified.
6. **Testing & Multi-Viewport QA:** Unit, integration, security/IDOR, accessibility (WCAG 2.2 AA), and 10-viewport Playwright visual checks passing with `0` regressions.

## Exact Registry Activation Steps
1. In [`src/lib/broker/broker-feature-registry.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/broker/broker-feature-registry.ts):
   - Update `availability: "AVAILABLE"`, set `showInNavigation: false`, `showInFeatureDirectory: false`, and populate `existingRoute`, `existingRouteLabel`, and `existingCapabilitiesSummary`.
2. In [`src/components/broker/broker-navigation-config.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-navigation-config.ts):
   - Add the live operational `BrokerNavItem` (with its verified `href`, same `label`, and same icon) to its group, and update `hasOnlyLockedItems` / `defaultOpen` if it is the first live module in that section.
3. Update `tests/phase34-1-broker-upcoming-features.test.tsx` counts and add module-specific functional & authorization tests.
