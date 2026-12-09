# Land Space Finder — Super Admin Enterprise Design System (UI-06 & UI-07)

This specification documents the unified Enterprise SaaS UI tokens, layout metrics, component primitives, and operational patterns used across the **Land Space Finder Super Admin Console** (`src/app/admin/**`). All **UI-07** CMS, Media Library, Feature Management, and Settings enhancements must follow this exact system.

---

## 1. Color Tokens & Surface Hierarchy

| Role | Token / Class | Hex Value | Usage |
| :--- | :--- | :--- | :--- |
| **Primary Navy** | `bg-primary` / `text-primary` | `#101F34` | Headings, active tabs, primary controls, deep badges |
| **Accent Blue** | `bg-accent` / `text-accent` | `#2563EB` | Active sidebar item, primary CTA buttons, focus rings |
| **Accent Subtle** | `bg-accent-subtle` | `#EFF6FF` | Active nav pill, icon tile tint, action code badges |
| **Workspace Canvas** | `bg-section` | `#F8FAFC` | Main admin shell background, subtle table headers |
| **Card Surface** | `bg-surface` | `#FFFFFF` | KPI cards, tables, forms, drawers, dialogs, sidebar |
| **Subtle Border** | `border-border` | `#E2E8F0` | 1px dividers, card borders, input borders |
| **Primary Text** | `text-foreground` / `text-primary` | `#0F172A` / `#101F34` | Table titles, form labels, KPI figures |
| **Secondary Text** | `text-secondary` / `text-muted-foreground` | `#64748B` | Descriptions, metadata, timestamps, secondary cells |
| **Success** | `emerald-50` / `emerald-700` | `#15803D` | Published, Approved, Resolved, Live DB badge |
| **Warning** | `amber-50` / `amber-700` | `#D97706` | Pending Review, Changes Requested, Unsaved changes |
| **Danger** | `destructive` | `#DC2626` | Rejected, Failed, Sign Out, Validation errors |

---

## 2. Typography Scale

- **Display / Headings (`font-display` — Manrope)**:
  - Topbar Page Title (`h1`): `text-xl sm:text-2xl font-bold tracking-tight text-primary`
  - Section Title (`h2`): `text-base sm:text-lg font-bold text-primary`
  - KPI Metric Figure: `text-2xl sm:text-[26px] font-bold tracking-tight text-primary`
- **UI & Body (`font-sans` — Inter)**:
  - Sidebar Nav Item: `text-[13px] font-medium` (`font-semibold` when active)
  - Breadcrumb / Group Eyebrow: `text-[10px]`–`text-[11px] font-bold uppercase tracking-[0.14em]`
  - Data Table Cells: `text-xs` to `text-sm` with `font-mono text-[11px]` for reference codes & IDs

---

## 3. AdminShell Layout Dimensions

- **Desktop Sidebar**: Persistent left rail (`border-r border-border bg-surface`):
  - Expanded width: **`264px`** (`w-[264px]`)
  - Collapsed icon-only width: **`80px`** (`w-20`)
  - Collapse preference persisted in `localStorage` under `lsf_admin_sidebar_collapsed` (UI-only non-sensitive flag).
- **Mobile Sidebar Drawer**: Left `<Sheet>` drawer (`w-72`) triggered from compact header menu button below `lg` (`1024px`).
- **Sticky Topbar**: `min-h-[64px]`, white translucent surface (`bg-surface/95 backdrop-blur-sm border-b border-border`), containing breadcrumbs, page title/description, contextual actions, conditional Notification Bell (only when unlocked), and Admin Profile dropdown with Sign Out (`POST /api/auth/logout`).
- **Workspace Content Max-Width**: `max-w-[1440px] mx-auto px-4 py-6 sm:px-6 lg:px-8`.

---

## 4. Shared Enterprise Primitives (`src/components/admin/admin-primitives.tsx`)

| Component | Purpose |
| :--- | :--- |
| `AdminKpiCard` | Compact KPI metric card (`p-4 sm:p-5`, optional link or filter click handler, active focus ring, icon tile). Never displays fabricated metrics. |
| `AdminStatusBadge` | Unified semantic status badge covering property statuses, enquiry pipeline stages, taxonomy states, and lock states. |
| `AdminDataTableToolbar` | Unified search bar (with clear `X`), filter controls slot, `Clear Filters` button, result summary, and right-aligned actions. |
| `AdminDataTablePagination` | Consistent server/client pagination footer with record totals and Prev/Next buttons. |
| `AdminTableSkeleton` | Table header + row + optional thumbnail skeleton (`aria-busy="true"`). Replaces bare full-page spinners. |
| `AdminEmptyState` | Compact dashed-border card with icon, title, concise description, and primary/secondary actions. |
| `AdminErrorState` | Calm alert container (`role="alert"`) with friendly error summary and Retry action; never prints raw stack traces. |
| `AdminFormSection` / `AdminFormField` | Consistent form section cards, field labels, required markers, helper descriptions, and `role="alert"` inline validation errors. |
| `AdminSlideDrawer` | Accessible right-side slide-over drawer (`max-w-xl`, Escape-to-close, backdrop click close, scroll containment, sticky header & footer). Used for Property Quick View, Enquiry Detail Drawer, and Audit Log Inspector. |

---

## 5. Density, Inputs, Buttons & Dialog Sizing

- **Toolbar Inputs & Selects**: `h-9` (`36px`) inside dense data-table toolbars; `h-10`–`h-11` (`40px–44px`) inside primary forms and editors.
- **Table Rows**: Compact vertical alignment (`py-3`–`py-3.5`), `48×36` / `56×44` rounded thumbnails, `overflow-x-auto` wrapper with deliberate `min-w-[880px–960px]` to prevent squashed columns on mobile/tablet.
- **Dialogs & Drawers**:
  - Information / confirmation modals (e.g., Feature Locked): `max-w-md` (`448px`)
  - Structured moderation / review dialogs: `max-w-2xl` (`672px`) with `max-h-[90vh] overflow-y-auto`
  - Record inspectors (Quick View, Enquiry Detail, Audit Change): `AdminSlideDrawer` (`max-w-xl`)

---

## 6. Feature Lock System Alignment

- Single source of truth: `src/modules/features/registry.ts` + `src/modules/features/service.ts` + `AdminFeatureProvider` in `src/app/admin/layout.tsx`.
- Locked modules stay visible in the `Future & Locked` sidebar group with muted readable styling, right-aligned `<Lock />` badge, tooltip, and click-to-open `Feature Locked` modal (Escape-to-close & backdrop dismissible).
- Direct URL navigation to locked routes renders `<FeatureLockedScreen />`, and backend APIs enforce server-side feature & RBAC checks independently of the UI.

---

## 7. Responsive Breakpoints

- **Mobile (`320px–639px`)**: Left sheet drawer, stacked KPI cards (`grid-cols-2`), horizontal-scroll data tables with preserved row readability, full-width mobile drawers & dialogs.
- **Tablet (`640px–1023px`)**: Sheet drawer with compact header actions, 2–3 column KPI grid, 2-column form grids.
- **Desktop (`1024px–1920px+`)**: Persistent collapsible sidebar (`264px` / `80px`), `max-w-[1440px]` workspace container, 4–6 column KPI rows, 12-column operational dashboards.
