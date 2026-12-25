# 05 — Lead Workspace Architecture (Prompt 30 / Phase 7)

## Integrated Routes inside `BrokerDashboardShell`
All CRM routes automatically inherit the Prompt 29 collapsible desktop sidebar, `64px` sticky global header, `⌘K` Command Palette, synced `GlobalNotificationBell`, and mobile `Sheet` drawer:
- **`/dashboard/broker/leads`** ([page.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/broker/leads/page.tsx) → [broker-leads-console.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-leads-console.tsx)): Primary CRM Workspace (`Lead Pipeline` Table/Kanban + `Follow-Ups` Queue).
- **`/dashboard/broker/leads/[id]`** ([page.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/broker/leads/%5Bid%5D/page.tsx) → [broker-lead-detail-workspace.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-lead-detail-workspace.tsx)): Full-page Customer Lead Record, Qualification Editor, Site Visits, Follow-Ups, Notes, and Activity Log.
- **`/dashboard/broker/leads/loading.tsx`** ([loading.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/broker/leads/loading.tsx)): Layout-matched route transition skeleton (`LeadTableSkeleton`).
- **`/dashboard/broker/inbox`** ([page.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/broker/inbox/page.tsx)): Authorized WhatsApp Shared Inbox (preserved under feature flag `isWhatsappAiModuleEnabled()`).

## Vertical Page Composition (`/dashboard/broker/leads`)
1. **`DashboardPageHeader`:** Agency/broker eyebrow, CRM heading, live `"X leads in view"` pill, and segmented `Lead Pipeline (N)` / `Follow-Ups (M)` switcher.
2. **Interactive 4-Card Lead Summary Strip:** Clicking `Total Active Scope`, `Due Today (IST)`, `Overdue Follow-Ups`, or `Unassigned Queue` immediately executes the corresponding server filter query.
3. **Read-Only Staff Banner (Conditional):** Displayed transparently whenever `isViewerStaff === true`.
4. **Pipeline Stage Tabs:** Horizontal compact tab bar showing real server `statusCounts` across all stages (`All Leads`, `New`, `Contacted`, `Qualified`, `Interested`, `Site Visit`, `Negotiation`, `Closed Won`, `Closed Lost`).
5. **Two-Tier Filter Toolbar + Active Filter Chips.**
6. **Contextual Bulk Selection & Assignment Bar** (Agency Managers only, when 1+ rows checked).
7. **Data Table (`≥ 768px`) / Purpose-Built Mobile Cards (`< 768px`) + Pagination Footer.**
8. **Slide-Over `BrokerLeadDetailDrawer`** (`560px` right sheet) & **Mobile Filter Sheet**.
