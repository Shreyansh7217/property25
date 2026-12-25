# 07 — Chart Design & Data Mapping

**Component:** `src/components/owner/owner-analytics-chart.tsx`  
**Implementation:** Zero-dependency accessible React SVG chart (`viewBox="0 0 760 <height>"`) designed specifically for Property25's brand palette, responsive fluidity, and full keyboard/screen-reader accessibility.

## 1. Data Mapping

| Series | Data Field (`DailyAnalyticsPoint`) | Visual Encoding | Brand Color |
| --- | --- | --- | --- |
| Total Qualified Views | `viewsCount` | Rounded vertical bars (`rx="4"`) | Burgundy Prime `#6B0F29` (`0.68` default opacity, `1.0` active hover/focus) |
| Unique Daily Visitors | `uniqueViewsCount` | Connected polyline (`strokeWidth="2.2"`) + white-ring data nodes | Slate Blue `#2F4A64` |
| X-Axis | `date` (`YYYY-MM-DD` UTC) | Concise `en-IN` date ticks (`21 Nov`, `30 Nov`, `9 Dec`, `16 Dec`) | Muted Slate `#5A6775` |
| Y-Axis | Auto-scaled `niceMax = max(4, ceil(maxRaw/4)*4)` | 5 horizontal gridlines (`0%`, `25%`, `50%`, `75%`, `100%`) right-aligned at `paddingLeft - 8` | Soft Gray `#D5D9DD` gridlines |

## 2. Plot Framing & Pass 2 Fix

- Pass 1 visual audit caught the leftmost bar extending slightly across `paddingLeft` over Y-axis tick labels.
- Pass 2 introduced `paddingLeft = 44` and `plotInset = Math.ceil(barWidth / 2) + 8`, centering every bar cleanly inside `[paddingLeft + plotInset, width - paddingRight - plotInset]`, verified pixel-clean in Pass 3 screenshots (`01`, `02`, `06`, `24`).

## 3. Interaction & Accessibility Controls

- **In-Frame Live Inspection Banner (`aria-live="polite"`):** Displays exact formatted date, Total Views, and Unique Visitors on mouse hover, touch tap, or keyboard focus (`tabIndex={0}`, `role="button"`, `Enter`/`Space`) — stays strictly inside the card container so tooltips NEVER overflow viewport edges on `320px` mobile.
- **Series Toggle Pills (`aria-pressed`):** Owners can isolate `Total Views` or `Unique Daily Visitors` (at least one series remains active).
- **Chart / Table Mode Switcher:** One-click toggle to a full semantic `<table>` sorted newest-first with `Date (UTC)`, `Total Views`, and `Unique Visitors` columns for screen-reader and spreadsheet inspection (`22-owner-performance-table-mode-1440.png`).
- **Freshness Footer:** Always discloses `"Daily buckets in UTC · 15-minute visitor deduplication · Excludes owner previews & bots"`.
