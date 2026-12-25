# 06 — Kanban Lead Card Design Specification (Prompt 31 / Phase 7)

## Information Hierarchy (`PipelineLeadCard` in `broker-kanban-board.tsx`)
1. **Row 1 — Authorized Customer Identity & Controls:** Drag grip (`GripVertical` when writable), clickable customer name (`14px` semibold linking to `/dashboard/broker/leads/[id]`), lock icon if contact is protected (`STAFF`), `LeadPriorityBadge` (`HOT / WARM / COLD`), and accessible `⋯` `DropdownMenu` (`Inspect in Drawer`, `Open Full Lead Page`, `Schedule Follow-Up`, and `Move to Stage` listing ONLY backend-allowed transitions).
2. **Row 2 — Property Requirement & Asking Price:** Property title (`13px` medium, truncated with `title` tooltip), `MapPin` locality + city (`12px` muted), and Indian asking price (`formatPropertyAskingPrice`, `14px` bold tabular Burgundy Prime).
3. **Row 3 — Real Follow-Up & Site Visit Indicators (`LeadFollowUpIndicator`):** Deterministic IST state (`Overdue`, `Today`, `Upcoming`, or dashed `No follow-up`) computed via `classifyFollowUpTemporalState`, plus a real green `Visit [status]` pill whenever `lead.nextVisit` exists.
4. **Row 4 — Metadata Footer:** Assigned agent (`UserCheck` + name or `"Unassigned"`) and compact `LeadSourceBadge`.

## Strict Privacy & Honesty Constraints
- Raw buyer phone numbers and emails are NEVER rendered on Kanban cards (brokerage screen-share protection + Staff redaction safety).
- No fictional customer avatars, fake urgency countdowns, or synthetic lead scores.
- Mobile Kanban cards (`< 768px`) append full-width `44px` (`h-11`) **Inspect** and **Move Stage** action buttons so mobile brokers never rely on drag-and-drop.
