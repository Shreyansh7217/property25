# Property25 route and screen inventory

**Source baseline · 11 December 2026 · commit `444f751`.** Expressed as Next.js route patterns, with dynamic parameters in brackets. Route groups in the source do not appear in URLs. This counts physical route patterns. CMS destinations, query states, data-dependent instances, dialogs and error/loading states are tracked separately. [App Router source](../../src/app), [rendered evidence](04-ui-ux-audit.md).

| Filesystem route class | Count | Scope |
| --- | ---: | --- |
| Public route group page files | 63 | Discovery, detail, account-facing, CMS, reporting and redirects. Some screens require permission or a release gate. |
| Dashboard page files | 65 | Owner, broker, agency, builder, buyer, tenant and shared account routes. |
| Admin page files | 90 | Super admin console and scoped staff operations. |
| Other page files | 3 | Checkout and two development/internal paths. |
| **Total web page patterns** | **221** | 221 distinct URL patterns from `page.tsx`. |
| Non-screen handlers | 342 | 340 under `/api`, plus two app association endpoints. |
| Metadata routes / files | 7 | Robots, sitemap, manifest, favicon, apple-touch icon and two icon assets. |
| Layout / loading / errors | 6 / 40 / 19 | Errors include 11 `error.tsx`, 7 `not-found.tsx` and 1 `global-error.tsx`. |

**Priority.** `A` covers core public redesign with highest priority. `B` covers supporting content and gated public views. `P` preserves existing behavior and checks it when related UI changes. `I` investigates an apparent break or mode-dependent surface before changing it. Feature availability and accessible role depend on deployed configuration. “Service” means a server-side call from source. The API column includes the material UI calls when identified. Archived observations appear in the [visual audit](04-ui-ux-audit.md). Other mobile issues in this table describe verification points.

## Public routes

### Search, listing and places

| Route and role | Purpose, existing functionality and main components | Data and HTTP dependencies | Usability and mobile priority |
| --- | --- | --- | --- |
| `/` · visitor | `HeroSection`, `CuratedPropertiesExplorer`, `FeaturedPropertySpotlight`, categories, localities, published projects, seller CTA, FAQ and CMS sections. | Published CMS, property and project services, active taxonomy, location catalog, `/api/locations/suggest` through hero. | **A improve.** Reduce first-view filter density, remove truncation and unify intent links. Review repeated imagery and copy provenance. |
| `/search` · visitor | `HeroSearch` and `SearchResultsInteractiveList`. Legacy intent variants, pagination, project results, enabled demo preview panel. | Properties/projects services, search query parameters, `/api/locations/suggest`; legacy property search HTTP endpoint also serves other clients. | **A improve.** Compact results header and preserve query semantics. At narrow width, the full search form dominates the first viewport. |
| `/properties` · visitor, eligible account actions | `AdvancedSearchWorkspace` with filters, count, sort, toolbar, list/grid/map, share/recent, save search and cards. | Search, taxonomy, location, CMS and saved-property services. `/api/search/properties`, `/api/search/filters`, `/api/locations/suggest`, account save APIs and configured tile provider. | **A improve.** Resolve repeated toolbars, clipped chip rows and state differences relative to `/search`. Confirm commercial lease affordance and map fallback. |
| `/property/[slug]` · visitor with gated media/actions, authorized preview | `PropertyDetailView`, gallery, overview, price/area, specs, location, advertiser, contact/callback/visit and related listings. | Detail and property-access services, CRM settings and CMS. `/api/property-media/[id]`, `/api/property-assets/[id]`, `/api/properties/[slug]/contact-reveal`, `/api/enquiries`, account saves and support. | **A improve.** Distinguish gated photos from missing photos, surface price/identity and test sticky action/focus. Retain public vs preview and approximate location behavior. |
| `/property/demo/[slug]` · enabled demo audience | `PropertyDetailView` driven by explicit demo details and CMS. Unknown or disabled instances 404. | `demo-details` fixtures and CMS. Demo mode controls permitted actions. | **P preserve, I confirm exposure.** Keep demo copy and data visibly scoped. Check responsive fallback separately from real listings. |
| `/categories` · visitor | `PropertyCategoryGrid`, browse by intent, budget and configuration. | Discovery and SEO services from taxonomy/location/inventory. | **A improve.** Present a small first set and stable links to search. Check card text wrapping. |
| `/categories/[categorySlug]` · visitor | Category-specific hero, quick filters, property grid and FAQ. Unknown category 404. | Discovery/SEO services, active category and published listings. | **B improve.** Maintain taxonomy and linked filters. Keep initial results and controls visible on phones. |
| `/cities` · visitor | City search, featured directory and browse shortcuts. | Discovery, location and SEO services, `/api/locations/cities`. | **A improve.** Bound unusually tall tablet cards and distinguish location catalog and active supply. |
| `/cities/[citySlug]` · visitor | Locality explorer and search, city market content, listings, project links and FAQs. | Discovery and SEO services, city/region inventory, location autocomplete. | **B improve.** Keep city identifiers in results. Check city aliases and long locality names at mobile widths. |
| `/cities/[citySlug]/[localitySlug]` · visitor | Locality page, `CityQuickSearch` and `LocalityIntelligenceClient`. | Locality and SEO services with current market/location data; related map capabilities depend on configuration. | **B improve.** Prioritize real location context and available properties. Check local scrolling, empty facts and map access on phones. |
| `/localities/compare` · visitor | `LocalityCompareWorkspace`, query-specified localities and side-by-side information. | Locality service and SEO, location data. | **B improve.** Keep comparison scannable, support unknown entries and labelled local scroll. |
| `/compare` · visitor | `CompareWorkspace` and floating tray. Add, remove and replace 2–4 published properties, share IDs and preserve local selection. | Compare service; `/api/properties/search` for picker, `/api/properties/compare` for data. | **A improve.** Simplify empty state, clarify actions and test comparison columns and safe-area placement. |
| `/projects` · visitor | `ProjectsDirectoryWorkspace` with filters, developer choices and featured projects. | Discovery/project and SEO services, published project inventory. | **B improve.** Align project card hierarchy and test no-project/empty states. |
| `/projects/[slug]` · visitor | `ProjectDetailClient`, developer, sections, images, configuration, location and project contact where configured. | Discovery/project service, `/api/enquiries` through project contact. | **B improve.** Use project-specific price/possession and genuine RERA disclosure. Check gallery and project CTA on phones. |
| `/developers` · visitor | Developer directory and profiles. | Discovery/SEO services, published developer data. | **B improve.** Clear relationship between builder and projects, usable empty cards and touch navigation. |
| `/developers/[slug]` · visitor | Developer profile with published projects and relevant property inventory. | Discovery service and developer/project/listing relationships. | **B improve.** Order developer identity, active projects and meaningful context. Check long names and empty states. |
| `/societies` · visitor, rollout-gated | `SocietyDirectoryView` or an explicit rollout-locked screen. | Societies service and current rollout gate. | **B preserve, I confirm settings.** Local capture shows lock. Retain relevant fallback, verify any promoted link. |
| `/societies/[slug]` · visitor, rollout-gated | `SocietyDetailView` with location context, related homes and society details where exposed. | Societies service, associated published inventory. | **B preserve, I verify availability.** Check unknown and locked instances and long specs on phones. |
| `/agency/[slug]` · visitor | `PublicAgencyProfileCard` for live public agency data. | Agency service. | **B improve.** Use clear agency attribution and valid listing links. Verify empty data and wrapping. |
| `/broker/[publicIdentifier]` · visitor | `PublicBrokerProfileCard` for publicly eligible brokers. | Broker service and published presentation rules. | **B improve.** Explain advertiser/verification distinction and check public contact gating. |
| `/owner/[publicIdentifier]` · visitor | `PublicOwnerProfileCard` for permitted owner information. | Owner service and published presentation rules. | **B improve.** Preserve owner visibility rules, mobile contact layout and long names. |

### Account-facing, contact and posting

| Route and role | Purpose, existing functionality and main components | Data and HTTP dependencies | Usability and mobile priority |
| --- | --- | --- | --- |
| `/login` · visitor | `AuthScreen`/`AuthFlowForm` for viewer/lister and permitted Google sign-in. | `/api/auth/login`, `/api/auth/firebase-google`; account destination and public launch policy. | **A improve.** Compress audience choice while preserving its effect. Verify return URL and input keyboard. |
| `/register` · visitor, availability depends on configuration | `AuthScreen` registration and audience selection. | `/api/auth/register`, optional Firebase sign-in and email verification. | **A improve and I verify mode.** Clarify role and next state, test errors and narrow input handling. |
| `/verify-email` · token holder or requesting account | `AuthScreen` verify and resend state. | `/api/auth/verify-email`, `/api/auth/resend-verification`, email provider. | **A preserve.** Clear invalid/expired, pending and success states with accessible status messages. |
| `/complete-profile` · signed-in account | `PhoneCompletion`, authorized return intent, viewer number save or OTP step as applicable. | `/api/account/phone/save`, `/api/account/phone/send`, `/api/account/phone/verify`; session/profile and phone/provider policy. | **A improve.** Explain purpose and role-dependent verification. Support paste, resend and focused retry. |
| `/forgot-password` · visitor | `AuthScreen` recovery initiation. | `/api/auth/forgot-password` and email delivery. | **B preserve.** Use clear response state and mobile autofill. |
| `/reset-password` · token holder | `AuthScreen` password reset. | `/api/auth/reset-password`. | **B preserve.** Test token error and password support with assistive tech. |
| `/account/access-review` · account with role conflict | Inline explicit review state with safe navigation. | Session/account destination logic upstream. | **B preserve.** Explain next step and keep account support readable. |
| `/account/restricted` · suspended or restricted account | Inline account access state. | Account destination and session state upstream. | **B preserve.** Keep message and permitted actions clear on small screens. |
| `/broker/login` · broker applicant/lister | `AuthFlowForm`, broker-specific copy and signed-in destination resolution. | Auth endpoints and account destination. | **B improve.** Align shell and role copy. Test rerouting and handoff. |
| `/broker/onboarding` · authenticated applicant | `BrokerApplicationForm` and account status preconditions. | User/business profile, `/api/account/broker-application`. | **B preserve.** Test missing requirements, pending states and long mobile form behavior. |
| `/broker/status` · authenticated applicant | `BrokerStatusRefresh`, pending/rejected/review messaging, broker destination after approval. | Business verification and session. | **B preserve.** Display status clearly and verify updated state. |
| `/post-property` · visitor, eligible owner/broker/builder or staff as configured | `PublicListingRequestForm` in launch mode, auth/role routing and full `PropertyPostingWizard` when available. | CMS, taxonomy, locations, posting service, `/api/public/listing-requests`, `/api/account/properties`, `/api/media/upload`, `/api/listing-batches` and listing entitlement. | **A improve.** Bring the actual form/action into view. Verify requests, drafts, payment and submission as distinct states. |
| `/contact` · visitor or account | `PublicContactSupportView` with place/context and contact form by mode. | Site settings, authenticated lookup when present, `/api/support/tickets`. | **B improve.** Align form labels, safe feedback and mode-dependent actions. |
| `/support` · visitor or account | Support entry with contextual help and ticket submission. | `PublicContactSupportView`, authenticated lookup, `/api/support/tickets`. | **B improve.** Make topic, confirmation and next step concise. Verify mobile error states. |
| `/report-listing` · visitor or account | Listing report form in `PublicContactSupportView`. | Listing reference and session where present, `/api/support/tickets`. | **B preserve.** Test valid/missing references and separate form success from an enquiry. |
| `/pricing` · visitor, purchase actions gated | `PricingCatalogView`, billing plan and release-dependent checkout state. | Plan service, billing gates and sign-in/checkout when available. | **B preserve, I verify pricing mode.** Make availability and any paid action legible. Check plan comparison on mobile. |

### Editorial, calculators and gated public services

| Route and role | Purpose, existing functionality and main components | Data and HTTP dependencies | Usability and mobile priority |
| --- | --- | --- | --- |
| `/[slug]` · visitor or authorized CMS preview | `CmsDynamicPageRenderer` serves approved corporate and policy content and resolves redirects. Unknown/unpublished routes 404 per source. | Website/CMS, seeded fallback, SEO metadata and preview guard. | **B improve.** Normalize headings and disclosure links. Check long editorial columns, authorization and “not found” status. |
| `/blog` · visitor | `BlogLandingView`, editorial posts, filters and discovery links. | Website service, published/seeded editorial sources. | **B improve.** Make topic lists and reading order consistent. |
| `/blog/[slug]` · visitor or authorized preview | `EditorialArticleDetailView`, metadata, redirects and structured data. | Website/SEO services and publishing rules. | **B improve.** Check correct back link, image alt and small-screen reading width. |
| `/blog/category/[slug]` · visitor | `BlogLandingView` filtered by category. | Website service and published editorial metadata. | **B preserve.** Scan category context and 404 state. |
| `/blog/tag/[slug]` · visitor | `BlogLandingView` filtered by tag. | Website service, tagged articles and empty behavior. | **B preserve.** Test unknown/empty tag destinations and chip wrapping. |
| `/guides` · visitor | `GuidesLandingView` with curated educational guides. | Website service and publishing selection. | **B improve.** Clarify task-oriented categories and long titles. |
| `/guides/[slug]` · visitor or authorized preview | Article detail, redirect and structured metadata. | Website/SEO services and guide content. | **B preserve.** Validate headings, browser back, and current links on phones. |
| `/help` · visitor | `HelpCenterLandingView` with topic and matching content. | Website service and published/seeded help. | **B improve.** Easy to reach relevant answer or support action. |
| `/help/[slug]` · visitor or authorized preview | Article detail and canonical redirect. | Website service and help article data. | **B preserve.** Preserve search/return context and reading width. |
| `/faq` · visitor | `FaqExplorerView` topic groups and accordion answers. | Website service, FAQ data and structured data. | **B improve.** Check Accordion keyboard support, visible focus and group wrapping. |
| `/resources` · visitor | `ToolsHubClient`, tool directory and educational links. | Website and tool catalog data. | **B improve.** Clear tool names and relevant use cases without duplicate paths. |
| `/resources/emi-calculator` · visitor | `EmiCalculatorClient`, estimate from loan amount, interest and term. | Local calculator engine and form state. | **B preserve.** Use clear units and meaningful invalid-input errors. |
| `/resources/affordability-calculator` · visitor | `AffordabilityCalculatorClient`, affordability estimates. | Local calculator engine and user inputs. | **B preserve.** Test assumptions, price formats and input widths. |
| `/resources/down-payment-calculator` · visitor | `DownPaymentCalculatorClient`, up-front amount scenarios. | Local calculator engine and user inputs. | **B preserve.** Test values and the display of large figures. |
| `/resources/buying-cost-calculator` · visitor | `BuyingCostCalculatorClient`, buying costs and assumptions. | Local calculator/summary logic, user inputs and rule data used by engine. | **B preserve.** Clearly convey estimate and variable costs. |
| `/resources/stamp-duty-calculator` · visitor | `StampDutyCalculatorClient`, jurisdiction/rule-based estimate. | Stamp duty engine and rule sources, `/api/calculators/stamp-duty/estimate` exists. | **B preserve.** Show rule freshness/assumptions and unsupported-state guidance. |
| `/resources/area-converter` · visitor | `AreaConverterClient`, standard and regional unit conversion. | Local area engine, user inputs and regional unit definitions. | **B preserve.** Test precision, units and narrow controls. |
| `/resources/rental-yield-calculator` · visitor | `RentalYieldCalculatorClient`, yield estimates. | Local calculation engine and entered values. | **B preserve.** Differentiate gross and net figures. Check empty and invalid inputs. |
| `/resources/home-loan-comparison` · visitor | `HomeLoanComparisonClient`, calculator-based estimate comparison. | Local calculation engine and entered scenarios. | **B preserve.** Verify consistent units and narrow comparison layout. |
| `/tools` · visitor | Permanent redirect to `/resources`. | Route code. | **P preserve.** Verify status and resolved URL. |
| `/tools/[slug]` · visitor | Tool allowlist redirects to matching resource, others redirect to `/resources`. | Route-code allowlist. | **P preserve.** Test a valid and invalid resource alias. |
| `/home-loans` · rollout-gated visitor | `HomeLoanDiscoveryWorkspace`, products and eligibility when enabled. | Home loans catalog and gate, `/api/home-loans/products` and `/api/home-loans/eligibility`. | **I gated.** Archived local route returned 404; keep established flag behavior and verify enabled state only in intended test environment. |
| `/home-loans/apply` · rollout-gated and authenticated | `HomeLoanApplicationForm`, declared inputs and consent. | Session, ramp-up gate, `/api/home-loans/applications`. | **P gated.** Verify intended permission, field validation and consent layout. |
| `/home-loans/applications/[id]` · rollout-gated application owner | `HomeLoanApplicationTracker`, status and consent withdrawal. | Application service, `/api/home-loans/applications/[id]` and consent withdrawal endpoint. | **P gated.** Check status, ownership, error and confirmation states. |
| `/market-intelligence/trends` · rollout-gated visitor | `MarketIntelligenceWorkspace`, locality trend view. | Rollout gate and `/api/market-intelligence/trends`. | **I gated.** Archived local route returned 404. Verify responsive chart and empty data when its module is available. |
| `/market-intelligence/valuation` · rollout-gated visitor | `MarketIntelligenceWorkspace`, valuation and investment analysis. | Rollout gate and `/api/market-intelligence/valuation`, `/api/market-intelligence/investment-analysis`. | **P gated.** Validate provenance and uncertainty labels plus small-screen chart states. |

### Other page files

| Route and role | Purpose and existing components | Data and HTTP dependencies | Usability and mobile priority |
| --- | --- | --- | --- |
| `/checkout/[purchaseId]` · eligible authenticated purchaser | `CheckoutWorkspace` with purchase state and gated Razorpay integration. | Billing services, entitlement, order ownership, `/api/billing/checkout*` and provider callback. | **P preserve.** Confirm amount, status, retry and safe return in provider test mode. |
| `/design-system` · development | Brand and reusable primitive examples. | Local component fixtures and production guard. | **P preserve.** Development visualization aids Phase 02. Verify production gate. |
| `/dev-mail` · local development with enabled capture | Inline local development inbox. | Local auth email capture configuration. | **P preserve.** Keep scope local and restricted. No captured messages or codes included in this audit. |

## Parameterized destinations and release states

- **Seeded corporate and policy instances** of `/[slug]` include `/about`, `/how-it-works`, `/for-buyers`, `/for-owners`, `/for-brokers`, `/for-builders`, `/careers`, `/privacy-policy`, `/terms-and-conditions`, `/cookie-policy`, `/disclaimer`, `/listing-policy` and `/grievance-redressal`. CMS can supply more instances. The local capture includes About. The seed lists `/about-us`, `/contact-us`, `/terms`, `/privacy`, `/emi-calculator` as redirect sources. The catch-all uses `redirect()` for resolved CMS redirects, so validate effective HTTP status separately from the seed's configured status. [Seed data](../../src/modules/website/seed-data.ts), [CMS renderer](<../../src/app/(public)/[slug]/page.tsx>).
- **Intent and entity variants.** Buy/rent/residential/commercial/plots/PG are intents, category pages and search states. Project discovery also uses `/projects` and legacy `/search` project intent. Society and city/locality details are data-dependent. Property, project and policy slugs need published data or appropriate previews.
- **In-page screens.** City selector and autocomplete, mobile search and filter sheets, map and list/grid, contact/callback/visit, report dialogue, photo/floor plan gallery, saved search controls, compare tray, posting steps and login audience are embedded states. Phone verification is handled in `/complete-profile`. Site visit requests originate in property/project contact UI and use existing workflow APIs. A standalone public OTP or site visit path was not found.
- **Discoverability gaps.** `/dashboard/buyer/saved-properties` exists, but the parent dashboard layout redirects buyers/tenants to account completion or browse. `/properties` exposes saved searches in enabled account context. No separate saved-search page, generally available public buyer profile page, broker directory page or personalized recommendation surface was found in the source. The profile endpoint, dashboard pages and individual public advertiser profiles already exist. [Dashboard layout](../../src/app/dashboard/layout.tsx), [account destination](../../src/modules/auth/destination.ts), [advanced workspace](../../src/components/search/advanced-search-workspace.tsx).
- **Intentional unavailable states.** Unknown routes, gated 404 views, disabled routes, unpublished listings, DB outage and zero results have separate semantics. Local loan/trends 404 and society lock do not establish production state. Route statuses and interactions require Hercules against the intended mode. [Visual audit and baseline](04-ui-ux-audit.md).

## Protected route register

The pages below share the source-level assessment **P preserve**. Dashboard routes inherit authentication, role and launch-mode concerns. Broker and builder layouts add scope-specific access. Admin pages use the feature provider and route/service permission checks. Role labels identify intended audiences, and actual grants remain governed by RBAC and account state. In HTTP references, `[param]` marks a dynamic value assembled by the client. The non-screen register uses exact filesystem parameter names. Phase 01 dashboard observations are source-based. Check mobile tables, toolbars, upload/submit states and navigation in the later dashboard effort. Reverify the affected protected paths before any shared UI default ships. [Dashboard layout](../../src/app/dashboard/layout.tsx), [admin layout](../../src/app/admin/layout.tsx), [RBAC source](../../src/lib/auth/rbac.ts).


### Dashboard page patterns

Broker and builder sections add guards to the shared dashboard. Buyers and tenants can redirect before their page renders. HTTP references are paths found in the page or its immediate UI imports. Server-service routes can render without an HTTP call from the browser. See each source link for full dependencies.

| Route | Intended role and function | UI entry | Data/service or related HTTP dependencies | Responsive verification target |
| --- | --- | --- | --- | --- |
| `/dashboard/billing` · [source](<../../src/app/dashboard/billing/page.tsx>) | Eligible account · View or manage billing | `CustomerBillingPanel` | `session/RBAC`, `billing/checkout-and-subscription`, `billing/errors`, `billing/rollout-gate`. HTTP `/api/billing/checkout`, `/api/billing/checkout/test-simulate`, `/api/billing/invoices/[param]/pdf` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/broker/agency/assignments` · [source](<../../src/app/dashboard/broker/agency/assignments/page.tsx>) | Broker / agency member · View or manage agency assignments | `AgencyAssignmentsConsole` | `session/RBAC`, `agency/service`. HTTP `/api/broker/agency/assignments` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/broker/agency/invitations` · [source](<../../src/app/dashboard/broker/agency/invitations/page.tsx>) | Broker / agency member · View or manage agency invitations | `AgencyInvitationsConsole` | `session/RBAC`, `agency/service`, `cms/service`. HTTP `/api/broker/agency/invitations/accept` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/broker/agency` · [source](<../../src/app/dashboard/broker/agency/page.tsx>) | Broker / agency member · View or manage agency | `AgencyProfileManager` | `session/RBAC`, `agency/service`, `properties/posting-service`. HTTP `/api/broker/agency` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/broker/agency/team` · [source](<../../src/app/dashboard/broker/agency/team/page.tsx>) | Broker / agency member · View or manage agency team | `AgencyTeamConsole` | `session/RBAC`, `agency/service`. HTTP `/api/broker/agency/team`, `/api/broker/agency/invitations`, `/api/broker/agency/members/[param]` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/broker/analytics` · [source](<../../src/app/dashboard/broker/analytics/page.tsx>) | Broker / agency · Review analytics | `BrokerAnalyticsView` | `session/RBAC`, `broker/service`, `cms/service`, `crm/lead-crm-service`. HTTP `/api/broker/analytics`, `/api/broker/crm-analytics` | Preserve. Verify chart and numeric layout. |
| `/dashboard/broker/inbox` · [source](<../../src/app/dashboard/broker/inbox/page.tsx>) | Broker / agency · View or manage inbox | `SharedWhatsappInboxClient` | `session/RBAC`, `whatsapp-ai/rollout-gate`, `whatsapp-ai/whatsapp-inbox-service`. HTTP `/api/whatsapp/inbox/[param]`, `/api/whatsapp/inbox` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/broker/leads/[id]` · [source](<../../src/app/dashboard/broker/leads/[id]/page.tsx>) | Broker / agency · View leads record | `BrokerLeadDetailWorkspace` | `session/RBAC`, `cms/service`, `crm/lead-crm-service`, `features/service`. HTTP `/api/broker/leads/[param]`, `/api/broker/leads/[param]/notes`, `/api/broker/leads/[param]/follow-ups` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/broker/leads` · [source](<../../src/app/dashboard/broker/leads/page.tsx>) | Broker / agency · View or manage leads | `BrokerLeadsConsole` | `session/RBAC`, `agency/service`, `cms/service`, `crm/lead-crm-service`. HTTP `/api/broker/leads`, `/api/broker/leads/[param]/follow-ups/[param]`, `/api/broker/follow-ups` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/broker/listing-checkout` · [source](<../../src/app/dashboard/broker/listing-checkout/page.tsx>) | Broker / agency · Review listing entitlement and checkout | `ListingCheckout` | `session/RBAC`, `listing-payments/service`, `properties/posting-service`, `MongoDB adapter`. HTTP `/api/listing-batches/[param]`, `/api/listing-batches`, `/api/listing-batches/[param]/submit-owner` and related calls | Preserve. Verify form labels, recovery and reflow. |
| `/dashboard/broker/notifications` · [source](<../../src/app/dashboard/broker/notifications/page.tsx>) | Broker / agency · View or manage notifications | `OwnerNotificationsConsole` | `session/RBAC`, `agency/service`, `notifications/service`. HTTP `/api/owner/notifications`, `/api/owner/notifications/[param]` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/broker` · [source](<../../src/app/dashboard/broker/page.tsx>) | Broker / agency · Broker overview, listings and activity | `BrokerOverviewView` | `listing-payments/service`, `properties/posting-service`, `session/RBAC`, `broker/service` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/broker/payment-failed` · [source](<../../src/app/dashboard/broker/payment-failed/page.tsx>) | Broker / agency · Review payment failed status | `ListingPaymentDetail` | `session/RBAC`, `listing-payments/service`. HTTP `/api/payments/[param]`, `/api/payments/[param]/submit`, `/api/payments/[param]/receipt` | Preserve. Verify status and return action. |
| `/dashboard/broker/payment-success` · [source](<../../src/app/dashboard/broker/payment-success/page.tsx>) | Broker / agency · Review payment success status | `ListingPaymentDetail` | `session/RBAC`, `listing-payments/service`. HTTP `/api/payments/[param]`, `/api/payments/[param]/submit`, `/api/payments/[param]/receipt` | Preserve. Verify status and return action. |
| `/dashboard/broker/payments/[id]` · [source](<../../src/app/dashboard/broker/payments/[id]/page.tsx>) | Broker / agency · View payments record | `ListingPaymentDetail` | `session/RBAC`, `listing-payments/service`. HTTP `/api/payments/[param]`, `/api/payments/[param]/submit`, `/api/payments/[param]/receipt` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/broker/payments` · [source](<../../src/app/dashboard/broker/payments/page.tsx>) | Broker / agency · View or manage payments | `ListingPaymentHistory` | `session/RBAC`, `listing-payments/service`. HTTP `/api/payments/history` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/broker/pending-approvals` · [source](<../../src/app/dashboard/broker/pending-approvals/page.tsx>) | Broker / agency · View broker listing approval state | `BrokerListingsWorkspace` | `listing-payments/inventory`, `session/RBAC`. HTTP `/api/broker/properties`, `/api/account/properties/[param]/status` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/broker/profile` · [source](<../../src/app/dashboard/broker/profile/page.tsx>) | Broker / agency · View or manage profile | `BrokerProfileEditor` | `session/RBAC`, `broker/service`, `cms/service`. HTTP `/api/broker/profile`, `/api/account/business-verification` | Preserve. Verify form labels, recovery and reflow. |
| `/dashboard/broker/properties/[id]/analytics` · [source](<../../src/app/dashboard/broker/properties/[id]/analytics/page.tsx>) | Broker / agency · Review property analytics | `OwnerPropertyAnalyticsView` | `session/RBAC`, `properties/analytics-service`, `properties/errors`. HTTP `/api/owner/properties/[param]/analytics` | Preserve. Verify chart and numeric layout. |
| `/dashboard/broker/properties/[id]/edit` · [source](<../../src/app/dashboard/broker/properties/[id]/edit/page.tsx>) | Broker / agency · Edit a listing through the shared dashboard editor after a broker check | Shared property edit page and posting wizard | Session/RBAC, listing entitlement checks and posting service. HTTP `/api/account/properties/[id]`, `/api/media/upload` and listing-batch calls. | Preserve. Verify form labels, recovery and reflow. |
| `/dashboard/broker/properties/[id]` · [source](<../../src/app/dashboard/broker/properties/[id]/page.tsx>) | Broker / agency · View property details | `BrokerPropertyCockpit` | `session/RBAC`, `agency/service`, `broker/service`, `properties/errors`. HTTP `/api/broker/properties/[param]`, `/api/account/properties/[param]/status`, `/api/broker/agency/assignments` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/broker/properties/[id]/preview` · [source](<../../src/app/dashboard/broker/properties/[id]/preview/page.tsx>) | Broker / agency · Review a listing preview after a broker check | Shared protected preview with `PropertyDetailView` | Session/RBAC, listing service, MongoDB adapter and detail/CMS services. | Preserve. Verify preview access and reflow. |
| `/dashboard/broker/properties/new` · [source](<../../src/app/dashboard/broker/properties/new/page.tsx>) | Broker / agency · Enter shared posting flow after a broker check | Shared `/post-property` view and posting wizard | Listing eligibility and posting services. HTTP `/api/account/properties`, `/api/media/upload`, taxonomy, location and listing-batch calls. | Preserve. Verify form labels, recovery and reflow. |
| `/dashboard/broker/properties` · [source](<../../src/app/dashboard/broker/properties/page.tsx>) | Broker / agency · View or manage properties | `BrokerListingsWorkspace` | `session/RBAC`, `listing-payments/inventory`. HTTP `/api/broker/properties`, `/api/account/properties/[param]/status` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/broker/settings` · [source](<../../src/app/dashboard/broker/settings/page.tsx>) | Broker / agency · View or manage settings | `BrokerSettingsConsole` | `session/RBAC`, `broker/service`, `cms/service`. HTTP `/api/broker/settings` | Preserve. Verify form labels, recovery and reflow. |
| `/dashboard/broker/support` · [source](<../../src/app/dashboard/broker/support/page.tsx>) | Broker / agency · Broker-path alias of shared account support | `UserSupportTicketsView` | `session/RBAC`, `support/service`. HTTP `/api/support/tickets/[id]`. | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/broker/verification` · [source](<../../src/app/dashboard/broker/verification/page.tsx>) | Broker / agency · Verification entry reuses broker profile view | Broker profile and verification controls | Session, broker profile and verification services. HTTP `/api/broker/profile` and enabled verification calls. | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/broker/views` · [source](<../../src/app/dashboard/broker/views/page.tsx>) | Broker / agency · Views entry reuses broker analytics | Broker analytics view | Session, broker analytics service and enabled analytics endpoints. | Preserve. Verify chart and numeric layout. |
| `/dashboard/builder/leads` · [source](<../../src/app/dashboard/builder/leads/page.tsx>) | Builder / staff · View or manage leads | `BuilderLeadsConsole` | `session/RBAC`, `builder/service`, `features/service`. HTTP `/api/builder/leads` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/builder` · [source](<../../src/app/dashboard/builder/page.tsx>) | Builder / staff · Builder overview and project activity | `BuilderOverviewView` | `session/RBAC`, `builder/service`, `features/service` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/builder/profile` · [source](<../../src/app/dashboard/builder/profile/page.tsx>) | Builder / staff · View or manage profile | `BuilderProfileConsole` | `session/RBAC`, `builder/service`, `features/service`. HTTP `/api/builder/profile` | Preserve. Verify form labels, recovery and reflow. |
| `/dashboard/builder/projects/[id]` · [source](<../../src/app/dashboard/builder/projects/[id]/page.tsx>) | Builder / staff · View a project | `BuilderProjectWorkspace` | `session/RBAC`, `builder/service`, `features/service`, `properties/errors`. HTTP `/api/builder/projects/[param]`, `/api/builder/projects/[param]/submit-review`, `/api/builder/projects/[param]/phases` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/builder/projects` · [source](<../../src/app/dashboard/builder/projects/page.tsx>) | Builder / staff · View or manage projects | `BuilderProjectsConsole`, `CanonicalCityOption` | `session/RBAC`, `MongoDB adapter`, `builder/service`, `features/service`. HTTP `/api/builder/projects` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/builder/properties` · [source](<../../src/app/dashboard/builder/properties/page.tsx>) | Builder / staff · View or manage properties | `SellerPropertiesManager` | `session/RBAC`, `auth/account-service`, `features/service`, `properties/posting-service`. HTTP `/api/account/properties`, `/api/account/properties/[param]/status` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/builder/team` · [source](<../../src/app/dashboard/builder/team/page.tsx>) | Builder / staff · View or manage team | `BuilderTeamConsole` | `session/RBAC`, `builder/service`, `features/service`. HTTP `/api/builder/team`, `/api/builder/team/invitations`, `/api/builder/team/members/[param]` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/buyer/enquiries` · [source](<../../src/app/dashboard/buyer/enquiries/page.tsx>) | Buyer · parent redirect · View or manage enquiries | `BuyerEnquiriesView` | `session/RBAC`, `cms/service`, `crm/enquiry-service`, `features/service`. HTTP `/api/buyer/site-visits/[param]` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/buyer` · [source](<../../src/app/dashboard/buyer/page.tsx>) | Buyer · parent redirect · Resolve buyer destination and redirect to browse/profile | Account destination redirect | `session/RBAC`, `auth/destination` | Preserve. Verify role redirect and safe return. |
| `/dashboard/buyer/saved-properties` · [source](<../../src/app/dashboard/buyer/saved-properties/page.tsx>) | Buyer · parent redirect · View or manage saved properties | `SavedPropertiesView` | `session/RBAC`, `features/service`, `properties/saved-property-service`. HTTP `/api/account/saved-properties/[param]` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/notifications` · [source](<../../src/app/dashboard/notifications/page.tsx>) | Eligible account · View or manage notifications | `NotificationCenterWorkspace` | `session/RBAC`, `notifications/service`. HTTP `/api/notifications`, `/api/notifications/[param]` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/owner/enquiries` · [source](<../../src/app/dashboard/owner/enquiries/page.tsx>) | Owner · View or manage enquiries | `OwnerEnquiriesConsole` | `session/RBAC`, `cms/service`, `crm/enquiry-service`, `crm/settings-service`. HTTP `/api/owner/enquiries`, `/api/owner/enquiries/[param]` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/owner/listing-checkout` · [source](<../../src/app/dashboard/owner/listing-checkout/page.tsx>) | Owner · Review listing entitlement and checkout | `ListingCheckout` | `session/RBAC`, `listing-payments/service`, `properties/posting-service`, `MongoDB adapter`. HTTP `/api/listing-batches/[param]`, `/api/listing-batches`, `/api/listing-batches/[param]/submit-owner` and related calls | Preserve. Verify form labels, recovery and reflow. |
| `/dashboard/owner/notifications` · [source](<../../src/app/dashboard/owner/notifications/page.tsx>) | Owner · View or manage notifications | `OwnerNotificationsConsole` | `session/RBAC`, `features/service`, `notifications/service`. HTTP `/api/owner/notifications`, `/api/owner/notifications/[param]` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/owner` · [source](<../../src/app/dashboard/owner/page.tsx>) | Owner · Owner overview, listings and enquiries | `OwnerEntitlementPanel`, `OwnerOverviewView` | `session/RBAC`, `features/service`, `owner/service` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/owner/payment-failed` · [source](<../../src/app/dashboard/owner/payment-failed/page.tsx>) | Owner · Review payment failed status | `ListingPaymentDetail` | `session/RBAC`, `listing-payments/service`. HTTP `/api/payments/[param]`, `/api/payments/[param]/submit`, `/api/payments/[param]/receipt` | Preserve. Verify status and return action. |
| `/dashboard/owner/payment-success` · [source](<../../src/app/dashboard/owner/payment-success/page.tsx>) | Owner · Review payment success status | `ListingPaymentDetail` | `session/RBAC`, `listing-payments/service`. HTTP `/api/payments/[param]`, `/api/payments/[param]/submit`, `/api/payments/[param]/receipt` | Preserve. Verify status and return action. |
| `/dashboard/owner/payments/[id]` · [source](<../../src/app/dashboard/owner/payments/[id]/page.tsx>) | Owner · View payments record | `ListingPaymentDetail` | `session/RBAC`, `listing-payments/service`. HTTP `/api/payments/[param]`, `/api/payments/[param]/submit`, `/api/payments/[param]/receipt` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/owner/payments` · [source](<../../src/app/dashboard/owner/payments/page.tsx>) | Owner · View or manage payments | `ListingPaymentHistory` | `session/RBAC`, `listing-payments/service`. HTTP `/api/payments/history` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/owner/profile` · [source](<../../src/app/dashboard/owner/profile/page.tsx>) | Owner · View or manage profile | `OwnerProfileEditor` | `session/RBAC`, `features/service`, `owner/service`. HTTP `/api/owner/profile` | Preserve. Verify form labels, recovery and reflow. |
| `/dashboard/owner/properties/[id]/analytics` · [source](<../../src/app/dashboard/owner/properties/[id]/analytics/page.tsx>) | Owner · Review property analytics | `OwnerPropertyAnalyticsView` | `session/RBAC`, `features/service`, `properties/analytics-service`, `properties/errors`. HTTP `/api/owner/properties/[param]/analytics` | Preserve. Verify chart and numeric layout. |
| `/dashboard/owner/properties/[id]/edit` · [source](<../../src/app/dashboard/owner/properties/[id]/edit/page.tsx>) | Owner · Redirect to shared listing editor after feature gate | Redirect to `/dashboard/properties/[id]/edit` | `features/service`. The shared editor uses listing data and account APIs. | Preserve. Verify authorized redirect, safe return and form reflow. |
| `/dashboard/owner/properties/[id]` · [source](<../../src/app/dashboard/owner/properties/[id]/page.tsx>) | Owner · View property details | `OwnerPropertyCockpit` | `session/RBAC`, `features/service`, `owner/service`, `properties/errors`. HTTP `/api/owner/properties/[param]`, `/api/account/properties/[param]/status` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/owner/properties/new` · [source](<../../src/app/dashboard/owner/properties/new/page.tsx>) | Owner · Redirect to shared posting flow after feature gate | Redirect to `/post-property` | `features/service`. The destination resolves role and launch mode. | Preserve. Verify redirect and the correct posting mode. |
| `/dashboard/owner/properties` · [source](<../../src/app/dashboard/owner/properties/page.tsx>) | Owner · View or manage properties | `SellerPropertiesManager` | `session/RBAC`, `auth/account-service`, `features/service`, `properties/posting-service`. HTTP `/api/account/properties`, `/api/account/properties/[param]/status` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/owner/rentals` · [source](<../../src/app/dashboard/owner/rentals/page.tsx>) | Owner · View or manage rentals | `RentalManagementWorkspace` | `session/RBAC`, `MongoDB adapter`, `rentals/rental-service`, `rentals/rollout-gate`. HTTP `/api/rentals/tenancies`, `/api/rentals/tenancies/[param]`, `/api/rentals/tenancies/[param]/agreements` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/owner/settings` · [source](<../../src/app/dashboard/owner/settings/page.tsx>) | Owner · View or manage settings | `OwnerSettingsConsole` | `session/RBAC`, `features/service`, `owner/service`. HTTP `/api/owner/settings` | Preserve. Verify form labels, recovery and reflow. |
| `/dashboard` · [source](<../../src/app/dashboard/page.tsx>) | Eligible account · Role-specific dashboard entry | Role-specific destination redirect | `session/RBAC`, `auth/destination` | Preserve. Verify role redirect and safe return. |
| `/dashboard/profile` · [source](<../../src/app/dashboard/profile/page.tsx>) | Eligible account · View or manage profile | `ProfileEditor` | `session/RBAC`, `auth/account-service`. HTTP `/api/account/profile`, `/api/account/business-verification` | Preserve. Verify form labels, recovery and reflow. |
| `/dashboard/properties/[id]/edit` · [source](<../../src/app/dashboard/properties/[id]/edit/page.tsx>) | Eligible account · Edit a property listing | `PropertyPostingWizard` | `session/RBAC`, `MongoDB adapter`, `cms/service`, `locations/service`. HTTP `/api/locations/states`, `/api/locations/districts`, `/api/locations/cities` and related calls | Preserve. Verify form labels, recovery and reflow. |
| `/dashboard/properties/[id]/preview` · [source](<../../src/app/dashboard/properties/[id]/preview/page.tsx>) | Eligible account · Preview a property listing | `PropertyDetailView` | `session/RBAC`, `MongoDB adapter`, `cms/service`, `properties/detail-service`. HTTP `/api/account/saved-properties/[param]`, `/api/account/saved-properties`, `/api/support/tickets` and related calls | Preserve. Verify preview access and reflow. |
| `/dashboard/sessions` · [source](<../../src/app/dashboard/sessions/page.tsx>) | Eligible account · View or manage sessions | `SessionManager` | Account session service through HTTP `/api/account/sessions`, `/api/account/sessions/[sessionId]` and session actions. | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/settings/notifications` · [source](<../../src/app/dashboard/settings/notifications/page.tsx>) | Eligible account · View or manage settings notifications | `NotificationPreferencesConsole` | `session/RBAC`, `notifications/service`. HTTP `/api/notifications/preferences` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/settings` · [source](<../../src/app/dashboard/settings/page.tsx>) | Eligible account · View or manage settings | `AccountSettings` | `session/RBAC`, `auth/account-service`. HTTP `/api/account/privacy`, `/api/account/deactivate`, `/api/account/preferences` and related calls | Preserve. Verify form labels, recovery and reflow. |
| `/dashboard/support` · [source](<../../src/app/dashboard/support/page.tsx>) | Eligible account · View or manage support requests | `UserSupportTicketsView` | `session/RBAC`, `support/service`. HTTP `/api/support/tickets`, `/api/support/tickets/[param]` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/dashboard/tenant` · [source](<../../src/app/dashboard/tenant/page.tsx>) | Tenant · parent redirect · Tenant overview and rental handoff | `RoleDashboard` | `features/service`. HTTP `/api/account/saved-searches/[param]` | Preserve. Verify role redirect and safe return. |
| `/dashboard/tenant/rentals` · [source](<../../src/app/dashboard/tenant/rentals/page.tsx>) | Tenant · parent redirect · View or manage rentals | `RentalManagementWorkspace` | `session/RBAC`, `rentals/rental-service`, `rentals/rollout-gate`. HTTP `/api/rentals/tenancies`, `/api/rentals/tenancies/[param]`, `/api/rentals/tenancies/[param]/agreements` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |


### Admin page patterns

Admin controls can be absent or locked for a particular role and mode. HTTP references are paths found in the page or its immediate UI imports. Server-service routes can render without an HTTP call from the browser. See each source link for full dependencies.

| Route | Intended role and function | UI entry | Data/service or related HTTP dependencies | Responsive verification target |
| --- | --- | --- | --- | --- |
| `/admin/advertisements` · [source](<../../src/app/admin/advertisements/page.tsx>) | Scoped admin/staff · View or manage advertisements | `AdminAccessNotice`, `AdminAdvertisementsConsole`, `AdminMonetizationLockedScreen` | `session/RBAC`, `advertisements/service`, `billing/errors`. HTTP `/api/admin/advertisements/slots`, `/api/admin/advertisements/campaigns`, `/api/admin/advertisements/campaigns/[param]` and related calls | Preserve. Verify lock, content and narrow layout. |
| `/admin/agencies/[id]` · [source](<../../src/app/admin/agencies/[id]/page.tsx>) | Scoped admin/staff · View agencies record | `AdminAccessNotice`, `AdminAgencyDetailInspector`, `AdminShell` | `session/RBAC`, `broker/admin-service`, `properties/errors`. HTTP `/api/admin/agencies/[param]/status`, `/api/admin/agencies/[param]`, `/api/admin/settings/features` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/agencies` · [source](<../../src/app/admin/agencies/page.tsx>) | Scoped admin/staff · View or manage agencies | `AdminAccessNotice`, `AdminAgenciesConsole`, `AdminShell` | `session/RBAC`, `broker/admin-service`. HTTP `/api/admin/agencies`, `/api/admin/settings/features`, `/api/auth/logout` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/ai/chatbot` · [source](<../../src/app/admin/ai/chatbot/page.tsx>) | Scoped admin/staff · View or manage AI chatbot | `AdminAccessNotice`, `AdminWhatsappAiConsole`, `AdminWhatsappAiLockedScreen` | `session/RBAC`, `whatsapp-ai/errors`, `whatsapp-ai/whatsapp-inbox-service`. HTTP `/api/whatsapp/ai/simulate`, `/api/whatsapp/automations`, `/api/admin/settings/features` and related calls | Preserve. Verify lock, content and narrow layout. |
| `/admin/ai/property-matching` · [source](<../../src/app/admin/ai/property-matching/page.tsx>) | Scoped admin/staff · View or manage AI property matching | `AdminAccessNotice`, `AdminWhatsappAiConsole`, `AdminWhatsappAiLockedScreen` | `session/RBAC`, `whatsapp-ai/errors`, `whatsapp-ai/whatsapp-inbox-service`. HTTP `/api/whatsapp/ai/simulate`, `/api/whatsapp/automations`, `/api/admin/settings/features` and related calls | Preserve. Verify lock, content and narrow layout. |
| `/admin/analytics/market-intelligence` · [source](<../../src/app/admin/analytics/market-intelligence/page.tsx>) | Scoped admin/staff · View or manage analytics market intelligence | `AdminAccessNotice`, `AdminMarketIntelligenceConsole`, `AdminMarketIntelligenceLockedScreen` | `session/RBAC`, `market-intelligence/errors`, `market-intelligence/rollout-gate`, `market-intelligence/snapshot-and-trends-service`. HTTP `/api/admin/analytics/market-intelligence`, `/api/admin/analytics/market-intelligence/snapshots`, `/api/admin/settings/features` and related calls | Preserve. Verify chart and numeric layout. |
| `/admin/audit-logs` · [source](<../../src/app/admin/audit-logs/page.tsx>) | Scoped admin/staff · View or manage audit logs | `AdminAccessNotice`, `AdminShell`, `AuditLogConsole` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/automation/whatsapp` · [source](<../../src/app/admin/automation/whatsapp/page.tsx>) | Scoped admin/staff · View or manage automation WhatsApp | `AdminAccessNotice`, `AdminWhatsappAiConsole`, `AdminWhatsappAiLockedScreen` | `session/RBAC`, `whatsapp-ai/errors`, `whatsapp-ai/whatsapp-inbox-service`. HTTP `/api/whatsapp/ai/simulate`, `/api/whatsapp/automations`, `/api/admin/settings/features` and related calls | Preserve. Verify lock, content and narrow layout. |
| `/admin/billing/plans/[id]` · [source](<../../src/app/admin/billing/plans/[id]/page.tsx>) | Scoped admin/staff · View billing plans record | `AdminAccessNotice`, `AdminBillingPlansConsole`, `AdminMonetizationLockedScreen` | `session/RBAC`, `billing/errors`, `billing/plan-service`. HTTP `/api/admin/billing/plans`, `/api/admin/billing/plans/[param]`, `/api/admin/billing/plans/[param]/versions` and related calls | Preserve. Verify lock, content and narrow layout. |
| `/admin/billing/plans/new` · [source](<../../src/app/admin/billing/plans/new/page.tsx>) | Scoped admin/staff · Create billing plans record | `AdminAccessNotice`, `AdminBillingPlansConsole`, `AdminMonetizationLockedScreen` | `session/RBAC`, `billing/errors`, `billing/plan-service`. HTTP `/api/admin/billing/plans`, `/api/admin/billing/plans/[param]`, `/api/admin/billing/plans/[param]/versions` and related calls | Preserve. Verify form labels, recovery and reflow. |
| `/admin/billing/plans` · [source](<../../src/app/admin/billing/plans/page.tsx>) | Scoped admin/staff · View or manage billing plans | `AdminAccessNotice`, `AdminBillingPlansConsole`, `AdminMonetizationLockedScreen` | `session/RBAC`, `billing/errors`, `billing/plan-service`. HTTP `/api/admin/billing/plans`, `/api/admin/billing/plans/[param]`, `/api/admin/billing/plans/[param]/versions` and related calls | Preserve. Verify lock, content and narrow layout. |
| `/admin/cms` · [source](<../../src/app/admin/cms/page.tsx>) | Scoped admin/staff · CMS entry and website management handoff | `AdminAccessNotice`, `CmsConsole` | `session/RBAC`. HTTP `/api/admin/cms/pages/[param]`, `/api/admin/cms/pages`, `/api/admin/cms/pages/[param]/publish` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/content/blog/[id]` · [source](<../../src/app/admin/content/blog/[id]/page.tsx>) | Scoped admin/staff · View content blog record | `AdminAccessNotice`, `AdminShell`, `EditorialContentStudio` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/content/blog/new` · [source](<../../src/app/admin/content/blog/new/page.tsx>) | Scoped admin/staff · Create content blog record | `AdminAccessNotice`, `AdminShell`, `EditorialContentStudio` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify form labels, recovery and reflow. |
| `/admin/content/blog` · [source](<../../src/app/admin/content/blog/page.tsx>) | Scoped admin/staff · View or manage content blog | `AdminAccessNotice`, `AdminShell`, `EditorialContentStudio` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/content/categories` · [source](<../../src/app/admin/content/categories/page.tsx>) | Scoped admin/staff · View or manage content categories | `AdminAccessNotice`, `AdminShell`, `EditorialContentStudio` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/content/tags` · [source](<../../src/app/admin/content/tags/page.tsx>) | Scoped admin/staff · View or manage content tags | `AdminAccessNotice`, `AdminShell`, `EditorialContentStudio` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/crm/settings` · [source](<../../src/app/admin/crm/settings/page.tsx>) | Scoped admin/staff · View or manage CRM settings | `AdminCrmSettingsConsole` | `session/RBAC`, `crm/settings-service`, `crm/whatsapp`. HTTP `/api/admin/crm/settings`, `/api/admin/settings/features`, `/api/auth/logout` | Preserve. Verify form labels, recovery and reflow. |
| `/admin/developers` · [source](<../../src/app/admin/developers/page.tsx>) | Scoped admin/staff · View or manage developers | `AdminAccessNotice`, `AdminDevelopersConsole`, `AdminProjectRolloutLockedScreen` | `session/RBAC`. HTTP `/api/admin/developers`, `/api/admin/developers/[param]`, `/api/admin/settings/features` and related calls | Preserve. Verify lock, content and narrow layout. |
| `/admin/enquiries` · [source](<../../src/app/admin/enquiries/page.tsx>) | Scoped admin/staff · View or manage enquiries | `AdminAccessNotice`, `AdminCrmWorkspace` | `session/RBAC`, `crm/admin-service`. HTTP `/api/admin/crm`, `/api/admin/settings/features`, `/api/auth/logout` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/home-loans/applications/[id]` · [source](<../../src/app/admin/home-loans/applications/[id]/page.tsx>) | Scoped admin/staff · View home loans applications record | `AdminAccessNotice`, `AdminHomeLoanApplicationDetailConsole`, `AdminHomeLoansLockedScreen` | `session/RBAC`, `home-loans/application-service`, `home-loans/catalog-service`, `home-loans/errors`. HTTP `/api/admin/home-loans/partners`, `/api/admin/home-loans/products`, `/api/admin/home-loans/products/[param]` and related calls | Preserve. Verify lock, content and narrow layout. |
| `/admin/home-loans/applications` · [source](<../../src/app/admin/home-loans/applications/page.tsx>) | Scoped admin/staff · View or manage home loans applications | `AdminAccessNotice`, `AdminHomeLoansApplicationsConsole`, `AdminHomeLoansLockedScreen` | `session/RBAC`, `home-loans/application-service`, `home-loans/errors`. HTTP `/api/admin/home-loans/partners`, `/api/admin/home-loans/products`, `/api/admin/home-loans/products/[param]` and related calls | Preserve. Verify lock, content and narrow layout. |
| `/admin/home-loans` · [source](<../../src/app/admin/home-loans/page.tsx>) | Scoped admin/staff · View or manage home loans | `AdminAccessNotice`, `AdminHomeLoansOverview`, `AdminHomeLoansLockedScreen` | `session/RBAC`, `home-loans/application-service`, `home-loans/errors`. HTTP `/api/admin/home-loans/partners`, `/api/admin/home-loans/products`, `/api/admin/home-loans/products/[param]` and related calls | Preserve. Verify lock, content and narrow layout. |
| `/admin/home-loans/partners` · [source](<../../src/app/admin/home-loans/partners/page.tsx>) | Scoped admin/staff · View or manage home loans partners | `AdminAccessNotice`, `AdminHomeLoansPartnersConsole`, `AdminHomeLoansLockedScreen` | `session/RBAC`, `home-loans/catalog-service`, `home-loans/errors`. HTTP `/api/admin/home-loans/partners`, `/api/admin/home-loans/products`, `/api/admin/home-loans/products/[param]` and related calls | Preserve. Verify lock, content and narrow layout. |
| `/admin/home-loans/products` · [source](<../../src/app/admin/home-loans/products/page.tsx>) | Scoped admin/staff · View or manage home loans products | `AdminAccessNotice`, `AdminHomeLoansProductsConsole`, `AdminHomeLoansLockedScreen` | `session/RBAC`, `home-loans/catalog-service`, `home-loans/errors`. HTTP `/api/admin/home-loans/partners`, `/api/admin/home-loans/products`, `/api/admin/home-loans/products/[param]` and related calls | Preserve. Verify lock, content and narrow layout. |
| `/admin/leads/captured` · [source](<../../src/app/admin/leads/captured/page.tsx>) | Scoped admin/staff · Review captured account interest | `AdminShell`, `ProspectWorkspace` | `session/RBAC`, `accounts/leads`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/leads` · [source](<../../src/app/admin/leads/page.tsx>) | Scoped admin/staff · View or manage leads | `AdminCrmWorkspace` | `session/RBAC`, `crm/admin-service`. HTTP `/api/admin/crm`, `/api/admin/settings/features`, `/api/auth/logout` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/locations` · [source](<../../src/app/admin/locations/page.tsx>) | Scoped admin/staff · View or manage locations | `AdminAccessNotice`, `LocationsConsole` | `session/RBAC`. HTTP `/api/admin/locations`, `/api/admin/locations/imports`, `/api/admin/locations/[param]/[param]` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/media` · [source](<../../src/app/admin/media/page.tsx>) | Scoped admin/staff · View or manage media | `AdminAccessNotice`, `AdminShell`, `MediaLibraryWorkspace` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/notifications/delivery-logs` · [source](<../../src/app/admin/notifications/delivery-logs/page.tsx>) | Scoped admin/staff · View or manage notifications delivery logs | `AdminAccessNotice`, `AdminNotificationsWorkspace`, `AdminShell` | `session/RBAC`. HTTP `/api/admin/notifications/overview`, `/api/admin/notifications/templates`, `/api/admin/notifications/delivery-logs` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/notifications` · [source](<../../src/app/admin/notifications/page.tsx>) | Scoped admin/staff · View or manage notifications | `AdminAccessNotice`, `AdminNotificationsWorkspace`, `AdminShell` | `session/RBAC`. HTTP `/api/admin/notifications/overview`, `/api/admin/notifications/templates`, `/api/admin/notifications/delivery-logs` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/notifications/queue` · [source](<../../src/app/admin/notifications/queue/page.tsx>) | Scoped admin/staff · View or manage notifications queue | `AdminAccessNotice`, `AdminNotificationsWorkspace`, `AdminShell` | `session/RBAC`. HTTP `/api/admin/notifications/overview`, `/api/admin/notifications/templates`, `/api/admin/notifications/delivery-logs` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/notifications/templates` · [source](<../../src/app/admin/notifications/templates/page.tsx>) | Scoped admin/staff · View or manage notifications templates | `AdminAccessNotice`, `AdminNotificationsWorkspace`, `AdminShell` | `session/RBAC`. HTTP `/api/admin/notifications/overview`, `/api/admin/notifications/templates`, `/api/admin/notifications/delivery-logs` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin` · [source](<../../src/app/admin/page.tsx>) | Scoped admin/staff · Console overview and operational handoffs | `AdminAccessNotice`, `AdminEmptyState`, `AdminKpiCard` | `session/RBAC`, `MongoDB adapter`, `features/service`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/payments` · [source](<../../src/app/admin/payments/page.tsx>) | Scoped admin/staff · View or manage payments | `AdminAccessNotice`, `AdminMonetizationLockedScreen`, `AdminPaymentsConsole` | `session/RBAC`, `billing/checkout-and-subscription`, `billing/errors`, `billing/plan-service`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/billing/payments` and related calls | Preserve. Verify lock, content and narrow layout. |
| `/admin/projects/[id]/edit` · [source](<../../src/app/admin/projects/[id]/edit/page.tsx>) | Scoped admin/staff · Edit a project | `AdminAccessNotice`, `AdminProjectEditor`, `AdminProjectRolloutLockedScreen` | `session/RBAC`. HTTP `/api/admin/developers`, `/api/locations/cities`, `/api/locations/localities` and related calls | Preserve. Verify form labels, recovery and reflow. |
| `/admin/projects/[id]/preview` · [source](<../../src/app/admin/projects/[id]/preview/page.tsx>) | Scoped admin/staff · Preview a project | `AdminAccessNotice`, `AdminProjectRolloutLockedScreen`, `ProjectDetailClient` | `session/RBAC`, `projects/admin-service`, `properties/errors`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/enquiries` | Preserve. Verify preview access and reflow. |
| `/admin/projects/new` · [source](<../../src/app/admin/projects/new/page.tsx>) | Scoped admin/staff · Create a project | `AdminAccessNotice`, `AdminProjectEditor`, `AdminProjectRolloutLockedScreen` | `session/RBAC`. HTTP `/api/admin/developers`, `/api/locations/cities`, `/api/locations/localities` and related calls | Preserve. Verify form labels, recovery and reflow. |
| `/admin/projects` · [source](<../../src/app/admin/projects/page.tsx>) | Scoped admin/staff · View or manage projects | `AdminAccessNotice`, `AdminProjectRolloutLockedScreen`, `AdminProjectsConsole` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/projects` | Preserve. Verify lock, content and narrow layout. |
| `/admin/properties/[id]/edit` · [source](<../../src/app/admin/properties/[id]/edit/page.tsx>) | Scoped admin/staff · Edit a property listing | `AdminAccessNotice`, `AdminShell`, `PropertyPostingWizard` | `session/RBAC`, `MongoDB adapter`, `cms/service`, `locations/service`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify form labels, recovery and reflow. |
| `/admin/properties/[id]` · [source](<../../src/app/admin/properties/[id]/page.tsx>) | Scoped admin/staff · View property details | `ListingDocumentationPanel`, `PropertyListingPaymentPanel`, `AdminAccessNotice` | `session/RBAC`, `properties/admin-detail-service`, `properties/errors`. HTTP `/api/media/private/[param]`, `/api/admin/settings/features`, `/api/auth/logout` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/properties/[id]/preview` · [source](<../../src/app/admin/properties/[id]/preview/page.tsx>) | Scoped admin/staff · Preview a property listing | `AdminAccessNotice`, `AdminShell`, `PropertyDetailView` | `session/RBAC`, `MongoDB adapter`, `cms/service`, `properties/detail-service`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify preview access and reflow. |
| `/admin/properties/categories` · [source](<../../src/app/admin/properties/categories/page.tsx>) | Scoped admin/staff · View or manage properties categories | `AdminAccessNotice`, `TaxonomyCategoriesConsole` | `session/RBAC`. HTTP `/api/admin/taxonomy/categories`, `/api/admin/taxonomy/types`, `/api/admin/taxonomy/purposes` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/properties/field-configurations` · [source](<../../src/app/admin/properties/field-configurations/page.tsx>) | Scoped admin/staff · View or manage properties field configurations | `AdminAccessNotice`, `FieldConfigurationsConsole` | `session/RBAC`. HTTP `/api/admin/taxonomy/fields/configurations/[param]`, `/api/admin/taxonomy/categories`, `/api/admin/taxonomy/types` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/properties/new` · [source](<../../src/app/admin/properties/new/page.tsx>) | Scoped admin/staff · Create a property listing | `AdminAccessNotice`, `AdminShell`, `PropertyPostingWizard` | `session/RBAC`, `MongoDB adapter`, `cms/service`, `locations/service`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify form labels, recovery and reflow. |
| `/admin/properties` · [source](<../../src/app/admin/properties/page.tsx>) | Scoped admin/staff · View or manage properties | `AdminAccessNotice`, `AdminPropertiesConsole` | `session/RBAC`. HTTP `/api/admin/properties`, `/api/admin/properties/[param]`, `/api/admin/properties/[param]/status` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/properties/pending` · [source](<../../src/app/admin/properties/pending/page.tsx>) | Scoped admin/staff · View or manage properties pending | `AdminAccessNotice`, `AdminPropertiesConsole`, `AdminShell` | `session/RBAC`. HTTP `/api/admin/properties`, `/api/admin/properties/[param]`, `/api/admin/properties/[param]/status` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/properties/settings` · [source](<../../src/app/admin/properties/settings/page.tsx>) | Scoped admin/staff · View or manage properties settings | `AdminAccessNotice`, `AdminPostingSettingsConsole`, `AdminShell` | `session/RBAC`, `properties/posting-service`. HTTP `/api/admin/properties/settings`, `/api/admin/settings/features`, `/api/auth/logout` and related calls | Preserve. Verify form labels, recovery and reflow. |
| `/admin/rentals/agreements` · [source](<../../src/app/admin/rentals/agreements/page.tsx>) | Scoped admin/staff · View or manage rentals agreements | `AdminAccessNotice`, `AdminRentalsConsole`, `AdminRentalsLockedScreen` | `session/RBAC`, `rentals/errors`, `rentals/rental-service`. HTTP `/api/admin/settings/features`, `/api/auth/logout` | Preserve. Verify lock, content and narrow layout. |
| `/admin/rentals/maintenance` · [source](<../../src/app/admin/rentals/maintenance/page.tsx>) | Scoped admin/staff · View or manage rentals maintenance | `AdminAccessNotice`, `AdminRentalsConsole`, `AdminRentalsLockedScreen` | `session/RBAC`, `rentals/errors`, `rentals/rental-service`. HTTP `/api/admin/settings/features`, `/api/auth/logout` | Preserve. Verify lock, content and narrow layout. |
| `/admin/rentals` · [source](<../../src/app/admin/rentals/page.tsx>) | Scoped admin/staff · View or manage rentals | `AdminAccessNotice`, `AdminRentalsConsole`, `AdminRentalsLockedScreen` | `session/RBAC`, `rentals/errors`, `rentals/rental-service`. HTTP `/api/admin/settings/features`, `/api/auth/logout` | Preserve. Verify lock, content and narrow layout. |
| `/admin/rentals/tenancies` · [source](<../../src/app/admin/rentals/tenancies/page.tsx>) | Scoped admin/staff · View or manage rentals tenancies | `AdminAccessNotice`, `AdminRentalsConsole`, `AdminRentalsLockedScreen` | `session/RBAC`, `rentals/errors`, `rentals/rental-service`. HTTP `/api/admin/settings/features`, `/api/auth/logout` | Preserve. Verify lock, content and narrow layout. |
| `/admin/search/filters` · [source](<../../src/app/admin/search/filters/page.tsx>) | Scoped admin/staff · View or manage search filters | `AdminAccessNotice`, `SearchFiltersConsole` | `session/RBAC`, `taxonomy/service`, `taxonomy/seed-data`. HTTP `/api/admin/search/filters`, `/api/admin/search/filters/publish`, `/api/admin/search/presets` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/seo` · [source](<../../src/app/admin/seo/page.tsx>) | Scoped admin/staff · View or manage SEO | `AdminAccessNotice`, `AdminSeoWorkspace` | `session/RBAC`. HTTP `/api/admin/seo/overview`, `/api/admin/seo/settings`, `/api/admin/seo/locations` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/settings/features` · [source](<../../src/app/admin/settings/features/page.tsx>) | Scoped admin/staff · Review and manage feature availability | `AdminAccessNotice`, `AdminShell`, `FeatureManagementConsole` | `session/RBAC`, `features/service`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/settings/listing-pricing` · [source](<../../src/app/admin/settings/listing-pricing/page.tsx>) | Scoped admin/staff · Manage listing pricing settings | `AdminShell`, `ListingPricingEditor` | `session/RBAC`, `listing-payments/admin`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/settings/media` · [source](<../../src/app/admin/settings/media/page.tsx>) | Scoped admin/staff · Manage media settings | `AdminAccessNotice`, `AdminShell`, `MediaSettingsConsole` | `session/RBAC`, `media/providers`, `media/service`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/settings/notifications` · [source](<../../src/app/admin/settings/notifications/page.tsx>) | Scoped admin/staff · Manage notifications settings | `AdminAccessNotice`, `AdminNotificationsWorkspace`, `AdminShell` | `session/RBAC`. HTTP `/api/admin/notifications/overview`, `/api/admin/notifications/templates`, `/api/admin/notifications/delivery-logs` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/settings/stamp-duty-rules/manage` · [source](<../../src/app/admin/settings/stamp-duty-rules/manage/page.tsx>) | Scoped admin/staff · Manage stamp duty rules | `AdminAccessNotice`, `AdminShell`, `AdminStampDutyRolloutLockedScreen` | `session/RBAC`, `calculators/stamp-duty-service`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify form labels, recovery and reflow. |
| `/admin/settings/stamp-duty-rules` · [source](<../../src/app/admin/settings/stamp-duty-rules/page.tsx>) | Scoped admin/staff · Manage stamp duty rules settings | `AdminAccessNotice`, `AdminShell` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/site-visits` · [source](<../../src/app/admin/site-visits/page.tsx>) | Scoped admin/staff · View or manage site visits | `AdminCrmWorkspace` | `session/RBAC`, `crm/admin-service`. HTTP `/api/admin/crm`, `/api/admin/settings/features`, `/api/auth/logout` | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/societies/[id]/edit` · [source](<../../src/app/admin/societies/[id]/edit/page.tsx>) | Scoped admin/staff · Edit a society record | `AdminAccessNotice`, `AdminShell`, `AdminSocietyEditor` | `session/RBAC`, `societies/service`, `properties/errors`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify form labels, recovery and reflow. |
| `/admin/societies/[id]/preview` · [source](<../../src/app/admin/societies/[id]/preview/page.tsx>) | Scoped admin/staff · Preview a society record | `AdminAccessNotice`, `AdminSocietyRolloutLockedScreen`, `SocietyDetailView` | `session/RBAC`, `societies/service`, `properties/errors`. HTTP `/api/admin/settings/features`, `/api/auth/logout` | Preserve. Verify preview access and reflow. |
| `/admin/societies/new` · [source](<../../src/app/admin/societies/new/page.tsx>) | Scoped admin/staff · Create a society record | `AdminAccessNotice`, `AdminShell`, `AdminSocietyEditor` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify form labels, recovery and reflow. |
| `/admin/societies` · [source](<../../src/app/admin/societies/page.tsx>) | Scoped admin/staff · View or manage societies | `AdminAccessNotice`, `AdminShell`, `AdminSocietiesConsole` | `session/RBAC`, `societies/service`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify lock, content and narrow layout. |
| `/admin/subscriptions` · [source](<../../src/app/admin/subscriptions/page.tsx>) | Scoped admin/staff · View or manage subscriptions | `AdminAccessNotice`, `AdminMonetizationLockedScreen`, `AdminSubscriptionsConsole` | `session/RBAC`, `billing/checkout-and-subscription`, `billing/errors`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/billing/subscriptions` and related calls | Preserve. Verify lock, content and narrow layout. |
| `/admin/support/tickets` · [source](<../../src/app/admin/support/tickets/page.tsx>) | Scoped admin/staff · View or manage support tickets | `AdminAccessNotice`, `AdminShell`, `AdminSupportTicketsConsole` | `session/RBAC`, `support/service`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/system/performance` · [source](<../../src/app/admin/system/performance/page.tsx>) | Scoped admin/staff · Review web performance telemetry | `AdminAccessNotice`, `AdminPerformanceWorkspace` | `session/RBAC`. HTTP `/api/admin/system/performance`, `/api/admin/settings/features`, `/api/auth/logout` | Preserve. Verify chart and numeric layout. |
| `/admin/users/[id]` · [source](<../../src/app/admin/users/[id]/page.tsx>) | Scoped admin/staff · View users record | `AdminAccessNotice`, `AdminShell`, `AdminUserDetail` | `session/RBAC`, `admin/users-service`, `auth/auth-errors`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/users/brokers` · [source](<../../src/app/admin/users/brokers/page.tsx>) | Scoped admin/staff · View or manage users brokers | `AdminAccessNotice`, `AdminBrokersConsole`, `AdminShell` | `session/RBAC`, `broker/admin-service`. HTTP `/api/admin/users/brokers`, `/api/admin/verifications/[param]`, `/api/admin/settings/features` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/users/owners` · [source](<../../src/app/admin/users/owners/page.tsx>) | Scoped admin/staff · View or manage users owners | `AdminAccessNotice`, `AdminOwnersConsole`, `AdminShell` | `session/RBAC`, `features/service`. HTTP `/api/admin/users/owners`, `/api/admin/users/owners/[param]/status`, `/api/admin/settings/features` and related calls | Preserve. Verify lock, content and narrow layout. |
| `/admin/users` · [source](<../../src/app/admin/users/page.tsx>) | Scoped admin/staff · View or manage users | `AdminAccessNotice`, `AdminShell`, `AdminUsersConsole` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/verifications` · [source](<../../src/app/admin/verifications/page.tsx>) | Scoped admin/staff · View or manage verifications | `AdminAccessNotice`, `AdminShell`, `BusinessVerificationConsole` | `session/RBAC`, `admin/users-service`, `features/service`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify lock, content and narrow layout. |
| `/admin/website/branding` · [source](<../../src/app/admin/website/branding/page.tsx>) | Scoped admin/staff · Configure branding content | `AdminAccessNotice`, `AdminShell`, `BrandingStudio` | `session/RBAC`, `cms/service`, `media/service`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/website/broker-dashboard` · [source](<../../src/app/admin/website/broker-dashboard/page.tsx>) | Scoped admin/staff · Configure broker dashboard content | `AdminAccessNotice`, `AdminShell`, `BrokerDashboardCmsEditor` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/website/contact-advertiser` · [source](<../../src/app/admin/website/contact-advertiser/page.tsx>) | Scoped admin/staff · Configure contact advertiser content | `AdminAccessNotice`, `AdminShell`, `CrmCmsEditor` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/website/enquiries` · [source](<../../src/app/admin/website/enquiries/page.tsx>) | Scoped admin/staff · Configure enquiries content | `AdminAccessNotice`, `AdminShell`, `CrmCmsEditor` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/website/lead-dashboard` · [source](<../../src/app/admin/website/lead-dashboard/page.tsx>) | Scoped admin/staff · Configure lead dashboard content | `AdminAccessNotice`, `AdminShell`, `CrmCmsEditor` | `session/RBAC`, `features/service`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify lock, content and narrow layout. |
| `/admin/website/notifications` · [source](<../../src/app/admin/website/notifications/page.tsx>) | Scoped admin/staff · Configure notifications content | `AdminAccessNotice`, `AdminNotificationsWorkspace`, `AdminShell` | `session/RBAC`. HTTP `/api/admin/notifications/overview`, `/api/admin/notifications/templates`, `/api/admin/notifications/delivery-logs` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/website/owner-dashboard` · [source](<../../src/app/admin/website/owner-dashboard/page.tsx>) | Scoped admin/staff · Configure owner dashboard content | `AdminAccessNotice`, `AdminShell`, `OwnerDashboardCmsEditor` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/website` · [source](<../../src/app/admin/website/page.tsx>) | Scoped admin/staff · Website publishing and configuration | `AdminAccessNotice`, `AdminEmptyState`, `AdminKpiCard` | `session/RBAC`, `MongoDB adapter`, `features/service`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/website/pages/[id]` · [source](<../../src/app/admin/website/pages/[id]/page.tsx>) | Scoped admin/staff · View website pages record | `AdminAccessNotice`, `AdminShell`, `PageBuilderStudio` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/website/pages/new` · [source](<../../src/app/admin/website/pages/new/page.tsx>) | Scoped admin/staff · Create website pages record | `AdminAccessNotice`, `AdminShell`, `PageBuilderStudio` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify form labels, recovery and reflow. |
| `/admin/website/pages` · [source](<../../src/app/admin/website/pages/page.tsx>) | Scoped admin/staff · Configure pages content | `AdminAccessNotice`, `AdminShell`, `PageBuilderStudio` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/website/post-property` · [source](<../../src/app/admin/website/post-property/page.tsx>) | Scoped admin/staff · Configure post property content | `AdminAccessNotice`, `AdminShell`, `PostPropertyCmsEditor` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/website/property-details` · [source](<../../src/app/admin/website/property-details/page.tsx>) | Scoped admin/staff · Configure property details content | `AdminAccessNotice`, `AdminShell`, `PropertyDetailCmsEditor` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/website/property-results` · [source](<../../src/app/admin/website/property-results/page.tsx>) | Scoped admin/staff · Configure property results content | `AdminAccessNotice`, `AdminShell`, `SearchPageCmsEditor` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/website/search` · [source](<../../src/app/admin/website/search/page.tsx>) | Scoped admin/staff · Configure search content | `AdminAccessNotice`, `AdminShell`, `SearchPageCmsEditor` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/website/seo` · [source](<../../src/app/admin/website/seo/page.tsx>) | Scoped admin/staff · Configure SEO content | `AdminAccessNotice`, `AdminSeoWorkspace` | `session/RBAC`. HTTP `/api/admin/seo/overview`, `/api/admin/seo/settings`, `/api/admin/seo/locations` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |
| `/admin/website/site-visits` · [source](<../../src/app/admin/website/site-visits/page.tsx>) | Scoped admin/staff · Configure site visits content | `AdminAccessNotice`, `AdminShell`, `CrmCmsEditor` | `session/RBAC`. HTTP `/api/admin/settings/features`, `/api/auth/logout`, `/api/admin/command-search` and related calls | Preserve. Verify navigation, tables or cards at narrow widths. |


## Non-screen and framework routes

The grouped handler register below is a source index and useful for regression mapping. The method labels come from named exports. App-generated method behavior and authorization depend on the handler and Next.js runtime. API routes have no viewport treatment. Preserve current scope and response contracts.

| Handler family | Count | Handler family | Count |
| --- | ---: | --- | ---: |
| `.well-known` | 2 | `account` | 24 |
| `admin` | 130 | `ads` | 2 |
| `auth` | 9 | `billing` | 10 |
| `broker` | 25 | `builder` | 18 |
| `buyer` | 2 | `calculators` | 1 |
| `crm` | 1 | `developers` | 2 |
| `enquiries` | 1 | `health` | 1 |
| `home-loans` | 5 | `listing-batches` | 3 |
| `listing-pricing` | 1 | `localities` | 1 |
| `locations` | 7 | `maps` | 1 |
| `market-intelligence` | 5 | `media` | 14 |
| `mobile` | 6 | `monitoring` | 1 |
| `notifications` | 5 | `owner` | 10 |
| `payments` | 6 | `projects` | 2 |
| `properties` | 6 | `property-assets` | 1 |
| `property-media` | 1 | `protected-property-file` | 1 |
| `public` | 1 | `rentals` | 11 |
| `search` | 3 | `security` | 1 |
| `societies` | 2 | `support` | 2 |
| `taxonomy` | 4 | `webhooks` | 5 |
| `website` | 3 | `whatsapp` | 6 |

<details>
<summary>Exact handler paths and exported HTTP methods</summary>

#### .well-known

- `/.well-known/apple-app-site-association` · GET
- `/.well-known/assetlinks.json` · GET

#### account

- `/api/account/activity` · POST
- `/api/account/broker-application` · POST
- `/api/account/business-verification` · POST
- `/api/account/deactivate` · POST
- `/api/account/email` · POST
- `/api/account/password` · PUT
- `/api/account/phone/save` · POST
- `/api/account/phone/send` · POST
- `/api/account/phone/verify` · POST
- `/api/account/preferences` · PUT
- `/api/account/privacy` · GET
- `/api/account/profile` · GET, PUT
- `/api/account/properties/[id]/listing-entitlement` · GET
- `/api/account/properties/[id]` · GET, PATCH
- `/api/account/properties/[id]/status` · PATCH
- `/api/account/properties` · GET, POST
- `/api/account/property-locations` · POST
- `/api/account/role` · POST
- `/api/account/saved-properties/[propertyId]` · DELETE
- `/api/account/saved-properties` · GET, POST
- `/api/account/saved-searches/[id]` · PATCH, DELETE
- `/api/account/saved-searches` · GET, POST
- `/api/account/sessions/[sessionId]` · DELETE
- `/api/account/sessions` · GET

#### admin

- `/api/admin/advertisements/campaigns/[id]` · PATCH
- `/api/admin/advertisements/campaigns` · GET, POST
- `/api/admin/advertisements/slots` · GET, POST
- `/api/admin/agencies/[id]` · GET
- `/api/admin/agencies/[id]/status` · PATCH
- `/api/admin/agencies` · GET
- `/api/admin/analytics/market-intelligence/import` · POST
- `/api/admin/analytics/market-intelligence/jobs` · GET
- `/api/admin/analytics/market-intelligence` · GET
- `/api/admin/analytics/market-intelligence/snapshots` · GET, POST
- `/api/admin/automation/whatsapp/overview` · GET
- `/api/admin/billing/payments` · GET
- `/api/admin/billing/plans/[id]` · GET, PATCH
- `/api/admin/billing/plans/[id]/versions` · POST
- `/api/admin/billing/plans` · GET, POST
- `/api/admin/billing/reconciliation` · GET
- `/api/admin/billing/refunds` · POST
- `/api/admin/billing/settings` · GET, PUT
- `/api/admin/billing/subscriptions/[id]/status` · POST
- `/api/admin/billing/subscriptions` · GET
- `/api/admin/cms/audit-logs` · GET
- `/api/admin/cms/media` · GET, POST
- `/api/admin/cms/navigation/[placement]/publish` · POST
- `/api/admin/cms/navigation` · GET, PUT
- `/api/admin/cms/pages/[pageId]/publish` · POST
- `/api/admin/cms/pages/[pageId]/revisions/[revisionId]/restore` · POST
- `/api/admin/cms/pages/[pageId]/revisions` · GET
- `/api/admin/cms/pages/[pageId]` · GET, PUT
- `/api/admin/cms/pages/[pageId]/unpublish` · POST
- `/api/admin/cms/pages` · GET, POST
- `/api/admin/cms/redirects` · GET, POST, DELETE
- `/api/admin/cms/settings/publish` · POST
- `/api/admin/cms/settings` · GET, PUT
- `/api/admin/command-search` · GET
- `/api/admin/content/articles/[id]` · GET, PUT
- `/api/admin/content/articles` · GET, POST
- `/api/admin/content/categories` · POST
- `/api/admin/content/faqs` · GET, POST
- `/api/admin/content/tags` · POST
- `/api/admin/crm` · GET, POST
- `/api/admin/crm/settings` · GET, PUT
- `/api/admin/developers/[id]` · GET, PATCH, DELETE
- `/api/admin/developers` · GET, POST
- `/api/admin/home-loans/applications/[id]/refer` · POST
- `/api/admin/home-loans/applications/[id]` · GET, PATCH
- `/api/admin/home-loans/applications` · GET
- `/api/admin/home-loans/partners/[id]` · PATCH
- `/api/admin/home-loans/partners` · GET, POST
- `/api/admin/home-loans/products/[id]` · PATCH
- `/api/admin/home-loans/products` · GET, POST
- `/api/admin/home-loans/reports` · GET
- `/api/admin/listing-payments/reconcile` · POST
- `/api/admin/listing-pricing` · GET, PATCH
- `/api/admin/locations/[level]/[id]` · PUT, PATCH, DELETE
- `/api/admin/locations/imports` · GET
- `/api/admin/locations` · GET, POST
- `/api/admin/media/overview` · GET, POST
- `/api/admin/media/settings` · GET, PUT
- `/api/admin/notifications/delivery-logs` · GET
- `/api/admin/notifications/overview` · GET, POST
- `/api/admin/notifications/queue` · GET, POST
- `/api/admin/notifications/templates/[templateId]` · PUT, POST
- `/api/admin/notifications/templates` · GET
- `/api/admin/projects/[id]/configurations` · POST, PATCH
- `/api/admin/projects/[id]/construction-updates` · POST
- `/api/admin/projects/[id]/floor-plans` · POST, DELETE
- `/api/admin/projects/[id]/media` · POST, DELETE
- `/api/admin/projects/[id]/phases` · POST, PATCH
- `/api/admin/projects/[id]/rera` · PUT
- `/api/admin/projects/[id]` · GET, PATCH
- `/api/admin/projects/[id]/status` · PATCH
- `/api/admin/projects/[id]/towers` · POST, PATCH
- `/api/admin/projects/[id]/units` · POST
- `/api/admin/projects` · GET, POST
- `/api/admin/properties/[id]/media/[mediaId]` · PATCH
- `/api/admin/properties/[id]/revision` · PATCH
- `/api/admin/properties/[id]` · GET, PATCH
- `/api/admin/properties/[id]/status` · PATCH
- `/api/admin/properties/bulk` · POST
- `/api/admin/properties/export` · GET
- `/api/admin/properties/import` · POST
- `/api/admin/properties/import/template` · GET
- `/api/admin/properties` · GET
- `/api/admin/properties/settings` · GET, PUT
- `/api/admin/prospects/[id]` · GET, PATCH
- `/api/admin/prospects` · GET
- `/api/admin/rentals/overview` · GET
- `/api/admin/rentals/vendors` · GET, POST
- `/api/admin/search/filters/publish` · POST
- `/api/admin/search/filters` · GET, PUT
- `/api/admin/search/presets/[id]` · PATCH, DELETE
- `/api/admin/search/presets` · GET, POST
- `/api/admin/security/mfa-status` · GET
- `/api/admin/seo/locations` · GET, POST
- `/api/admin/seo/overview` · GET
- `/api/admin/seo/redirects` · GET, POST, DELETE
- `/api/admin/seo/settings` · GET, PUT, POST
- `/api/admin/settings/features` · GET, PATCH
- `/api/admin/settings/notifications` · GET, PUT
- `/api/admin/societies/[id]/properties` · POST, DELETE
- `/api/admin/societies/[id]` · GET, PATCH, DELETE
- `/api/admin/societies/[id]/status` · PATCH
- `/api/admin/societies` · GET, POST
- `/api/admin/stamp-duty-rules/[id]` · GET, PATCH
- `/api/admin/stamp-duty-rules/preview` · POST
- `/api/admin/stamp-duty-rules` · GET, POST
- `/api/admin/support/tickets` · GET, PATCH, POST
- `/api/admin/system/performance` · GET, POST
- `/api/admin/taxonomy/categories/[id]` · PUT, PATCH, DELETE
- `/api/admin/taxonomy/categories/reorder` · PUT
- `/api/admin/taxonomy/categories` · GET, POST
- `/api/admin/taxonomy/fields/configurations/[propertyTypeId]` · GET, PUT
- `/api/admin/taxonomy/fields/definitions/[id]` · PUT
- `/api/admin/taxonomy/fields/definitions` · GET, POST
- `/api/admin/taxonomy/fields/validate-preview` · POST
- `/api/admin/taxonomy/purposes/[id]` · PUT
- `/api/admin/taxonomy/purposes` · GET
- `/api/admin/taxonomy/types/[id]` · PUT, PATCH, DELETE
- `/api/admin/taxonomy/types/reorder` · PUT
- `/api/admin/taxonomy/types` · GET, POST
- `/api/admin/users/[id]/roles` · PUT
- `/api/admin/users/[id]` · GET
- `/api/admin/users/[id]/status` · PUT
- `/api/admin/users/brokers` · GET
- `/api/admin/users/owners/[id]/status` · PATCH
- `/api/admin/users/owners` · GET
- `/api/admin/users` · GET
- `/api/admin/verifications/[id]` · PUT
- `/api/admin/verifications` · GET
- `/api/admin/website/branding` · GET, PUT, POST

#### ads

- `/api/ads/eligible` · GET
- `/api/ads/events` · POST

#### auth

- `/api/auth/firebase-google` · POST
- `/api/auth/forgot-password` · POST
- `/api/auth/login` · POST
- `/api/auth/logout` · POST
- `/api/auth/register` · POST
- `/api/auth/resend-verification` · POST
- `/api/auth/reset-password` · POST
- `/api/auth/session` · GET
- `/api/auth/verify-email` · POST

#### billing

- `/api/billing/account` · GET
- `/api/billing/checkout` · POST
- `/api/billing/checkout/test-simulate` · POST
- `/api/billing/checkout/verify` · POST
- `/api/billing/invoices/[id]/pdf` · GET
- `/api/billing/invoices/[id]` · GET
- `/api/billing/plans` · GET
- `/api/billing/promotions` · POST
- `/api/billing/purchases/[id]` · GET
- `/api/billing/subscriptions/[id]/cancel` · POST

#### broker

- `/api/broker/agency/assignments` · GET, POST
- `/api/broker/agency/invitations/[invitationId]` · DELETE
- `/api/broker/agency/invitations/accept` · POST
- `/api/broker/agency/invitations` · GET, POST
- `/api/broker/agency/members/[memberId]` · PATCH
- `/api/broker/agency` · GET, POST, PUT
- `/api/broker/agency/team` · GET
- `/api/broker/analytics` · GET
- `/api/broker/crm-analytics` · GET
- `/api/broker/follow-ups` · GET
- `/api/broker/leads/[id]/follow-ups/[followUpId]` · PATCH
- `/api/broker/leads/[id]/follow-ups` · POST
- `/api/broker/leads/[id]/notes` · POST, PATCH
- `/api/broker/leads/[id]` · GET, PATCH
- `/api/broker/leads/[id]/site-visits` · POST
- `/api/broker/leads/bulk-assign` · POST
- `/api/broker/leads` · GET, PATCH
- `/api/broker/overview` · GET
- `/api/broker/profile` · GET, PUT
- `/api/broker/properties/[id]/documentation` · GET, PATCH
- `/api/broker/properties/[id]/listing-entitlement` · GET
- `/api/broker/properties/[id]` · GET
- `/api/broker/properties` · GET
- `/api/broker/settings` · GET, PUT
- `/api/broker/site-visits/[visitId]` · PATCH

#### builder

- `/api/builder/leads` · GET
- `/api/builder/overview` · GET
- `/api/builder/profile` · GET, PATCH
- `/api/builder/projects/[id]/configurations` · POST, PATCH
- `/api/builder/projects/[id]/construction-updates` · POST
- `/api/builder/projects/[id]/media` · POST, DELETE
- `/api/builder/projects/[id]/phases` · POST, PATCH
- `/api/builder/projects/[id]/rera` · PUT
- `/api/builder/projects/[id]` · GET, PATCH
- `/api/builder/projects/[id]/submit-review` · POST
- `/api/builder/projects/[id]/towers` · POST, PATCH
- `/api/builder/projects/[id]/units` · POST, PATCH
- `/api/builder/projects` · GET, POST
- `/api/builder/team/invitations/[invitationId]` · DELETE
- `/api/builder/team/invitations/accept` · POST
- `/api/builder/team/invitations` · POST
- `/api/builder/team/members/[memberId]` · PATCH
- `/api/builder/team` · GET

#### buyer

- `/api/buyer/enquiries` · GET
- `/api/buyer/site-visits/[visitId]` · PATCH

#### calculators

- `/api/calculators/stamp-duty/estimate` · GET, POST

#### crm

- `/api/crm/jobs/reminders` · GET, POST

#### developers

- `/api/developers/[slug]` · GET
- `/api/developers` · GET

#### enquiries

- `/api/enquiries` · POST

#### health

- `/api/health` · GET

#### home-loans

- `/api/home-loans/applications/[id]/consent-withdraw` · POST
- `/api/home-loans/applications/[id]` · GET
- `/api/home-loans/applications` · GET, POST
- `/api/home-loans/eligibility` · POST
- `/api/home-loans/products` · GET

#### listing-batches

- `/api/listing-batches/[id]` · GET, PATCH
- `/api/listing-batches/[id]/submit-owner` · POST
- `/api/listing-batches` · POST

#### listing-pricing

- `/api/listing-pricing` · GET

#### localities

- `/api/localities/intelligence` · GET

#### locations

- `/api/locations/cities` · GET
- `/api/locations/districts` · GET
- `/api/locations/hierarchy` · GET
- `/api/locations/localities` · GET
- `/api/locations/resolve` · GET
- `/api/locations/states` · GET
- `/api/locations/suggest` · GET

#### maps

- `/api/maps/nearby` · GET

#### market-intelligence

- `/api/market-intelligence/investment-analysis` · POST
- `/api/market-intelligence/jobs/snapshots` · GET, POST
- `/api/market-intelligence/properties/[id]` · GET
- `/api/market-intelligence/trends` · GET
- `/api/market-intelligence/valuation` · POST

#### media

- `/api/media/assets/[assetId]/replace` · POST
- `/api/media/assets/[assetId]` · GET, PATCH, DELETE
- `/api/media/assets` · GET, POST
- `/api/media/bulk-move` · POST
- `/api/media/file/[assetId]` · GET
- `/api/media/finalize` · POST
- `/api/media/folders/[folderId]` · PATCH, DELETE
- `/api/media/folders` · GET, POST
- `/api/media/private-token` · POST
- `/api/media/private/[assetId]` · GET
- `/api/media/tags` · GET, POST
- `/api/media/upload-signature` · POST
- `/api/media/upload/[assetId]` · DELETE
- `/api/media/upload` · GET, POST

#### mobile

- `/api/mobile/auth/login` · POST
- `/api/mobile/auth/logout` · POST
- `/api/mobile/auth/session` · GET
- `/api/mobile/bootstrap` · GET
- `/api/mobile/devices` · GET, POST, DELETE
- `/api/mobile/enquiries` · POST

#### monitoring

- `/api/monitoring/vitals` · POST

#### notifications

- `/api/notifications/[id]` · PATCH
- `/api/notifications/bell` · GET
- `/api/notifications/preferences` · GET, PUT
- `/api/notifications/process` · GET, POST
- `/api/notifications` · GET, PATCH

#### owner

- `/api/owner/analytics` · GET
- `/api/owner/enquiries/[id]` · GET, PATCH
- `/api/owner/enquiries` · GET
- `/api/owner/notifications/[id]` · PATCH
- `/api/owner/notifications` · GET, PATCH
- `/api/owner/overview` · GET
- `/api/owner/profile` · GET, PUT
- `/api/owner/properties/[id]/analytics` · GET
- `/api/owner/properties/[id]` · GET
- `/api/owner/settings` · GET, PUT

#### payments

- `/api/payments/[id]/receipt` · GET
- `/api/payments/[id]` · GET, POST
- `/api/payments/[id]/submit` · POST
- `/api/payments/create-order` · POST
- `/api/payments/history` · GET
- `/api/payments/verify` · POST

#### projects

- `/api/projects/[slug]` · GET
- `/api/projects` · GET

#### properties

- `/api/properties/[slug]/contact-reveal` · POST
- `/api/properties/[slug]/related` · GET
- `/api/properties/[slug]` · GET
- `/api/properties/amenities` · GET
- `/api/properties/compare` · GET
- `/api/properties/search` · GET

#### property-assets

- `/api/property-assets/[id]` · GET

#### property-media

- `/api/property-media/[id]` · GET

#### protected-property-file

- `/api/protected-property-file` · GET

#### public

- `/api/public/listing-requests` · POST

#### rentals

- `/api/rentals/invitations/accept` · POST
- `/api/rentals/maintenance/[ticketId]` · PATCH
- `/api/rentals/managers` · GET, POST, DELETE
- `/api/rentals/tenancies/[id]/agreements/pdf` · GET
- `/api/rentals/tenancies/[id]/agreements` · GET, POST, PATCH
- `/api/rentals/tenancies/[id]/invitations` · POST
- `/api/rentals/tenancies/[id]/ledger` · GET, POST
- `/api/rentals/tenancies/[id]/maintenance` · POST
- `/api/rentals/tenancies/[id]/payments/intent` · POST
- `/api/rentals/tenancies/[id]` · GET, PATCH
- `/api/rentals/tenancies` · GET, POST

#### search

- `/api/search/filters` · GET
- `/api/search/presets` · GET
- `/api/search/properties` · GET

#### security

- `/api/security/csp-report` · POST

#### societies

- `/api/societies/[slug]` · GET
- `/api/societies` · GET

#### support

- `/api/support/tickets/[id]` · GET, POST
- `/api/support/tickets` · GET, POST

#### taxonomy

- `/api/taxonomy/categories` · GET
- `/api/taxonomy/fields` · GET
- `/api/taxonomy/purposes` · GET
- `/api/taxonomy/types` · GET

#### webhooks

- `/api/webhooks/lenders/[partnerCode]` · POST
- `/api/webhooks/razorpay` · POST
- `/api/webhooks/rentals/razorpay` · POST
- `/api/webhooks/whatsapp/meta` · GET, POST
- `/api/webhooks/whatsapp` · GET, POST

#### website

- `/api/website/articles` · GET
- `/api/website/faqs` · GET
- `/api/website/help-feedback` · POST

#### whatsapp

- `/api/whatsapp/ai/simulate` · POST
- `/api/whatsapp/automations` · GET, POST
- `/api/whatsapp/inbox/[conversationId]` · GET, POST, PATCH
- `/api/whatsapp/inbox` · GET
- `/api/whatsapp/prompts` · GET, POST
- `/api/whatsapp/templates` · GET, POST

</details>

- Metadata assets and handlers include `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, the favicon, Apple icon and the two icon files. Next.js supplies the metadata routing. See [App Router files](../../src/app).
- Framework UI uses the root, public, dashboard, broker, builder and admin layouts. There are 40 loading files and 19 error/not-found files. Review in the same route and mode as their associated screen. Unavailable listing and feature gates, unknown paths and errors need separate checks.
- Expo has its own screens and a shared web API contract. These 221 patterns count the Next.js web surfaces. See the [mobile package](../../mobile/package.json) and [mobile routes](../../mobile/app).

## Count verification

Use `git ls-files 'src/app/**/page.tsx'` for the path list and `git ls-files 'src/app/**/route.ts'` for handler files. Dropping the `(public)` route group and final `page.tsx` from each page path yields the registered URL. The presentation priorities link to the [roadmap](08-redesign-roadmap.md) and the [preservation checks](09-functional-preservation-checklist.md).
