# 05 — Super Admin Sidebar Design Specification

## 1. Architectural Design Principles

The upgraded Super Admin sidebar (`src/components/admin/admin-shell.tsx`) follows the locked Property25 brand system while maintaining non-disruptive compatibility with existing operational admin routes prior to Prompts 41–47:

- **Brand Token Fidelity:**
  - **Burgundy Prime (`#6B0F29` / `burgundy-700`):** Active route indicator (`2.5px` left bar), active label highlight, `Explore Registry (174)` primary discovery affordance, and primary dialog confirmation CTA (`Got it`).
  - **Slate Blue (`#2F4A64` / `slate-blue-700`):** Tier headings (`CORE PLATFORM`, `FUTURE EXPANSION`, `ADMINISTRATION`), category icons, lock iconography, and muted planned item labels (`text-slate-blue-700/80`). Zero `text-secondary` classes anywhere.
  - **Soft Gray (`#D5D9DD` / `p25-neutral-200`):** Hairline section dividers, nested accordion guide rails, and subtle lock icon containers.
  - **Ivory Creme (`#F8F4EA` / `ivory-50` / `ivory-100`):** Warm restrained hover states, expanded category pill tint, and `Explore Registry` trigger surface.
  - **Deep Slate (`#1E2936` / `p25-neutral-900`):** Primary readable headings and active category labels.

## 2. Sidebar Geometry & Persistence

| Mode | Width | Persistence Key | Interaction Pattern |
|---|---|---|---|
| Desktop Expanded (`>= 1024px`) | `264px` (`w-[264px]`) | `lsf_admin_sidebar_collapsed = "0"` | Sticky full-height `100dvh` scrollable sidebar with collapsible category accordions |
| Desktop Collapsed Rail (`>= 1024px`) | `80px` (`w-20`) | `lsf_admin_sidebar_collapsed = "1"` | Icon rail with Radix `Tooltip` on hover + Radix `Popover` on click (`data-testid="admin-rail-popover-*"`) launching live routes or `AdminComingSoonDialog` without forcing sidebar expansion |
| Tablet & Mobile Drawer (`< 1024px`) | `288px` (`w-72`) | Ephemeral `mobileOpen` state | Radix `Sheet` left drawer with `overscroll-contain-safe` and safe-area bottom inset; closes automatically before opening `AdminComingSoonDialog` or `AdminFeatureRegistrySheet` to prevent overlapping portals |

## 3. Operational vs. Locked Item Visual Grammar

| Panel Status | Element Type | Visual Treatment | Click Behavior |
|---|---|---|---|
| `AVAILABLE` | `<Link prefetch={false}>` | Full-contrast `text-p25-neutral-800`, crisp icon, active Burgundy left rail; displays emerald `LIVE` pill inside Future Expansion categories (e.g., `Feature Flag Management`) | Standard Next.js navigation to verified operational route |
| `PARTIAL` | `<button type="button">` | Restrained `text-slate-blue-700/80` with Slate Blue bordered lock pill | Opens `AdminComingSoonDialog` displaying live capability summary + direct route link + planned capabilities |
| `COMING_SOON` | `<button type="button">` | Muted `text-slate-blue-700/80` with Soft Gray bordered `Lock` icon | Opens `AdminComingSoonDialog` with zero route navigation and zero network calls |
| `RESTRICTED` | Not rendered | Strictly omitted from DOM (sidebar, rail Popovers, Registry Sheet, Command Center) | Never visible and never disguised as Coming Soon |

## 4. Visual Restraint Guardrails

- All 9 Core Platform groups, 12 Future Expansion groups, and 1 Administration group start **collapsed by default**, keeping initial vertical scan compact.
- Zero glowing badges, zero animated lock icons, zero purple gradients, and zero neon highlights.
- Inside Future Expansion mixed categories (`Platform Infrastructure`, `SEO & Growth Intel`, `Communications`, `Advanced CRM`, `Trust & Compliance`, `Property Services`), `AVAILABLE` and `PARTIAL` items automatically sort above `COMING_SOON` items so operational tools (`Feature Flag Management [LIVE]`) are always immediately reachable at the top of the group.
