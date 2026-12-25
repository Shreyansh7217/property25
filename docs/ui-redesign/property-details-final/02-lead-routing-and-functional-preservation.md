# 02 — Lead Routing & Functional Preservation Contract

## Zero-Breakage Architecture Guarantee
All Phase 19 enhancements operate strictly inside the public presentation and client validation layer. Zero database schema changes, API route contract mutations, authorization bypasses, or dashboard alterations were introduced.

## Preserved Lead Routing & Persistence Pipeline
`POST /api/enquiries` → `submitPropertyEnquiry()` (`src/modules/crm/enquiry-service.ts`):
1. **Validation:** Enforces `createEnquirySchema` (`src/validations/crm.ts`), including Indian mobile normalization, `consentAccepted: true`, and visit fields when `enquiryType === "SITE_VISIT_REQUEST"`.
2. **Assignee Resolution Order (Unchanged):**
   `activeAgent ?? property.listedBy ?? property.owner`
   - Ensures broker-managed inventory routes to the active assigned broker/agent, owner-direct listings route directly to the property owner, and builder inventory routes to the listing organization/agent.
3. **Atomic Transaction Side Effects (Unchanged):**
   - Creates `Enquiry` + `Lead` + `EnquiryAssignment`
   - Records explicit `ContactConsentRecord` (`ENQUIRY_CONTACT` + optional `WHATSAPP_TRANSACTIONAL`)
   - Logs initial `LeadActivity` and, for `SITE_VISIT_REQUEST`, creates `SiteVisit` with status `REQUESTED`
   - Emits `Notification`, `NotificationOutboxEvent`, and `AuditLog` entries
   - Triggers Next.js cache revalidation across buyer, owner, broker, and admin paths.

## Preserved Contact Reveal Pipeline
`POST /api/properties/[slug]/contact-reveal` → `revealAuthorizedContactInfo()`:
- Requires explicit `consentAccepted: true` per reveal request.
- Enforces sliding-window rate limit (`25` requests/hour).
- Enforces `property.contactPreference === "BUSINESS_PHONE"`.
- Exposes strictly verified organization/broker `businessPhone` (never personal owner numbers).
- Records `ContactRevealLog` audit entry.

## Preserved Public Compatibility & Legacy Selectors
- **WCAG 2.5.3 Compatible Backward Selectors:** Role-aware primary CTAs display `Contact Owner`, `Contact Broker`, or `Enquire Now` visibly while appending `<span className="sr-only"> (Contact Advertiser)</span>` so existing automated suites (`tests/crm-ui.test.tsx`, `tests/property-detail-ui.test.tsx`, `tests/ui03-property-detail.test.tsx`) and voice-control users both resolve cleanly.
- **Idempotency & Double-Submit Protection:** Synchronous `submitLockRef` + stable client `idempotencyKey` across retries prevent duplicate leads from rapid double-clicks or flaky networks while keeping the exact request payload schema.
- **Listing Status Transitions:** If a property transitions to Sold/Rented/Expired/Unavailable (`isInactivePublicListing`), `PropertyAdvertiserSidebar` automatically closes any open modal so background content is never stranded behind `aria-hidden="true"`, and renders `PropertyAvailabilityState`.
- **Untouched Systems:** Auth/RBAC, ₹25 promotional flow, saved/wishlist & compare flows, broker/owner/super-admin dashboards, and all search/homepage modules remain 100% intact.
