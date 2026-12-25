# 06 — Sidebar & Header Finalization

## Component Files Verified
- `src/components/owner/owner-shell.tsx`
- `src/components/owner/owner-quick-jump.tsx`
- `src/lib/owner/owner-navigation.ts`
- `src/lib/owner/owner-future-feature-registry.ts`
- `src/components/owner/owner-coming-soon-dialog.tsx`

## Finalized Header Improvements (Prompt 40)
1. **Truthful Verification Identity Badge (Section 28 Compliance):**
   - Replaced the pre-Prompt 40 ambiguous bare `"Verified"` pill in the sidebar identity card with an explicit `"Email Verified"` (emerald pill when `emailVerifiedAt` is set) or `"Email Pending"` (amber pill when unverified).
   - Ensures homeowners and auditors never confuse email confirmation with full ownership/document KYC verification.
2. **Honest Header Quick-Jump (`Cmd/Ctrl+K`):**
   - Integrated `OwnerQuickJump` into the sticky desktop workspace header (`lg:inline-flex`, `>=1024px`).
   - Supports full keyboard navigation (`Cmd/Ctrl+K` to open, `ArrowUp`/`ArrowDown` to move, `Enter` to jump, `Escape` to close).
   - Indexes real operational Owner navigation pages plus the 38 locked upcoming Owner features (`query.length >= 2`), opening `OwnerComingSoonDialog` without triggering any network request or dead route navigation.
   - Evidence screenshot: `docs/ui-redesign/owner-dashboard-final/screenshots/18-header-quick-jump-1440.png`.
3. **Pass 3 Tablet Header Polish (`768px` Fix):**
   - During Pass 2 visual QA (`24-tablet-settings-768.png`), we spotted `OwnerQuickJump` (`md:inline-flex`) appearing alongside the mobile `BrandLogo` (`lg:hidden`) at `768px`, causing slight proximity to the logo wordmark.
   - Refined the trigger breakpoint to `lg:inline-flex` (matching the exact `1024px` breakpoint where the mobile logo transitions to desktop breadcrumbs).
   - Re-captured `24-tablet-settings-768.png` and confirmed generous breathing room across `768px`, `820px`, `1024px`, and `1440px`.
4. **Live Unread Badge Synchronization:**
   - Both the sticky header `GlobalNotificationBell` and the sidebar `Notifications` nav item subscribe to `NOTIFICATION_SYNC_EVENT`.
   - Marking one or all notifications read in `/dashboard/owner/notifications` immediately updates both counters in lockstep.

## Finalized Sidebar Architecture
- **Expanded Desktop (`260px`):** Core workspace links (6 items), Account & Support (4 items), and Upcoming Tools (6 collapsible groups housing all 38 locked future features, collapsed by default to prevent visual overwhelm).
- **Collapsed Desktop Rail (`72px`):** Accessible icon rail with tooltips and category Popover previews (`03-collapsed-sidebar-1440.png`).
- **Mobile Drawer (`<1024px`):** Full-height accessible `Sheet` with clear close button, backdrop dim, and identical section grouping (`31-mobile-drawer-390.png`).
- **Role Hygiene:** Zero Broker CRM links (`Available Leads`, `Sales Pipeline`, `Agency Team`, `₹25 Lead Pack`), zero Super Admin links, and zero unlocked routes to the disabled `BE-12` `/dashboard/owner/rentals` module.
