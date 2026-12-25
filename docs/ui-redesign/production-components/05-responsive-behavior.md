# 05 — Responsive Component Behavior (320px–1920px)

Every reusable component in the `/design-system/showroom` was verified in headless Chromium across all 9 required viewports with **zero horizontal page overflow (`scrollWidth === clientWidth`)**.

| Viewport | Layout Mode | Measured `scrollWidth` / `clientWidth` | Overflow | Key Responsive Behavior Verified |
|---|---|---:|---|---|
| `320×640` | Small Mobile | `320 / 320` | `false` | 6-slot `OtpInputGroup` fluidly shrinks (`minmax(0, 44px)`); inputs stack cleanly |
| `360×800` | Mobile | `360 / 360` | `false` | Buttons wrap cleanly; `TransactionTabs` & `DiscoveryCarousel` scroll inside container only |
| `390×844` | Standard Mobile | `390 / 390` | `false` | Full-width Mobile Filter `Sheet`, vertical Enquiry form, single-column property cards |
| `430×932` | Large Mobile | `430 / 430` | `false` | Balanced 2-col detail spec grid; full-width `LocationAutocomplete` |
| `768×1024` | Tablet | `768 / 768` | `false` | 2-column property grids; side-by-side Name/Phone form fields |
| `1024×768` | Small Desktop | `1024 / 1024` | `false` | Desktop filter sidebar + right preview workbench; 3-column card grid |
| `1280×800` | Desktop | `1280 / 1280` | `false` | Standard 1280px container alignment; MegaMenuPanel 3-column grid |
| `1440×900` | Large Desktop | `1440 / 1440` | `false` | Wide 1400px showroom layout; Horizontal List + Compact Map Peek side-by-side |
| `1920×1080` | Wide Desktop | `1920 / 1920` | `false` | Centered constrained containers prevent ultra-wide text line stretch |

## Mobile-Specific Interaction Patterns
- **Filters:** Desktop inline `AdvancedFilterPanelFoundation presentation="sidebar"` seamlessly switches to `presentation="sheet"` (`SheetContent side="right"`) with sticky bottom `Reset All` + `Apply Filters` bar on mobile.
- **Overlays:** `DrawerContent` docks to bottom with `pb-[max(1.5rem,var(--safe-bottom))]` safe-area spacing; `FullscreenGallery` supports horizontal touch swipe (`±40px` threshold) plus `44px` tap buttons.
- **Touch Ergonomics:** Primary buttons, inputs, select triggers, combobox options, accordion triggers, and icon buttons target `40px–44px` minimum dimensions.
