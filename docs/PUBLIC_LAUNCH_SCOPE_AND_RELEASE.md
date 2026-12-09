# BhumiSetu — Two-Surface Public Launch Architecture & Release Report

**Launch Configuration:** `PUBLIC_LAUNCH_MODE="true"` & `NEXT_PUBLIC_PUBLIC_LAUNCH_MODE="true"`  
**Active Surfaces:**
1. **The Public-Facing Real Estate Website**
2. **The Private Super Admin Operational Panel**

All Buyer, Tenant, Owner, Broker, Agency, and Builder business dashboards and public self-registration flows remain preserved in the codebase and database without deletion, and are server-side gated behind `PUBLIC_LAUNCH_MODE`.

---

## 1. Route Classification Inventory

### A. Public Website — Live Now
- `/` — Public Homepage (Hero, 6-tab property search, categories, popular cities/localities, featured & newly listed properties, residential/rental/commercial discovery, editorial showcases, footer)
- `/properties`, `/search` — Database-backed property search, filters, sorting, grid/list views, and pagination
- `/property/[slug]` — Canonical published property detail page (gallery, price breakdown, specifications, amenities, location, map, nearby places, guest enquiry & callback modal, related listings)
- `/post-property` — Public **"List Your Property" Request Form** (assisted property onboarding submission without requiring an Owner account)
- `/blog`, `/blog/[slug]` — Real Estate Blog
- `/guides`, `/guides/[slug]` — Buyer, Seller & Tenant Property Guides
- `/help`, `/help/[slug]` — Help Center & Knowledge Base
- `/faq` — Frequently Asked Questions
- `/resources`, `/resources/emi-calculator`, `/resources/affordability-calculator`, `/resources/rental-yield-calculator`, `/resources/area-converter` — Property Financial & Area Calculators
- `/about`, `/how-it-works`, `/careers`, `/for-buyers`, `/for-owners`, `/for-brokers`, `/for-builders` — Corporate & Informational Pages
- `/contact`, `/support`, `/report-listing` — Contact Us, Customer Support & Listing Report Workflows
- `/privacy-policy`, `/terms-and-conditions`, `/disclaimer`, `/cookie-policy`, `/listing-policy`, `/grievance-redressal` — Legal & Policy Pages
- `/robots.txt`, `/sitemap.xml`, `/icon.svg`, `/api/health` — Technical SEO & Health Infrastructure

### B. Super Admin Panel — Live Now
- `/login` — Dedicated **Administrator Sign In** screen (restricts sign-in strictly to authorized admin accounts when `PUBLIC_LAUNCH_MODE="true"` and redirects directly to `/admin`)
- `/admin` — Super Admin Operational Console (live PostgreSQL metrics for Published/Draft/Pending/Sold listings, Enquiries, Callback Requests, Listing Requests, Published CMS Pages & Articles, Categories, Locations, and Audit Events)
- `/admin/properties` — Property Inventory & Moderation table (`+ Add Property`, `Inspect`, `Edit`, `Status`)
- `/admin/properties/new` — Direct Super Admin Property Creator (9-step wizard with Media Library picker, draft saving, private preview, and direct live publication)
- `/admin/properties/[id]` — Property Detail Inspector (metadata editing, status transitions: Publish, Pause/Unpublish, Mark Sold/Rented, Archive, media moderation, and audit trail)
- `/admin/properties/[id]/edit` — Full Property Wizard Editor inside `<AdminShell>`
- `/admin/enquiries` — Unified Admin Enquiry, Callback & Listing Request Manager (filter by All / Property Enquiries / Callback Requests / Listing Requests, search, audited contact reveal, 1-click `Mark Contacted` & `Resolve`, inline status/follow-up/admin-note editor, and CSV export)
- `/admin/properties/categories`, `/admin/properties/field-configurations`, `/admin/properties/settings`, `/admin/properties/pending` — Taxonomy, Dynamic Field Schemas & Posting Governance
- `/admin/locations` — India Geography & Search Alias Hierarchy
- `/admin/media`, `/admin/settings/media` — Centralized Media Library & Storage Quotas
- `/admin/cms`, `/admin/website/pages`, `/admin/website/pages/new`, `/admin/website/pages/[id]` — Website CMS Studio & Dynamic Page Builder
- `/admin/content/blog`, `/admin/content/blog/new`, `/admin/content/blog/[id]`, `/admin/content/categories`, `/admin/content/tags` — Blog, Guides, Help & FAQ Editorial Studio
- `/admin/seo`, `/admin/website/seo` — Technical SEO Audit, Sitemap/Robots & Redirect Governance
- `/admin/website/branding` — Branding, Logos & Favicon Studio
- `/admin/crm/settings`, `/admin/notifications/**`, `/admin/support/tickets`, `/admin/system/performance`, `/admin/users`, `/admin/audit-logs` — Operational Settings, Support Queue, Observability & Audit Logs

### C. Postponed Future Modules — Preserved & Server-Side Gated
- `/dashboard/**` (`/dashboard/buyer/**`, `/dashboard/tenant/**`, `/dashboard/owner/**`, `/dashboard/broker/**`, `/dashboard/agent/**`, `/dashboard/builder/**`) — Server-side blocked (`404 Not Found` for non-admins; redirects Super Admin to `/admin`)
- `/register` & `POST /api/auth/register` — Public self-registration disabled (`403` on API; informational "No Account Required" screen on `/register`)
- Non-admin login via `POST /api/auth/login` — Buyer, Tenant, Owner, Broker, Agent, and Builder logins rejected with `403 PUBLIC_LAUNCH_ADMIN_ONLY`
- Postponed role APIs (`/api/owner/**`, `/api/broker/**`, `/api/properties/saved/**`) — Server-side blocked (`401`/`403`) via `assertFutureModuleAvailable()` and `getCurrentActor()` session filtering

---

## 2. Admin-Only Property Posting & Full Inventory Lifecycle

For the public launch release, property creation, curation, and publication are controlled through the Super Admin Panel:
- **Direct Property Creation (`/admin/properties/new`):** Uses `<PropertyPostingWizard />` inside `<AdminShell>` with full category/subtype taxonomy, India city/locality hierarchy, dynamic field schemas, amenities, and Centralized Media Library picker.
- **Full Property Editing (`/admin/properties/[id]/edit` & `/admin/properties/[id]`):** Super Admin can edit every specification and media gallery item in the full wizard or make quick metadata/status updates in the Property Detail Inspector.
- **Direct Super Admin Publication:** When an authorized Moderator / Super Admin submits a listing in `savePropertyListing()`, the listing transitions directly to `ACTIVE` (`publishedAt` recorded, public search and property detail caches updated).
- **Status Lifecycle:** Super Admin can Save Draft (`DRAFT`), Preview (`/property/[slug]?preview=true`), Publish (`ACTIVE`), Unpublish / Pause (`PAUSED`), Mark Sold (`SOLD`), Mark Rented (`RENTED`), or Archive (`ARCHIVED`).

---

## 3. Public Enquiry, Callback & "List Your Property" Request Workflow

Visitors can submit enquiries, callback requests, and property listing requests **without creating an account**:
1. **Contact Advertiser & Request Callback (`POST /api/enquiries` + `PropertyContactModal`):**
   - Collects Name, Phone, Email, Enquiry Type / Preferred Callback Window, Message, and Privacy Consent.
   - Server-side rate limiting, idempotency protection, PostgreSQL persistence (`Enquiry` + `Lead` + `ContactConsentRecord`), and Admin notification creation.
2. **Public "List Your Property" Request Form (`/post-property` + `POST /api/public/listing-requests`):**
   - Replaces the postponed Owner Dashboard wizard for public visitors with an assisted property onboarding request form (`PublicListingRequestForm`).
   - Collects Full Name, Mobile Number, Email, Listing Purpose (`SELL` / `RENT` / `LEASE`), Property Type, City, Locality, Expected Price/Rent, Property Details, Honeypot anti-spam check, and Consent.
   - Persists in PostgreSQL (`Enquiry` + `Lead` with `source = "LISTING_REQUEST"`), generates a unique reference code (`BHM-LST-YYYYMMDD-XXXXXX`), notifies the Super Admin, and displays an honest confirmation noting that the onboarding desk verifies details before publishing.
3. **Admin Enquiry Manager (`/admin/enquiries` + `/api/admin/crm`):**
   - Unified table and KPI summary cards for **All Submissions**, **Property Enquiries**, **Callback Requests**, and **Property Listing Requests**.
   - Supports search, status filtering, audited contact reveal, 1-click **Mark Contacted** & **Resolve**, inline status/follow-up-date/admin-note management, and **CSV Export**.

