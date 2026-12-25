# 03 — Centralized Feature Registry Architecture

Implemented in [`src/lib/broker/broker-feature-registry.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/broker/broker-feature-registry.ts) as a single strongly-typed frontend source of truth.

## 1. Typed Schema (`BrokerFeatureDefinition`)
- `id: BrokerFeatureId` (strict string-literal union of all 25 module IDs)
- `name`, `shortLabel`, `description`
- `category: BrokerFeatureCategory` (6 structured categories)
- `navGroupId: BrokerSidebarGroupId`
- `icon: BrokerFeatureIconName` (25 verified Lucide icons rendered by [`BrokerFeatureIcon`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-feature-icon.tsx))
- `availability: "AVAILABLE" | "PARTIALLY_IMPLEMENTED" | "COMING_SOON" | "RESTRICTED" | "DISABLED"`
- `proposedStage: 1 | 2 | 3`
- `plannedCapabilities: readonly string[]`
- `existingCapabilitiesSummary?`, `existingRoute?`, `existingRouteLabel?` (present strictly on `AVAILABLE` / `PARTIALLY_IMPLEMENTED` items)
- `requiredPermission?`, `displayOrder`, `showInNavigation`, `showInFeatureDirectory`, `previewType`, `documentationReference`, `keywords`

## 2. Reusable Helper API
- `getFeatureDefinition(id)` — returns typed definition or throws cleanly on unknown ID.
- `getFeatureAvailability(id)` — returns exact availability enum.
- `isFeatureAvailable(id)` / `isFeatureComingSoon(id)` — boolean availability checks.
- `getFeatureCapabilities(id)` — returns planned capability strings.
- `getNavigationLockedFeatures(groupId?)` — returns ordered `COMING_SOON` locked items for a sidebar group (strictly filtering out `AVAILABLE` and `PARTIALLY_IMPLEMENTED` modules so live routes are never locked).
- `getUpcomingFeatures(category?)` — returns ordered directory features (`18 COMING_SOON` + `6 PARTIALLY_IMPLEMENTED`).
- `getComingSoonFeatures()`, `getPartiallyImplementedFeatures()`, `getAvailableRegisteredFeatures()`, `getCategoryMeta(category)`.

## 3. Architectural Safety Boundaries
- Zero database tables added, zero remote feature-flag services introduced, zero edits to `src/modules/features/*` or `rollout-gate.ts`.
- Frontend registry status **never** authorizes backend routes or data access.
