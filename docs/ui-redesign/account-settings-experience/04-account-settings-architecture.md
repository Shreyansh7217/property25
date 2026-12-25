# 04 — Account Settings Architecture (Phase 27)

## Architectural Goal

Establish a single reusable, brand-locked Account Settings design architecture that governs `/dashboard/profile`, `/dashboard/settings`, `/dashboard/sessions`, and `/dashboard/settings/notifications` today, and integrates cleanly into upcoming Buyer, Broker, Owner, and Admin workspaces in Prompts 28–47.

## Scoped Theme Bridge (Zero Premature Dashboard Blast Radius)

In `src/styles/globals.css`, `:is(.property25-theme, body:has(.property25-theme))` maps all semantic design tokens (`--primary`, `--background`, `--foreground`, `--border`, `--accent`, `--ring`, `--success`, `--warning`, `--destructive`) to Property25's locked palette.

By applying `.property25-theme` at the root of `AccountSettingsLayout`:
1. All four Account Settings routes automatically render in exact Property25 Burgundy Prime `#6B0F29` / Ivory Creme `#F8F4EA` / Deep Slate `#1E2936` / Soft Gray `#D5D9DD`.
2. `DashboardFrame` and body-level Radix portals (`AlertDialog`) inherit the exact same tokens via `body:has(.property25-theme)`.
3. Operational dashboards scheduled for Phases 28–47 remain untouched until their dedicated transformation phases.

## Reusable Architecture Modules

### 1. `src/components/account/account-settings-utils.ts`
Pure, framework-agnostic client utilities:
- `parseUserAgentSummary(userAgent)` — maps browser/OS/device type cleanly for human-readable session rows.
- `getInitials(fullName)` — safe 1–2 character initials for `AccountProfileSummary`.
- `formatAccountDateTime` / `formatAccountDate` — deterministic `en-IN` tabular formatting.
- `formatRoleLabel(role)` — consistent human-readable role names.
- `evaluatePasswordPolicy(password, confirmPassword?)` — mirrors `src/validations/auth.ts` (`min(12)`, `trim().length >= 12`, `max(128)`, equality).
- `getVerificationStatusMeta(status)` — semantic tone & copy mapping for `VERIFIED`, `PENDING_REVIEW`, `REJECTED`, `SUSPENDED`, `NOT_SUBMITTED`, `ACTIVE`, `UNVERIFIED`.

### 2. `src/components/account/account-settings-primitives.tsx`
Production-ready reusable settings primitives:
- `AccountSettingsLayout` — page header, role badge, unified 4-section sub-navigation (`2×2` grid on `< 640px`, horizontal bar on `>= 640px`, `aria-current="page"`), and conditional role workspace shortcut (`Owner`, `Broker`, `Builder`).
- `AccountProfileSummary` — Radix `Avatar` (`72px` desktop / `56px` mobile), name, role/status badges, verified email & masked phone indicators, and member-since / last sign-in metadata.
- `SettingsSection` — hairline-bordered card with eyebrow, `h2`, description, optional right-aligned header action, and `tone="default" | "danger"`.
- `SettingsRow` — responsive 2-column row (label/description left, value/action right) stacking cleanly on mobile.
- `SettingsSaveBar` — dirty-state `Unsaved changes` badge, `Discard` button, Burgundy `Save changes` button with loading state, and `borderless` mode for standalone footers.
- `VerificationStatusBadge` — icon + semantic badge label (never color-only).
- `PasswordRequirementsChecklist` — real-time accessible checklist (`<ul aria-label="Password requirements">`).
- `DestructiveConfirmDialog` — Radix `AlertDialog` (`z-[55]`) with consequence list, `Cancel`, and destructive CTA.
- `SettingsListSkeleton` — layout-matched loading placeholder rows.

## Information Architecture Diagram

```
AccountSettingsLayout (.property25-theme, max-w-[960px])
├── Header (Account Settings badge, Title, Description, Header Action)
├── Sub-Navigation (Personal Profile | Security & Privacy | Active Sessions | Notifications)
├── Role Workspace Shortcut (Conditional for OWNER / BROKER / BUILDER)
└── Active Route Workspace
    ├── /dashboard/profile        → AccountProfileSummary + Personal/Role Form + Contact & Verification Overview
    ├── /dashboard/settings       → Change Email + Change Password + Email Summary + Privacy Footprint + Deactivation
    ├── /dashboard/sessions       → Active Devices List + Single/Bulk Revocation Dialogs + Security Guidance
    └── /dashboard/settings/notifications → Security Lock Banner + 4-Channel Matrix + Digest/Locale + Quiet Hours/Marketing
```
