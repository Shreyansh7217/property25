# 18 — Accessibility Production Audit (WCAG 2.2 AA)

## Audited Across All Broker Workspace Modules (Prompts 29–35)
1. **Landmarks & Skip Navigation:** `BrokerDashboardShell` provides a keyboard skip link (`Skip to workspace content` → `#broker-main-content`), semantic `<aside aria-label="Broker workspace sidebar">`, `<header>`, `<nav>`, `<main>`, and unique single `<h1>` per page inside `DashboardPageHeader`.
2. **Keyboard Operability & Focus Visibility:**
   - Global `Cmd/Ctrl + K` (Command Palette) and `Cmd/Ctrl + B` (Sidebar Toggle) guard against firing while typing inside inputs/textareas.
   - Collapsible sidebar groups expose `aria-expanded` + `aria-controls`; locked items use semantic `<button type="button">` (never HTML `disabled`) with explicit `aria-label` and `focus-visible:ring-2`.
   - Charts (`BrokerTrafficTrendChart`) support `ArrowLeft` / `ArrowRight` day scrubbing (`aria-live="polite"`) plus a one-click WCAG equivalent `Data Table` toggle.
   - Radix Dialogs, Sheets, and Popovers trap focus, dismiss via `Escape`, scope `.property25-theme.property25-broker-shell`, and restore focus cleanly on close (including mobile drawer → Coming Soon dialog handoff).
3. **Color Independence & Contrast:** Statuses always pair semantic tones with clear text labels and icons (`BrokerStatusBadge`, `Lock`, `CheckCircle2`, `AlertCircle`); tabular numerals (`tabular-nums`) keep financial and metric columns aligned.
4. **Forms & Feedback:** Explicit `<label htmlFor="...">` bindings across Settings, Profile, and Agency forms, `role="status"` for confirmations, `role="alert"` for errors, `>= 44px` mobile touch targets, and `motion-reduce:animate-none` across skeletons and transitions.
