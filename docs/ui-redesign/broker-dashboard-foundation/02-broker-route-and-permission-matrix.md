# 02 — Broker Route and Permission Matrix (Prompt 29 / Phase 7)

## Complete Verified Broker Route Inventory (27 Routes)

| Route Path | Page Function | Access Guard | Active Sidebar Group | Breadcrumb Resolution |
| :--- | :--- | :--- | :--- | :--- |
| `/dashboard/broker` | Business Overview | Auth + `broker_agency_dashboard` + broker/onboarding role | Workspace → Overview | Broker Workspace > Overview |
| `/dashboard/broker/leads` | Enquiries & Leads CRM | Auth + broker role | Leads & CRM → Enquiries & Leads | Broker Workspace > Enquiries & Leads |
| `/dashboard/broker/leads/[id]` | Single Lead Detail | Auth + scoped enquiry access | Leads & CRM → Enquiries & Leads | Broker Workspace > Enquiries & Leads > Lead Details |
| `/dashboard/broker/inbox` | Customer Inbox | Auth + broker role | Leads & CRM → Inbox | Broker Workspace > Inbox |
| `/dashboard/broker/properties` | My Properties | Auth + broker role | Portfolio → My Properties | Broker Workspace > My Properties |
| `/dashboard/broker/properties/new` | Add New Property | Auth + `property:create_draft` | Portfolio → Add New Property | Broker Workspace > My Properties > Add New Property |
| `/dashboard/broker/properties/[id]` | Property Detail | Auth + scoped property access | Portfolio → My Properties | Broker Workspace > My Properties > Property Details |
| `/dashboard/broker/properties/[id]/edit` | Edit Property | Auth + edit permission | Portfolio → My Properties | Broker Workspace > My Properties > Edit Property |
| `/dashboard/broker/properties/[id]/preview` | Property Preview | Auth + scoped property access | Portfolio → My Properties | Broker Workspace > My Properties > Listing Preview |
| `/dashboard/broker/properties/[id]/analytics` | Property Analytics | Auth + scoped property access | Portfolio → My Properties | Broker Workspace > My Properties > Property Analytics |
| `/dashboard/broker/pending-approvals` | Pending Approvals | Auth + broker role | Portfolio → Pending Approvals | Broker Workspace > Pending Approvals |
| `/dashboard/broker/views` | Property Views | Auth + broker role | Portfolio → Property Views | Broker Workspace > Property Views |
| `/dashboard/broker/analytics` | Portfolio Analytics | Auth + broker role | Business → Analytics | Broker Workspace > Analytics |
| `/dashboard/broker/payments` | Payment History | Auth + `requireListingBroker` | Business → Payment History | Broker Workspace > Payment History |
| `/dashboard/broker/payments/[id]` | Payment Receipt Detail | Auth + order owner (`brokerId`) | Business → Payment History | Broker Workspace > Payment History > Payment Receipt |
| `/dashboard/broker/listing-checkout` | ₹25 Listing Checkout | Auth + `requireListingBroker` | Business → Listing Checkout | Broker Workspace > Payment History > Listing Checkout |
| `/dashboard/broker/payment-success` | Payment Confirmation | Auth + broker role | Business → Payment History | Broker Workspace > Payment History > Payment Confirmed |
| `/dashboard/broker/payment-failed` | Payment Retry Notice | Auth + broker role | Business → Payment History | Broker Workspace > Payment History > Payment Attention |
| `/dashboard/broker/agency` | Agency Workspace | Auth + broker/agency role | Business → Agency & Team | Broker Workspace > Agency & Team |
| `/dashboard/broker/agency/team` | Agency Team | Auth + agency membership | Business → Agency & Team | Broker Workspace > Agency & Team > Team Members |
| `/dashboard/broker/agency/invitations` | Team Invitations | Auth + agency manager | Business → Agency & Team | Broker Workspace > Agency & Team > Invitations |
| `/dashboard/broker/agency/assignments` | Inventory Assignments | Auth + agency assignment role | Business → Agency & Team | Broker Workspace > Agency & Team > Inventory Assignments |
| `/dashboard/broker/profile` | Broker Profile | Auth + broker role | Account → Broker Profile | Broker Workspace > Broker Profile |
| `/dashboard/broker/verification` | Verification Status | Auth + broker role | Account → Verification | Broker Workspace > Verification |
| `/dashboard/broker/notifications` | Notifications | Auth + broker role | Account → Notifications | Broker Workspace > Notifications |
| `/dashboard/broker/settings` | Workspace Settings | Auth + broker role | Account → Settings | Broker Workspace > Settings |
| `/dashboard/broker/support` | Brokerage Support | Auth + broker role | Account → Support | Broker Workspace > Support |

## Verified Role & Permission Matrix

| Role / Mode | Property Creation (`canPost`) | Agency Profile / Team | Inventory Assignment | Admin Console Link |
| :--- | :--- | :--- | :--- | :--- |
| Independent `BROKER` | Allowed (if `property:create_draft`) | Can create new agency | Self-owned listings only | Hidden |
| Agency `OWNER` / `ADMIN` | Allowed | Full manage (`canManageAgencyProfile`, `canManageTeam`) | Full (`canAssignProperties`) | Hidden |
| Agency `MANAGER` | Allowed | Team / assignment scoped | Allowed (`canAssignProperties`) | Hidden |
| Agency `AGENT` | Allowed (`canEditAssignedProperties`) | Read-only agency context | Assigned + own listings | Hidden |
| Agency `STAFF` (Viewer) | Hidden (`isReadOnlyViewer: true`) | Read-only | Read-only | Hidden |
| `SUPER_ADMIN` | Allowed | Oversight | Oversight | Visible (`/admin`) |

## Verified Live Production Auth Checks (`next start -p 3091`)
- `/dashboard/broker`, `/properties`, `/leads`, `/payments`, `/analytics`, `/listing-checkout`, `/agency`, `/verification`: **`307 Temporary Redirect`** -> `/login?redirectTo=%2Fdashboard`.
- `/api/broker/overview` & `/api/broker/analytics?rangeDays=7`: **`401 Unauthorized`**.
- `/design-system/showroom/broker-dashboard`: **`404 Not Found`** in production build.
