# 09 — Owner Recent Buyer Enquiries Specification

Implemented in `src/components/owner/owner-enquiry-preview.tsx` (`OwnerRecentEnquiriesCard`).

## 1. Approachable Owner Presentation
- Displays up to 5 most recent real enquiries associated with the authenticated owner's properties (`recentEnquiries` from `getOwnerDashboardOverview()`).
- **Card Anatomy:** Seeker initials avatar (Slate Blue tint), authorized `senderDisplayName`, plain-language status pill (`New`, `Responded`, `Visit Scheduled`, `In Discussion`, `Closed`, `Not Proceeding`, `Flagged`), related property title, 2-line message preview, plain-language enquiry intent (`Site Visit`, `Purchase Enquiry`, `Rental Enquiry`, `Callback Request`), and IST timestamp (`Asia/Kolkata`).
- **Empty State:** Friendly dashed empty card with clear explanation (`cmsConfig.enquiryFeatureNotice`) and zero fabricated buyer inquiries.

## 2. Privacy & Non-CRM Boundaries
- **Contact Protection:** Even though `OwnerEnquiryItemDto` contains `senderContactSummary` for the full authorized Enquiry Inbox (`/dashboard/owner/enquiries`), `OwnerRecentEnquiriesCard` intentionally omits phone numbers and email addresses from the overview preview surface and URLs.
- **No Broker CRM Bloat:** Excludes lead scoring, broker assignment columns, lead acquisition pricing, auto-dialers, and automated WhatsApp triggers.
- Detailed owner enquiry management (filtering, replies, site visit proposals, follow-ups) is scoped for **Prompt 38**.
