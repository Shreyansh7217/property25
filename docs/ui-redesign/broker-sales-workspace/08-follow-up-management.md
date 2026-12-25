# 08 — Follow-Up Management & Scheduling (Prompt 31 / Phase 7)

## Production Implementation (`src/components/broker/broker-follow-ups-workspace.tsx`)
- **Unified Summary Strip:** Compact 4-card real server-bucket summary (`Overdue Follow-Ups`, `Due Today (IST)`, `Upcoming`, `Completed`) — clicking any card filters the workspace to that bucket. Pass 2 refinement removed the duplicate Lead KPI strip above it so only ONE clean 4-card strip renders.
- **Dual Operational Views:** Desktop `Grouped | Table` switcher backed by the exact same `GET /api/broker/follow-ups` payload, plus live search, bucket filter, agent filter, and manual refresh button.
- **Schedule Follow-Up Dialog (`FollowUpScheduleDialog`):**
  - Accessible Radix `Dialog` (`500px` max width, `44px` controls).
  - Lead selector (pre-bound when launched from a Kanban card context menu), explicit IST Date + Time pickers, **Quick IST Shortcuts** (`Later today`, `Tomorrow 10:00 AM`, `Tomorrow 4:00 PM`, `Next week (Mon)`) previewing exact formatted IST timestamp before Save, optional agenda quick-tags populating the real `note` column, and optional agency owner selector.
  - Submits `POST /api/broker/leads/[leadId]/follow-ups` and synchronizes both Follow-Ups workspace and Lead Pipeline.
- **Reschedule Dialog (`FollowUpRescheduleDialog`):** Shows current IST due time, updates the existing follow-up in place via `PATCH /api/broker/leads/[leadId]/follow-ups/[followUpId]` (`action: "RESCHEDULE"`), and replaces its server reminder without creating duplicate rows.
- **Completion & Cancellation Distinction:** `Done` marks `COMPLETED` via `action: "COMPLETE"` (never auto-converts the lead); `Cancel` opens an `AlertDialog` confirming `action: "CANCEL"` removes the scheduled reminder while keeping the customer lead and activity history intact.
