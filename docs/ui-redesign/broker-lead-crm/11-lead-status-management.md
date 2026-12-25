# 11 — Lead Status Management & Bulk Assignment (Prompt 30 / Phase 7)

## Backend-Enforced Stage Transition Machine
Both `BrokerLeadDetailDrawer` and `BrokerLeadDetailWorkspace` strictly honor `ALLOWED_LEAD_STATUS_TRANSITIONS` (`src/validations/crm.ts`):
- **All 11 Verified Pipeline Stages Mapped in `BrokerStatusBadge`:**
  - `NEW` (`New Lead` — Burgundy subtle)
  - `CONTACTED` (`Contacted` — Slate Blue subtle)
  - `QUALIFIED` (`Qualified` — Slate Blue subtle)
  - `INTERESTED` (`Interested` — Burgundy subtle)
  - `SITE_VISIT_SCHEDULED` (`Site Visit` — Amber warning)
  - `SITE_VISIT_COMPLETED` (`Visit Done` — Emerald success)
  - `NEGOTIATION` (`Negotiation` — Burgundy subtle)
  - `CLOSED_WON` (`Closed Won` — Emerald success, terminal)
  - `CLOSED_LOST` (`Closed Lost` — Neutral muted; reopenable to `NEW`/`CONTACTED`)
  - `NOT_INTERESTED` (`Not Interested` — Neutral muted; reopenable to `CONTACTED`)
  - `SPAM` (`Spam` — Crimson destructive; reopenable to `NEW`)
- **Mandatory Close Reason Enforcement:** When the broker selects `CLOSED_LOST`, `NOT_INTERESTED`, or `SPAM` (`isCloseReasonRequired`), an inline reason input appears and submission stays disabled until ≥ 3 characters are entered.
- **Optimistic Concurrency (`expectedVersion`):** Every `STATUS` and `PRIORITY` `PATCH /api/broker/leads/[id]` sends `expectedVersion: detail.version`, surfacing clean conflict errors if another team member modified the lead simultaneously.
- **Zero Auto-Status Mutation:** Opening contact details, copying a phone number, or clicking `Inspect` never silently marks a lead as `CONTACTED` or `CLOSED_WON`.

## Bulk Selection & Assignment (`POST /api/broker/leads/bulk-assign`)
- Enabled strictly when `crmData.canManageAgency && !crmData.isViewerStaff && eligibleAgents.length > 0`.
- Displays exact scope (`"X leads selected on this page"` — never claiming full-dataset selection across other pages).
- Submits `leadIds`, `assignedToUserId` (agent ID or `null` for Agency Pool), and optional `note` to `POST /api/broker/leads/bulk-assign`, refreshes the table cleanly, and clears selection on confirmed success.
