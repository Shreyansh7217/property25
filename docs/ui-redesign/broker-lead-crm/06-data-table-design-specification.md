# 06 — Data Table Design Specification (Prompt 30 / Phase 7)

## Column Priority Matrix

| Column | Classification | Responsive Visibility | Customization | Content Structure |
| :--- | :--- | :--- | :--- | :--- |
| **Selection Checkbox** | Conditional (`canManageAgency && !isViewerStaff`) | Desktop `≥ 768px` | Always locked when enabled | Page-scoped select all / per-row checkbox (`stopPropagation`) |
| **Lead / Customer** | Essential | Always visible | Locked | `36px` Burgundy initials avatar, buyer name link, intent + preferred channel, callback window (or `Lock` + `"Contact protected"` for Staff) |
| **Property & Asking Price** | Essential | Always visible | Locked | Truncated property title, Indian formatted asking price (`₹5.4 Cr` / `₹2.6 Lakh / mo`), locality + city, monospace `referenceCode` |
| **Stage & Priority** | Essential | Always visible | Locked | `BrokerStatusBadge` + `LeadPriorityBadge`, tabular note & follow-up counts |
| **Source** | Supporting | `xl:table-cell` (`≥ 1280px`) | Toggleable (`p25.broker.crmColumns`) | Single-line `LeadSourceBadge` (`Property Page`, `Search Listing`, `Project Page`) |
| **Owner** | Supporting | `md+` | Toggleable | `UserCheck` icon + assigned agent name, or neutral `Unassigned` pill |
| **Follow-Up / Visit** | Supporting | `md+` | Toggleable | Tabular IST next follow-up date + confirmed/pending site visit indicator |
| **Latest Activity** | Optional (default off) | `md+` when enabled | Toggleable | Tabular IST `lastActivityAt` timestamp |
| **Actions** | Essential (Sticky Right) | Always pinned right (`bg-surface border-l`) | Locked | Quick-inspect Eye trigger (`BrokerLeadDetailDrawer`) + `Open →` link (`/dashboard/broker/leads/[id]`) |

## Table Geometry & Micro-Interactions
- **Header Height:** `44px` (`h-11`), subtle `#F8F4EA` warm surface (`bg-warm/50`), `11px` uppercase bold labels (`0.11em` tracking).
- **Row Padding & Rhythm:** `px-3 py-3`, hairline `1px` `#D5D9DD` bottom borders, `hover:bg-warm/45`, selected row `bg-primary-subtle/40`.
- **Row Interaction:** Clicking any non-interactive row area opens `BrokerLeadDetailDrawer`; checkboxes, links, and buttons stop propagation so zero invalid nested interactive elements or accidental opens occur.
- **Pagination Footer:** Displays exact record range (`Showing 1–20 of 42 leads`), backend-supported `Rows: 10 | 20 | 50` selector (`brokerLeadFilterSchema` max `50`), page readout, and accessible `Previous` / `Next` buttons.
