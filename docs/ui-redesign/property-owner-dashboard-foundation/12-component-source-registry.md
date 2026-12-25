# 12 — Component Source Registry & Reuse Matrix (Phase 36)

Zero new third-party UI libraries were installed. All Phase 36 components compose Property25's existing Radix-backed shadcn/ui primitives, Lucide icons, and brand design tokens.

| Component / Primitive | Origin / Reference | Usage in Phase 36 | License |
| --- | --- | --- | --- |
| `Button`, `Badge`, `Card` | Property25 UI (`https://ui.shadcn.com/`) | Owner CTAs, status tags, portfolio summary & enquiry cards | MIT |
| `Sheet` (Radix Dialog) | Property25 UI (`https://ui.shadcn.com/docs/components/sheet`) | Accessible `296px` mobile owner navigation drawer with focus restoration | MIT |
| `Popover` (Radix Popover) | Property25 UI (`https://ui.shadcn.com/docs/components/popover`) | `OwnerAccountMenu` and `OwnerPropertyCard` contextual action menu | MIT |
| `Tooltip` (Radix Tooltip) | Property25 UI (`https://ui.shadcn.com/docs/components/tooltip`) | Collapsed desktop owner sidebar (`72px`) accessible labels | MIT |
| `lucide-react` | `https://lucide.dev/` | Consistent `18px`/`16px` stroke iconography across owner sidebar, header, cards, and metrics | ISC |
| `BrandLogo`, `GlobalNotificationBell`, `PropertyStatusBadge`, `SignOutButton`, `RoleSwitcher` | Existing Property25 Production Components | Reused cleanly without coupling to broker-only CRM code | Internal |
| `OwnerDashboardShell`, `OwnerPropertyCard`, `OwnerRecentEnquiriesCard`, `OwnerListingPlanBanner`, `OwnerRouteSkeleton` | New Phase 36 Owner Components (`src/components/owner/*`) | Purpose-built property-first owner foundation | Internal |
