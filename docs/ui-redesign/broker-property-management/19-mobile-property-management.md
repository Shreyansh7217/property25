# 19 — Mobile Property Management

## 1. Zero-Duplicate Mobile Viewport Architecture (`< 768px`)

Rather than hiding a heavy desktop `<table>` with `hidden md:block` while mounting duplicate mobile DOM nodes, `BrokerListingsWorkspace` uses `window.matchMedia("(max-width: 767px)")` (`isMobileViewport`) to render **only** purpose-built `ManagedPropertyGridCard` cards (`data-testid="mobile-property-cards"`) on mobile viewports (`430px`, `390px`, `360px`, `320px`).

---

## 2. Touch Ergonomics & Mobile Operational Controls

- **44px Minimum Touch Targets (`h-11`):** Every mobile card `Edit`, `Manage`, and `More actions` (`h-11 w-11`) trigger, plus all selects and `Reset` / `Apply` buttons inside the Mobile Filter & Sort `Sheet`, meet or exceed WCAG/iOS `44×44px` touch guidelines.
- **Mobile Filter & Sort `Sheet`:** Triggered via the compact `Filter & Sort` button beside the search bar on `< 768px`, allowing full 14-status filtering and 5-option server sorting with draft staging (`Reset` / `Apply`) and scoped `.property25-theme.property25-broker-shell` styling.
- **Horizontally Scrollable Status & Cockpit Tabs:** Both `PRIMARY_STATUS_TABS` and Cockpit section tabs scroll smoothly horizontally within rounded `surface` rails without causing page-level horizontal overflow (`scrollWidth <= innerWidth` verified down to `320px`).
- **Mobile Property Cockpit:** Stacks header actions, 2×2 engagement KPI cards, full-width 4:3 cover photograph, 2-column specs, status action buttons, description, and completeness checklist cleanly with zero horizontal clipping.
