# 19 — Responsive Validation Matrix (11 Viewports)

All 11 required breakpoints were captured and verified via headless Chromium Playwright (`scratch/qa-phase38.mjs`) in Pass 3 after applying Pass 2 responsive refinements.

## 11-Viewport Verification Table (Pass 3 — Final)

| Viewport | Layout Pattern | Overflow (`px`) | Console Errors | Page Errors | H1 Count | Screenshot Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| `1920 × 1080` | Wide Desktop: Sidebar + 2-Panel Split Inbox (`368px` list + flex detail) | `0` | `0` | `0` | `1` | `screenshots/after-enquiries-inbox-1920.png` |
| `1440 × 900` | Desktop: Sidebar + 2-Panel Split Inbox | `0` | `0` | `0` | `1` | `screenshots/after-enquiries-inbox-1440.png` |
| `1366 × 768` | Laptop: Sidebar + 2-Panel Split Inbox | `0` | `0` | `0` | `1` | `screenshots/after-enquiries-inbox-1366.png` |
| `1280 × 800` | Compact Desktop (`xl`): Sidebar + 2-Panel Split Inbox | `0` | `0` | `0` | `1` | `screenshots/after-enquiries-inbox-1280.png` |
| `1024 × 768` | Tablet Landscape (`lg`): Sidebar + Full-Width List → Sheet Detail | `0` | `0` | `0` | `1` | `screenshots/after-enquiries-tablet-1024.png` |
| `820 × 1180` | Tablet Portrait: Drawer Header + Full-Width List → Sheet Detail | `0` | `0` | `0` | `1` | `screenshots/after-enquiries-tablet-820.png` |
| `768 × 1024` | Tablet Compact: Drawer Header + Full-Width List → Sheet Detail | `0` | `0` | `0` | `1` | `screenshots/after-enquiries-tablet-768.png` |
| `430 × 932` | Large Mobile: Compact Header + 2-Col Metrics + Full-Width List + Sheets | `0` | `0` | `0` | `1` | `screenshots/after-enquiries-mobile-430.png` |
| `390 × 844` | Standard Mobile: Full-Width List + Full-Screen Detail Sheet + Filter Sheet + Chronological Visits Agenda | `0` | `0` | `0` | `1` | `screenshots/after-enquiries-mobile-390.png`, `after-mobile-detail-sheet-390.png`, `after-mobile-filter-sheet-390.png`, `after-mobile-visits-agenda-390.png` |
| `360 × 800` | Compact Android Mobile: Zero Clipping | `0` | `0` | `0` | `1` | `screenshots/after-enquiries-mobile-360.png` |
| `320 × 740` | Minimum Width Stress Test: Zero Horizontal Scroll | `0` | `0` | `0` | `1` | `screenshots/after-enquiries-mobile-320.png` |

## Responsive Key Decisions Validated
1. **Pass 2 Breakpoint Upgrade (`lg` → `xl`):** At `1024px`, keeping the `256px` persistent sidebar + a 2-panel split cramped the right pane; moving the split pane to `xl:` (`1280px`) eliminated all overlap at `1024px` while preserving effortless 2-panel triage on `1280px–1920px`.
2. **Mobile Drill-Down Sheet (`390px`):** Fixed the baseline defect where mobile detail cards rendered below the entire enquiry list. Tapping any enquiry opens an accessible full-height Radix `Sheet` with sticky `← Enquiries` back navigation and a `48px` sticky bottom communication bar (`Call`, `WhatsApp`, `Email`) honoring `env(safe-area-inset-bottom)`.
3. **Mobile Site Visits Agenda:** Automatically renders chronological day groups (`Today`, `Tomorrow`, etc.) with `40–44px` tap targets rather than squeezing a 7-column calendar grid onto narrow mobile viewports.
