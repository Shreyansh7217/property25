# 05 — Owner Enquiry Workspace Architecture

## Concept Evaluation & Selection
Three architectural directions were evaluated against the baseline audit (`before-enquiries-1440.png`, `before-enquiries-mobile-390.png`):
- **Concept A (Pure Inbox):** Strong triage speed but weak property photography context when owners hold 2+ listings.
- **Concept B (Property-Grouped Accordion):** Clear property identity but clunky for chronological scanning across all incoming buyer activity and upcoming site visits.
- **Concept C — Selected (Signature Property25 Owner Communication Workspace):** Combines a balanced 2-panel desktop split inbox (`xl+`, `368px` list + flexible detail canvas) with a prominent photography-first **Related Property Context Card** at the top of every enquiry detail, a dedicated **Site Visits & IST Schedule** workspace tab inside `/dashboard/owner/enquiries`, and accessible full-screen mobile/tablet drill-down sheets (`< 1280px`).

## Route & Workspace Hierarchy
- **Primary Route:** `/dashboard/owner/enquiries` inside `OwnerDashboardShell` (preserving Prompt 36 sidebar & top bar without adding duplicate routes).
- **Supported Query Parameters (non-PII only):**
  - `?propertyId=<id>` — Pre-filters enquiries to a specific owned property (linked from `OwnerPropertyCard`, `OwnerPropertyCockpit`, and `OwnerRecentEnquiriesCard`).
  - `?status=<ENUM>` — Pre-selects a valid backend enquiry status tab.
  - `?tab=visits` — Opens directly on the **Site Visits** agenda & calendar workspace (linked from `OwnerRecentEnquiriesCard`).
  - `?enquiryId=<id>` — Pre-selects the matching enquiry when present on the loaded page.
- **Workspace Modules:**
  1. Calm Architectural Header (`Buyer enquiries` / `Site visits` + total count + `Enquiry Inbox` / `Site Visits` tab switcher).
  2. Compact 4-Card Summary Strip (authoritative server totals via parallel count queries).
  3. Status Tabs + Property Dropdown + Search + Sort + Active Filter Chips + Mobile Filter Sheet.
  4. Responsive Master-Detail Inbox (`OwnerEnquiriesConsole` + `OwnerEnquiryDetailPanel`).
  5. Dedicated Site Visits Workspace (`OwnerSiteVisitsWorkspace` with Agenda + IST Month Calendar views).
