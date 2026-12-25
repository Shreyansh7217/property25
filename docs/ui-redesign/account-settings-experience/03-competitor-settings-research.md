# 03 — Competitor Account Settings Research (Phase 27)

## Benchmark Platforms Studied

Research evaluated production account settings, security, session management, notification matrix, and password recovery architectures across **Linear**, **Stripe**, **Airbnb**, **Notion**, **Zillow**, and **GitHub**.

## Synthesis of Patterns Adopted vs. Adapted for Property25

| Pattern Area | Benchmark Reference | Adopted Practice for Property25 | Anti-Pattern Explicitly Avoided |
| --- | --- | --- | --- |
| **Settings Navigation & Hierarchy** | Linear, Notion | Unified `AccountSettingsLayout` header + crisp 4-section sub-navigation (`Personal Profile`, `Security & Privacy`, `Active Sessions`, `Notifications`) inside a constrained `max-w-[960px]` calm workspace; 2×2 full-visibility grid on mobile (`< 640px`) | Giant single-scroll wall of 40 unrelated fields; clipped horizontal tabs on mobile |
| **Surface & Hairline Architecture** | Linear, Stripe | Crisp white `bg-surface` sections on warm Ivory Creme `bg-background` (`#F8F4EA`) separated by subtle Soft Gray `border-border` (`#D5D9DD`) hairlines and `shadow-subtle` | Heavy drop shadows, neon/purple gradients, glassmorphism cards |
| **Identity & Verification Clarity** | Airbnb, Zillow | `AccountProfileSummary` combining initials `Avatar` (`72px` desktop / `56px` mobile), role badge, account status, real Email & Mobile verification pills, and member-since / last sign-in metadata | Fabricated "100% Verified" trust banners or fake photo uploaders |
| **Password Security & Recovery** | Stripe, GitHub, Notion | Live `PasswordRequirementsChecklist` matching exact server rules (`>= 12` chars, `>= 12` non-space chars, match), show/hide toggles, explicit session-invalidation notice, neutral anti-enumeration `RecoveryConfirmation`, and actionable `RecoveryErrorState` | Hidden tooltip password rules, account-enumeration errors, dead-end expired-link banners |
| **Active Device Sessions** | GitHub, Notion | Human-readable UA parsing (`Chrome on macOS`, `Safari on iOS`, `Firefox on Windows`) with device icons, pinned `Current session` green badge, `en-IN` tabular timestamps, `AlertDialog` confirmation, and "Sign out other devices" | Raw 110-character `Mozilla/5.0 (...)` strings and zero-confirmation revocation clicks |
| **Notification Preferences Matrix** | GitHub, Airbnb, Linear | Responsive 4-channel matrix (`In-App`, `Email`, `SMS`, `WhatsApp`) across 7 categories using 44×44 accessible `Switch` controls, locked `Always Active` security notice, IST Quiet Hours, and independent optional Marketing Consent | Unorganized checkbox walls, horizontally overflowing mobile tables, hidden marketing opt-in bundles |
| **Privacy & Account Lifecycle** | Stripe, Airbnb | Live read-only `Data Footprint` summary (`GET /api/account/privacy`), transparent separation of Deactivation vs. unsupported Permanent Deletion, password + checkbox + Radix `AlertDialog` confirmation, and Admin lockout guard | Browser `window.confirm()`, fake ZIP download buttons, ambiguous "Delete" labels that only deactivate |

## Brand Alignment Check

All benchmark interactions were translated strictly into Property25's locked brand system:
- **Primary Action & Active State:** Burgundy Prime (`#6B0F29`)
- **Supporting Trust & Icons:** Slate Blue (`#2F4A64`)
- **Canvas & Callout Surfaces:** Ivory Creme (`#F8F4EA`) & White (`#FFFFFF`)
- **Borders:** Soft Gray (`#D5D9DD`)
- **Primary Ink:** Deep Slate (`#1E2936`)
