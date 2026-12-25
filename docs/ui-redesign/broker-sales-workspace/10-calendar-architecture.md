# 10 — Sales Calendar Architecture (Prompt 31 / Phase 7)

## Authorized Frontend Projection (`src/components/broker/broker-sales-calendar.tsx`)
Per Section 45 (*"A frontend calendar projection of existing records is acceptable where no new backend functionality is required"*), `BrokerSalesCalendar` renders inside `/dashboard/broker/leads` as the third workspace mode (`Lead Pipeline | Follow-Ups | Calendar`), projecting **exclusively real authorized records**:
1. `LeadFollowUp[]` from `GET /api/broker/follow-ups` (`overdue`, `today`, `upcoming`, `completed`).
2. `SiteVisit[]` from `crmData.items[].nextVisit` (confirmed, pending confirmation, rescheduled, completed).

## Views, Controls & Honesty Rules
- **Toolbar:** `Previous`, `Today`, `Next`, dynamic Month title (`December 2026`) or exact Week range (`14 Dec – 20 Dec 2026`), `Asia/Kolkata (IST)` badge, `Month | Week | Agenda` switcher, and `Schedule Follow-Up` CTA.
- **Filters:** Event Type (`All`, `Follow-Ups`, `Site Visits`), Status (`All`, `Scheduled / Pending`, `Overdue`, `Completed`), and Agent filter — preserving the active calendar date when switching filters.
- **Month View:** 42-cell (6 × 7) Monday-first IST grid; subtle Burgundy Today highlight; Ivory Selected Date ring; up to 3 semantic pills per day on desktop + `"+N more"` overflow button; compact colored event dots on mobile (`< 640px`) paired with the full Selected Day Schedule panel below.
- **Week View:** 7-day Mon–Sun chronological point-in-time columns with explicit IST timestamps — never fabricates 1-hour meeting blocks where no `scheduledEndAt` duration was stored.
- **Agenda View:** Chronological IST date-grouped schedule (auto-defaulted on narrow mobile viewports `< 768px`).
- **Event Details Dialog:** Displays customer name (zero protected phones/emails), property title, IST date & time, agent owner, status badge, notes, reminder transparency note, and direct supported actions (`Mark Complete`, `Reschedule`, `Cancel`, `Inspect Lead`, `Full Page`) — never triggers calls or WhatsApp automatically.
- **Background Loading Safety:** Keeps the active calendar grid stable with an inline `"Updating…"` spinner rather than flashing an empty state during refreshes.
- **No External Sync Claims:** Never claims Google Calendar or Microsoft 365 two-way sync.
