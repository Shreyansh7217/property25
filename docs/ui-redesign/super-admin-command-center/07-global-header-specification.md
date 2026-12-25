# 07 — Global Super Admin Header Specification

## Production Components
- `src/components/admin/admin-shell.tsx` (`data-testid="admin-global-header"`)
- `src/components/admin/admin-command-center.tsx` (`data-testid="admin-command-trigger"`)
- `src/components/admin/admin-quick-actions-menu.tsx` (`data-testid="admin-quick-actions-trigger"`)
- `src/components/notifications/global-notification-bell.tsx`

## Architectural Upgrade (Pre-Prompt 41 vs Final)
- **Before Prompt 41 (`baseline/before-admin-dashboard-1440.png`):** Sticky header stacked breadcrumb + `<h1>` + 2-line description + search + page actions + profile menu inside `<header>`, consuming excessive vertical real estate on `1024px`–`1440px` screens.
- **Final Production Header (`01-executive-first-fold-1440.png`, `19-tablet-landscape-1024.png`, `21-tablet-portrait-768.png`, `26-mobile-minimum-320.png`):**
  - Compact single-row **`64px`** (`h-16`) sticky bar (`max-w-[1640px]`, `bg-surface/95`, `border-b border-p25-neutral-200`).
  - **Left Zone:** Mobile drawer toggle (`<1024px`, `40×40px` touch target) + overflow-safe responsive Breadcrumb (`Command Center > Platform Overview > Executive Dashboard` on `>=1280px`; `Admin > Executive Dashboard` on `640px`–`1279px`; compact `Admin` link on `<640px` — Pass 3 fix eliminated all overlap at `1024px`, `768px`, and `320px`).
  - **Right Zone:**
    1. **Global Command Palette Trigger (`Cmd/Ctrl+K`)** — Burgundy search icon, `"Search admin..."` label (`md+`), `⌘K` badge (`sm+`).
    2. **Quick Actions Dropdown (`AdminQuickActionsMenu`)** — Ivory Creme / Burgundy Prime button exposing strictly authorized non-destructive workflows.
    3. **Notification Center Bell (`GlobalNotificationBell`)** — Renders real authenticated notifications when enabled; zero fabricated notification alerts.
    4. **Administrator Account Menu (`admin-profile-menu-trigger`)** — Burgundy initials chip (`AM`), full name (`sm+`), role pill (`SUPER ADMIN` / `MODERATOR`), `My Profile` (`/dashboard/profile`), `Account Settings` (`/dashboard/settings`), `Security & Sessions` (`/dashboard/sessions`), `Feature Management` (`/admin/settings/features`), `Command Center Registry`, `View Public Website` (`/`), and `Sign Out` (`POST /api/auth/logout` -> `/login`).

## Strict Honesty Guarantees
- Zero fake online status dots.
- Zero fake `"All Systems Operational"` health banners.
- Zero unauthorized infrastructure disclosure or unrestricted role impersonation toggles.
