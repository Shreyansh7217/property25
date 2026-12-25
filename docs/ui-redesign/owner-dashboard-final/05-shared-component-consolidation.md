# 05 — Shared Component Consolidation

## Objective
Eliminate visual drift, duplicated header markup, inconsistent status pill styling, and fragmented empty/error banners across Owner Dashboard modules without breaking existing route contracts or over-abstracting specialized views.

## New Shared Primitives Created in Prompt 40

### 1. `src/components/owner/owner-workspace-primitives.tsx`
Consolidated 7 reusable, strictly typed Owner UI building blocks:
- **`OwnerPageHeader`**: Standardized eyebrow, H1 title, concise subtitle, inline badge slot, right-aligned action cluster, and hairline bottom divider. Adopted across `OwnerProfileEditor`, `OwnerSettingsConsole`, `OwnerNotificationsConsole`, and `OwnerToolsHub` (harmonizing with existing Overview, Properties, Enquiries, Analytics, and Payments headers).
- **`OwnerStatusBadge`**: Unified semantic pill (`brand` | `success` | `warning` | `danger` | `info` | `neutral`) with optional semantic icon (`verified`, `pending`, `locked`, `alert`, `info`) ensuring consistent padding, font weight, border contrast, and WCAG AA contrast ratios.
- **`OwnerSectionCard`**: Elevated white card (`rounded-2xl border border-border bg-surface shadow-subtle`) with standardized icon header, description, optional right-hand header action, and optional footer slot.
- **`OwnerEmptyState`**: Calm, brand-aligned empty state component with centered icon badge, crisp title, helpful guidance, and primary/secondary action buttons.
- **`OwnerErrorBanner`**: Accessible `role="alert"` inline error/recovery banner used for API submission failures, optimistic rollback feedback, and network errors while keeping unsaved user input intact.
- **`resolveOwnerVerificationBadge(status)`**: Single source of truth translating backend `BusinessVerificationStatus` (`APPROVED`, `PENDING`, `IN_REVIEW`, `UNDER_REVIEW`, `REJECTED`, `CHANGES_REQUESTED`, `null`) into truthful, non-misleading Owner badges (`Verified Owner`, `Verification In Review`, `Verification Needs Update`, `Standard Self-Owner`).
- **`OwnerPrivacyAssuranceBanner`**: Reassuring callout explaining how Property25 protects owner contact details and handles buyer enquiries.

### 2. `src/components/owner/owner-quick-jump.tsx`
- Reusable `Cmd/Ctrl+K` honest workspace navigation modal built on top of `Dialog` and `OWNER_FUTURE_FEATURE_REGISTRY`.
- Strictly limited to operational Owner routes (`sections` from `OwnerDashboardShell`) and discoverable locked upcoming Owner tools (opening `OwnerComingSoonDialog` cleanly) — zero fake database queries or mocked search hits.

### 3. `src/components/owner/owner-route-skeleton.tsx` (Expanded)
- Added dedicated `variant="notifications"` (page header + filter bar + grouped notification rows) and upgraded `variant="settings"` to a true 2-column skeleton (`236px` left settings rail + right card stack) so route transitions exhibit near-zero layout shift.

### 4. `src/app/dashboard/owner/error.tsx` (New)
- Workspace-scoped Next.js App Router Error Boundary catching unexpected render/data exceptions within `/dashboard/owner/**` with instant `Try again` (`reset()`) and `Return to Owner Overview` recovery links.

### 5. Defensive Helper Hardening (`src/components/owner/owner-enquiry-helpers.ts`)
- Hardened `getBuyerInitials(name?: string | null)` to safely handle `null`, `undefined`, or whitespace-only sender names with an `"HS"` fallback.

## Reuse Discipline
- Reused existing shared primitives rather than duplicating: `Button`, `Switch`, `Dialog`, `Sheet`, `BrandLogo`, `GlobalNotificationBell`, `ListingPaymentHistory`, `OwnerComingSoonDialog`, `evaluatePasswordPolicy`, `dispatchNotificationCountSync`, and `isSafeNotificationDestination`.
