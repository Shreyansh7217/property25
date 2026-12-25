# 13 — Notification Center & Header Dropdown Architecture (Phase 28)

## Files Upgraded

- `src/components/notifications/notification-center-workspace.tsx` (`NotificationCenterWorkspace`)
- `src/components/notifications/global-notification-bell.tsx` (`GlobalNotificationBell`)
- `src/components/customer-account/customer-account-utils.ts` (`groupNotificationsByDate`, `isSafeNotificationDestination`, `dispatchNotificationCountSync`, `NOTIFICATION_SYNC_EVENT`)

## Key Capabilities & Improvements

1. **Full Property25 Theme Migration:** Replaced all legacy `slate-*`, `blue-*`, `brand-primary`, and `font-heading` classes across both `NotificationCenterWorkspace` and `GlobalNotificationBell` with Property25 `.property25-theme` tokens (`bg-surface`, `bg-warm`, `bg-primary`, `bg-primary-subtle`, `border-border`, `font-display`).
2. **Chronological Date Grouping:** `groupNotificationsByDate` partitions notifications accurately into `Today`, `Yesterday`, `This week`, and `Earlier` sections using local date boundaries without modifying server chronological order.
3. **Accessible Dual Unread Signaling:** Unread notifications combine a Burgundy indicator dot on the 40px category icon well, an explicit `"Unread"` badge, and a restrained `bg-primary-subtle/30` row tint—never relying on color alone (WCAG 1.4.1).
4. **Validated Destination Routing (`isSafeNotificationDestination`):** Only relative same-origin paths (`/^\/(?!\/)/`) render as interactive `Open` links; arbitrary external URLs (`https://...`), protocol-relative URLs (`//...`), and `javascript:` URIs are strictly stripped.
5. **Cross-Component Unread Synchronization:** Every read, unread, archive, and `Mark All Read` mutation in `NotificationCenterWorkspace` dispatches `NOTIFICATION_SYNC_EVENT` (`property25:notifications-sync`), which `GlobalNotificationBell` subscribes to (and dispatches back on bell actions)—keeping header badge counts synchronized immediately without waiting for the 45-second polling interval.
6. **Loading, Error & Empty States:** Uses `SettingsListSkeleton` during filter/pagination reloads, recoverable `<Alert tone="error">` with `Retry` button on failed requests (never displaying a false empty state), and a calm `"You're All Caught Up"` empty state with `Reset filters` or `Explore properties`.
