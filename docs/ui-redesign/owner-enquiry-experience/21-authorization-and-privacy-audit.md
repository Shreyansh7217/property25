# 21 — Authorization and Privacy Audit

## Live Production Security Probe (`next start` on `127.0.0.1:3039`)
Every production authorization, API authentication, CSRF, and dev-showroom guard passed (`17/17`):

| Check | HTTP Result | Latency | Guard Verified |
| --- | --- | --- | --- |
| `GET /dashboard/owner/enquiries` (unauthenticated) | `307` redirect → `/login` | `13.8ms` | Server auth gate preserved |
| `GET /dashboard/owner/enquiries?propertyId=test&tab=visits` (unauth) | `307` redirect → `/login` | `11.2ms` | Query params do not bypass auth |
| `GET /api/owner/enquiries` (unauthenticated) | `401 Unauthorized` | `7.8ms` | Owner list API protected |
| `GET /api/owner/enquiries/fake-id` (unauthenticated) | `401 Unauthorized` | `7.7ms` | Enquiry detail API protected |
| `PATCH /api/owner/enquiries/fake-id` (same-origin unauth) | `403 Forbidden` | `3.3ms` | Mutation endpoint rejects unauthenticated requests |
| `PATCH /api/owner/enquiries/fake-id` (cross-origin `https://evil.example`) | `403 Forbidden` | `2.7ms` | `assertSameOrigin` CSRF guard active |
| `GET /design-system/showroom/owner-enquiry-experience` (production) | `404 Not Found` | `10.3ms` | `NODE_ENV !== "development"` hard `notFound()` gate verified |
| `GET /dashboard/broker/leads` & `/api/broker/leads` | `307` / `401` | `11.8ms` / `3.5ms` | Broker CRM isolation intact |

## Cross-Owner Isolation & Customer Privacy Guarantees
1. **Strict Ownership Predicate:** Both `listOwnerEnquiriesEnhanced()` and `executeOwnerEnquiryAction()` scope every Prisma read/write with `OR: [{ recipientUserId: actor.userId }, { property: { OR: [{ ownerId: actor.userId }, { listedById: actor.userId }], deletedAt: null } }]`. Substituting another owner's `enquiryId`, `propertyId`, or `siteVisitId` is rejected server-side (`403`/`404`).
2. **Contact Privacy:**
   - Inbox list items and Owner Overview cards NEVER render phone numbers or emails.
   - Restricted contact enquiries (`senderPhone: null`, `senderEmail: null`) render the honest privacy card (`after-restricted-contact-1440.png`) with zero `tel:`/`mailto:`/`wa.me` links and zero hidden DOM contact values.
   - Search input never mutates shareable URL query strings with buyer names, phone numbers, emails, or message text.
3. **Private Follow-Up Isolation:** Owner follow-up notes persist with `isBuyerVisible: false` and are clearly labeled private.
4. **Zero Synthetic PII Leakage:** All tests, showroom fixtures, and screenshots use clearly synthetic `.test` personas (`+919800000101`, `*.property25.test`).
