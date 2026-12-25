# 14 — Shared Enterprise Component Registry (Prepared for Prompts 42–47)

## Production Enterprise Components Created / Upgraded in Phase 41

| Component | File Path | Purpose & Reuse Across Prompts 42–47 |
|---|---|---|
| `AdminPageHeader` | `src/components/admin/admin-enterprise-primitives.tsx` | Standardized enterprise heading (`eyebrow`, `title` 24–30px, `description`, `statusBadge`, `controls`, `actions`) — auto-rendered by `AdminShell` for sub-pages |
| `AdminMetricCard` | `src/components/admin/admin-enterprise-primitives.tsx` | Property25-branded executive KPI card (`brand`, `slate`, `success`, `warning`, `danger` tones, `periodTag`, `tabular-nums`, optional drill-down `<Link>`) |
| `AdminPanel` | `src/components/admin/admin-enterprise-primitives.tsx` | Restrained white operational card with icon badge, top-right action alignment, optional `noPadding` for edge-to-edge tables, and subtle Ivory footer slot |
| `AdminFamilyStatusBadge` | `src/components/admin/admin-enterprise-primitives.tsx` | Family-aware semantic status pill (`user`, `verification`, `moderation`, `publication`, `project`, `lead`, `transaction`, `support`, `feature`) with status dot + readable label + safe unknown fallback |
| `AdminDataTable<T>` | `src/components/admin/admin-enterprise-primitives.tsx` | Reusable typed semantic table (`columns`, sortable `aria-sort` headers, right-aligned `tabular-nums`, `standard`/`compact` density, built-in loading/empty/error states, server-compatible pagination footer) |
| `AdminFilterToolbar` | `src/components/admin/admin-enterprise-primitives.tsx` | Reusable enterprise search + filter bar with active removable chips, `Clear all`, result count summary, and action slot (ready for Prompt 42 Users & Prompt 43 Moderation) |
| `AdminEmptyPanel`, `AdminErrorPanel`, `AdminLoadingPanel`, `AdminExecutiveSkeleton` | `src/components/admin/admin-enterprise-primitives.tsx` | Consistent empty, accessible `role="alert"` error recovery, and layout-matched skeleton primitives |
| `AdminConfirmDialog` | `src/components/admin/admin-enterprise-primitives.tsx` | Accessible Radix confirmation modal (`destructive` support, busy state) ready for Prompt 42 user suspension/restoration and Prompt 43 moderation workflows |
| `AdminMarketplaceGrowthChart` | `src/components/admin/admin-marketplace-chart.tsx` | Pure-React accessible SVG multi-series chart with hover/focus readout and WCAG Data Table toggle |
| `AdminQuickActionsMenu` | `src/components/admin/admin-quick-actions-menu.tsx` | Compact RBAC-filtered Global Header workflow launcher |
| `AdminShell` *(Upgraded)* | `src/components/admin/admin-shell.tsx` | Single-row `64px` Global Header, 5-section sidebar hierarchy preserving all 23 categories / 174 registry panels, Burgundy Prime active states, upgraded Admin Account Menu |
| `AdminCommandCenter` *(Upgraded)* | `src/components/admin/admin-command-center.tsx` | Portaled `640px` `Cmd/Ctrl+K` Command Palette combining server-authorized entity search and 174-module registry discovery |
| `AdminKpiCard` & `AdminStatusBadge` *(Upgraded)* | `src/components/admin/admin-primitives.tsx` | Legacy primitives harmonized onto Property25 Burgundy Prime / Slate Blue / Ivory Creme tokens with 100% backward compatibility |
