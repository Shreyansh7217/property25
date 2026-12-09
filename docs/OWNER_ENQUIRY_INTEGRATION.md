# Owner Enquiry Integration & Public Lead Dependency

## Real Backend Contract
Owner Enquiries (`/dashboard/owner/enquiries`, `GET /api/owner/enquiries`, `GET /api/owner/enquiries/[id]`) read directly from the shared PostgreSQL `Enquiry` model via `listOwnerEnquiries` and `getOwnerEnquiryDetail` in `src/modules/owner/service.ts`.

## Strict Access Control
- Queries filter strictly by `{ OR: [{ recipientUserId: actor.userId }, { property: ownedOrManagedScope }] }`.
- Unauthenticated users receive `401`; cross-owner enquiry access returns `404`.
- Zero fake, sample, or seeded lead records are displayed when an owner has `0` enquiries.

## Prompt 13 Public Lead-Capture Alignment
While backend `Enquiry` persistence (`src/modules/enquiries/service.ts`) and Owner read views are live, public property-detail lead submission widgets launch in Prompt 13. When `0` enquiries exist, `/dashboard/owner` and `/dashboard/owner/enquiries` show the CMS-configurable notice explaining this dependency clearly.
