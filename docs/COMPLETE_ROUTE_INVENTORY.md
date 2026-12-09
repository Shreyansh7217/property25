# BhumiSetu — Complete Route Inventory

Programmatically enumerated from `src/app/**/page.tsx` and utility/metadata routes and verified live against the production Next.js server (`npm run start`, Next.js 15.5.29).

- **Total `page.tsx` Routes Discovered**: **128** (32 Public + 40 Dashboard [Gated in `PUBLIC_LAUNCH_MODE=true`] + 55 Admin + 1 Dev-only Mail)
- **Additional Utility / Metadata Routes**: **4** (`/robots.txt`, `/sitemap.xml`, `/icon.svg?v=bhumisetu1`, `/api/health`)
- **Total API Route Handlers**: **172** (`src/app/api/**/route.ts`, including `POST /api/public/listing-requests`)
- **Two-Surface Public Launch Classification (`PUBLIC_LAUNCH_MODE="true"`)**:
  - **A. PUBLIC WEBSITE (Launch Now)**: 32 public `page.tsx` routes + 4 utility routes (with `/post-property` serving the public **List Your Property Request Form**).
  - **B. SUPER ADMIN (Launch Now)**: `/login` (Administrator Sign In) + 55 `/admin/**` routes (including `/admin/properties/new`, `/admin/properties/[id]/edit`, and upgraded `/admin/enquiries`).
  - **C. FUTURE MODULES (Preserved & Server-Side Gated)**: 40 `/dashboard/**` routes, `/register` self-registration, and non-admin user logins (`404`/`403` in Public Launch Mode).

---

## 1. Public Marketplace Routes (32 `page.tsx` + 4 Utility)

| Route | Purpose | Role | Dependencies | Production Status |
|---|---|---|---|---|
| `/` | Homepage (Hero, Categories, Cities, Featured Properties, Guides, FAQ) | Public | PostgreSQL + CMS + Public Cache | `200 OK` (CSS verified) |
| `/search` (`?intent=buy\|rent\|commercial\|pg\|plots\|projects`) | Intent-based Search Results | Public | PostgreSQL + SEO Metadata | `200 OK` |
| `/properties` | Advanced Dynamic Filter & Taxonomy Discovery | Public | PostgreSQL + Taxonomy + Locations + CMS | `200 OK` |
| `/property/[slug]` | Live Property Detail, Gallery, Specs, Enquiry & Site Visit Modal | Public | PostgreSQL + PropertyDetail + CRM + SEO JSON-LD | `200 OK` (missing slug -> true `404`) |
| `/property/demo/[slug]` | Opt-in Isolated Demo Layout Preview | Public | Static deterministic fixtures (non-transactional) | `200 OK` (`noindex`) |
| `/post-property` | 8-Step Property Posting Studio | Auth (Owner/Broker/Builder/Admin) | PostgreSQL + Taxonomy + Locations + Media | `200 OK` |
| `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` | Multi-Role Authentication & Account Recovery | Public / Guest | PostgreSQL Sessions + Rate Limit + Email | `200 OK` (`noindex`) |
| `/[slug]` (`/about`, `/how-it-works`, `/for-buyers`, `/for-owners`, `/for-brokers`, `/for-builders`, `/careers`, `/privacy-policy`, `/terms-and-conditions`, `/cookie-policy`, `/disclaimer`, `/listing-policy`, `/grievance-redressal`) | Published Dynamic CMS & Legal Pages + Safe Redirects | Public | PostgreSQL `CmsPage` + `CmsRedirect` | `200 OK` (unknown slug -> true `404`) |
| `/contact`, `/support`, `/report-listing` | Contact Desk, Support Ticket Submission & Listing Abuse Reporting | Public / Auth | PostgreSQL `SupportTicket` | `200 OK` |
| `/faq` | Searchable FAQ Explorer | Public | PostgreSQL `FaqCategory` + `FaqItem` | `200 OK` |
| `/blog`, `/blog/[slug]`, `/blog/category/[slug]`, `/blog/tag/[slug]` | Real Estate Blog Hub, Articles, Category & Tag Archives | Public | PostgreSQL `EditorialArticle` + SEO | `200 OK` |
| `/guides`, `/guides/[slug]` | Buyer/Owner/Broker Guides Hub & Reader | Public | PostgreSQL `EditorialArticle` (`GUIDE`) | `200 OK` |
| `/help`, `/help/[slug]` | Help Center Search & Articles | Public | PostgreSQL `EditorialArticle` (`HELP`) | `200 OK` |
| `/resources`, `/resources/emi-calculator`, `/resources/affordability-calculator`, `/resources/area-converter`, `/resources/rental-yield-calculator` | Property Financial & Unit Calculators | Public | Pure client calculation engines | `200 OK` |
| `/agency/[slug]` | Public Verified Real Estate Agency Profile | Public | PostgreSQL `Organization` | `200 OK` |
| `/broker/[publicIdentifier]` | Public Verified Broker Profile (opt-in `showPublicProfile`) | Public | PostgreSQL `BrokerProfile` | `200 OK` (private -> `404`) |
| `/owner/[publicIdentifier]` | Public Owner Profile (opt-in `showPublicProfile`) | Public | PostgreSQL `OwnerProfile` | `200 OK` (private -> `404`) |
| `/robots.txt`, `/sitemap.xml`, `/icon.svg?v=bhumisetu1`, `/api/health` | Technical SEO, Brand Icon & Readiness Probe | Public | Next Metadata + PostgreSQL Health | `200 OK` |
| `/dev-mail` | Local Dev Captured Email Inbox (dev-only) | Local Dev Only | Hard-gated `NODE_ENV === "development"` | **True `404` in Production** |

---

## 2. Authenticated Multi-Role Dashboard Routes (40 `page.tsx`)

All routes under `/dashboard/*` are protected by [src/app/dashboard/layout.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/dashboard/layout.tsx) (unauthenticated requests receive true HTTP `307` redirect to `/login?redirectTo=%2Fdashboard`).

- **Core Account & Buyer/Tenant (11 routes)**: `/dashboard`, `/dashboard/buyer`, `/dashboard/buyer/saved-properties`, `/dashboard/buyer/enquiries`, `/dashboard/tenant`, `/dashboard/notifications`, `/dashboard/profile`, `/dashboard/settings`, `/dashboard/settings/notifications`, `/dashboard/sessions`, `/dashboard/support`.
- **Owner / Landlord Portal (10 routes)**: `/dashboard/owner`, `/dashboard/owner/properties`, `/dashboard/owner/properties/new`, `/dashboard/owner/properties/[id]`, `/dashboard/owner/properties/[id]/edit`, `/dashboard/owner/properties/[id]/analytics`, `/dashboard/owner/enquiries`, `/dashboard/owner/notifications`, `/dashboard/owner/profile`, `/dashboard/owner/settings`.
- **Shared Property Edit / Preview (2 routes)**: `/dashboard/properties/[id]/edit`, `/dashboard/properties/[id]/preview`.
- **Broker & Multi-Agent Agency Portal (15 routes)**: `/dashboard/broker`, `/dashboard/broker/properties`, `/dashboard/broker/properties/new`, `/dashboard/broker/properties/[id]`, `/dashboard/broker/properties/[id]/analytics`, `/dashboard/broker/leads`, `/dashboard/broker/leads/[id]`, `/dashboard/broker/agency`, `/dashboard/broker/agency/team`, `/dashboard/broker/agency/invitations`, `/dashboard/broker/agency/assignments`, `/dashboard/broker/analytics`, `/dashboard/broker/notifications`, `/dashboard/broker/profile`, `/dashboard/broker/settings`.
- **Builder Portal (2 routes)**: `/dashboard/builder`, `/dashboard/builder/properties` (honestly discloses live individual unit inventory while multi-tower project publishing is scheduled for future phase).

---

## 3. Super Admin & CMS Console Routes (53 `page.tsx`)

Every admin page enforces server-side RBAC (`assertPermission` / `hasPermission`), renders `AdminAccessNotice` or redirects unauthorized actors, and passes live production `200 OK` for `admin@bhumisetu.in`:

- **Governance & Users (8)**: `/admin`, `/admin/users`, `/admin/users/[id]`, `/admin/users/owners`, `/admin/users/brokers`, `/admin/agencies`, `/admin/agencies/[id]`, `/admin/verifications`, `/admin/audit-logs`.
- **Inventory, Taxonomy & Geography (10)**: `/admin/properties`, `/admin/properties/new`, `/admin/properties/pending`, `/admin/properties/[id]`, `/admin/properties/[id]/edit`, `/admin/properties/settings`, `/admin/properties/categories`, `/admin/properties/field-configurations`, `/admin/locations`, `/admin/search/filters`.
- **CRM, Enquiries, Visits & Support (5)**: `/admin/enquiries`, `/admin/leads`, `/admin/site-visits`, `/admin/crm/settings`, `/admin/support/tickets`.
- **Notifications Engine (5)**: `/admin/notifications`, `/admin/notifications/templates`, `/admin/notifications/delivery-logs`, `/admin/notifications/queue`, `/admin/settings/notifications`.
- **Media, SEO & Performance (5)**: `/admin/media`, `/admin/settings/media`, `/admin/seo`, `/admin/system/performance`.
- **CMS Studio, Editorial & Website Presentation (21)**: `/admin/cms`, `/admin/content/blog`, `/admin/content/blog/new`, `/admin/content/blog/[id]`, `/admin/content/categories`, `/admin/content/tags`, `/admin/website/branding`, `/admin/website/pages`, `/admin/website/pages/new`, `/admin/website/pages/[id]`, `/admin/website/search`, `/admin/website/property-results`, `/admin/website/property-details`, `/admin/website/post-property`, `/admin/website/owner-dashboard`, `/admin/website/broker-dashboard`, `/admin/website/contact-advertiser`, `/admin/website/enquiries`, `/admin/website/site-visits`, `/admin/website/lead-dashboard`, `/admin/website/notifications`, `/admin/website/seo`.
