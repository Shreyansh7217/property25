# 101-Page Enterprise Platform Roadmap

This document tracks the complete **101-page planned architecture** across 8 core platform modules and ~64 development phases.

**Status Legend:**
- `[x]` Implemented in Prompts 01–03 (verification state recorded in `IMPLEMENTATION_LOG.md`)
- `[ ]` Planned for Subsequent Prompts (04–64)

## CMS architecture update

Prompt 02 adds the generic page CMS, versioned settings/navigation, published-only public rendering, protected admin APIs, and CMS audit inspection. Prompt 03 adds verified email accounts, server-side sessions, role-based workspaces, user administration, and business review. Database-backed admin use requires the committed migrations and a provisioned SUPER_ADMIN. Binary media upload remains gated until a storage adapter is installed.

---

## Module 1: Public Website (30 Pages)
1. `[x]` `/` — Marketplace Homepage (Hero Discovery, Featured, Newly Listed, Popular Localities, Recommended, New Projects, Trust & Services)
2. `[ ]` `/buy` — Residential Buy Search & Split Map Discovery
3. `[ ]` `/rent` — Residential Rent Search & Filter Results
4. `[ ]` `/commercial` — Commercial Office, Retail & Warehouse Search
5. `[ ]` `/pg` — PG & Managed Co-Living Discovery
6. `[ ]` `/plots` — Residential & Commercial Plots/Land Discovery
7. `[ ]` `/properties/[slug]` — Individual Property Detail Page (Specs, Gallery, Floor Plan, Locality, Enquiry)
8. `[ ]` `/projects` — New Residential Projects Directory
9. `[ ]` `/projects/[slug]` — Builder Project Detail Page (Towers, Unit Matrix, RERA, Brochure)
10. `[ ]` `/cities/[city]` — City Real Estate Overview & Micro-Market Hub
11. `[ ]` `/localities/[slug]` — Locality Guide, Livability & Connectivity Profile
12. `[ ]` `/price-trends` — City & Locality Historical Price Trends Explorer
13. `[ ]` `/brokers` — Verified Channel Partners & Broker Agencies Directory
14. `[ ]` `/brokers/[slug]` — Broker Agency Public Storefront & Active Portfolio
15. `[ ]` `/builders` — Verified Real Estate Developers Directory
16. `[ ]` `/builders/[slug]` — Builder Public Profile, Track Record & Projects
17. `[ ]` `/compare` — Side-by-Side Property & Project Comparison Matrix
18. `[ ]` `/calculators/emi` — Home Loan EMI & Amortization Calculator
19. `[ ]` `/calculators/affordability` — Budget & Home Affordability Analyzer
20. `[ ]` `/calculators/area-converter` — Indian Land Measurement Converter (Sq.ft., Sq.yd., Gaj, Guntha, Bigha, Acre)
21. `[ ]` `/services` — Property Services Overview Hub
22. `[ ]` `/services/rental-agreement` — Online Rental Agreement Drafting Service
23. `[ ]` `/services/legal-verification` — Property Title & RERA Document Verification Desk
24. `[ ]` `/insights` — Real Estate Editorial Articles & Market Research
25. `[ ]` `/insights/[slug]` — Individual Editorial Insight / Market Report
26. `[ ]` `/about` — About the Platform & Engineering Standards
27. `[ ]` `/contact` — Customer Support & Regional Office Directory
28. `[ ]` `/help` — Help Centre & Frequently Asked Questions
29. `[ ]` `/terms` — Terms of Use & Marketplace Intermediary Guidelines
30. `[ ]` `/privacy` — Privacy Policy & DPDP Act Compliance Notice

---

## Module 2: Authentication & Onboarding (7 Pages)
31. `[x]` `/login` — Email and password sign-in with persistent server-side sessions
32. `[x]` `/register` — Buyer, tenant, owner, broker, and builder registration
33. `[ ]` `/verify-otp` — Mobile OTP requires an SMS provider adapter; no provider is configured
34. `[x]` `/forgot-password` — Generic account recovery request
35. `[x]` `/reset-password` — Single-use expiring reset token
36. `[x]` `/verify-email` — Email verification and resend flow
37. `[x]` `/dashboard/profile` and `/dashboard/settings` — Profile, preferences, contact change, and password security

Role onboarding is included in registration; organization membership and organization KYC remain planned.

---

## Module 3: Buyer & Tenant Dashboard (8 Pages)
38. `[x]` `/dashboard/buyer` — Buyer account activity overview (saved/enquiry counts); detailed activity pages remain planned
39. `[ ]` `/buyer/saved-properties` — Shortlisted Properties & Notes
40. `[ ]` `/buyer/saved-searches` — Saved Search Filters & Instant/Daily Alert Toggles
41. `[ ]` `/buyer/enquiries` — Sent Enquiries & Seller Response Threads
42. `[ ]` `/buyer/site-visits` — Upcoming & Past Scheduled Site Visits
43. `[ ]` `/buyer/recent-views` — Recently Viewed Properties & Projects History
44. `[ ]` `/buyer/notifications` — Price Drop & Status Alert Inbox
45. `[x]` `/dashboard/profile`, `/dashboard/settings`, `/dashboard/sessions` — Profile, preferences and security; dedicated buyer subsections remain planned

---

## Module 4: Post Property Wizard (6 Pages)
46. `[ ]` `/post-property/step-1-intent` — Transaction Mode & Property Category Selection
47. `[ ]` `/post-property/step-2-location` — City, Locality, Pincode & Map Pin Placement
48. `[ ]` `/post-property/step-3-specifications` — BHK, Carpet/Built-up Area, Floor, Facing & Age
49. `[ ]` `/post-property/step-4-pricing` — Price, Maintenance, Security Deposit & Negotiation Terms
50. `[ ]` `/post-property/step-5-media-amenities` — High-Resolution Photos, Floor Plans & Amenities Selection
51. `[ ]` `/post-property/step-6-review` — RERA Disclosure, Ownership Declaration & Moderation Submission

---

## Module 5: Property Owner Dashboard (8 Pages)
52. `[x]` `/dashboard/owner` — Owner workspace foundation; listing management and analytics remain planned
53. `[ ]` `/owner/listings` — Active, Draft, Under-Review & Archived Listings
54. `[ ]` `/owner/listings/[id]/edit` — Listing Specification & Price Editor
55. `[ ]` `/owner/listings/[id]/analytics` — Listing Impressions, Shortlists & Lead Funnel
56. `[ ]` `/owner/leads` — Buyer & Tenant Enquiry Inbox
57. `[ ]` `/owner/site-visits` — Site Visit Requests & Calendar Confirmation
58. `[ ]` `/owner/packages` — Owner Visibility Boost & Subscription Plans
59. `[ ]` `/owner/settings` — Owner KYC Verification & Notification Preferences

---

## Module 6: Broker & Agency Dashboard (11 Pages)
60. `[x]` `/dashboard/broker` — Broker profile and approval-status workspace; organization CRM and analytics remain planned
61. `[ ]` `/agency/inventory` — Multi-Agent Property Inventory Management
62. `[ ]` `/agency/inventory/import` — Bulk Inventory Upload & Validation
63. `[ ]` `/agency/leads` — Centralized Lead CRM Pipeline (New, Contacted, Negotiation, Closed)
64. `[ ]` `/agency/leads/[id]` — Lead Detail, Call Logs & Follow-Up Tasks
65. `[ ]` `/agency/site-visits` — Agency-Wide Site Visit Roster & Agent Assignment
66. `[ ]` `/agency/team` — Broker Agents & Staff Membership Management
67. `[ ]` `/agency/performance` — Agent-Wise Lead Response & Deal Attribution Analytics
68. `[ ]` `/agency/subscription` — Agency Plan Quotas, Featured Credits & Upgrades
69. `[ ]` `/agency/invoices` — GST Tax Invoices & Payment History
70. `[ ]` `/agency/profile` — Agency RERA Registration, Branding & Public Storefront Setup

---

## Module 7: Builder & Developer Dashboard (10 Pages)
71. `[x]` `/dashboard/builder` — Builder profile and approval-status workspace; project management remains planned
72. `[ ]` `/builder/projects` — All Residential & Commercial Projects List
73. `[ ]` `/builder/projects/new` — New Project Creation & RERA Registration Wizard
74. `[ ]` `/builder/projects/[id]` — Project Overview, Brochure & Construction Milestones
75. `[ ]` `/builder/projects/[id]/towers` — Tower Configuration & Floor Plan Manager
76. `[ ]` `/builder/projects/[id]/units` — Unit-Level Inventory & Availability Matrix (`AVAILABLE`, `BOOKED`, `SOLD`)
77. `[ ]` `/builder/leads` — Project Enquiry & Channel Partner Lead Attribution CRM
78. `[ ]` `/builder/site-visits` — Project Experience Centre & Site Visit Scheduler
79. `[ ]` `/builder/team` — Sales Staff & Project Manager Access Control
80. `[ ]` `/builder/billing` — Developer Enterprise Subscriptions & Featured Campaigns

---

## Module 8: Super Admin & Moderation Console (21 Pages)
81. `[ ]` `/admin/dashboard` — Platform-Wide Health, Moderation Queue & Marketplace Metrics
82. `[ ]` `/admin/moderation/properties` — Pending Property Listing Moderation Queue
83. `[ ]` `/admin/moderation/properties/[id]` — Listing Inspection, RERA Check & Approve/Reject Action
84. `[ ]` `/admin/moderation/projects` — Builder Project Verification & RERA Audit Queue
85. `[ ]` `/admin/organizations` — Broker Agencies & Builder Organizations Directory
86. `[ ]` `/admin/organizations/[id]` — Organization KYC, RERA & GST Verification Console
87. `[x]` `/admin/users` — Platform user search, status management and guarded role assignment
88. `[x]` `/admin/users/[id]` — User role, session and account status detail
89. `[ ]` `/admin/locations` — Master City, Locality, Pincode & GeoJSON Boundary Manager
90. `[ ]` `/admin/amenities` — Master Property & Project Amenity Taxonomy Manager
91. `[ ]` `/admin/enquiries` — Platform-Wide Enquiry & Anti-Spam Monitoring
92. `[ ]` `/admin/subscriptions` — Subscription Plans, Quotas & Pricing Configuration
93. `[ ]` `/admin/payments` — Payment Gateway Ledger, Refunds & GST Invoice Audit
94. `[ ]` `/admin/cms/articles` — Editorial Insights & Market Guides Manager
95. `[ ]` `/admin/cms/pages` — Legal & Static Compliance Copy Manager
96. `[ ]` `/admin/banners` — Featured Homepage & Locality Campaign Slot Manager
97. `[ ]` `/admin/reports/abuse` — Reported Fraudulent / Duplicate Listing Investigation Desk
98. `[ ]` `/admin/support` — Customer & Partner Escalation Ticket Queue
99. `[ ]` `/admin/audit-logs` — Immutable System & Security Audit Log Explorer
100. `[ ]` `/admin/system-health` — Database, Cache, Queue & External Integration Telemetry
101. `[ ]` `/admin/settings` — Global Platform Feature Flags & Security Policies

Prompt 03 also adds `/admin/verifications` for broker and builder review. The remaining admin, CRM, listing, project, and organization modules stay planned.


---

## Prompt 05 Milestone Status (Completed)

- **Property Taxonomy**: 3 Listing Purposes, 6 Primary Categories (+ New Projects integration flag), 43 Canonical Subtypes with cross-category contexts (`RESIDENTIAL_PLOT`, `COMMERCIAL_PLOT`, `COMMERCIAL_LAND`, `INDUSTRIAL_PLOT`).
- **Dynamic Field Engine**: 52 field definitions, 627 subtype-field mappings, declarative visibility AST, cycle detector, schema version tagging, and live preview validator.
- **India Location Hierarchy & Aliases**: 1 Country (`IN`), 8 States/UTs, 12 canonical Cities, 1 composite SearchRegion (`Delhi NCR`), 27 Localities, 9 SubLocalities, and 16 normalized Aliases (`Bombay`, `Bangalore`, `Gurgaon`, `NCR`).
- **Admin & CMS Integration**: Full admin taxonomy/field/location consoles + homepage/browse CMS showcase editors wired directly to PostgreSQL entities.
- **Next Milestone (Prompt 06)**: Advanced multi-faceted property search filters consuming `isFilterable` field schemas, canonical location/region expansion, and typed `propertyDiscoveryQuerySchema` URL contracts.
