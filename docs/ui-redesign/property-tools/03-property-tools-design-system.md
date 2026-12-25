# 03 — Property Tools Design System

Strictly adheres to Property25's permanently locked 5-color brand palette and typography tokens (`node scripts/design-system/validate-tokens.mjs`: `5/5` palette hexes exact, `30/30` WCAG 2.2 AA contrast pairs passed).

## Color Role Allocation Across Financial Tools
| Brand Token | Hex | Strict Role in Property Tools |
|---|---|---|
| **Burgundy Prime** | `#6B0F29` | Primary financial result typography (`42px` EMI / Budget / Gross Yield / Converted Area), primary CTA buttons, active tool switcher pill, active slider fill, Donut & Chart primary series (Principal / Loan / Gross Rent / Upfront Cash) |
| **Slate Blue** | `#2F4A64` | Secondary chart series (Total Interest / Down Payment / Effective Rent), eyebrow labels, unit readouts, calendar/icon accents, neutral Net Rental Yield readout |
| **Deep Slate** | `#1E2936` | Headings, editable numeric inputs, breakdown figures, table headers, amortization balances, tertiary comparison bars |
| **Soft Gray** | `#D5D9DD` | Inactive slider track, donut background ring, chart dashed gridlines, hairline card/table borders |
| **Ivory Creme** | `#F8F4EA` | Architectural header tint (`bg-warm/45`), primary result highlight surface (`bg-warm/65`), methodology panels, reference table header rows |

## Typographic & Numeric Discipline
- **Tabular Numerals (`tabular-nums`):** Applied to all editable numeric inputs, formatted badge readouts, primary results, KPI tiles, chart readouts, and amortization/conversion tables so digits never jitter during live slider scrubbing.
- **Result Hierarchy:** Primary result `30px–42px` (`text-3xl sm:text-[42px] font-extrabold text-primary`), KPI tiles `16px–20px` bold Deep Slate, input fields `16px` (`h-12`) bold Deep Slate, helper notes `11.5px–12px` muted slate.
- **No Dark Slabs / No Rainbow Charts:** Replaced all dark `bg-inverse` calculator headers and off-brand `#2563EB` / `#D97706` / emerald chart styling with calm White + Ivory Creme surfaces and Burgundy/Slate/Deep Slate data series.
