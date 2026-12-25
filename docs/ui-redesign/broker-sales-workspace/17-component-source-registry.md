# 17 — Component Source Registry & Licensing Audit (Prompt 31 / Phase 7)

## Zero-Bloat Dependency & Component Strategy
Prompt 31 added **ZERO new npm dependencies** (`0 kB` added vendor weight, zero React 19 peer dependency conflicts). Every UI primitive reuses Property25's audited Radix UI + shadcn/ui foundation customized to the locked Property25 token architecture.

## Adopted & Built Components

| Component / Module | Source Foundation / URL | License | Property25 Customization |
| :--- | :--- | :---: | :--- |
| `Dialog`, `AlertDialog`, `Sheet`, `DropdownMenu`, `Popover`, `Badge`, `Button` | Radix UI + shadcn/ui (`https://ui.shadcn.com/docs/components/dialog`, `/alert-dialog`, `/sheet`, `/dropdown-menu`, `/popover`) | MIT | Scoped with `.property25-theme.property25-broker-shell` across all Radix portals; Burgundy Prime `#6B0F29`, Warm Ivory `#F8F4EA`, Deep Slate `#1E2936`, Soft Gray `#D5D9DD`. |
| `src/lib/crm/ist-calendar.ts` | Native ECMAScript `Date.UTC` + `Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata" })` | Native (Zero deps) | Deterministic IST (+05:30) day/month/year/leap-year math, quick scheduling presets, temporal state classification, 42-cell month & 7-day week grid builders. Chosen over `fullcalendar`/`react-day-picker` to eliminate ~90 kB bloat and browser-local timezone drift. |
| `src/components/broker/broker-kanban-board.tsx` | Native HTML5 Drag-and-Drop + Radix `DropdownMenu` + `Dialog` (Pipedrive × Attio × Linear patterns) | In-house (MIT codebase) | Chosen over `@dnd-kit/core` (avoids React 19 peer conflicts & ~25 kB bundle weight); real-time valid/invalid drop feedback via `ALLOWED_LEAD_STATUS_TRANSITIONS`, `Escape` cancellation, full keyboard move parity, close-reason dialog, and mobile stage selector. |
| `src/components/broker/broker-follow-ups-workspace.tsx` | Radix `Dialog` + `AlertDialog` + Prompt 29 `BusinessMetricCard` | In-house | Grouped & Table views, `FollowUpScheduleDialog`, `FollowUpRescheduleDialog`, Cancel confirmation, IST quick presets. |
| `src/components/broker/broker-sales-calendar.tsx` | `ist-calendar.ts` + Radix `Dialog` | In-house | Month, Week, and Agenda projection of real `LeadFollowUp[]` and `SiteVisit[]` records. |
| `src/components/broker/broker-activity-and-visits.tsx` | `lucide-react` (MIT) + `ist-calendar.ts` + `next/image` | MIT / In-house | `CustomerActivityTimeline` (IST date-grouped, category-filtered), `CustomerNotesSection` (draft preservation + author-only edit), `SiteVisitCard`, `ProposeSiteVisitForm`. |
