# 09 — Project Configurations & Floor Plan Viewer

## Configurations & Unit Matrix (`ProjectConfigurationsSection`)
- **Truthful Inventory Mapping:** Combines structured `Unit` rows and linked published `Property` rows without fabricating missing areas or prices (`basePrice === 0` renders `"Price on Request"`).
- **BHK Filter Tabs:** Dynamically generated from distinct real BHK values when more than one configuration exists.
- **Dual Responsive Presentation:** Structured desktop table (`md:block`) with Warm Ivory header (`bg-warm/50`) and stacked mobile configuration cards (`md:hidden`) with full-width tap actions.
- **Cross-Module Sync:** Clicking `Enquire` on any configuration row passes the configuration label into `ProjectContactPanel` (`timelineNote: "Config: ..."`) AND updates `PropertyEMICalculator` to estimate monthly EMI for that unit's quoted price.
- **Unit Floor Plan Preview Modal:** Accessible Radix Dialog with click-to-zoom (`100%` ↔ `150%`) and focus restoration.

## Dedicated Floor Plans Gallery (`ProjectFloorPlansSection`)
- Returns `null` cleanly when zero floor plans exist in the database.
- Displays crisp `4:3` architectural schematics on a subtle Ivory Creme matte backdrop (`bg-warm/45`) with `Inspect` badge, BHK label, recorded area, quoted price, and source note.
- **Radix Fullscreen Floor Plan Viewer:** Supports **Zoom In / Zoom Out / Reset** (`100%`, `150%`, `200%`), **Previous / Next** plan cycling buttons, keyboard `ArrowLeft`/`ArrowRight`/`Escape`, and clean focus restoration on close.
