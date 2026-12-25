# 08 — Property-Specific Enquiry Integration

## End-to-End Property Navigation Wiring
Every property management entry point across the Property Owner workspace now connects cleanly to property-scoped enquiries using real property identifiers (`?propertyId=<id>`):

| Source Surface | File Updated | Target URL | Behavior |
| --- | --- | --- | --- |
| My Properties Card Menu (`Property Enquiries`) | `src/components/owner/owner-property-card.tsx` | `/dashboard/owner/enquiries?propertyId=<id>` | Opens Buyer Enquiries pre-filtered to that property with active filter chip |
| Property Detail Cockpit (`Enquiries (N)`) | `src/components/owner/owner-property-cockpit.tsx` | `/dashboard/owner/enquiries?propertyId=<id>` | Opens Buyer Enquiries pre-filtered to that property |
| Owner Overview Recent Enquiries Row | `src/components/owner/owner-enquiry-preview.tsx` | `/dashboard/owner/enquiries?enquiryId=<enqId>&propertyId=<propId>` | Opens exact property scope & pre-selects the clicked enquiry |
| Owner Overview Quick Link (`Site Visits`) | `src/components/owner/owner-enquiry-preview.tsx` | `/dashboard/owner/enquiries?tab=visits` | Opens directly on the Site Visits & IST Schedule tab |
| Enquiry Detail Context Card (`View Property` / `Edit`) | `src/components/owner/owner-enquiry-detail-panel.tsx` | `/dashboard/owner/properties/<id>` & `/edit` | Returns owner directly to manage or edit the enquired property |

## Server-Side Security & Data Consistency
- `src/app/dashboard/owner/enquiries/page.tsx` reads `searchParams.propertyId` and passes it directly into `listOwnerEnquiriesEnhanced(actor, { propertyId, ... })`.
- Because `listOwnerEnquiriesEnhanced` always enforces the owner ownership `OR` predicate (`recipientUserId: actor.userId` OR owned/listed property), supplying another owner's `propertyId` in the URL returns `0` results cleanly — zero cross-owner leakage.
- Enriched property metadata (`coverImageUrl`, `locality`, `city`, `price`, `purposeCode`, `status`, `enquiryCount`) is sourced directly from `listManagedProperties(actor)` already called on the page, guaranteeing identical property titles and counts across My Properties and Buyer Enquiries.
- Archived or paused properties retain full historical enquiry access in accordance with existing backend rules.
