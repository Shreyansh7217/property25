# CRM & Enquiry CMS Contract

## Registered `CmsPage` Slugs & Section Types
1. **`contact-advertiser`** (`CmsSectionType.CONTACT_ADVERTISER_CONFIG`):
   - Drives headings (`modalHeading`, `callbackHeading`, `visitHeading`), helper/privacy/consent labels (`consentLabel`, `whatsappConsentLabel`, `privacyGuidance`), CTA buttons (`submitEnquiryCtaLabel`, `submitCallbackCtaLabel`, `submitVisitCtaLabel`, `revealPhoneCtaLabel`), success confirmations (`successHeading`, `successBody`, `visitSuccessHeading`, `visitSuccessBody`), error fallback copy, SEO metadata, and `FAQ` sections.
   - Managed in `/admin/website/contact-advertiser` and `/admin/cms` (`CRM & Enquiries` tab).
2. **`crm-portals`** (`CmsSectionType.CRM_PORTALS_CONFIG`):
   - Drives editorial copy across Buyer Enquiries (`/dashboard/buyer/enquiries`), Owner Enquiries (`/dashboard/owner/enquiries`), Site Visits, and Broker CRM (`/dashboard/broker/leads`).
   - Managed in `/admin/website/enquiries`, `/admin/website/site-visits`, `/admin/website/lead-dashboard`, and `/admin/cms`.

## Draft / Publish / Revision Integrity
- Both pages use [`CrmCmsEditor`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/admin/crm-cms-editors.tsx) with optimistic concurrency (`expectedVersion`), explicit Publish/Unpublish endpoints (`/api/admin/cms/pages/[pageId]/publish|unpublish`), and `CmsRevision` rollback support.
- Unpublishing cleanly reverts public consumers (`getPublishedContactAdvertiserCmsConfig` and `getPublishedCrmPortalsCmsConfig`) to typed fallback defaults without breaking live routes.
