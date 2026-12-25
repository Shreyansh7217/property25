# 03 — Final Owner Dashboard Architecture

## Architectural Identity
The Property25 Property Owner Dashboard is an approachable, photography-first, self-service workspace built specifically for individual Indian homeowners, landlords, and plot/commercial property owners. It is architecturally and visually distinct from both the Broker CRM workspace (`/dashboard/broker/**`) and the Super Admin Command Center (`/admin/**`), while sharing the canonical Property25 design tokens (`#640D14` Deep Burgundy, `#3A5A6E` Slate Blue via `text-slate-blue-700`, `#FAF5E4` Warm Ivory canvas, `#FFFFFF` elevated cards, `#E5E0D5` borders).

## Workspace Structural Hierarchy
```text
src/app/dashboard/owner/layout.tsx
└── OwnerDashboardShell (src/components/owner/owner-shell.tsx)
    ├── Left Sidebar (260px expanded / 72px desktop rail / slide-over Sheet on <1024px)
    │   ├── Workspace Identity ("Property Owner", "Email Verified" / "Email Pending" pill)
    │   ├── Core Navigation (Overview, My Properties, Enquiries & Visits, Analytics, Plan & Payments, Property Tools)
    │   ├── Account & Support (Notifications + live unread count, Owner Profile, Settings, Help & Support)
    │   └── Upcoming Tools (6 collapsible groups, 38 locked future features -> OwnerComingSoonDialog)
    ├── Sticky Workspace Header (64px)
    │   ├── Mobile Drawer Toggle + Mobile BrandLogo (<1024px) / Desktop Breadcrumbs (>=1024px)
    │   ├── OwnerQuickJump (Cmd/Ctrl+K honest route + upcoming tool launcher, >=1024px)
    │   ├── Primary "+ Post Property" CTA -> /post-property
    │   ├── Live Notification Bell (synced via NOTIFICATION_SYNC_EVENT)
    │   └── Owner Account Menu (Profile, Settings, Public Marketplace, Sign Out)
    └── Main Workspace Content Area
        ├── error.tsx (Branded Owner Error Boundary)
        ├── loading.tsx (Dedicated route-matched OwnerRouteSkeleton variants)
        └── Active Route Workspace (max-width 1040px–1360px container, standardized OwnerPageHeader)
```

## Module Cohesion Across All 8 Core Domains
1. **Overview (`/dashboard/owner`):** Portfolio KPI strip, moderation attention queue, property showcase cards, recent buyer enquiries, Self-Owner entitlement banner, and guided first-time empty state (`02-first-time-empty-state-1440.png`).
2. **My Properties (`/dashboard/owner/properties`, `[id]`, `[id]/edit`, `[id]/preview`, `[id]/analytics`):** Photography-first cards + table view, status filters, moderation feedback callouts, private preview, and 6-step listing editor.
3. **Buyer Enquiries & Site Visits (`/dashboard/owner/enquiries`):** Property-focused buyer inbox, protected contact reveals, status management with close-reason validation, IST follow-up reminders, and Site Visits tab.
4. **Performance Analytics (`/dashboard/owner/analytics`, `properties/[id]/analytics`):** Real views/unique views trend chart (`7d`/`30d`/`90d`), top-performing listing comparison, and transparent zero-data states.
5. **Listing Plan & Payments (`/dashboard/owner/payments`, `[id]`, `listing-checkout`, `payment-success`, `payment-failed`):** Transparent Self-Owner pricing (`₹99` new 30-day listing, `₹149` 30-day renewal), Razorpay transaction ledger, downloadable receipt view, and explicit notice that paid featured boosts/wallet credits remain disabled.
6. **Profile, Settings, Verification & Security (`/dashboard/owner/profile`, `/dashboard/owner/settings`):** Redesigned in Prompt 40 with standardized `OwnerPageHeader`, truthful `Standard Self-Owner` / `Email Verified` / `Mobile Verified` status badges, 2-column settings workspace, accessible Radix `Switch` notification preferences, public contact privacy, masked verification status, and live `PUT /api/account/password` form.
7. **Notification Center (`/dashboard/owner/notifications`):** Redesigned in Prompt 40 with category filters, `Today`/`Yesterday`/`Earlier` buckets, optimistic read updates with rollback, `NOTIFICATION_SYNC_EVENT` cross-component badge sync, `isSafeNotificationDestination` XSS guard, and server pagination.
8. **Property Tools & Upcoming Ecosystem (`/dashboard/owner/tools` + 6 locked sidebar groups):** Centralized hub bridging live financial utilities and the 38 locked future owner tools (Bonus 39.1) through `OwnerComingSoonDialog` without dead routes or fabricated functionality.
