# Broker CRM & Lead Pipeline Integration

## Canonical Data Model (`Enquiry` & `EnquiryAssignment`)

Rather than creating a separate fake lead table or mocking sample buyers, Prompt 12 connects `/dashboard/broker/leads` (`GET/PATCH /api/broker/leads`) directly to BhumiSetu's canonical `Enquiry` model and adds `EnquiryAssignment` + nullable `Enquiry.organizationId`.

### Access Scoping Rules (`listBrokerLeads`)

- **Managers / Owners / Admins**: See enquiries linked to `organizationId = agency.id`, enquiries on properties belonging to `agency.id`, or direct enquiries assigned/owned by them.
- **Agents**: See ONLY enquiries addressed to them (`recipientUserId`), linked to properties they own/created, or actively assigned to them via `EnquiryAssignment` (`isActive: true`).
- **Cross-Agency Isolation**: Enquiries on Agency A properties are completely unreachable (`403` / omitted) from Agency B users.

### Agency Lead Assignment (`assignBrokerEnquiry`)

Agency Owners/Admins/Managers (when not suspended) can route any agency-scoped `Enquiry` to an active non-viewer team member (`OWNER | ADMIN | MANAGER | AGENT`) via `PATCH /api/broker/leads`:
- Deactivates prior `EnquiryAssignment` rows (`isActive: false`, `unassignedAt`).
- Creates an active `EnquiryAssignment` (`assignedByUserId`, optional `note`), notifies the assignee, and writes an `AuditLog` (`agency.enquiry.assign`).

### Prompt 13 Transition Honesty

When zero buyer enquiries exist on live listings, `/dashboard/broker/leads` displays an honest empty state controlled by CMS (`crmEmptyTitle` & `crmEmptyDescription`) explaining that real public property lead capture forms connect in Prompt 13.
