# 02 — Lead Data and Ownership Architecture (Prompt 30 / Phase 7)

## Core Entity Relationships (Verified in `src/modules/crm/lead-crm-service.ts`)
- **`Lead` ↔ `Enquiry`:** Every CRM lead is linked 1:1 to a buyer `Enquiry` (`enquiryId`), which holds captured buyer identity (`guestName`, `guestEmail`, `guestPhone`), `intent`, `preferredContactMethod`, `preferredCallbackTime`, `message`, `whatsappOptIn`, `consentAccepted`, and `consentVersion`.
- **`Lead` ↔ `Property`:** Optional association (`propertyId`) linking listing `slug`, `referenceCode`, `title`, `price`, `priceFrequency`, `status`, `location` (`city`, `locality`, `state`), and primary cover media.
- **`Lead` ↔ `Organization` (`BROKER_AGENCY`) & `assignedAgent`:** Multi-tenant isolation enforced via `organizationId` and active `OrganizationMembership` verification.
- **`Lead` ↔ Child Records:**
  - `LeadNote[]` (`isInternal: true`, author-scoped edit)
  - `LeadFollowUp[]` (`dueAt`, `timezone: "Asia/Kolkata"`, `status`, `outcome`, `assignedToUserId`)
  - `SiteVisit[]` (`scheduledAt`, `requestedWindow`, `status`, `visitorNotes`, `agentNotes`, `outcomeNote`)
  - `LeadActivity[]` (`activityType`, `summary`, `actorId`, `isBuyerVisible`, `createdAt`)
  - `EnquiryAssignment[]` (`assignedToUserId`, `assignedByUserId`, `isActive`, `note`)

## Multi-Tenant Ownership & Scope Enforcement
`resolveBrokerScopeWhere()` and `requireLeadAccess()` strictly isolate leads to:
1. `advertiserUserId === user.id` OR property owned/listed by `user.id`.
2. `assignedAgentId === user.id` (requiring active membership in the exact `organizationId` if agency-scoped).
3. Agency-wide visibility ONLY for active `OWNER`, `ADMIN`, `MANAGER`, or read-only `STAFF` members of that exact `organizationId`.
4. Suspended agencies (`organization.status === "SUSPENDED"`) block all CRM write mutations automatically (`canEdit = false`, `canAssign = false`).

## Lifecycle Statuses & Optimistic Concurrency
- Exact 11 backend statuses (`LEAD_PIPELINE_STATUSES`): `NEW`, `CONTACTED`, `QUALIFIED`, `INTERESTED`, `SITE_VISIT_SCHEDULED`, `SITE_VISIT_COMPLETED`, `NEGOTIATION`, `CLOSED_WON`, `CLOSED_LOST`, `NOT_INTERESTED`, `SPAM`.
- Strict directed transition graph (`ALLOWED_LEAD_STATUS_TRANSITIONS`), mandatory close reason (`CLOSED_LOST`, `NOT_INTERESTED`, `SPAM`), and `version` (`expectedVersion`) optimistic concurrency conflict checking.
