# 04 — Global Design System Validation

## 1. Locked Palette & Token Consistency
Every broker module (Overview, Leads, Pipeline, Properties, Payments, Analytics, Upcoming Features, Settings, Profile, Notifications, Agency) strictly enforces the approved Property25 palette:
- **Burgundy Prime (`#6B0F29`):** Primary actions, active nav rail accent, active tab underline, primary chart bars, unread notification dot.
- **Slate Blue (`#2F4A64`):** Secondary chart series, supporting navigation icons, subtle metadata labels.
- **Soft Gray (`#D5D9DD`):** Chart gridlines, subtle card/table hairlines (`border-border`).
- **Ivory Creme (`#F8F4EA` / `#F8F6F1`):** Broker workspace canvas, muted surface fills (`bg-warm`), conceptual preview backdrops.
- **Deep Slate (`#1E2936`):** Primary foreground typography and high-contrast headings.
- **Semantic Accents:** Emerald Success (`text-success`), Amber Warning (`text-warning`), Rose Destructive (`text-destructive`) strictly reserved for genuine operational/financial states.

## 2. Phase 35 Legacy Token Cleanup Completed
- Replaced all legacy `text-accent`, `bg-accent`, and `variant="accent"` styles in `broker-settings-console.tsx`, `broker-profile-editor.tsx`, `agency-profile-manager.tsx`, `agency-team-console.tsx`, `agency-assignments-console.tsx`, `agency-invitations-console.tsx`, and broker notifications with unified `DashboardPageHeader`, `text-primary`, `bg-primary`, and `BrokerStatusBadge`.
- Eliminated legacy lowercase `"property25"` copy drift in `broker-settings-console.tsx`, `agency-profile-manager.tsx`, and `inbox/page.tsx`, plus stale `"BHM reference"` placeholder text in `agency-assignments-console.tsx`.
- Verified `tests/ui08-production-readiness.test.tsx` (`7/7 PASS`) confirming strict Tailwind CSS 3.4 compliance across the entire repository.
