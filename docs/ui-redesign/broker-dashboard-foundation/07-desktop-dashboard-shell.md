# 07 — Desktop Dashboard Shell Architecture (Prompt 29 / Phase 7)

## Implementation Files
- [broker-shell.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-shell.tsx)
- [broker-navigation-config.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-navigation-config.ts)
- [dashboard-frame.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/dashboard/dashboard-frame.tsx) (delegates cleanly to `BrokerDashboardShell` whenever `pathname.startsWith("/dashboard/broker")`, leaving Owner, Builder, and Buyer frames untouched).

## Layout Grid & Dimensions (`lg` ≥ 1024px)
- **Full-Viewport Flex Application Shell:** `flex min-h-screen w-full` with zero outer wrapper card constraints.
- **Sticky Left Sidebar (`hidden lg:flex lg:flex-col sticky top-0 h-screen`):**
  - Expanded state: `w-[252px]` (`--broker-sidebar-width`).
  - Collapsed rail state: `w-[72px]` (`--broker-sidebar-collapsed-width`).
  - Smooth `transition-[width] duration-base ease-architectural`.
- **Main Application Column (`flex min-w-0 flex-1 flex-col`):**
  - Sticky `64px` top header (`h-16 sticky top-0 z-30`).
  - Centered workspace content canvas (`max-w-[1440px] mx-auto w-full px-3.5 py-5 sm:px-6 lg:px-8 lg:py-7`).

## Collapsible Sidebar Persistence & Shortcuts
- **Toggle Controls:** Dedicated toggle button in both the Global Header (`PanelLeftClose`/`PanelLeftOpen`) AND the Sidebar Footer (`Collapse sidebar ⌘B`).
- **Keyboard Shortcut:** `Cmd + B` (macOS) / `Ctrl + B` (Windows/Linux), guarded to never hijack typing inside inputs or editable fields.
- **State Persistence:** Saved safely under `localStorage` key `p25.broker.sidebarCollapsed` (`"1"` | `"0"`), containing zero private or account data and wrapped in try/catch for restricted browser privacy modes.
- **Collapsed Tooltips:** Every icon link, workspace avatar, and utility button in the `72px` collapsed rail renders inside Radix `<Tooltip side="right">` showing the full label and any unread/₹25 badge.

## Visual Proof
- Expanded `1440px`: [01-overview-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-dashboard-foundation/screenshots/desktop/01-overview-1440.png)
- Wide `1920px`: [02-overview-1920.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-dashboard-foundation/screenshots/desktop/02-overview-1920.png)
- Laptop `1280px`: [03-overview-1280.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-dashboard-foundation/screenshots/desktop/03-overview-1280.png)
- Collapsed `72px` Rail `1440px`: [04-collapsed-sidebar-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-dashboard-foundation/screenshots/desktop/04-collapsed-sidebar-1440.png)
