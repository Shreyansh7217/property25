# 07 — Drag-and-Drop Persistence & Concurrency (Prompt 31 / Phase 7)

## Transition Validation & Visual Feedback
- **Real-Time Drop Validity:** On `dragstart`, `BrokerKanbanBoard` evaluates `ALLOWED_LEAD_STATUS_TRANSITIONS[draggedLead.status]` for every column:
  - **Valid destination columns:** Dashed Burgundy Prime border (`border-primary/40 bg-primary-subtle/20`, intensifying on hover with `ring-2 ring-primary/35`) + `"Drop to move to [Stage]"` banner.
  - **Invalid destination columns:** Muted `opacity-60` with `dropEffect = "none"` and `"Transition not allowed"` hover feedback; dropping rejects cleanly with an accessible alert listing allowed next stages without making any API call.
- **Escape Cancellation:** Pressing `Escape` during a drag cancels the operation immediately.
- **Keyboard & Non-Drag Parity:** Every card's `⋯` dropdown menu exposes the exact same allowed stage transitions + close-reason dialog.

## Persistence, Close Reason & Optimistic Rollback (`handleKanbanStageMove`)
1. **Duplicate Guard:** `pendingStageLeadIds` blocks concurrent moves on the same lead while a request is in flight and renders an inline `"Updating stage…"` spinner pill on the card.
2. **Close-Reason Enforcement:** Dropping into `CLOSED_LOST`, `NOT_INTERESTED`, or `SPAM` opens the accessible `Confirm Stage Change` modal requiring `>= 3` characters before dispatching `PATCH /api/broker/leads/[id]`.
3. **Optimistic Concurrency & Rollback:** Sends `{ action: "STATUS", status: targetStage, reason, expectedVersion: lead.version }`. On success, reconciles confirmed `status` and incremented `version`. On error or `409 Conflict` (stale version edited in another tab), restores the exact pre-move `crmData` snapshot (stage + `statusCounts`) and surfaces an accurate recovery banner.
4. **Card Ordering Honesty:** Backend `listBrokerCrmLeads` orders by `lastActivityAt desc` without a manual `boardPosition` column; within-column ordering reflects confirmed latest activity rather than pretending manual intra-column ordering survives refresh.
