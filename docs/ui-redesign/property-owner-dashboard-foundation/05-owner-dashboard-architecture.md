# 05 — Property Owner Dashboard Shell & Layout Architecture

## 1. Component Architecture

| Component | File | Responsibility |
| --- | --- | --- |
| `OwnerDashboardShell` | `src/components/owner/owner-shell.tsx` | Dedicated persistent sidebar (`244px` expanded / `72px` collapsed), calm `60–64px` sticky header, accessible `OwnerAccountMenu`, live unread notification sync, skip link, and `296px` mobile navigation drawer |
| `owner-navigation-config` | `src/components/owner/owner-navigation-config.ts` | Concise 3-group owner navigation builder, active route matcher, dynamic breadcrumb resolver, initials & role formatter |
| `DashboardFrame` integration | `src/components/dashboard/dashboard-frame.tsx` | Delegates all `/dashboard/owner/*` routes directly to `OwnerDashboardShell` while keeping Broker, Builder, and Generic frames isolated |
| `OwnerOverviewView` | `src/components/owner/owner-overview-view.tsx` | Single-`<h1>` page intro, recoverable error banner, conditional Action Required strip, 4-card portfolio summary, adaptive 0/1/2+ portfolio layout, lower Performance + Enquiries + Notifications workspace, and Owner Guidance |
| `OwnerListingPlanBanner` / `OwnerEntitlementPanel` | `src/components/owner/owner-entitlement-panel.tsx` | Brand-aligned Self-Owner `₹99` new / `₹149` renewal 30-day listing slot summary with graceful non-owner fallback |
| `OwnerPropertyCard` | `src/components/owner/owner-property-card.tsx` | 5-layer photography-led card supporting `variant="grid"` and single-property `variant="spotlight"` with permitted contextual actions |
| `OwnerRecentEnquiriesCard` | `src/components/owner/owner-enquiry-preview.tsx` | Privacy-safe recent buyer enquiry previews without exposing raw phone/email strings |
| `OwnerAnalyticsChart` | `src/components/owner/owner-analytics-chart.tsx` | Responsive zero-dependency SVG chart (Slate Blue bars + Burgundy Prime trend line, zero 320px/390px overflow) |
| `OwnerRouteSkeleton` | `src/components/owner/owner-route-skeleton.tsx` | Layout-matched reduced-motion loading skeletons across all 10 owner routes |

## 2. Scoped Styling (`src/styles/globals.css`)

Defined `.property25-owner-shell` under `:is(.property25-owner-shell, body:has(.property25-owner-shell))` using `--background: 42 52% 94.5%` (`#F8F4EA` Ivory Creme), `--owner-sidebar-width: 15.25rem`, and `--owner-header-height: 4rem` — guaranteeing zero CSS bleed into public marketplace pages or the Broker Dashboard.
