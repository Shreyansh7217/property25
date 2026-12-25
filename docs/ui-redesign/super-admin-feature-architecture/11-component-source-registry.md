# 11 — Component Source & Architecture Registry

## 1. New & Updated Production Source Files

| File | Role | Reuse / Architectural Notes |
|---|---|---|
| `src/lib/admin/super-admin-registry-types.ts` | Strict TypeScript contracts for 23 categories, 4 statuses, 4 tiers, 90 verified Lucide icons, and RBAC role constants | Single canonical type definition for Super Admin architecture |
| `src/lib/admin/super-admin-core-panels.ts` | All **76 Core Panels** across Categories 01–11 with real route links, deduplication hints, and RBAC requirements | Pure static data — zero runtime API dependencies |
| `src/lib/admin/super-admin-advanced-features.ts` | All **98 Enumerated Advanced Capabilities** across Categories 12–23 (`Feature Flag Management` preserved `AVAILABLE`) | Pure static data — zero mock handlers or fake endpoints |
| `src/lib/admin/super-admin-feature-registry.ts` | Unified 23-category / 174-module registry + RBAC resolvers (`resolveAdminPanelEffectiveStatus`, `canAdminViewPanel`, `getSuperAdminSidebarCategoryPanels`, `getSuperAdminRegistryCounts`) | Enforces `RESTRICTED` != `COMING_SOON` invariant; sorts live items first in mixed expansion categories |
| `src/components/admin/admin-panel-icon.tsx` | Verified Lucide icon lookup component (`90` icons, `aria-hidden={true}`) | Explicit static switch — zero dynamic barrel `*` imports |
| `src/components/shared/feature-coming-soon-dialog.tsx` | Shared cross-dashboard Coming Soon modal (reused from Bonus Phase 39.1) | Enhanced with `themeClassName` prop and compact `<640px` mobile vertical spacing |
| `src/components/admin/admin-coming-soon-dialog.tsx` | Thin Super Admin wrapper around `FeatureComingSoonDialog` (`themeClassName="property25-admin-portal"`) | Single dialog instance serving all 126 `PARTIAL` + `COMING_SOON` panels |
| `src/components/admin/admin-feature-registry-sheet.tsx` | Compact right-hand Radix `Sheet` discovery browser (`174` permission-filtered modules across `23` categories) | Zero decorative routes; clean two-row Status/Tier pill filters + search |
| `src/components/admin/admin-feature-context.tsx` | Extended `AdminActorProfile` with optional `roles` & `permissions` + `useAdminPermissionContext()` | 100% backwards-compatible default `SUPER_ADMIN` context for legacy unit tests |
| `src/app/admin/layout.tsx` | Server-side propagation of live `actor.roles` & `resolveActorPermissions(actor)` into `AdminFeatureProvider` | Keeps frontend RBAC filtering synchronized with server authority |
| `src/components/admin/admin-command-center.tsx` | Cmd/Ctrl+K Command Center discovery integration for authorized panels (`query.length >= 2`) | Preserves empty-state `ui17` contract; routes planned items to `AdminComingSoonDialog` without `router.push` |
| `src/components/admin/admin-shell.tsx` | Upgraded 4-tier collapsible sidebar + collapsed `w-20` desktop rail Popovers/Tooltips + mobile drawer modal coordination | Preserves 100% of `ui06` and `feature-lock-management` hooks |
| `src/styles/globals.css` | Self-scoped `.property25-admin-portal` brand token scope | Prevents legacy `/admin` backdrop color flash when modals/sheets open |
| `src/app/design-system/showroom/super-admin-architecture/*` | Dev-only (`NODE_ENV === "production"` -> `notFound()`) verification showroom | Isolated visual QA harness; excluded from production builds |
| `tests/bonus-super-admin-architecture.test.tsx` | Automated registry truthfulness, RBAC separation, sidebar, Popover, Sheet, and Command Center test suite | 6 comprehensive test cases (100% passing) |

## 2. Reused Design System Primitives

- `src/components/ui/dialog.tsx` (Radix Dialog)
- `src/components/ui/sheet.tsx` (Radix Sheet)
- `src/components/ui/popover.tsx` (Radix Popover)
- `src/components/ui/tooltip.tsx` (Radix Tooltip)
- `src/components/ui/badge.tsx`, `src/components/ui/button.tsx`, `src/components/ui/input.tsx`
- `src/components/brand/brand-logo.tsx` (`BrandIdentity`)
