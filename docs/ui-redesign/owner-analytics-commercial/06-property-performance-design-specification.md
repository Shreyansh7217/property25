# 06 — Property Performance Design Specification

**Phase:** Super Master Prompt 39 of 50  
**Theme Scope:** `.property25-theme.property25-owner-shell`

## 1. Visual & Brand Token Discipline

- **Primary Brand Accent:** Burgundy Prime `#6B0F29` (`bg-primary`, `text-primary`) for active timeframe pills, primary view bars, enquiry ratio highlight, and primary action CTAs.
- **Secondary Brand Accent:** Slate Blue `#2F4A64` (`text-slate-blue-700`, never `text-secondary`) for unique daily visitor trendline, utility icons, and calculator category tags.
- **Background & Surface Cadence:** Warm Ivory Creme `#F8F4EA` page canvas (`bg-background`) paired with pure crisp white cards (`bg-surface`), `1px` Soft Gray `#D5D9DD` borders (`border-border`), and subtle architectural elevation (`shadow-subtle`).
- **Typography:** Display serif/editorial headings (`font-display`), legible UI body text, and strict `tabular-nums` across every metric, date, currency amount, and table cell.

## 2. Layout & Breakpoint Architecture

- **Desktop (`1280px–1920px`):** Persistent collapsible `244px` owner sidebar (`72px` collapsed), 4-column KPI strip, 2-column chart (`1.55fr`) + buyer interest breakdown (`0.85fr`), full desktop comparison table (`xl:block`), and 2-column observations + listings requiring attention.
- **Tablet (`768px–1024px`):** Single-column stacked chart & interest breakdown, responsive comparison cards (`xl:hidden`) with full-width `View Performance` and `Enquiries` buttons (zero clipped action columns), 2-column observations/attention cards at `1024px`.
- **Mobile (`320px–430px`):** `60px` sticky mobile header with slide-over `Sheet` drawer, stacked full-width property selector & timeframe pills, 2×2 KPI grid with multi-line wrapping delta text (zero truncation even at `320px`), responsive SVG chart with in-frame tap tooltip banner, and stacked comparison cards.

## 3. State Completeness

- **Empty Portfolio (`0` properties):** Calm centered card with `Post Your First Property` + `Explore Property Tools` actions (zero empty `0`-filled charts).
- **Draft-Only Portfolio (`0` live listings):** Amber informational notice explaining views are recorded only on published listings.
- **Recoverable API Error:** `role="alert"` error banner preserving last confirmed numbers + one-click `Retry` button.
- **Loading State:** Layout-matched `OwnerRouteSkeleton variant="analytics"` with `motion-reduce:animate-none`.
