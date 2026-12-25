# 17 — Mobile and Tablet Responsive Validation

Validated across **3 tablet viewports** (`1024px`, `820px`, `768px`) and **4 mobile viewports** (`430 × 932`, `390 × 844`, `360 × 800`, `320 × 740`) in Playwright Pass 3:
- **Tablet (`tablet/17-settings-1024.png`, `18-notifications-820.png`, `19-profile-768.png`):** Drawer navigation activates below `1024px` (`lg`), settings navigation switches cleanly to a horizontal pill strip, and 2-column profile forms remain crisp and readable.
- **Mobile (`mobile/20-settings-430.png`, `21-notifications-390.png`, `22-profile-390.png`, `23-team-390.png`, `24-settings-360.png`, `25-notifications-320.png`, `26-settings-320.png`):**
  - Compact `64px` mobile header with `44px` drawer trigger, quick search, quick add, notification bell, and account avatar.
  - Full-width `44px` primary Save buttons (`Save Broker Settings`, `Save Broker Profile`) on `<640px` screens.
  - Notification Center stacks action buttons (`Open ↗`, `Mark read`) cleanly beneath each notification body with `Today / Yesterday / Earlier` grouping legible down to `320px`.
  - Mobile drawer (`280–300px` max `86vw`) supports collapsible groups, `44px` locked items, and zero focus-trap conflict when opening `BrokerComingSoonDialog`.
- **Zero overflows (`docOverflow: false`, `mainOverflow: false`) across all tablet and mobile captures (`1024px → 320px`).**
