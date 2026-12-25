# 13 — Customer Activity Timeline & Notes Architecture (Prompt 31 / Phase 7)

## CustomerActivityTimeline (`src/components/broker/broker-activity-and-visits.tsx`)
- **Real Backend Feed:** Renders actual `LeadActivity[]` returned by `getBrokerLeadDetail` (up to 60 latest chronological records) — zero reconstructed or fabricated events.
- **IST Date Grouping:** Groups entries under crisp sticky IST headings (`Today · Wed, 16 Dec, 2026`, `Yesterday · Tue, 15 Dec, 2026`, or full date).
- **Category Filter Tabs:** Dynamically filters real `activityType` records across `All`, `Stage`, `Notes`, `Follow-Ups`, `Visits`, and `Team` (omitting tabs with 0 events to avoid empty filter clutter).
- **Visual Design:** `22px` semantic circular icon badges (`ArrowRightLeft`, `StickyNote`, `Clock`, `CalendarClock`, `Flame`, `UserCheck`) aligned on a neutral `1px` vertical timeline rail, actor attribution, and exact IST time (`02:40 pm IST`).
- **Unified Reuse:** Rendered identically inside `BrokerLeadDetailDrawer` (`Activity` tab) and `/dashboard/broker/leads/[id]` (`Lead Activity Timeline`).

## CustomerNotesSection (`src/components/broker/broker-activity-and-visits.tsx`)
- **Internal-Only Privacy Guard:** Prominent lock indicator (`"Internal brokerage notes only — never visible to buyers or other agencies"`).
- **Composer Ergonomics:** `min-h-[104px]` textarea with live `0 / 2,000 characters` counter matching `leadNoteCreateSchema`, explicit Save/Clear controls, and automatic **draft text preservation if a network/API save fails**.
- **Author-Only Editing:** Inline edit mode respects server `n.canEdit` (`authorId === actor.userId`), updating via `PATCH /api/broker/leads/[id]/notes` and marking `(edited)` when `editedAt` is present.
