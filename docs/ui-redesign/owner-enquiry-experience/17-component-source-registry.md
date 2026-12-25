# 17 — Component Source Registry

## Adopted & Reused Production Components (Zero New Third-Party Dependencies Added)

| Component / Utility | Source Path | Origin / License | Role in Phase 38 |
| --- | --- | --- | --- |
| `OwnerDashboardShell` | `src/components/owner/owner-shell.tsx` | Property25 Prompt 36 (Internal) | Persistent owner sidebar, breadcrumb header, mobile drawer, Ivory Creme workspace shell |
| `OwnerRouteSkeleton` | `src/components/owner/owner-route-skeleton.tsx` | Property25 Prompt 36 (Extended) | Dedicated layout-matched `enquiries` loading skeleton respecting `prefers-reduced-motion` |
| `PropertyStatusBadge` | `src/components/property/property-status-badge.tsx` | Property25 Production (Internal) | Consistent property status pills inside the Related Property Context Card |
| `Dialog` / `Sheet` | `src/components/ui/dialog.tsx`, `sheet.tsx` | Radix UI (`@radix-ui/react-dialog`, MIT) via shadcn/ui pattern | WhatsApp Draft Review, Site Visit Confirmation, Reschedule Dialog, Mobile Detail & Filter Sheets |
| `AlertDialog` | `src/components/ui/alert-dialog.tsx` | Radix UI (`@radix-ui/react-alert-dialog`, MIT) | Destructive Decline Visit and Mark Completed confirmation dialogs |
| `Popover` | `src/components/ui/popover.tsx` | Radix UI (`@radix-ui/react-popover`, MIT) | Enquiry Detail contextual action menu |
| `Badge`, `Button`, `Card` | `src/components/ui/badge.tsx`, `button.tsx`, `card.tsx` | Property25 Design System (Prompt 05) | Core brand primitives styled with Burgundy Prime & Slate Blue tokens |
| `ist-calendar.ts` | `src/lib/crm/ist-calendar.ts` | Property25 Prompt 31 (Internal) | Deterministic Asia/Kolkata month grid, date keys, ISO builders, follow-up shortcuts |
| `formatIndianPrice` | `src/lib/utils/format.ts` | Property25 Core (Internal) | Indian Lakh/Crore price formatting on property context cards |
| Icons | `lucide-react` | Lucide (ISC License) | Crisp 1.5–2px semantic iconography |

## New Owner-Specific Modules Created in Phase 38
1. `src/components/owner/owner-enquiry-helpers.ts` — Pure client-safe status/intent/visit mappings, safe contact link builders, honest timeline generator, and IST agenda grouping.
2. `src/components/owner/owner-enquiry-detail-panel.tsx` — Complete owner enquiry detail surface + WhatsApp review, Reschedule, Decline, and Complete dialogs.
3. `src/components/owner/owner-site-visits-workspace.tsx` — Dedicated owner Site Visits Agenda & IST Month Calendar workspace + Confirmation, Reschedule, Decline, and Complete dialogs.
