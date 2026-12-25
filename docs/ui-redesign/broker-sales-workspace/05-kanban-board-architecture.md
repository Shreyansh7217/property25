# 05 — Kanban Board Architecture (Prompt 31 / Phase 7)

## Implementation (`src/components/broker/broker-kanban-board.tsx`)
- **Primary Active Stages (8 Columns):** `NEW`, `CONTACTED`, `QUALIFIED`, `INTERESTED`, `SITE_VISIT_SCHEDULED`, `SITE_VISIT_COMPLETED`, `NEGOTIATION`, `CLOSED_WON`.
- **Collapsible Closed Group (3 Columns):** Toggleable `"Show Closed / Lost (N)"` control reveals `CLOSED_LOST`, `NOT_INTERESTED`, and `SPAM` so brokers can close leads via drag-and-drop or reopen closed leads without cluttering daily active columns.
- **Column Proportions:** Fixed `296px` desktop column width (`gap-3.5` / `14px`), rounded `12px` neutral column shell (`bg-warm/55`), sticky `48px` white header, and internal vertical card scrolling (`max-h-[640px]`) inside an intentionally horizontally scrollable board region — zero page-level horizontal overflow.
- **Honest Server Counts:** Every column header shows the real global `statusCounts[stage]` badge AND a compact `loaded/total` ratio whenever pagination holds fewer rows than the server stage total (never misrepresenting partial page items as total stage counts).
- **Redundancy Removed (Pass 2 Refinement):** In `viewMode === "kanban"`, the redundant top Stage Tabs bar is hidden so full Kanban lead cards sit cleanly inside the first `1440×900` viewport.
- **Empty Stage Target:** Compact dashed `"No leads in this stage."` container that turns into a clear Burgundy Prime drop hint whenever a compatible lead is dragged over it.
