# 04 — Final Command Center Architecture

## Enterprise Workspace Shell Structure
```text
src/app/admin/layout.tsx (Server: fetches active feature flags, actor identity, RBAC roles & permissions)
└── AdminFeatureProvider (src/components/admin/admin-feature-context.tsx)
    └── AdminShell (src/components/admin/admin-shell.tsx)
        ├── Persistent Desktop Sidebar (264px expanded / 80px collapsed rail / 288px mobile Sheet)
        │   ├── BrandIdentity ("property25 / ADMIN CONSOLE") + Desktop Collapse Toggle
        │   ├── Section A — Command Center (Executive Dashboard + Quick Operational Shortcuts)
        │   ├── Section B — Marketplace Management (Categories 02–06: Users, Properties, Leads, Projects, Locations)
        │   ├── Section C — Business Management (Categories 07–10: Payments, CMS, Analytics, Support)
        │   ├── Section D — Future Expansion (Categories 12–23 collapsed by default + Explore Registry 174)
        │   └── Section E — Administration (Category 11 Admin & Security + Release Locks governance)
        ├── Sticky Global Header (64px single-row, max-w-[1640px])
        │   ├── Mobile Drawer Toggle (<1024px) + Overflow-Safe Breadcrumb
        │   ├── AdminCommandCenter (Cmd/Ctrl+K — portaled to document.body, max-w-[640px])
        │   ├── AdminQuickActionsMenu (RBAC-filtered non-destructive workflow shortcuts)
        │   ├── GlobalNotificationBell (real notification center when enabled)
        │   └── Administrator Account Menu (My Profile, Account Settings, Security & Sessions, Feature Management, Registry, Public Website, Sign Out)
        └── Main Content Area (max-w-[1640px], bg-ivory-50/45 canvas)
            ├── src/app/admin/loading.tsx -> AdminExecutiveSkeleton
            ├── src/app/admin/error.tsx -> Branded Super Admin Error Recovery Boundary
            ├── Auto-rendered AdminPageHeader (for sub-routes) OR hidePageHeader for /admin custom executive header
            └── AdminExecutiveDashboard (src/components/admin/admin-executive-dashboard.tsx)
                ├── Row 01: Executive Header + IST Snapshot Badge + Reporting Period (7D/30D/90D/All) + Refresh + Add Property
                ├── Row 02: Operational Attention Center (real non-zero pending queues only)
                ├── Row 03: Primary Executive KPI Grid (6 metrics: 1/2/3/6 responsive columns)
                ├── Row 04: Marketplace Growth Chart (8 cols) + User & Inventory Distribution Tabs (4 cols)
                ├── Row 05: Property Moderation Queue (8 cols) + Business Verification Queue & Enquiries/Leads (4 cols)
                ├── Row 06: Commercial Performance & ₹25 Early Access Offer (5 cols) + Recent Verified Transactions (7 cols)
                └── Row 07: Marketplace Cities (5 cols) + Recent Administrative Activity & Governance Boundary (7 cols)
```

## Architectural Safeguards
1. **Server-Authoritative Data Retrieval:** `src/modules/admin/executive-overview-service.ts` executes strictly on the server with `assertPermission(actor, "admin:access_dashboard")` plus granular per-domain RBAC gating and isolated error guards (`safe()`) so one failing domain degrades gracefully without crashing sibling panels.
2. **Zero Cross-Dashboard Contamination:** Public marketplace (`/`, `/properties`), Customer Account (`/dashboard/buyer/**`), Broker Dashboard (`/dashboard/broker/**`), and Property Owner Dashboard (`/dashboard/owner/**`) share design tokens cleanly without inheriting Super Admin components or caches.
3. **Reusable Foundation for Prompts 42–47:** All subsequent Super Admin redesigns directly consume `AdminShell`, `AdminPageHeader`, `AdminMetricCard`, `AdminPanel`, `AdminDataTable`, `AdminFilterToolbar`, `AdminFamilyStatusBadge`, and `AdminConfirmDialog`.
