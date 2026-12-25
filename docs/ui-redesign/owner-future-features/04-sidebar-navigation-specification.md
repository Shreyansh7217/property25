# 04 — Sidebar Navigation Specification

**Implementation:** `src/components/owner/owner-shell.tsx` and `src/components/owner/owner-navigation-config.ts`.

## 1. Expanded Desktop Sidebar (`264px`)

- **Top Identity & Operational Sections:** Brand logo + collapse button, compact Owner Identity Strip (`Property Owner · Verified`), followed by `Workspace` (`Overview`, `My Properties`, `Post Property`, `Buyer Enquiries`, `Listing Performance`), `Listing Plan` (`Listing Plan & Payments`, `Property Tools`), and `Account` (`Notifications`, `Owner Profile`, `Account Settings`, `Help & Support`).
- **`EXPLORE UPCOMING TOOLS` Divider & Header:** `1px` Soft Gray separator (`border-border/80`), uppercase Slate Blue heading (`text-slate-blue-700`) with total count badge (`38`).
- **Collapsible Category Rows:** `min-h-[40px]` desktop / `min-h-[44px]` mobile, `rounded-lg`, `17px` Slate Blue category icon (switches to Burgundy Prime `#6B0F29` when open), crisp category label, tabular item count, and smooth `ChevronRight` rotating `90deg` (`duration-200 motion-reduce:transition-none`).
- **Indented Locked Feature Rows:** `ml-3 pl-2 border-l border-border/80`, `min-h-[36px]` desktop / `min-h-[44px]` mobile, semantic `<button type="button">` (never `disabled`), `14px` feature icon, readable Slate Blue `shortName` (`title` and `aria-label` provide full canonical name + `"Coming soon"`), and `12px` `Lock` icon on the right.

## 2. Collapsed Desktop Sidebar (`72px` Icon Rail)

- Displays 6 `44×44` category icon buttons below a divider, each with a crisp bottom-right corner `Lock` indicator.
- Hovering/focusing displays a Radix `Tooltip` (`AI & Intelligence (6 Coming Soon)`).
- Clicking opens a right-side Radix `Popover` (`w-72`, `property25-owner-shell`) containing that category's clickable locked features — selecting any item opens `OwnerComingSoonDialog` WITHOUT expanding the sidebar (`data-sidebar-collapsed="true"` preserved).

## 3. Mobile Navigation Drawer (`296px` Sheet)

- Displays operational sections first, followed by `EXPLORE UPCOMING TOOLS` with `>= 44px` touch targets on all category toggles and locked buttons.
- Clicking a locked item cleanly closes the mobile drawer first (`openingDialogFromMobileRef`) and opens `OwnerComingSoonDialog`, guaranteeing zero conflicting dual overlays and restoring focus cleanly to the mobile menu button on dismiss.
