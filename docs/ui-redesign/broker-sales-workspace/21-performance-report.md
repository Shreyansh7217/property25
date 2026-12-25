# 21 — Performance & Bundle Efficiency Report (Prompt 31 / Phase 7)

## Production Bundle Measurements (`next build` 15.5.29)

| Route | Route JS Size | First Load JS | Performance Notes |
| :--- | :---: | :---: | :--- |
| `/dashboard/broker/leads` | **`3.58 kB`** | **`236 kB`** | Full Table + Interactive Kanban + Follow-Ups + IST Calendar + Drawer with 0 new npm packages |
| `/dashboard/broker/leads/[id]` | **`6.22 kB`** | **`196 kB`** | Shared Activity Timeline, Notes, Follow-Ups & Site Visit Cards |
| `/dashboard/broker/inbox` | **`5.53 kB`** | **`131 kB`** | Reduced from `7.66 kB` while aligning to Property25 brand tokens |

## Architectural Efficiency Highlights
1. **Zero New NPM Dependencies:** Avoided `@dnd-kit/core` (~25 kB) and `fullcalendar`/`react-day-picker` (~90 kB+), keeping calendar and Kanban code purely lightweight, tree-shaken TypeScript (~10 kB gzipped across the entire sales suite).
2. **Zero-Duplicate Mobile/Desktop Rendering:** `matchMedia("(max-width: 767px)")` mounts EITHER desktop Kanban/Table/Week OR mobile Stage-Selector/Cards/Agenda — never double-mounting hidden DOM trees.
3. **Scoped Calendar Projection:** Calendar projects exclusively the already-fetched authorized follow-up & current-page site visit records — zero redundant API round-trips when switching between `Lead Pipeline`, `Follow-Ups`, and `Calendar`.
4. **Optimistic Stage Persistence:** Kanban drag-and-drop & menu moves apply immediate card feedback (`< 16 ms` UI update) with per-lead `pendingStageLeadIds` concurrency lock and instant snapshot rollback on error or `409 Conflict`.

## Laboratory Measurements (Playwright Chromium — Pass 3)
*(Note: Laboratory measurements taken against local Next.js dev server; real-user field CWV varies by network/device.)*
- **Initial Kanban Workspace Hydration (`1440×900`):** `998 ms` – `1,119 ms` (well below `2.5s` LCP target).
- **Lead Detail Drawer Open Latency (Card click → Interactive Tabs):** **`115 ms` – `133 ms`** (well below `200 ms` INP target).
- **Calendar View Switch (`Month → Week` incl. 160ms capture settle):** `210 ms` (~`50 ms` actual DOM switch).
- **Layout Shift (CLS):** `0` layout shifts across Kanban drag hints, Follow-Up view toggles, Calendar period navigation, and Drawer opening.
