# 02 — Lead Lifecycle & Transition Matrix (Prompt 31 / Phase 7)

## Backend-Verified 11-Stage Lifecycle (`LEAD_PIPELINE_STATUSES` in `src/validations/crm.ts`)

| Backend Status | User-Facing Label | Kanban Column Group | Allowed Next Transitions (`ALLOWED_LEAD_STATUS_TRANSITIONS`) | Close Reason Required? |
| :--- | :--- | :--- | :--- | :---: |
| `NEW` | New | Primary Board | `CONTACTED`, `QUALIFIED`, `INTERESTED`, `SITE_VISIT_SCHEDULED`, `NOT_INTERESTED`, `CLOSED_LOST`, `SPAM` | No |
| `CONTACTED` | Contacted | Primary Board | `QUALIFIED`, `INTERESTED`, `SITE_VISIT_SCHEDULED`, `NEGOTIATION`, `NOT_INTERESTED`, `CLOSED_LOST`, `SPAM` | No |
| `QUALIFIED` | Qualified | Primary Board | `CONTACTED`, `INTERESTED`, `SITE_VISIT_SCHEDULED`, `NEGOTIATION`, `CLOSED_LOST`, `NOT_INTERESTED` | No |
| `INTERESTED` | Interested | Primary Board | `QUALIFIED`, `SITE_VISIT_SCHEDULED`, `SITE_VISIT_COMPLETED`, `NEGOTIATION`, `CLOSED_WON`, `CLOSED_LOST`, `NOT_INTERESTED` | No |
| `SITE_VISIT_SCHEDULED` | Site Visit | Primary Board | `CONTACTED`, `SITE_VISIT_COMPLETED`, `NEGOTIATION`, `CLOSED_WON`, `CLOSED_LOST`, `NOT_INTERESTED` | No |
| `SITE_VISIT_COMPLETED` | Visit Done | Primary Board | `INTERESTED`, `NEGOTIATION`, `SITE_VISIT_SCHEDULED`, `CLOSED_WON`, `CLOSED_LOST`, `NOT_INTERESTED` | No |
| `NEGOTIATION` | Negotiation | Primary Board | `SITE_VISIT_COMPLETED`, `CLOSED_WON`, `CLOSED_LOST`, `NOT_INTERESTED` | No |
| `CLOSED_WON` | Closed Won | Primary Board (Terminal) | *(None — terminal stage)* | No |
| `CLOSED_LOST` | Closed Lost | Collapsible Closed Group | `NEW`, `CONTACTED` *(reopenable)* | **YES (`>= 3` chars)** |
| `NOT_INTERESTED` | Not Interested | Collapsible Closed Group | `CONTACTED` *(reopenable)* | **YES (`>= 3` chars)** |
| `SPAM` | Spam | Collapsible Closed Group | `NEW` *(reopenable)* | **YES (`>= 3` chars)** |

## Non-Negotiable Integrity Rules Enforced
1. **No Synthetic Statuses or Auto-Conversions:** Completing a follow-up NEVER auto-converts a lead or marks a customer contacted.
2. **Close Reason Enforcement:** Moving any lead into `CLOSED_LOST`, `NOT_INTERESTED`, or `SPAM` via Kanban drag-and-drop, card context menu, drawer, or full lead page enforces `reason.trim().length >= 3`.
3. **Optimistic Concurrency:** Every status PATCH sends `expectedVersion`; a `409` conflict rolls back the Kanban card immediately and instructs the broker to refresh.
4. **Honest Commercial Semantics:** Property asking prices displayed on cards represent listing asking price — never realized broker commission or weighted deal forecast.
