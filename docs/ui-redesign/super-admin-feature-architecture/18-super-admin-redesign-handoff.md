# 18 — Super Admin Redesign Handoff (Prompts 41–47) & Prompt 40 Continuation

## 1. Roadmap Continuity Status

This Bonus Super Admin phase intentionally established ONLY the long-term Command Center navigation architecture, 23-category / 174-module registry, strict RBAC visibility separation, searchable Registry Sheet, and reusable Coming Soon experience.

- **Immediate Next Roadmap Step:** Continue normal execution with **Prompt 40/50** (Property Owner Dashboard Finalization & Complete Phase 8 Quality Audit).
- **Subsequent Phase (Prompts 41–47):** Detailed Super Admin visual and workflow redesign across operational pages, building directly on top of the navigation foundation delivered here.

## 2. How Prompts 41–47 Should Consume This Architecture

1. **Preserve the Canonical Registry:** Keep `src/lib/admin/super-admin-feature-registry.ts` (plus `super-admin-core-panels.ts` and `super-admin-advanced-features.ts`) as the single source of truth for Super Admin modules, statuses, icons, descriptions, and RBAC rules.
2. **Consolidate Tier 1 Operational Shortcuts During Full Shell Redesign:** Once Prompts 41–47 redesign the Super Admin shell visually with `.property25-theme` / `.property25-admin-shell`, the legacy 4 quick-link groups (`Overview`, `Property Operations`, `Website Management`, `System & Governance`) can be harmonized visually with the 4-tier 23-category Command Center navigation while preserving existing `ui06` and `feature-lock-management` accessibility and test contracts.
3. **Never Unlock Planned Modules Without Backend Readiness:** During Prompts 41–47, redesign existing operational routes (`AVAILABLE` and the operational surfaces of `PARTIAL` modules). Do NOT flip `COMING_SOON` modules to `AVAILABLE` without completing every step in `09-feature-activation-guide.md`.
4. **Reuse Shared Design Components:** Continue using `FeatureComingSoonDialog`, `AdminComingSoonDialog`, `AdminFeatureRegistrySheet`, `AdminPanelIcon`, and `useAdminPermissionContext()` without introducing duplicate modals or parallel registries.
