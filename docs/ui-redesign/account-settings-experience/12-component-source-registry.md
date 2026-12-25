# 12 — Component Source Registry (Phase 27)

## New Reusable Account Primitives Created

| Component / Utility | File Path | Purpose | Reuse Scope (Phases 28–50) |
| --- | --- | --- | --- |
| `AccountSettingsLayout` | `src/components/account/account-settings-primitives.tsx` | Scoped `.property25-theme` container, page header, unified 4-tab settings nav (`2×2` mobile / horizontal desktop), conditional role workspace shortcut | All Account, Buyer, Owner, Broker, Builder & Admin settings views |
| `AccountProfileSummary` | `src/components/account/account-settings-primitives.tsx` | Radix `Avatar` (`72px`/`56px`) + initials fallback, role/status badges, verified email & masked mobile status, membership/sign-in timestamps | Personal Profile, Buyer Account (Prompt 28), Owner/Broker Profile headers |
| `SettingsSection` | `src/components/account/account-settings-primitives.tsx` | Hairline-bordered `bg-surface` settings card with eyebrow, title, description, optional action slot, and `default` / `danger` tones | Every settings page platform-wide |
| `SettingsRow` | `src/components/account/account-settings-primitives.tsx` | Responsive 2-column label/value/action row | Contact, security, verification & billing rows |
| `SettingsSaveBar` | `src/components/account/account-settings-primitives.tsx` | Dirty-state `Unsaved changes` badge, `Discard` button, Burgundy primary submit button, `borderless` mode | All settings & profile edit forms |
| `VerificationStatusBadge` | `src/components/account/account-settings-primitives.tsx` | Icon + semantic badge for `VERIFIED`, `PENDING_REVIEW`, `REJECTED`, `SUSPENDED`, `NOT_SUBMITTED`, `ACTIVE`, `UNVERIFIED` | Profile, Broker Verification, Builder Verification, Admin Review |
| `PasswordRequirementsChecklist` | `src/components/account/account-settings-primitives.tsx` | Live accessible validation checklist mirroring `src/validations/auth.ts` (`>= 12` chars, `>= 12` non-space chars, match) | Register, Reset Password, Change Password |
| `DestructiveConfirmDialog` | `src/components/account/account-settings-primitives.tsx` | Accessible Radix `AlertDialog` (`z-[55]`) with icon, consequences list, Cancel & destructive confirm CTA | Session revocation, bulk sign-out, account deactivation, future listing archive |
| `SettingsListSkeleton` | `src/components/account/account-settings-primitives.tsx` | Layout-matched shimmer skeleton rows | Sessions loading, privacy summary loading |
| `parseUserAgentSummary`, `getInitials`, `evaluatePasswordPolicy`, `getVerificationStatusMeta`, `formatAccountDate*`, `formatRoleLabel` | `src/components/account/account-settings-utils.ts` | Pure client-safe account formatting & classification helpers | Shared across all authenticated & recovery UI |

## Existing Production Components & Routes Upgraded

| Component / Route | File Path | Key Upgrades |
| --- | --- | --- |
| `ProfileEditor` | `src/components/dashboard/profile-editor.tsx` | Rebuilt on `AccountSettingsLayout`, `AccountProfileSummary`, dirty tracking, Discard, `beforeunload`, Builder reset warning, contact & verification overview |
| `AccountSettings` | `src/components/dashboard/account-settings.tsx` | Rebuilt into 5 hairline-bordered sections (`#change-email`, `#password`, `#notifications-summary`, `#privacy`, `#deactivate`), `PasswordInputField`, `Switch`, `DestructiveConfirmDialog`, Admin guard |
| `AccountSettingsPage` | `src/app/dashboard/settings/page.tsx` | Passes `accountMeta` (`accountType`, `emailVerified`, `phone`, `phoneVerified`, `isAdmin`, timestamps) to `AccountSettings` |
| `SessionManager` | `src/components/dashboard/session-manager.tsx` | Parsed device rows, `Current session` pinning, `SettingsListSkeleton`, single & bulk `DestructiveConfirmDialog` |
| `NotificationPreferencesConsole` | `src/components/notifications/notification-preferences-console.tsx` | Property25 design tokens, accessible `Switch` matrix (zero mobile overflow), custom-chevron selects, dirty-state `SettingsSaveBar` |
| `AuthFlowForm` | `src/components/auth/auth-flow-form.tsx` | `RecoveryConfirmation` panel, `RecoveryErrorState` card, `PasswordResetSuccess` card, live `PasswordRequirementsChecklist`, controlled password state |
| `DashboardFrame` | `src/components/dashboard/dashboard-frame.tsx` | Removed legacy `text-blue-200`/`text-slate-300` header contrast drift in favor of `text-white/75` & `text-white/80` |

## Reused Foundation Primitives (Prompts 04–05 & 26)

- Radix UI primitives via `src/components/ui/`: `AlertDialog`, `Avatar`, `Switch`, `Button`, `Badge`, `Alert`, `Field`, `Input`, `Skeleton`
- Auth input primitives via `src/components/auth/auth-inputs.tsx`: `PasswordInputField`, `maskPhoneNumber`
- Icons: `lucide-react` (zero external icon CDNs)
