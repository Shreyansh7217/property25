# 08 — Buyer Enquiry & Site Visit Validation

## Scope & Files Verified
- `src/app/dashboard/owner/enquiries/page.tsx`
- `src/components/owner/owner-enquiries-console.tsx`
- `src/components/owner/owner-enquiry-helpers.ts` (hardened `getBuyerInitials` in Prompt 40)
- `src/modules/owner/service.ts` (`listOwnerEnquiries`, `getOwnerEnquiryDetail`)
- `src/app/api/owner/enquiries/**` & `src/app/api/owner/site-visits/**`

## Validation Matrix

| Workflow | Verification Evidence | Result |
|---|---|---|
| Property-grouped buyer inbox & filters | `05-buyer-enquiries-1440.png`, `27-mobile-enquiries-390.png`, `tests/phase38-owner-enquiry-experience.test.tsx` | **PASS** — Clear buyer identity, property reference, intent pill (`SITE_VISIT_REQUEST`, `RENT_INQUIRY`, `BUY_INQUIRY`), and status indicators |
| Protected buyer contact handling | `tests/phase38-owner-enquiry-experience.test.tsx` (explicit unauthorized/restricted contact test) | **PASS** — Authorized Call/WhatsApp/Email actions never auto-trigger; restricted buyer contacts remain masked with clear privacy notice |
| Status updates & close-reason validation | `PATCH /api/owner/enquiries/[id]` + unit test verifying close-reason requirement before closing | **PASS** — Preserves server validation and optimistic feedback |
| IST follow-up reminder scheduling | `src/lib/crm/ist-calendar.ts` integration + `tests/phase38-owner-enquiry-experience.test.tsx` | **PASS** — Dates/times render accurately in `Asia/Kolkata` (`IST`) |
| Site Visit scheduling, confirmation & notes | `06-site-visits-1440.png` + `POST/PATCH /api/owner/site-visits` | **PASS** — Owners manage visit windows, status (`REQUESTED`, `CONFIRMED`, `COMPLETED`, `CANCELLED`), and society gate-pass notes |
| Defensive null-safety hardening (Prompt 40) | `getBuyerInitials(name?: string | null)` in `src/components/owner/owner-enquiry-helpers.ts` | **PASS** — Gracefully falls back to `"HS"` (Home Seeker) if guest sender name is missing/null |
| Broker CRM terminology isolation | Audited headings, labels, and controls in `OwnerEnquiriesConsole` | **PASS** — Uses approachable owner language ("Buyer Enquiries", "Site Visits", "Interested Home Seeker") instead of broker pipeline jargon |

## Regression Evidence
- `tests/phase38-owner-enquiry-experience.test.tsx`: **4/4 passed**.
- Production bundle: `/dashboard/owner/enquiries` = `8.78 kB` route / `198 kB` First Load JS.
- Responsive QA: `0px` horizontal overflow across `1440px`, `1024px`, `768px`, `390px`, `360px`, and `320px`.
