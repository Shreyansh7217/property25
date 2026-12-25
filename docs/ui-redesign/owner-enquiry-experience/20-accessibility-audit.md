# 20 — Accessibility Audit (WCAG 2.2 AA)

## Automated & Structural Checks Verified
1. **Color Contrast & Token Guard (`tests/ui08-production-readiness.test.tsx`):**
   - `7/7` tests PASS (`0` `text-secondary` low-contrast violations across all new and modified owner components; all Slate Blue text/icons use `text-slate-blue-700` `#2F4A64` on white/Ivory Creme surfaces exceeding `7:1` AAA contrast, Deep Slate `#1E2936` primary text `>12:1`, Burgundy Prime `#6B0F29` buttons with white text `>9.8:1`).
2. **Semantic Landmarks & Heading Hierarchy:**
   - Verified `h1Count === 1` on every rendered state across all 11 viewports (`Buyer enquiries` or `Site visits`), followed cleanly by `<h2>` buyer/section headings and `<h3>` card sub-headings (`0` skipped levels).
3. **Keyboard Navigation & Focus Management:**
   - Enquiry list supports `ArrowUp` / `ArrowDown` traversal and visible `focus-visible:ring-2` rings.
   - Workspace tabs (`Enquiry Inbox` / `Site Visits`) and Status filter tabs use proper `role="tablist"` / `role="tab"` / `aria-selected` semantics.
   - All dialogs (`WhatsApp Review`, `Confirm Site Visit`, `Propose New Time`, `Decline Visit`, `Mark Completed`) and mobile sheets (`Enquiry Detail`, `Filter & Sort`) are built on Radix UI primitives with focus trapping, `Escape` dismissal, and automatic focus restoration to the triggering control.
4. **Non-Color Status Communication:**
   - Every enquiry status badge and site visit pill pairs color with explicit plain-language text (`New`, `Responded`, `Visit Requested`, `Confirmed`, `New Time Proposed`) and shape/icon indicators — never relying on color alone.
   - Desktop Month Calendar includes an accessible full-detail Selected-Day Agenda list equivalent alongside the grid, and every calendar day cell exposes an explicit `aria-label` (`"2026-12-17, 1 site visit"`).
5. **Loading, Live Announcements & Reduced Motion:**
   - Success feedback uses `role="status" aria-live="polite"`; recoverable errors use `role="alert"`.
   - `OwnerRouteSkeleton` sets `role="status" aria-busy="true"` with `.sr-only` label and `motion-reduce:animate-none`.
6. **Touch Targets & No Nested Interactives:**
   - Mobile action buttons and sticky communication controls meet `44–48px` (`h-11` / `h-12`) minimum touch heights. Zero nested `<button>` inside `<a>` links.
