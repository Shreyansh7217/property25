# 16 — Component Source Registry (Prompt 30 / Phase 7)

## Zero External Library Bloat
Evaluated `@tanstack/react-table` (`https://tanstack.com/table/latest`) and shadcn/ui Data Table / Sheet patterns (`https://ui.shadcn.com/docs/components/data-table`, `sheet`, `popover`, `badge`). Because Property25's `/api/broker/leads?view=crm` already handles server-side pagination, filtering, and sorting cleanly, implementing a typed semantic HTML `<table>` composed with Property25's existing Radix `Sheet` & `Popover` primitives saved ~40 kB of client JS and added **0 new dependencies** to `package.json`.

## Production CRM Component Inventory

| Component / Module | File Path | Key Exports | Role |
| :--- | :--- | :--- | :--- |
| Broker CRM Primitives | `src/components/broker/broker-crm-primitives.tsx` | `LeadPriorityBadge`, `LeadSourceBadge`, `LeadIdentityCell`, `LeadRequirementCell`, `LockedContactState`, `AuthorizedContactActions`, `LeadAssociatedPropertyCard`, `LeadTableSkeleton`, `LeadDetailSkeleton`, `BrokerLeadDetailDrawer`, formatters | Shared CRM atoms, privacy-first contact cards, and `560px` Attio slide-over drawer |
| Broker Leads Console | `src/components/broker/broker-leads-console.tsx` | `BrokerLeadsConsole`, `BrokerCrmLeadsPayload`, `BrokerFollowUpsPayload` | Production `/dashboard/broker/leads` Attio table, 2-tier filters, chips, column customization, bulk assign, mobile cards, mobile filter sheet, Kanban & Follow-Ups tabs |
| Broker Lead Detail Workspace | `src/components/broker/broker-lead-detail-workspace.tsx` | `BrokerLeadDetailWorkspace`, `BrokerLeadDetailData` | Production `/dashboard/broker/leads/[id]` full customer workspace |
| Broker Leads Loading Route | `src/app/dashboard/broker/leads/loading.tsx` | `BrokerLeadsLoading` | Layout-matched CRM skeleton during route transitions |
| Extended Status Badges | `src/components/broker/broker-dashboard-primitives.tsx` | `BrokerStatusBadge` | Extended `STATUS_MAP` to all 11 `LEAD_PIPELINE_STATUSES` |
| Dev-Only CRM Showroom | `src/app/design-system/showroom/broker-lead-crm/page.tsx` + `broker-lead-crm-preview-client.tsx` | `BrokerLeadCrmShowroomPage` | Strictly `NODE_ENV === "development"` (HTTP `404` in production) |
| Phase 30 Automated Suite | `tests/phase30-broker-lead-crm.test.tsx` | 9 test specs | Contact privacy, clipboard copy, WhatsApp consent, table, filters, chips, columns, bulk assign, drawer close-reason guard, error retry, empty ₹25 offer |
