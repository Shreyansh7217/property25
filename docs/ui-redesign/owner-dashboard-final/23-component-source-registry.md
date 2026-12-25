# 23 — Owner Dashboard Component Source Registry

## Complete Production Component Inventory (`src/components/owner/**` & Supporting Modules)

| Component / Module | File Path | Origin / Phase | Role in Owner Dashboard |
|---|---|---|---|
| `OwnerDashboardShell` | `src/components/owner/owner-shell.tsx` | Phase 36 -> 39.1 -> **40 Finalized** | Responsive sidebar (expanded/rail/drawer), sticky header, truthful `Email Verified`/`Email Pending` badge, `OwnerQuickJump`, live notification sync |
| `OwnerPageHeader`, `OwnerStatusBadge`, `OwnerSectionCard`, `OwnerEmptyState`, `OwnerErrorBanner`, `resolveOwnerVerificationBadge`, `OwnerPrivacyAssuranceBanner` | `src/components/owner/owner-workspace-primitives.tsx` | **Phase 40 (New)** | Unified header, semantic status badges, section cards, empty/error states, and truthful verification mapping |
| `OwnerQuickJump` | `src/components/owner/owner-quick-jump.tsx` | **Phase 40 (New)** | Honest `Cmd/Ctrl+K` route switcher & 38 upcoming owner tools launcher |
| `OwnerDashboardError` | `src/app/dashboard/owner/error.tsx` | **Phase 40 (New)** | Branded workspace error recovery boundary with `Try again` & Overview fallback |
| `OwnerRouteSkeleton` | `src/components/owner/owner-route-skeleton.tsx` | Phase 36 -> **40 Expanded** | Dedicated route skeletons (`overview`, `properties`, `enquiries`, `analytics`, `payments`, `notifications`, `settings`) |
| `OwnerOverviewView` | `src/components/owner/owner-overview-view.tsx` | Phase 36 | Portfolio KPI cards, attention alerts, property preview cards, recent enquiries, guided empty state |
| `OwnerEntitlementPanel` | `src/components/owner/owner-entitlement-panel.tsx` | Phase 36 / 39 | Self-Owner listing slot summary (`₹99` new / `₹149` renewal) |
| `OwnerPropertiesWorkspace` | `src/components/owner/owner-properties-workspace.tsx` | Phase 37 | Photography-first cards & table toggle, status filters, search, lifecycle actions |
| `OwnerPropertyCockpit` | `src/components/owner/owner-property-cockpit.tsx` | Phase 37 | Single-property management hub (media summary, moderation feedback, enquiries, analytics, preview/edit links) |
| `OwnerEnquiriesConsole` | `src/components/owner/owner-enquiries-console.tsx` | Phase 38 | Buyer enquiries inbox, protected contact controls, close-reason validation, IST follow-ups, Site Visits tab |
| `owner-enquiry-helpers.ts` | `src/components/owner/owner-enquiry-helpers.ts` | Phase 38 -> **40 Hardened** | Formatting & null-safe `getBuyerInitials(name?: string | null)` |
| `OwnerPerformanceWorkspace` & `OwnerPropertyAnalyticsView` | `src/components/owner/owner-performance-workspace.tsx`, `src/components/owner/owner-property-analytics-view.tsx` | Phase 39 | Real views/unique views trend chart (`7d`/`30d`/`90d`) and listing performance comparison |
| `OwnerListingPlanBanner` & `ListingPaymentHistory` | `src/components/owner/owner-listing-plan-banner.tsx`, `src/components/broker/listing-payment-history.tsx` | Phase 39 | Self-Owner Razorpay transaction ledger, receipt detail, honest disabled add-on notice |
| `OwnerToolsHub` | `src/components/owner/owner-tools-hub.tsx` | Bonus 39.1 -> **40 Harmonized** | Live utility shortcuts + searchable directory of all 38 upcoming owner tools |
| `OwnerComingSoonDialog` & `OWNER_FUTURE_FEATURE_REGISTRY` | `src/components/owner/owner-coming-soon-dialog.tsx`, `src/lib/owner/owner-future-feature-registry.ts` | Bonus 39.1 | Centralized registry of 38 locked owner capabilities across 6 categories |
| `OwnerProfileEditor` | `src/components/owner/owner-profile-editor.tsx` | **Phase 40 Redesigned** | Profile summary header, Personal & Public Marketplace sections, `/owner/` prefix input, Switch toggle, dirty/discard tracking |
| `OwnerSettingsConsole` | `src/components/owner/owner-settings-console.tsx` | **Phase 40 Redesigned** | 2-column settings layout, Notification Preferences Switches, Privacy & Contact, masked Verification Status, live `PUT /api/account/password` Security tab |
| `OwnerNotificationsConsole` | `src/components/owner/owner-notifications-console.tsx` | **Phase 40 Redesigned** | Status & category filters, date grouping, `NOTIFICATION_SYNC_EVENT` broadcast, optimistic rollback, XSS URL filter, server pagination |

## External Library & Shared Design System Primitives Consumed
- **UI & Accessibility Primitives:** Internal Property25 Design System (`src/components/ui/button.tsx`, `switch.tsx`, `dialog.tsx`, `sheet.tsx`, `popover.tsx`), Radix UI primitives, Tailwind CSS semantic tokens, `lucide-react` icon set.
- **Validation & Security Helpers:** `evaluatePasswordPolicy` (`src/components/account/account-settings-utils.ts`), `dispatchNotificationCountSync` & `isSafeNotificationDestination` (`src/components/customer-account/customer-account-utils.ts`), `src/lib/crm/ist-calendar.ts`.
- **Dev-Only Visual Verification Showroom:** `src/app/design-system/showroom/owner-dashboard-final/page.tsx` (strictly gated by `if (process.env.NODE_ENV === "production") notFound();`).
