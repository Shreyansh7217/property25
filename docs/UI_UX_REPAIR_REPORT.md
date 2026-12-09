# BhumiSetu — UI/UX, Visual Design & Accessibility Repair Report

**Audit Method:** Full codebase token & CSS audit + real headless Chrome visual screenshot inspection across 19 desktop (`1440x900`) and mobile (`375x812`) captures, DOM accessibility checks (`h1` count, landmarks, overflow), and interactive keyboard/modal testing.

---

## 1. Design Token & CSS Pipeline Repair (P0 — BUG-001)

### Root Cause
375+ JSX usages across Prompt 15–18 components referenced `bg-brand-primary`, `hover:bg-brand-primary-hover`, `text-brand-primary`, `font-heading`, `bg-surface-subtle`, and `shadow-modal`—none of which were defined in [tailwind.config.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tailwind.config.ts). Tailwind silently omitted those utility classes from the compiled CSS bundle, causing primary buttons (`text-white bg-brand-primary`) to render as transparent white text on white cards.

### Repair Applied
- Added `--accent-hover: #1d4ed8` in [src/styles/globals.css](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/styles/globals.css).
- Registered `colors.brand.primary`, `colors.brand["primary-hover"]`, `colors.surface.subtle`, `boxShadow.modal`, and `fontFamily.heading` in [tailwind.config.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tailwind.config.ts), aligned with BhumiSetu's Executive Midnight (`#0F172A`) and Royal Blue (`#2463EB`) design system.
- Replaced invalid `backdrop-blur-xs` (not a Tailwind v3 utility) with `backdrop-blur-sm` in `global-media-picker.tsx`.

### Verification
- Compiled production CSS chunks (`14.5 kB` + `82.9 kB`) emitted cleanly with `200 OK`.
- Live Chrome computed-style verification on `/blog`, `/dashboard/notifications`, `/admin/media`, and `/resources/emi-calculator` confirmed `.bg-brand-primary` computes to `rgb(36, 99, 235)` with crisp `#FFFFFF` foreground contrast (`> 4.5:1` WCAG AA).

---

## 2. Visual Defects Discovered & Fixed via Real Screenshot Inspection

| Defect | Screenshot Where Spotted | File Repaired | Visual Fix Applied |
|---|---|---|---|
| **Hero Inset Overlap (BUG-022)** | `desktop-homepage.png` (`1440px`) | [src/app/(public)/page.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/(public)/page.tsx) | Added `xl:pl-44` to the hero photo bottom caption overlay so the floating bottom-left interior inset card (`w-44 -left-4`) no longer overlaps the white headline/description caption. |
| **Card Badge / Action Pill Collision (BUG-023)** | `desktop-properties.png` (`1440px`) | [src/components/property/property-card.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/property/property-card.tsx) | Added `right-24` to the top-left badge overlay (`Featured` + `RERA Registered` / `Verified Listing`) so badges wrap cleanly to a second row and never collide with the top-right Share & Save buttons. |
| **Mobile Address Clipping (BUG-024)** | `mobile-375-property-detail.png` (`375px`) | [src/components/property/location-display.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/property/location-display.tsx) | Added `min-w-0 max-w-full` and switched non-compact mode (`showPincode` on Property Detail Hero) from `truncate` to `break-words` + `items-start`, preventing right-edge clipping (`"Karnatak"`) on 375px screens. |
| **12 Dead-End Admin Screens Without Sidebar (BUG-021)** | `desktop-admin-media.png` (`1440px`) | 12 admin `page.tsx` routes + 6 workspace headings | Wrapped `/admin/media`, `/admin/settings/media`, `/admin/website/branding`, `/admin/website/pages/*`, `/admin/content/blog/*`, `/admin/content/categories`, `/admin/content/tags`, and `/admin/support/tickets` in `<AdminShell>`, restoring unified sidebar, breadcrumb header, mobile drawer, and notification bell. |
| **Mobile Property Anchor Wrapping (BUG-019)** | `property-detail-view.tsx` audit | [src/components/property/detail/property-detail-view.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/property/detail/property-detail-view.tsx) | Added `shrink-0 whitespace-nowrap` to horizontal anchor pills (`Overview`, `Key Specs`, `Amenities`, `Location`, `Similar`). |
| **Outdated Placeholder Copy (BUG-018)** | `property-card.tsx` audit | [src/components/property/property-card.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/property/property-card.tsx) | Replaced stale `"Phase 13"` placeholder copy in Quick Specs modal with accurate live enquiry & site-visit messaging. |

---

## 3. Navigation, Shell & Interaction UX Improvements

- **Longest-Prefix Active Sidebar Matching (BUG-014):** Fixed dual active highlights in [admin-shell.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/admin/admin-shell.tsx) and [dashboard-frame.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/dashboard/dashboard-frame.tsx) (e.g., `/admin/properties/categories` now highlights only `Categories & Types`, not also `Property Inventory`).
- **Mobile Admin Drawer Scroll (BUG-011):** Added `overflow-y-auto` to `<SheetContent>` in `admin-shell.tsx` so all 34 navigation entries are reachable on phones (`scrollHeight: 2151px > clientHeight: 812px`).
- **Mobile Header Notification Bell (BUG-014):** Mounted `<GlobalNotificationBell />` inside the `< xl` mobile/tablet header bar in [responsive-navigation.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/navigation/responsive-navigation.tsx) for authenticated users.
- **Dashboard Return-to-Home Control:** Added a subtle `Home` link pill in the `DashboardFrame` top sidebar card so logged-in Buyers, Owners, Brokers, and Agents can return cleanly to `/`.
- **Modal Keyboard & Backdrop Ergonomics (BUG-013):** Added `Escape` key dismissal, backdrop click dismissal, and body scroll lock to `PropertyContactModal`, `GlobalMediaPicker`, and `MediaDetailInspector`. Verified live in Chrome (`opened: true`, `closedAfterEsc: true`).

---

## 4. Accessibility (WCAG & Landmarks) Verification

| Check | Status | Details |
|---|---|---|
| Single `<main>` landmark per page | **PASS** | Fixed nested `<main>` inside `AuthScreen` (`login`/`register` pages) to `<div>` (**BUG-015**). |
| Single `<h1>` per page across public, dashboard & admin | **PASS** | Demoted `DashboardFrame` sidebar username `<h1>` -> `<p>` (**BUG-015**), promoted `OwnerOverviewView` hero heading `<h2>` -> `<h1>` (**BUG-025**), and demoted inner card `<h1>` -> `<h2>` on the 6 newly `<AdminShell>`-wrapped workspaces (**BUG-021**). |
| Keyboard modal escape & `aria-modal` / `role="dialog"` | **PASS** | Verified live in Chrome for `PropertyContactModal` and `GlobalNotificationBell` popover. |
| Inline error announcements (`role="alert"`) | **PASS** | Added visible `role="alert"` banners with Retry buttons on Notification Bell, Notification Center, and Global Media Picker. |
| Image `alt` attributes | **PASS** | All property photos, editorial covers, and brand icons include descriptive `alt` text; SEO audit confirms `0` images falling back to missing alt text. |
| High-contrast brand buttons & badges | **PASS** | Verified primary Royal Blue (`#2463EB`) and Executive Midnight (`#0F172A`) buttons with white text across light & dark surfaces. |
