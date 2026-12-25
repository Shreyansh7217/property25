# 14 — Lead & Property Summary Integration (Prompt 29 / Phase 7)

## Scope Respect (Summary vs Dedicated Consoles)
In strict accordance with Phase 7 scope boundaries, Prompt 29 upgrades the **overview operational summaries** while leaving the full Lead CRM console (`/dashboard/broker/leads` — Prompt 30) and full Property Management console (`/dashboard/broker/properties` — Prompt 31) untouched and fully operational.

## 1. My Brokerage Inventory Summary
- Powered by `overview.recentProperties` (real `ManagedPropertyRowDto[]` scoped by `buildBrokerPropertyScopeWhere`).
- Uses `BrokerDataTableShell` for clean header/row framing, loading/empty consistency, and responsive structure.
- Each operational row displays:
  - Crisp cover photograph (`h-14 w-20 sm:h-16 sm:w-24`, with clean architectural icon fallback when no cover exists).
  - Unified `BrokerStatusBadge` (`Live`, `Pending Review`, `Revision Needed`, `Draft`, `Rejected`).
  - Optional `Agent: {assignedToName}` chip for agency assignments + monospace `referenceCode`.
  - Direct title link to `/dashboard/broker/properties/${prop.id}`, locality/city, Indian formatted price (`formatIndianPrice`, appending `/ mo` for `RENT`/`LEASE`), and tabular view count.
  - Direct `Inspect` (`/dashboard/broker/properties/${prop.id}`) and `Edit` (`/dashboard/broker/properties/${prop.id}/edit`) buttons keeping the broker inside the broker shell.

## 2. Recent Leads Inbox (CRM Preview)
- Powered by `overview.recentLeads` (real `BrokerLeadItemDto[]` scoped strictly to the broker/agency).
- Each preview card shows:
  - Initials avatar (`getBrokerInitials`), `senderDisplayName`, `BrokerStatusBadge` (`New Lead`, `Site Visit`, `Contacted`, `Negotiation`), and server-filtered `senderContactSummary` (respecting lead contact privacy rules).
  - Property context title and 2-line truncated buyer enquiry message.
  - Clicks directly into `/dashboard/broker/leads/${lead.id}` with a header `Open CRM →` link to `/dashboard/broker/leads`.
- **Sanitized Empty Copy:** Legacy `"Prompt 13"` text inside default CMS copy is safely stripped at render time (`sanitizeCustomerFacingCopy`) while preserving backend validation contracts.

## 3. Pending Tasks & Moderation Queue
- Positioned in the primary `8/12` column below `My Brokerage Inventory` in a balanced 2-column grid for clear visual symmetry.
- Highlights `CHANGES_REQUESTED` moderation reasons in readable amber (`text-warning`) alongside direct `Open Property` and `Edit` links and a `View Queue →` link to `/dashboard/broker/pending-approvals`.
