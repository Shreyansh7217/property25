# 08 — Mobile & Tablet Dashboard Shell Architecture (Prompt 29 / Phase 7)

## Breakpoint Adaptation Strategy
- **Tablet & Small Desktop (`768px` – `1023px`):** Sidebar hides off-canvas; sticky `64px` top header displays Hamburger Drawer trigger (`40x40px`), clickable breadcrumb trail (`Broker > Overview`), Command Search button, `+ Add Property` Quick Create control, Notification Bell, and Account Menu.
- **Compact Desktop (`1024px` – `1279px`):** Collapsible sidebar visible; root breadcrumb compacts cleanly from `"Broker Workspace"` to `"Broker"` and search trigger compacts to `w-44` so the current page title never truncates awkwardly.
- **Mobile (`320px` – `639px`):**
  - Topbar compacts cleanly to: `[Menu 40px] [Current Page Title (truncated)] ... [Search 36px] [+ Quick Create 36px] [Notification Bell] [Avatar]`.
  - Zero horizontal overflow verified across `430px`, `390px`, `360px`, and `320px` (`scrollWidth === clientWidth`).
  - Zero conflicting fixed mobile bottom bar — avoids covering interactive actions, form submit buttons, or pagination controls.

## Accessible Mobile Navigation Drawer (`Sheet`)
- Built on Radix Dialog via [sheet.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/ui/sheet.tsx) (`side="left"`, `w-[300px] max-w-[86vw] p-0`).
- Includes `SheetTitle` (`sr-only`) and `SheetDescription` (`sr-only`) for screen readers.
- Brand header reserves `pr-12` clearance so the Property25 logo and `Broker` tag never overlap the `40x40px` close (`×`) button.
- Displays full Broker/Agency Workspace Identity card, all 5 grouped navigation sections with live unread count & `₹25` badge, Public Marketplace link, optional Role Switcher (if eligible), and `SignOutButton`.
- Dismisses reliably on: route link click, `pathname` change, `Escape` key press, close button click, and backdrop click.

## Visual Proof
- Tablet `1024px`: [01-overview-1024.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-dashboard-foundation/screenshots/tablet/01-overview-1024.png)
- Tablet `820px`: [02-overview-820.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-dashboard-foundation/screenshots/tablet/02-overview-820.png)
- Tablet `768px`: [03-overview-768.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-dashboard-foundation/screenshots/tablet/03-overview-768.png)
- Mobile `430px`: [01-overview-430.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-dashboard-foundation/screenshots/mobile/01-overview-430.png)
- Mobile `390px`: [02-overview-390.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-dashboard-foundation/screenshots/mobile/02-overview-390.png)
- Mobile `360px`: [03-overview-360.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-dashboard-foundation/screenshots/mobile/03-overview-360.png)
- Mobile `320px`: [04-overview-320.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-dashboard-foundation/screenshots/mobile/04-overview-320.png)
- Mobile Drawer Open (`390px`): [05-mobile-drawer-open.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-dashboard-foundation/screenshots/interaction-states/05-mobile-drawer-open.png)
