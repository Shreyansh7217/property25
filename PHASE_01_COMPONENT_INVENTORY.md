# Phase 01 component inventory

Shared components live in [src/components/ui](src/components/ui). Use these before writing a new one.

## Changed in this phase

| Component | Change | Existing uses affected |
| --- | --- | --- |
| [Card](src/components/ui/card.tsx) | Page-level padding now applies at every width | Yes, 100+ places. Checked on public pages only. |
| [Field](src/components/ui/field.tsx) | Success message; errors and help text linked to the input | Additions only |
| [Alert dialog](src/components/ui/alert-dialog.tsx) | New `ConfirmDialog`, which blocks double submission | None yet |
| [Error state](src/components/ui/error-state.tsx) | New `NetworkErrorState` and `UnauthorizedState` | None yet |
| [Checkbox](src/components/ui/checkbox.tsx), [Radio group](src/components/ui/radio-group.tsx) | Larger touch area, hover and error states | Yes |
| [Button](src/components/ui/button.tsx), [Icon button](src/components/ui/icon-button.tsx) | Larger touch area for compact sizes on touch screens | Yes, same appearance |
| [Toast](src/components/ui/toast.tsx) | Text no longer runs under the close button | Yes |
| [Pagination](src/components/ui/pagination.tsx) | Screen-reader markup corrected | Yes |
| Skeleton | One shared definition | Yes |

## Inventory

| Need | Component | Status |
| --- | --- | --- |
| Buttons: primary, secondary, outline, ghost, destructive, loading | `Button` | Standard |
| Icon-only button | `IconButton` | Standard. Needs a label. |
| Text, search, phone, currency, area and password inputs | `Input`, `specialized-inputs` | Standard |
| Label, help, error and success text | `FormField` | Standard |
| Select | `Select` | Standard |
| Choice with typing | `Combobox` | Standard. `SearchableCombobox` overlaps it and has no page using it. |
| Checkbox, radio, switch, slider | Same names | Standard |
| Tabs | `Tabs` | Standard. `SegmentedControl` is ready but has no page using it. |
| Menus | `DropdownMenu`, `Popover` | Standard |
| Dialog | `Dialog` | Standard |
| Confirmation | `ConfirmDialog` | New |
| Side panel, bottom sheet | `Sheet` | Standard. `Drawer` overlaps it. |
| Accordion | `Accordion`, `AccordionGroup` | Two versions, no page using either. Choose one in Phase 02. |
| Badge, tooltip, avatar, breadcrumb, alert | Same names | Standard |
| Card, property card, project card | `Card`, `PropertyCard`, `ProjectCard` | Standard |
| Loading | `Skeleton`, `skeleton-patterns`, `Spinner` | Standard. `LoadingState` has no page using it. |
| Empty and error | `EmptyState`, `ErrorState` | Standard |
| Table | `Table` | Ready. Dashboards still use their own tables. |
| Page width, sections, grids | `Container`, `Section`, `Stack`, `Inline`, `ResponsiveGrid` | Standard |

## Real-estate components

| Pattern | Location |
| --- | --- |
| Property card, price, specifications, status badge | [src/components/property](src/components/property) |
| Price and area breakdown, advertiser panel, contact dialog | [src/components/property/detail](src/components/property/detail) |
| Search, filters, sorting, results, map view | [src/components/search](src/components/search) |
| Comparison | [src/components/compare](src/components/compare) |
| Calculators and charts | [src/components/calculators](src/components/calculators) |

## Duplicates and gaps

| Item | Recommendation |
| --- | --- |
| `components/marketplace` repeats the property components | Used only by the showroom and one test. Remove with the owner's approval. |
| 785 raw buttons, 215 raw selects, 437 raw inputs across the code | Replace when each page is next worked on, not in one sweep |
| Components with no page using them | Keep until Phase 02 decides. Nothing was deleted. |
| Older `lsf-*` style classes: 39 uses in 18 files | Move to `type-*` as pages are redesigned |
| Unused `p25-*` component classes | No longer loaded by the app. The files stay because the design preview uses them. |
