# 04 — Enquiry Data and Permission Matrix

## Entity Relationships (Actual Prisma Schema)
- **`Property`** (`ownerId`, `listedById`, `organizationId`) → has many **`Enquiry`**, **`Lead`**, **`SiteVisit`**.
- **`Enquiry`** (`propertyId`, `senderId`, `recipientUserId`, `guestName`, `guestEmail`, `guestPhone`, `preferredContactMethod`, `preferredCallbackTime`, `message`, `intent`, `status`, `source`, `respondedAt`, `buyerStatusSummary`, `consentAccepted`, `whatsappOptIn`) → links 1:1 to **`Lead`** and 1:N to **`SiteVisit`** and **`ContactConsentRecord`**.
- **`Lead`** (`enquiryId`, `status`, `nextFollowUpAt`, `closeReason`, `closedAt`) → has many **`LeadFollowUp`** (owner private reminders) and **`LeadActivity`**.
- **`SiteVisit`** (`propertyId`, `enquiryId`, `leadId`, `visitorId`, `scheduledAt`, `requestedWindow`, `timezone`, `status`, `agentNotes`, `respondedById`, `respondedAt`, `completedAt`).
- **`UserNotification`** (`userId`, `type`, `title`, `body`, `actionUrl`, `readAt`).

## Role-Based Field Visibility & Action Matrix

| Field / Action | Home-Seeker (Buyer) | Authorized Property Owner | Authorized Broker (Agency) | Platform Admin |
| --- | --- | --- | --- | --- |
| Buyer Display Name | Own record | Visible (authorized enquiries only) | Visible (agency scope; staff redacted for contact) | Visible |
| Buyer Phone & Email | Own record | Visible only when returned by owner-scoped `listOwnerEnquiriesEnhanced` | Visible to agency managers/assigned agents; redacted for STAFF | Masked by default; audited reveal |
| Buyer Enquiry Message | Own submitted message | Visible (rendered safely as plain text) | Visible (agency scope) | Visible |
| Private Follow-Up Note (`LeadFollowUp`) | **Hidden** (`isBuyerVisible: false`) | Visible / creatable (`allowOwnerFollowUps`) | Agency-scoped follow-ups | Audit access |
| Enquiry Status (`status`) | Sees only **`BUYER_SAFE_STATUS_LABELS`** | Can update via `PATCH /api/owner/enquiries/[id]` (`UPDATE_STATUS`) | Full pipeline transitions | Audit & override |
| Site Visit Actions | Can request & cancel own visit | Can `CONFIRM`, `RESCHEDULE_REQUEST`, `DECLINE`, `COMPLETE` own property visits | Full agency visit scheduling & updates | Audit access |
| Cross-Owner Records | Forbidden (`403`/`404`) | Rejected server-side (`OR: recipientUserId / ownerId / listedById`) | Org-isolated | Admin-scoped |
| Broker ₹25 Lead Acquisition | Not applicable | **Never exposed** | Broker-scoped commercial flow | Admin billing |

## Privacy & Consent Safeguards Preserved
- Server-side `listOwnerEnquiriesEnhanced` and `executeOwnerEnquiryAction` enforce authentication (`401`), advertiser role (`403`), ownership scope (`403`/`404`), and same-origin CSRF (`403`).
- UI never fetches unauthorized data to hide visually, never puts buyer phone/email in URLs or inbox list rows, and displays a calm restricted-contact panel whenever `senderPhone` and `senderEmail` are absent.
