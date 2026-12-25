# 23 — Broker CRM Handoff Specification (Prompt 30 / Phase 7 Prep)

## Purpose
This handoff document equips **Super Master Prompt 30/50 (Broker Lead Management, CRM Pipeline, Enquiry Inbox, Follow-Ups & Site Visit Scheduling)** to build directly on top of the Phase 29 Broker Dashboard Foundation with zero architectural rework.

## Ready-to-Consume Foundation Components
Prompt 30 pages (`/dashboard/broker/leads`, `/dashboard/broker/leads/[id]`, `/dashboard/broker/inbox`) ALREADY inherit the new `BrokerDashboardShell` automatically via `DashboardFrame` (`pathname.startsWith("/dashboard/broker")`)!

Directly import and reuse from [broker-dashboard-primitives.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-dashboard-primitives.tsx):
1. **`DashboardPageHeader`** — Consistent light workspace title, lead pipeline counts badge, and CRM header actions.
2. **`BusinessMetricCard`** — Top CRM summary strip (e.g., `New Leads`, `Open Follow-Ups`, `Scheduled Site Visits`, `Active Pipeline`).
3. **`BrokerFilterBar`** — Reusable search box (`role="searchbox"`), status filter pills with counts (`All`, `New`, `Contacted`, `Site Visit`, `Negotiation`, `Closed Won`, `Closed Lost`), reset button, and right-aligned sort/view slot.
4. **`BrokerDataTableShell`** — Consistent SaaS table container with built-in loading skeletons, error retry banner, empty state, and pagination footer slot.
5. **`BrokerStatusBadge`** — Pre-styled WCAG AA lead stage badges (`NEW`, `CONTACTED`, `SITE_VISIT_SCHEDULED`, `NEGOTIATION`, `CLOSED_WON`, `CLOSED_LOST`).

## Existing Verified Lead CRM Backend & Routes to Preserve
- **Routes:**
  - `src/app/dashboard/broker/leads/page.tsx`
  - `src/app/dashboard/broker/leads/[id]/page.tsx`
  - `src/app/dashboard/broker/inbox/page.tsx`
- **Existing Component to Upgrade in Prompt 30:**
  - `src/components/broker/broker-leads-console.tsx` (currently uses legacy card/form controls; upgrade to consume `DashboardPageHeader`, `BrokerFilterBar`, `BrokerDataTableShell`, and `BrokerStatusBadge` while preserving all existing status mutation, note/follow-up, site visit, and agency agent assignment handlers).
- **Verified Services & APIs:**
  - `listBrokerLeads`, `assignBrokerEnquiry` in `src/modules/broker/service.ts`
  - `ownerEnquiryListQuerySchema` in `src/validations/owner-dashboard.ts`
  - Existing CRM test suites: `tests/crm-ui.test.tsx`, `tests/crm-enquiry.test.ts` (MUST remain 100% passing!).

## Breadcrumb & Navigation Integration Already Active
- `/dashboard/broker/leads` → active sidebar item **Enquiries & Leads**, breadcrumb `Broker Workspace > Enquiries & Leads`.
- `/dashboard/broker/leads/[id]` → active sidebar item **Enquiries & Leads**, breadcrumb `Broker Workspace > Enquiries & Leads > Lead Details` (no raw DB IDs).
- `/dashboard/broker/inbox` → active sidebar item **Inbox**, breadcrumb `Broker Workspace > Inbox`.
- Command Palette (`⌘K`) already indexes `"Open Leads CRM"`, `"Enquiries & Leads"`, and `"Inbox"`.

## Non-Negotiable Constraints for Prompt 30
- Preserve buyer contact masking / privacy (`senderContactSummary`) — never expose protected buyer contact details when unauthorized.
- Preserve agency role checks (`canAssignProperties` / `canAssignLeads`) for lead reassignment.
- Do not fabricate lead quality scores, AI call transcripts, or automated WhatsApp broadcasts unless backed by real existing APIs.
