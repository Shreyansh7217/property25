# BhumiSetu Public Website Routes & Architecture

## 1. Corporate & Role Onboarding Routes (`src/app/(public)/[slug]/page.tsx`)
All corporate, role-landing, and legal policy pages are served dynamically through `src/app/(public)/[slug]/page.tsx` backed by PostgreSQL `CmsPage` and `CmsSection` records (with automatic seed fallback when offline):
- `/about`: Corporate overview, platform philosophy, role ecosystem, location intelligence, trust & moderation standards, and support escalation.
- `/how-it-works`: End-to-end transaction discovery, posting, moderation, and CRM workflows.
- `/careers`: Honest engineering, product, and real estate operations overview.
- `/for-buyers`: Buyer & tenant discovery tools, shortlists, saved searches, site visits, and calculators.
- `/for-owners`: Individual owner & landlord property posting, media uploads, moderation, and direct enquiries.
- `/for-brokers`: Multi-agent brokerage workspaces, team invitations, shared inventory, and lead CRM pipeline.
- `/for-builders`: Accurate current builder capability scope (builder-eligible property inventory and upcoming project tools without exaggerated claims).

## 2. Contact & Support Ticket Routes
- `/contact`: Public contact & support ticket submission (`SupportTicket` persisted with `BHM-SUP-...` reference).
- `/support`: Customer Support Desk intake form and self-service escalation links.
- `/report-listing`: Dedicated suspicious/inaccurate listing report intake (`category = REPORT_LISTING`, routed at `HIGH` priority).
- `/dashboard/support`: Authenticated customer support ticket tracker and public thread reply portal.
- `/admin/support/tickets`: Admin & Support Staff ticket moderation console (`support:access_tickets` permission).

## 3. Editorial & Knowledge Platform Routes
- `/blog`: Real Estate Blog landing page with featured article, category filter pills, topic tags, and search.
- `/blog/[slug]`: Blog article detail page with auto-generated Table of Contents, structured content blocks, and related reading.
- `/blog/category/[slug]`: Category-filtered blog view.
- `/blog/tag/[slug]`: Tag-filtered blog view.
- `/guides` & `/guides/[slug]`: Step-by-step property buying, renting, selling, and NRI guides.
- `/help` & `/help/[slug]`: Searchable Help & Knowledge Center with category cards and Helpful / Not Helpful feedback tracking.
- `/faq`: Shared FAQ directory with category tabs, keyword search, and accessible accordions.

## 4. Property Calculators & Financial Tools (`/resources/*`)
- `/resources`: Calculators & resources hub.
- `/resources/emi-calculator`: Standard reducing-balance Home Loan EMI & yearly amortization schedule calculator.
- `/resources/affordability-calculator`: FOIR-based property budget and loan eligibility calculator.
- `/resources/area-converter`: Pan-India and state-explicit land area converter (`Sq.Ft`, `Sq.M`, `Sq.Yd/Gaj`, `Acre`, `Hectare`, `Guntha`, `Ground`, `Cent`, and state-specific `Bigha`).
- `/resources/rental-yield-calculator`: Gross vs Net rental yield and cashflow calculator.

## 5. Legal & Policy Routes (`LEGAL_DOCUMENT`)
All legal pages include version metadata, effective dates, structured numbered clauses, and an explicit `DRAFT_REQUIRES_LEGAL_REVIEW` banner:
- `/privacy-policy`
- `/terms-and-conditions`
- `/cookie-policy`
- `/disclaimer`
- `/listing-policy`
- `/grievance-redressal`
