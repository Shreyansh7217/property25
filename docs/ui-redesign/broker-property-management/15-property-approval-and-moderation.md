# 15 — Property Approval & Moderation Tracking

## 1. Dedicated Pending Approvals Route (`/dashboard/broker/pending-approvals`)

- Upgraded `src/app/dashboard/broker/pending-approvals/page.tsx` to render the unified `BrokerListingsWorkspace` with `heading="Pending Approvals"`, contextual moderation guidance, and `defaultStatus="PENDING_APPROVAL"`.
- Also directly reachable from the `Pending Review` summary KPI card and primary status tab on `/dashboard/broker/properties`.

---

## 2. Rejection & Changes-Requested Resolution Flow

- **Inventory Table & Grid:** Any property carrying `moderationReason` surfaces a compact amber feedback callout directly under its title (Table) or inside the card body (Grid/Mobile) so brokers immediately see why a listing needs action without clicking into every record.
- **Cockpit Alert Banner (`BrokerPropertyCockpit`):** Renders a prominent `role="alert"` moderation feedback banner displaying the exact backend `moderationReason`, paired with `Edit Listing` (`/edit`) and confirmation-protected `Resubmit` (for `REJECTED` / `CHANGES_REQUESTED` listings when `canEdit === true`).
- **Chronological Moderation Timeline:** The `Approval & Timeline (N)` tab renders every persisted `detail.moderationHistory[]` transition in human-readable format (`Approve Listing (Pending Review → Published)`, `Resubmit After Changes (Changes Requested → Pending Review)`, `Request Changes (Pending Review → Changes Requested)`) with exact `Asia/Kolkata` IST timestamps.
- **Honesty Guardrails:** Never displays fabricated reviewer names, fake approval SLAs/ETAs, or false claims that payment automatically approves moderation.
