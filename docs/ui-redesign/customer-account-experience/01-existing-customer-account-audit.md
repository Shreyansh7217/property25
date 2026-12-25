# 01 — Existing Customer Account Audit (Phase 28)

## Scope & Inspection Summary

Prior to implementation, every customer-facing account route, API contract, service module, component, and regression test was audited from source (`src/app/dashboard/**`, `src/app/(public)/compare/**`, `src/app/api/account/**`, `src/app/api/buyer/**`, `src/app/api/notifications/**`, `src/components/dashboard/**`, `src/components/buyer/**`, `src/components/notifications/**`, `src/components/compare/**`, `src/modules/auth/destination.ts`).

## Baseline Architectural Findings

1. **Fragmented Visual Systems Across Customer Routes:**
   - `/dashboard/buyer/saved-properties`, `/dashboard/buyer/enquiries`, `/dashboard/notifications`, and `/dashboard/tenant` lacked `.property25-theme`, leaving them on the legacy `:root` compatibility theme.
   - `NotificationCenterWorkspace` and `GlobalNotificationBell` still used raw legacy Tailwind classes (`border-slate-200`, `bg-blue-50/40`, `bg-blue-100`, `text-brand-primary`, `font-heading`, `bg-slate-900`).
   - `BuyerEnquiriesView` did not render property thumbnails even though `coverImageUrl` was already present in `listBuyerEnquiriesAndVisits`, lacked status filter pills, and had no focused Enquiry Details view.
2. **Missing Shortlist Sorting, Category/City Filtering & Undo:**
   - `SavedPropertiesView` had only Buy/Rent purpose tabs and Grid/List toggles—missing category filters (`Residential`, `Commercial`, `Plots & Land`), city filtering, price sorting, short undo restoration on removal, and integrated Saved Searches management.
3. **Raw Saved Search Presentation:**
   - `SavedSearchesManager` showed only `name`, `purposeCode`, and raw `Alerts: DAILY` text without parsing saved filter criteria (`serializedQuery`) into human-readable chips.
4. **Disconnected Unread Notification Counts:**
   - Marking items read/unread or `Mark All Read` inside `NotificationCenterWorkspace` did not broadcast updates to `GlobalNotificationBell` in the header until the next 45-second poll interval.
5. **Preserved Routing & Viewer Access Rules:**
   - Confirmed `src/modules/auth/destination.ts` (`resolveAccountDestination`) and `src/app/dashboard/layout.tsx` line 26 enforce strict Property Viewer routing tested by `tests/master-account-policy.test.ts` and `tests/listing-payments-database.test.ts`. These authorization rules were preserved 100% intact.
