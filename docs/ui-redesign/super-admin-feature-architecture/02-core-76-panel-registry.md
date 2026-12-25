# 02 — Core 76-Panel Registry (Categories 01–11)

> Authoritative code-backed registry of all **76 Core Super Admin panels** across Categories 01–11 (`src/lib/admin/super-admin-core-panels.ts`).
> Status breakdown for `SUPER_ADMIN`: **47 AVAILABLE** (11 deduplicated sidebar route aliases), **18 PARTIAL**, **11 COMING_SOON**.

## Category 01 — Platform Overview (5)

| # | Panel ID | Name | Status | Operational Route | Sidebar Presentation | Priority | Allowed Roles | Required Permissions |
|---:|---|---|---|---|---|---|---|---|
| 1 | `core-executive-dashboard` | Executive Dashboard | `AVAILABLE` | `/admin` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN | `admin:access_dashboard` |
| 2 | `core-platform-statistics` | Platform Statistics | `AVAILABLE` | `/admin` | Registry & Sheet | P0 | SUPER_ADMIN, ADMIN | `admin:access_dashboard` |
| 3 | `core-recent-activity` | Recent Activity | `AVAILABLE` | `/admin/audit-logs` | Sidebar + Registry | P0 | SUPER_ADMIN | `admin:view_audit_logs` |
| 4 | `core-overview-pending-approvals` | Pending Approvals | `AVAILABLE` | `/admin/properties/pending` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN, MODERATOR | `property:moderate` |
| 5 | `core-quick-actions` | Quick Actions | `AVAILABLE` | `/admin` | Registry & Sheet | P0 | SUPER_ADMIN, ADMIN | `admin:access_dashboard` |

## Category 02 — User Management (7)

| # | Panel ID | Name | Status | Operational Route | Sidebar Presentation | Priority | Allowed Roles | Required Permissions |
|---:|---|---|---|---|---|---|---|---|
| 1 | `core-all-users` | All Users | `AVAILABLE` | `/admin/users` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN | `admin:view_users` |
| 2 | `core-buyers-and-tenants` | Buyers and Tenants | `AVAILABLE` | `/admin/users?role=BUYER` | Sidebar + Registry | P1 | SUPER_ADMIN, ADMIN | `admin:view_users` |
| 3 | `core-property-owners` | Property Owners | `AVAILABLE` | `/admin/users/owners` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN | `admin:view_users` |
| 4 | `core-brokers-and-agents` | Brokers and Agents | `AVAILABLE` | `/admin/users/brokers` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN | `admin:view_users` |
| 5 | `core-builders-and-developers` | Builders and Developers | `AVAILABLE` | `/admin/developers` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN | `admin:review_business_verifications` |
| 6 | `core-user-verification` | User Verification | `AVAILABLE` | `/admin/verifications` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN | `admin:review_business_verifications` |
| 7 | `core-suspended-accounts` | Suspended Accounts | `AVAILABLE` | `/admin/users?status=SUSPENDED` | Sidebar + Registry | P1 | SUPER_ADMIN, ADMIN | `admin:suspend_users` |

## Category 03 — Property Management (9)

| # | Panel ID | Name | Status | Operational Route | Sidebar Presentation | Priority | Allowed Roles | Required Permissions |
|---:|---|---|---|---|---|---|---|---|
| 1 | `core-all-properties` | All Properties | `AVAILABLE` | `/admin/properties` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN, MODERATOR | `property:moderate` |
| 2 | `core-pending-properties` | Pending Approvals | `AVAILABLE` | `/admin/properties/pending` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN, MODERATOR | `property:moderate` |
| 3 | `core-approved-properties` | Approved Properties | `AVAILABLE` | `/admin/properties?status=ACTIVE` | Sidebar + Registry | P1 | SUPER_ADMIN, ADMIN, MODERATOR | `property:moderate` |
| 4 | `core-rejected-properties` | Rejected Properties | `AVAILABLE` | `/admin/properties?status=REJECTED` | Sidebar + Registry | P1 | SUPER_ADMIN, ADMIN, MODERATOR | `property:moderate` |
| 5 | `core-reported-properties` | Reported Properties | `COMING_SOON` | — | Sidebar + Registry | P1 | SUPER_ADMIN, ADMIN, MODERATOR | `moderation:review_queue` |
| 6 | `core-featured-properties` | Featured Properties | `PARTIAL` | `/admin/properties?featured=true` | Sidebar + Registry | P1 | SUPER_ADMIN, ADMIN | `property:moderate` |
| 7 | `core-expired-properties` | Expired Properties | `AVAILABLE` | `/admin/properties?status=EXPIRED` | Sidebar + Registry | P1 | SUPER_ADMIN, ADMIN, MODERATOR | `property:moderate` |
| 8 | `core-property-categories` | Property Categories | `AVAILABLE` | `/admin/properties/categories` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN | `admin:manage_taxonomy` |
| 9 | `core-amenities-management` | Amenities Management | `PARTIAL` | `/admin/properties/field-configurations` | Sidebar + Registry | P2 | SUPER_ADMIN, ADMIN | `admin:manage_taxonomy` |

## Category 04 — Lead and Enquiry Management (6)

| # | Panel ID | Name | Status | Operational Route | Sidebar Presentation | Priority | Allowed Roles | Required Permissions |
|---:|---|---|---|---|---|---|---|---|
| 1 | `core-all-leads` | All Leads | `AVAILABLE` | `/admin/leads` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN | `admin:access_dashboard` |
| 2 | `core-buyer-enquiries` | Buyer Enquiries | `AVAILABLE` | `/admin/enquiries` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN | `admin:access_dashboard` |
| 3 | `core-broker-lead-allocation` | Broker Lead Allocation | `PARTIAL` | `/admin/leads/captured` | Sidebar + Registry | P1 | SUPER_ADMIN | `admin:access_dashboard` |
| 4 | `core-lead-purchase-history` | Lead Purchase History | `PARTIAL` | `/admin/payments` | Sidebar + Registry | P2 | SUPER_ADMIN | `admin:manage_system_settings` |
| 5 | `core-site-visit-requests` | Site Visit Requests | `AVAILABLE` | `/admin/site-visits` | Sidebar + Registry | P1 | SUPER_ADMIN, ADMIN | `admin:access_dashboard` |
| 6 | `core-lead-reports` | Lead Reports | `PARTIAL` | `/admin/leads/early-access` | Sidebar + Registry | P2 | SUPER_ADMIN, ADMIN | `admin:access_dashboard` |

## Category 05 — Projects and Developers (5)

| # | Panel ID | Name | Status | Operational Route | Sidebar Presentation | Priority | Allowed Roles | Required Permissions |
|---:|---|---|---|---|---|---|---|---|
| 1 | `core-all-projects` | All Projects | `AVAILABLE` | `/admin/projects` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN | `admin:access_dashboard` |
| 2 | `core-project-approvals` | Project Approvals | `PARTIAL` | `/admin/projects` | Sidebar + Registry | P1 | SUPER_ADMIN, ADMIN, MODERATOR | `property:moderate` |
| 3 | `core-builder-management` | Builder Management | `AVAILABLE` | `/admin/developers` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN | `admin:review_business_verifications` |
| 4 | `core-developer-profiles` | Developer Profiles | `AVAILABLE` | `/admin/developers` | Registry & Sheet | P1 | SUPER_ADMIN, ADMIN | `admin:review_business_verifications` |
| 5 | `core-project-categories` | Project Categories | `PARTIAL` | `/admin/properties/categories` | Sidebar + Registry | P2 | SUPER_ADMIN, ADMIN | `admin:manage_taxonomy` |

## Category 06 — Location Management (6)

| # | Panel ID | Name | Status | Operational Route | Sidebar Presentation | Priority | Allowed Roles | Required Permissions |
|---:|---|---|---|---|---|---|---|---|
| 1 | `core-locations-countries` | Countries | `PARTIAL` | `/admin/locations` | Sidebar + Registry | P3 | SUPER_ADMIN, ADMIN | `admin:manage_locations` |
| 2 | `core-locations-states` | States | `AVAILABLE` | `/admin/locations` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN | `admin:manage_locations` |
| 3 | `core-locations-cities` | Cities | `AVAILABLE` | `/admin/locations` | Registry & Sheet | P0 | SUPER_ADMIN, ADMIN | `admin:manage_locations` |
| 4 | `core-locations-localities` | Localities | `AVAILABLE` | `/admin/locations` | Registry & Sheet | P0 | SUPER_ADMIN, ADMIN | `admin:manage_locations` |
| 5 | `core-location-directory` | Location Directory | `AVAILABLE` | `/admin/locations` | Registry & Sheet | P0 | SUPER_ADMIN, ADMIN | `admin:manage_locations` |
| 6 | `core-location-seo-pages` | Location SEO Pages | `AVAILABLE` | `/admin/seo` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN | `admin:manage_cms_content` |

## Category 07 — Payments and Revenue (9)

| # | Panel ID | Name | Status | Operational Route | Sidebar Presentation | Priority | Allowed Roles | Required Permissions |
|---:|---|---|---|---|---|---|---|---|
| 1 | `core-revenue-overview` | Revenue Overview | `PARTIAL` | `/admin/payments` | Sidebar + Registry | P1 | SUPER_ADMIN | `admin:manage_system_settings` |
| 2 | `core-all-transactions` | All Transactions | `AVAILABLE` | `/admin/payments` | Sidebar + Registry | P0 | SUPER_ADMIN | `admin:manage_system_settings` |
| 3 | `core-payment-verification` | Payment Verification | `AVAILABLE` | `/admin/payments` | Registry & Sheet | P0 | SUPER_ADMIN | `admin:manage_system_settings` |
| 4 | `core-refund-management` | Refund Management | `PARTIAL` | `/admin/payments` | Sidebar + Registry | P1 | SUPER_ADMIN | `admin:manage_system_settings` |
| 5 | `core-invoices` | Invoices | `PARTIAL` | `/admin/payments` | Sidebar + Registry | P1 | SUPER_ADMIN | `admin:manage_system_settings` |
| 6 | `core-wallet-and-credits` | Wallet and Credits | `COMING_SOON` | — | Sidebar + Registry | P2 | SUPER_ADMIN | `admin:manage_system_settings` |
| 7 | `core-25-rupee-offer-management` | 25 Rupee Offer Management | `AVAILABLE` | `/admin/settings/listing-pricing` | Sidebar + Registry | P0 | SUPER_ADMIN | `admin:manage_system_settings` |
| 8 | `core-membership-plans` | Membership Plans | `COMING_SOON` | — | Sidebar + Registry | P2 | SUPER_ADMIN | `admin:manage_system_settings` |
| 9 | `core-listing-promotions` | Listing Promotions | `COMING_SOON` | — | Sidebar + Registry | P2 | SUPER_ADMIN | `admin:manage_system_settings` |

## Category 08 — Website CMS (9)

| # | Panel ID | Name | Status | Operational Route | Sidebar Presentation | Priority | Allowed Roles | Required Permissions |
|---:|---|---|---|---|---|---|---|---|
| 1 | `core-homepage-management` | Homepage Management | `AVAILABLE` | `/admin/cms` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN | `admin:manage_cms_content` |
| 2 | `core-hero-banners` | Hero Banners | `AVAILABLE` | `/admin/media` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN | `admin:manage_cms_media` |
| 3 | `core-cms-featured-listings` | Featured Listings | `AVAILABLE` | `/admin/cms` | Registry & Sheet | P1 | SUPER_ADMIN, ADMIN | `admin:manage_cms_content` |
| 4 | `core-website-popups` | Website Popups | `PARTIAL` | `/admin/website` | Sidebar + Registry | P2 | SUPER_ADMIN, ADMIN | `admin:manage_cms_content` |
| 5 | `core-blog-management` | Blog Management | `AVAILABLE` | `/admin/content/blog` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN | `admin:manage_cms_content` |
| 6 | `core-faq-management` | FAQ Management | `AVAILABLE` | `/admin/cms` | Registry & Sheet | P1 | SUPER_ADMIN, ADMIN | `admin:manage_cms_content` |
| 7 | `core-static-pages` | Static Pages | `AVAILABLE` | `/admin/website/pages` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN | `admin:manage_cms_content` |
| 8 | `core-footer-management` | Footer Management | `AVAILABLE` | `/admin/website/branding` | Sidebar + Registry | P1 | SUPER_ADMIN | `admin:manage_cms_settings` |
| 9 | `core-legal-pages` | Legal Pages | `AVAILABLE` | `/admin/website/pages` | Registry & Sheet | P0 | SUPER_ADMIN | `admin:manage_cms_content` |

## Category 09 — Analytics and Reports (7)

| # | Panel ID | Name | Status | Operational Route | Sidebar Presentation | Priority | Allowed Roles | Required Permissions |
|---:|---|---|---|---|---|---|---|---|
| 1 | `core-platform-analytics` | Platform Analytics | `PARTIAL` | `/admin` | Sidebar + Registry | P1 | SUPER_ADMIN, ADMIN | `admin:access_dashboard` |
| 2 | `core-user-growth` | User Growth | `COMING_SOON` | — | Sidebar + Registry | P2 | SUPER_ADMIN | `admin:view_users` |
| 3 | `core-property-analytics` | Property Analytics | `PARTIAL` | `/admin/analytics/market-intelligence` | Sidebar + Registry | P1 | SUPER_ADMIN, ADMIN | `admin:access_dashboard` |
| 4 | `core-lead-analytics` | Lead Analytics | `COMING_SOON` | — | Sidebar + Registry | P1 | SUPER_ADMIN, ADMIN | `admin:access_dashboard` |
| 5 | `core-revenue-analytics` | Revenue Analytics | `COMING_SOON` | — | Sidebar + Registry | P1 | SUPER_ADMIN | `admin:manage_system_settings` |
| 6 | `core-traffic-analytics` | Traffic Analytics | `COMING_SOON` | — | Sidebar + Registry | P2 | SUPER_ADMIN | `admin:access_dashboard` |
| 7 | `core-report-exports` | Report Exports | `PARTIAL` | `/admin/properties` | Sidebar + Registry | P2 | SUPER_ADMIN | `admin:access_dashboard` |

## Category 10 — Support and Moderation (5)

| # | Panel ID | Name | Status | Operational Route | Sidebar Presentation | Priority | Allowed Roles | Required Permissions |
|---:|---|---|---|---|---|---|---|---|
| 1 | `core-support-tickets` | Support Tickets | `AVAILABLE` | `/admin/support/tickets` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN, SUPPORT_STAFF | `support:access_tickets` |
| 2 | `core-user-complaints` | User Complaints | `PARTIAL` | `/admin/support/tickets` | Sidebar + Registry | P1 | SUPER_ADMIN, ADMIN, SUPPORT_STAFF | `support:access_tickets` |
| 3 | `core-property-reports` | Property Reports | `COMING_SOON` | — | Sidebar + Registry | P1 | SUPER_ADMIN, ADMIN, MODERATOR | `moderation:review_queue` |
| 4 | `core-dispute-management` | Dispute Management | `COMING_SOON` | — | Sidebar + Registry | P2 | SUPER_ADMIN | `admin:manage_system_settings` |
| 5 | `core-feedback-management` | Feedback Management | `COMING_SOON` | — | Sidebar + Registry | P3 | SUPER_ADMIN, ADMIN | `support:access_tickets` |

## Category 11 — Administration and Security (8)

| # | Panel ID | Name | Status | Operational Route | Sidebar Presentation | Priority | Allowed Roles | Required Permissions |
|---:|---|---|---|---|---|---|---|---|
| 1 | `core-admin-management` | Admin Management | `AVAILABLE` | `/admin/users?role=ADMIN` | Sidebar + Registry | P0 | SUPER_ADMIN | `admin:manage_users` |
| 2 | `core-roles-and-permissions` | Roles and Permissions | `PARTIAL` | `/admin/users` | Sidebar + Registry | P1 | SUPER_ADMIN | `admin:manage_roles` |
| 3 | `core-activity-logs` | Activity Logs | `AVAILABLE` | `/admin/audit-logs` | Registry & Sheet | P0 | SUPER_ADMIN | `admin:view_audit_logs` |
| 4 | `core-audit-logs` | Audit Logs | `AVAILABLE` | `/admin/audit-logs` | Sidebar + Registry | P0 | SUPER_ADMIN | `admin:view_audit_logs` |
| 5 | `core-security-settings` | Security Settings | `PARTIAL` | `/admin/settings/features` | Sidebar + Registry | P1 | SUPER_ADMIN | `admin:manage_system_settings` |
| 6 | `core-platform-configuration` | Platform Configuration | `AVAILABLE` | `/admin/properties/settings` | Sidebar + Registry | P0 | SUPER_ADMIN | `admin:manage_system_settings` |
| 7 | `core-notification-settings` | Notification Settings | `AVAILABLE` | `/admin/settings/notifications` | Sidebar + Registry | P0 | SUPER_ADMIN | `admin:manage_system_settings` |
| 8 | `core-my-profile` | My Profile | `AVAILABLE` | `/dashboard/sessions` | Sidebar + Registry | P0 | SUPER_ADMIN, ADMIN | `admin:access_dashboard` |

