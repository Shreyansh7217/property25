# 07 — Search, Filter, and Sort Architecture (Prompt 30 / Phase 7)

## Verified Server-Side Filter Wiring (`GET /api/broker/leads?view=crm`)
Every single visible search and filter control maps 1:1 to a validated parameter in `brokerLeadFilterSchema` (`src/validations/crm.ts`):

| UI Control | API Query Param | Interaction Behavior |
| :--- | :--- | :--- |
| **Search Box** (`role="searchbox"`) | `q` | `320ms` debounce + `Enter` immediate submit + clear `×` button + `AbortController` & monotonic `listRequestSeqRef` preventing stale response overwrites |
| **Stage Tabs** | `status` | Instant server fetch resetting `page=1`; shows real full-scope `statusCounts` |
| **Priority Select** | `priority` | `ALL`, `HOT`, `WARM`, `COLD` — instant fetch (`page=1`) |
| **Assigned Agent Select** | `assignedToUserId` | `ALL`, `__UNASSIGNED__`, or active agency member ID |
| **Follow-Up Window Select** | `followUpFilter` | `ALL`, `OVERDUE`, `DUE_TODAY`, `UPCOMING` (IST day bounds) |
| **Lead Source** (`More Filters` Popover) | `source` | Newly surfaced real backend filter (`PROPERTY_DETAIL`, `SEARCH_LISTING`, `PROJECT_DETAIL`, `CALLBACK_FORM`, `WHATSAPP`) |
| **Property City** (`More Filters` Popover) | `city` | Case-insensitive partial city match with `Enter` / `Apply` |
| **Received Date Window** (`More Filters` Popover) | `dateFrom`, `dateTo` | Newly surfaced real backend filter (`Today`, `Last 7 Days`, `Last 30 Days`, `This Month`, `Custom Range` using IST `+05:30` day boundaries) |
| **Rows Per Page** | `pageSize` | `10`, `20`, `50` (validated `1..50` by `brokerLeadFilterSchema`) |

## Active Filter Chips & Privacy Hygiene
- Every active filter generates an individually removable Burgundy chip (`Stage: New ×`, `Priority: HOT ×`, `Source: Property Page ×`, `City: Gurugram ×`, `Received: Last 7 Days ×`) plus a one-click `Clear all` control.
- Search terms (which could contain customer names or phone digits) remain strictly in client component state and are NEVER leaked into browser URL query strings or `localStorage`.

## Honest Sort Semantics
- `listBrokerCrmLeads()` orders strictly by `lastActivityAt: "desc"` on the server. Rather than faking client-side page-only column sorting (prohibited by Section 33), the toolbar clearly displays **`Sorted by Latest Activity`**.
