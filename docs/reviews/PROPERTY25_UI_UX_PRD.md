# property25 UI and UX Product Requirements

**Version:** 1.0 · **Date:** 9 December 2026 · **Status:** Proposed design specification, ready for wireframing  
**Audience:** Product owner, UI designer, frontend developer, QA  
**Product:** https://property25.vercel.app

property25 should help visitors find a suitable property quickly and help brokers submit five accurate listings without learning a complicated dashboard. Keep its merlot, cream and charcoal identity, but make search, listing creation, payment and approval much easier to understand. The first release should simplify the existing product rather than add more services or change its commercial rules.

The principal broker journey is **Add property 1 → Save → Add property 2 → Save → Continue to property 5 → Review five → Pay once → Track each listing**. Users see one property form at a time. They can leave and resume without losing their work.

## 1. Scope and evidence

The route inventory contains **221 Next.js page definitions**, including public, broker, owner, administrator, legacy and internal surfaces. See [the complete route inventory](PROPERTY25_UI_ROUTE_INVENTORY.csv). Dynamic definitions represent families of pages, not a count of published listings or CMS articles.

The review combines the current source, existing implementation documentation, earlier browser evidence, and a new read-only Hercules browser run covering the homepage, search, a published property, pricing, viewer login and lister registration. Authenticated broker/owner/admin proposals are grounded in their source components and business rules; they are not claims of a completed signed-in usability test. The redesign has not been implemented by this document.

Competitive references were checked on 9 December 2026. NoBroker and Square Yards public pages were accessible. The 99acres desktop site restricted access; its current developer-published app description supplies capability references, not a pixel-level desktop audit. Do not present competitor marketing claims as verified property25 outcomes.

### Current findings that drive the redesign

| Finding | Evidence | UI consequence | Priority |
| --- | --- | --- | --- |
| Desktop search starts with many controls | Homepage search exposes budget, BHK, possession and property-type options | Put the essential search first; reveal detailed filters on results | P0 |
| Listing entry has nine steps | `property-posting-wizard.tsx`: purpose, category, location, specs, pricing, amenities, media, details, submit | Consolidate into one property canvas with four manageable sections | P0 |
| Creating listings and selecting them for payment are separate tasks | Broker inventory and listing checkout are separate workspaces | Start and resume a five-property group from the dashboard | P0 |
| Inventory exposes 14 status-filter choices | `broker-listings-workspace.tsx` | Group attention states; keep payment and publication distinct | P0 |
| Viewers must supply a phone number even with Google sign-in | Auth form and property-access policy | Explain why, preserve the intended listing, and avoid repeated prompts | P0 |
| Private photos and exact location are deliberately restricted | Property-access and public summary mappers | Design a truthful preview/gate; do not remove access controls through a visual redesign | P0 |
| Historical documentation and current prices differ | Older reviews describe a ₹100 owner entitlement; current code/UI use ₹99 initial and ₹149 renewal | Bind every price display to the current authoritative policy | P0 |
| Many public, legacy and feature-locked routes coexist | Route inventory and feature gates | Show available tasks in navigation; keep restricted modules out of primary journeys | P1 |

## 2. Product goals and boundaries

### Goals

- A first-time visitor understands search, listing identity and the next action without assistance.
- A broker understands the five-property requirement before starting, completes one property at a time, and pays once after review.
- Every saved draft, payment, moderation decision and published listing has a clear, recoverable state.
- Mobile users can complete the same essential journeys without horizontal scrolling or desktop-only controls.
- Designers and developers have explicit screen, component, copy, state and acceptance requirements.

### Not part of this UI release

Changing fees, minimum listing counts, listing duration, refund policy, broker approval policy, property-access permissions, payment verification, RERA verification or legacy account roles. Do not rebuild the backend, invent inventory, enable unavailable financial services, or remove security gates to make a prototype look complete.

## 3. Competitive direction

| Reference | Supported observation | What property25 should adopt | What property25 should adapt |
| --- | --- | --- | --- |
| 99acres | Developer listing describes filters, saved properties, landmark search and locality research | Strong search context, comparison-ready facts, saved searches and locality context | Expose those tools progressively; property25 does not need their full information density. [Source](https://play.google.com/store/apps/details?id=com.nnacres.app) |
| NoBroker | Public homepage prioritizes Buy/Rent/Commercial and a clear owner-posting entry; its posting page communicates a short owner journey | Clear entry choices, plain-language benefits and a low-friction start | property25 supports brokers: never copy a no-brokerage promise or imply brokers are excluded. [Homepage](https://www.nobroker.in/), [owner posting](https://www.nobroker.in/list-your-property-for-rent-sale) |
| Square Yards | Homepage separates discovery and professional paths; agent guidance emphasizes listing details, media and review | Distinct professional workspace, strong property presentation and visible submission feedback | Keep the five-property process focused rather than reproducing a broad services marketplace. [Homepage](https://www.squareyards.com/), [agent guidance](https://www.squareyards.com/post-property/agent-guide) |

These are design inputs, not evidence that a competitor workflow converts better. The differentiator for property25 should be **a calm search experience and the clearest small-broker listing workflow**, rather than more banners, menus or unsupported trust claims.

## 4. Users and information architecture

| User | Primary job | Main navigation |
| --- | --- | --- |
| Visitor / Property Viewer | Find, compare, save and contact | Buy, Rent, Commercial, Projects; saved items and account |
| Broker / Agency | Add five properties, manage inventory and respond to enquiries | Overview, Properties, Enquiries, Payments, Profile; secondary Settings/Help |
| Self Owner | List and manage their own property | My property, Enquiries, Payments, Profile, Help |
| Administrator | Review listings and resolve operational problems | Review queue, Properties, Accounts, Payments, Content, Operations |
| Legacy Builder / Tenant roles | Continue existing permitted work | Preserve role-specific access; avoid adding these as new public onboarding branches |

**Public header:** logo, city/location context, compact discovery navigation, saved items, account and one primary `Post property` action. Move calculators, editorial and service links into `Resources` and the footer. Keep PG/Co-living and Plots easy to find in search intent/type controls rather than duplicating a long navigation menu everywhere.

**Signed-in header:** show the user's account and correct workspace entry immediately. Keep a visible return to marketplace link inside workspaces. Never send a broker to a viewer workspace simply because the account also has a historic Buyer role.

**Mobile:** use one compact header and a bottom navigation for public browsing: Search, Saved, Compare, Account. Lister workspaces use their own navigation drawer plus a persistent context-specific primary action. Do not stack two bottom navigation bars.

## 5. Visual system and reusable components

### Design tokens

| Token | Proposed specification |
| --- | --- |
| Primary action | Merlot `#6B1D2F`; hover `#541524` |
| Main text | Charcoal `#110D10` |
| Page background | Warm cream `#FAF6F0`; white content surfaces |
| Decorative accent | Gold `#D4AF37`, used sparingly; never as low-contrast body text |
| Type | Existing local Inter for UI; Manrope for headings |
| Type scale | Body 16px; secondary 14px; metadata 12px; headings 24–40px desktop, 24–32px mobile |
| Spacing | 4/8/12/16/24/32/48px scale; 16px mobile gutters, 24–32px desktop |
| Layout | Public content max width 1200–1280px; task forms about 760px; 12-column desktop / 4-column mobile |
| Cards and fields | 12–16px card radius; 8–12px field radius; visible neutral borders; restrained shadows |
| Actions | At least 44px design target height; icon-only actions have labels/tooltips and accessible names |

Use one primary action per screen region. Use a secondary outline button for back/save alternatives and a text action for low-priority links. Avoid gradients behind long forms, pale text on cream, and repeated gold badges.

### Component library to design once

Search bar; location suggestion; property card; price block; filter chip; filter drawer; responsive tabs; saved-state control; gallery; profile card; authentication gate; labelled field; grouped choice control; price input; area-and-unit input; photo uploader; save-state indicator; five-slot property progress; property completion card; payment summary; payment status; moderation status; status timeline; empty/error/skeleton state; confirmation dialog; notification; data table; mobile action sheet.

Every component needs default, hover/focus, selected, disabled, loading, validation-error and empty variants where applicable. Differentiate status using text/icons as well as color.

## 6. Public discovery screens

### PUB01 Homepage

**Layout:** compact header → short value statement and search → recent/continue search if available → featured/recent listings → useful location/category discovery → one lister CTA → concise footer.

- First search asks intent, city/locality and budget. BHK may appear contextually for residential searches. Advanced filters belong on the results screen.
- Default intent is explicit. Changing Buy to Rent changes price labels and relevant choices while preserving compatible location input.
- Keep imagery attractive without making the search form cover almost the whole initial viewport. Test 1280×800 and 390×844.
- Use actual listings and consented images. A missing image is a labelled neutral placeholder, not an unrelated luxury property.
- Trust statements require a defined basis: `Documents reviewed`, `Owner listed`, or a dated listing fact. Do not display unsubstantiated verified totals or fabricated testimonials.
- **Accept PUB01:** user can start a location search from the first viewport; optional services do not interrupt it; failed inventory loading has a retry state rather than a false zero-results claim.

### PUB02 Search results and PUB03 Filters

**Desktop:** search/context row, compact result summary, sidebar or drawer filters, property list, optional map. **Mobile:** search summary, Sort/Filters/Map controls, one column of cards.

Property card fact order: photo → total sale price or monthly rent → title/configuration → locality/city → carpet area with unit → posted-by identity → freshness/availability → primary contact/details action. Save and compare remain secondary. Show maintenance/deposit where material, with unambiguous units.

- Price and location are readable without opening the listing. Do not let badges push those facts below the card fold.
- Applied filters become removable chips. Include `Clear all`; preserve search state when opening a listing and returning.
- Filter groups: price, property type, BHK where relevant, area, furnishing, possession and posted by; advanced attributes expand on request.
- Mobile drawer has a sticky `Show results` action, current selection count, reset and close. Closing without applying follows one consistent policy throughout the app.
- Keep sorting separate from filtering. Explain map/list counts when they differ.
- Zero matching inventory: keep current filters visible, suggest clearing one constraint, offer nearby locations and a saved alert. A provider/database outage has different wording and no invented recommendations.
- **Accept PUB02–03:** URL and controls agree after reload/back; selecting a new intent removes incompatible filters; returning from a detail page preserves scroll and choices; every image has a loading/failure state.

### PUB04 Property detail and PUB05 Protected content

Above the fold: breadcrumb, listing title, price, locality, key facts, gallery/preview, and one enquiry/contact panel. Below: overview, specifications, amenities, cost breakdown, approximate location, advertiser, related properties and report-listing action.

- Desktop contact panel can be sticky; mobile uses a bottom contact action that respects safe-area and keyboard space.
- Give missing photos, pending photos and intentionally protected photos different explanations.
- Existing photo/exact-location restrictions remain. Before a gate, explain what signing in unlocks and why a mobile number is required. Preserve the selected property and action after login.
- Use a consented public thumbnail if policy permits; expanding public media access is a separate product/security decision.
- Exact private address never appears through a public map, hidden markup or a downloadable source file.
- Enquiry confirmation states what happened and where to see the request. Do not invent response-time guarantees.
- **Accept PUB04–05:** a user can understand price/configuration before a gate; successful authentication returns to the same listing; access errors offer recovery; reporting a listing remains accessible without obscuring primary actions.

### PUB06 Saved properties and compare

Save is reversible and immediately reflected in the card/header. Guests who must sign in keep their intended save after authentication. Compare uses a compact tray, up to the backend-supported maximum (current intended comparison scope: four), highlighting differences in price, area, configuration, location, furnishing and seller identity. Show unavailable values as `Not provided`. Expired listings stay understandable and cannot be contacted as though active.

**Accept PUB06:** duplicate saves do not duplicate rows; comparison is usable on a phone; clearing compare does not clear saved properties; sold/removed items have a truthful state.

### PUB07 Projects, developers, cities, localities and professional profiles

Use a shared browse/detail structure with location breadcrumbs, useful facts, inventory and a focused contact action. Distinguish a project from an individual resale listing. Show RERA only when a number/source exists. Locality metrics and price trends need sources and dates; unconfigured maps/POI providers get honest unavailable states. Broker profiles distinguish account access, uploaded documents and independently verified credentials.

**Accept PUB07:** list/detail navigation is consistent; empty inventory does not produce fabricated activity; maps do not imply exact coordinates when only approximate data is permitted.

## 7. Authentication and account entry

### AUTH01 Choose intent, AUTH02 Sign in, AUTH03 Complete profile

Use plain user language: `Find a property` and `List a property`. Inside listing registration show `Broker` and `Self Owner`. Retain the existing internal role model without exposing it to visitors.

- Keep sign-in shorter than registration. A returning account should not repeat role selection unnecessarily.
- Offer Google and email/password with equal clarity. A missing provider disables its button with useful guidance, not a broken popup.
- Explain the viewer phone requirement once, adjacent to the field. Preserve the phone through a Google popup error without revealing it elsewhere.
- Password reveal is explicit. Errors are inline and summarized; avoid account-enumeration details in recovery messages.
- Show an honest `Sending…`/`Sent`/`Delivery unavailable` state for reset/verification requests. No success message without actual provider acceptance.
- Profile completion retains the return path and never routes a viewer into an unrelated business workspace.
- **Accept AUTH01–03:** sign-in returns to the initiating action; a valid broker opens the broker workspace; Google popup cancel preserves entered information; mobile keyboard does not hide submit; existing account permissions survive the redesign.

## 8. Broker workflow and commercial constraints

### Current rules to preserve

Current `src/modules/listing-payments/rules.ts` defines new broker listings at ₹25 each, a minimum of five new properties per payment, a 100-property upper validation bound, renewals at ₹49 per property, and 30-day listing periods from publication. The new UI uses **five as the default creation group**, not a new platform-wide upper limit. Renewal remains a separate workflow that can start with one eligible property.

The current Self Owner code/UI specifies ₹99 initial and ₹149 renewal, with a one-property flow. Historical ₹100/reusable-entitlement documentation is not an authority for new UI copy. All displayed amounts, taxes, eligibility and duration must come from the current server response; reconcile any remaining policy conflict before design sign-off.

Account access approval is separate from document verification and property moderation. Current ordinary broker access is automatic for eligible accounts; do not invent a mandatory account-approval wait screen. Restricted/suspended/conflicting accounts still require their existing recovery path.

### Batch-level journey

```mermaid
flowchart LR
    A[Broker overview] --> B[Start five properties]
    B --> C[Property 1]
    C --> D[Saved 1 of 5]
    D --> E[Properties 2 to 5]
    E --> F[Review all five]
    F --> G[Pay once]
    G --> H[Payment verified]
    H --> I[Track each property review]
    I --> J[Published or changes requested]
```

Top-level progress has only three phases: **Add properties → Review → Payment and submission**. Property progress uses the numbered rail below. The rail does not require five forms to be open together.

### BRO01 Broker overview

A calm workspace with: welcome/account identity, one `Add 5 properties` CTA, `Continue your 5-property group` if one exists, up to four useful metrics, and an attention list.

Prioritize incomplete drafts, failed payments, requested changes and expiring listings over decorative analytics. Show real values with time ranges; show zero as zero. Hide unavailable modules from primary navigation. A zero-listing account gets an example of the process and a start button, without sample inventory being mistaken for real listings.

**Accept BRO01:** a first-time broker sees the five-property requirement and current unit price before starting; returning brokers can continue directly at their last property/section.

### BRO02 Five-property progress

Proposed desktop arrangement:

```text
Add 5 properties                         Saved just now
Add properties  >  Review  >  Payment

PROPERTY GROUP              PROPERTY 2 OF 5
1  Property 1  Saved         Add your second property
2  Property 2  Editing       [Basics and location]
3  Property 3  Not started   [Specifications and price]
4  Property 4  Not started   [Photos and description]
5  Property 5  Not started   [Review this property]

2 of 5 saved                [Save and exit] [Save property 2]
```

Mobile replaces the side rail with `Property 2 of 5` and a tappable progress drawer. Use durable property IDs behind stable slot numbers. Reordering, editing or removing a slot must not attach one property's media or fee to another property.

### BRO03 One-property canvas

Use one task canvas with four sections, not nine separate screens. Reveal the next section as needed; optional details can remain collapsed. Keep section headings in view and allow editing completed sections without resetting later information.

| Section | Required or conditional information | UI controls and guidance |
| --- | --- | --- |
| Basics and location | Sell/Rent/Lease as supported; category/type; city and locality; society/project when applicable | Large labelled choices; location autocomplete; manual fallback; district/state derived where reliable, editable through an advanced path |
| Specifications and price | Relevant BHK/baths, area + area basis/unit, transaction price/rent, furnishing/availability as required | Type-specific fields; INR formatting while entering; raw numeric value preserved; clarify carpet versus built-up area; maintenance/deposit conditional for rental |
| Photos and description | Media required by current policy; cover image; concise title and truthful description | Multi-upload queue; drag/reorder plus accessible move controls; per-file retry; progress; photo guidance; optional floor plan/video |
| Review this property | Editable summary and required owner/advertiser declarations | Compact sections with `Edit`; missing-field links; visible consent; confirmation rather than another full form |

Do not impose BHK or apartment fields on plots, offices, warehouses or PG listings. Amenities and extended specifications are optional expandable groups unless the selected taxonomy requires them. Preserve schema-driven validation from the existing implementation.

**Field behavior:** mark required fields; keep labels visible; validate on blur/continue; preserve values after an error; focus the first invalid field. The price field accepts an amount and shows an Indian-format interpretation below it. Never show price per square foot as though it were total price.

**Uploads:** preserve successful files when one fails. Show upload, processing and saved states separately. Present the effective supported size/type limit before selection. On Vercel, large files need the provider's direct-upload route rather than an oversized multipart request. A browser 413 must become understandable guidance, not silent data loss. Do not promise a server save until an asset is finalized.

**Save model:** create a server draft as soon as the minimum draft identity is valid; save on meaningful change with a short debounce, on section completion, and on explicit save. Use `Saving…`, `Saved at 4:10 PM` and `Not saved — Retry`; never show saved before acknowledgement. Offline/failed saves retain the current device's recoverable work without storing secret credentials. Warn before abandoning unsaved changes. Concurrent edits show a version-conflict recovery choice.

**Accept BRO03:** a broker can save an incomplete draft without paying; completed sections survive reload; relevant fields change correctly with property type; invalid fields get actionable messages; existing drafts retain all their data during migration to the new UI.

### BRO04 Property saved and next property

After a complete property passes validation and the server acknowledges its save, show **“Property 1 saved”**, its thumbnail/title/location and `1 of 5 properties ready`. An incomplete autosaved property instead shows `Draft saved — [n] details left`; saving alone never increments the ready count. Primary action: **“Add property 2”**. Secondary actions: `Edit property 1` and `Save and exit`. Repeat the wording for each numbered property; after property 5 the primary action becomes **“Review all 5 properties”**.

`Use details from property 1` is optional, explicit and field-selective. Suitable reusable choices are city, locality, transaction intent and advertiser information. Price, unit number, media, private documents, owner consent and availability must not silently carry forward. Clearly mark copied values for confirmation. Detect potential duplicate listings and ask the broker to review; do not block genuinely different units solely because they share a building.

**Accept BRO04:** the next property is a new draft with its own ID; a failed save never advances the ready count; revisiting property 1 does not erase property 2; first-property defaults never silently change all five.

### BRO05 Review five properties

Five compact rows/cards, each showing slot number, title, locality, configuration, price, cover image, completeness and `Edit`. Expand only the row needing attention. Add an optional path to include an existing eligible draft rather than retyping it.

- Desktop has a sticky summary; mobile places it directly above the primary action.
- Show `4 of 5 ready` plus the exact missing requirement and a direct link to that field.
- Keep `Continue to payment` disabled until all five selected properties meet submission requirements. `Save and exit` remains available.
- Removing a property from the group preserves its draft in My Properties. Confirm an actual draft deletion separately and offer undo where supported.
- Larger groups remain accessible through an advanced `Add more properties` path consistent with server limits; the default screen stays focused on five.
- Example quote at the current unit fee: `5 × ₹25 = ₹125`, then separately show applicable tax and the final server-confirmed amount. Never hardcode tax or fabricate a discount.
- **Accept BRO05:** no item is silently deselected at checkout; ready count and quote update after edits; fewer than five new broker listings cannot be charged; renewal and owner flows use their own eligibility rules.

### BRO06 Checkout and BRO07 Result

Checkout repeats the five-item summary, amount, provider identity and listing duration before opening the provider. Primary copy is **“Pay [server total] and submit 5 properties”** only if the application really submits after verified payment. Otherwise use two explicit stages and state the next action.

Payment states: not started, provider opening, payment in progress, verifying, confirmed, failed/cancelled and verification pending. Disable duplicate actions while a payment is in flight. A timeout asks users to check status and payment history; it must not create another charge by default. Offer a payment support reference without exposing provider secrets.

Confirmation: “Payment confirmed” and “5 properties submitted for review” only when each fact is true. Give every property its own tracking state. **Payment does not guarantee publication**. Listing visibility starts from publication, not form creation or payment time.

For a paid listing returned for changes, show its specific reason, retain the payment reference, and provide `Fix and resubmit`; do not request payment again without a server-determined entitlement reason. A partial group outcome might be `3 live · 1 in review · 1 needs changes`, not a misleading group-wide Published badge.

**Accept BRO06–07:** cancelling payment preserves drafts; refresh/back does not duplicate an order; provider callback and server confirmation agree before success; payment and moderation history remain separately visible.

### BRO08 My properties and publication tracking

Replace 14 equal-weight filter buttons with a compact default: All, Drafts, Needs attention, In review, Live. Put Paused/Expired/Sold/Rented/Archived and payment filtering in a secondary filter menu. These are presentation groups over existing states, not new database statuses.

| Situation | Payment chip | Listing chip | Primary action |
| --- | --- | --- | --- |
| Incomplete draft | Not paid, if relevant | Draft | Continue editing |
| Complete but unpaid | Payment needed | Ready to submit | Continue group/payment |
| Payment not confirmed | Checking payment | Not submitted | Check payment status |
| Paid and submitted | Paid | In review | View progress |
| Paid but rejected | Paid | Changes requested | Fix and resubmit |
| Published | Paid/covered | Live until [date] | Manage listing |
| Period finished | Renewal needed if eligible | Expired | Review renewal |

Desktop supports compact list/table and card view; mobile defaults to cards. Each item shows the next meaningful action, update date, views/enquiries with time context, and an overflow menu. Editing a listing, pausing it and marking it sold are distinct actions with clear consequences. Renewal never unexpectedly restarts the five-new-property journey.

**Accept BRO08:** a broker can locate the affected property from an alert; payment and live status cannot contradict their source records; archive/delete actions require deliberate confirmation; existing filters/links can deep-link into the simplified view.

### BRO09 Enquiries, visits and follow-ups

Inbox list with property context, prospect name, last activity, lead state and next action. Detail opens beside the list on desktop and as a full screen on mobile. Use New, Contacted, Visit planned and Closed as understandable presentation labels mapped to actual supported states.

Provide contact/callback/visit actions only where their provider and permissions are available. Keep notes, scheduled date/time in IST, communication consent and response history visible. A delivery failure stays failed; do not display a sent tick for an unconfigured SMS/email provider. No automatic outbound messages are part of this design review.

**Accept BRO09:** selecting a lead preserves list position; each message/note belongs to the correct property and account; daily scheduling limitations do not appear as an immediate-delivery promise; restricted accounts cannot see another agency's leads.

### BRO10 Broker profile, analytics, payments, notifications and help

- Profile: one preview card, contact details, agency information and precise document status. `Account active` is distinct from `RERA verified`.
- Analytics: useful time-range filters; actual views/enquiries and explanations; an honest no-data state. Do not fabricate conversion rates.
- Payments: date, amount, property count, state, receipt and support reference. Opening a payment reveals its exact properties.
- Notifications: group by date and urgency; link directly to the affected draft/review/payment; preserve read/unread state.
- Settings: account/security/notification preferences; destructive actions placed separately.
- Help: contextual guidance while adding property 3, uploading media or recovering payment, rather than only a generic support form.

## 9. Self Owner experience

Reuse the same property canvas, save behavior and payment status components, but remove the five-slot rail and broker terminology. Start with **“Add your property”** and a clear one-property allowance/period. Show ownership declarations when relevant. Use a compact home with My property, Enquiries and Payments, with editing and expiry information close to the property.

An existing paid entitlement, renewal, replacement restriction or revoked/refunded state comes from the server and gets a specific explanation. Do not promise unlimited replacement or lifetime access from historical copy. Owners must never be placed in a broker payment group.

**Accept OWN01:** one owner property can follow its valid payment path without a five-property error; the same progress component supports a single slot; the role-specific price and restrictions agree everywhere.

## 10. Resources, editorial, support and legal screens

| Family | Required UI direction | Acceptance |
| --- | --- | --- |
| Calculators | Shared layout: labelled inputs, result summary, assumptions, breakdown, optional save/share | Changing inputs updates correct units; unavailable jurisdiction is not a ₹0 estimate; estimates are clearly labelled |
| Guides/blog | Readable content width, useful contents navigation, date/author/source and related guidance | Editorial pages do not look like property inventory; broken images and missing articles recover clearly |
| Pricing | Broker and Self Owner comparison, unit/period/minimum-count explanation, taxes and renewal terms | Prices match server policy and checkout; no “free listing” claim where payment is required |
| Contact/help/FAQ | Searchable help, simple categories, contextual support path and actual contact methods | Every CTA reaches a functioning surface; unavailable contact methods are not presented as active |
| Report listing/grievance | Short reason form, supporting detail, confirmation reference and privacy guidance | User understands what was submitted; no public exposure of their report |
| Policy pages | Consistent readable typography, effective dates and links from relevant actions | Required consent links open without losing form data; refund and moderation language matches implemented rules |

## 11. Administrator and secondary workspaces

Admin is an operations UI, not another marketing website. Prioritize a review queue with property preview, applicant context, missing information, decision history and one clear decision area. `Request changes`, `Approve` and `Reject` have distinct wording and confirmation requirements. Payment confirmation and listing approval must not be represented by the same button or badge.

Use shared data tables with search, filters, pagination, bulk-selection counts and explicit irreversible-action warnings. CMS editing has an obvious draft/preview/publish distinction. Media settings show provider availability; never render secret values. Account review labels distinguish ordinary broker activation from document verification. Keep audit history accessible to authorized staff.

Existing builder, agency-team, rental, WhatsApp, monetization and market-intelligence modules retain their permissions. Do not create new public entry points to locked modules in this release. Where a required route remains locked, provide an intentional explanatory state and an appropriate return link. Staff-only/internal routes, including dev mail and the design system, must not be advertised in the public sitemap.

**Accept ADM01:** every decision is attached to the correct property/account; missing prerequisites prevent approval with a useful reason; public users cannot reach staff data; a CMS save is never mistaken for publication.

## 12. Shared states, accessibility and responsive requirements

Every critical screen must be designed for: first visit, returning with saved work, loading, empty, no results, partial data, offline, validation error, permission denied, provider unavailable, success, concurrent edit and expired session where applicable.

- Match skeletons to final layout; reserve image dimensions to prevent movement.
- Keep focus visible, use native controls where possible, label all inputs, announce asynchronous save/error states and support keyboard navigation.
- Modal/drawer focus is trapped and returns to its trigger; Escape closes non-destructive overlays.
- Do not communicate required/verified/failed states by color alone. Target WCAG 2.2 AA contrast and interaction accessibility.
- At 360px width and 200% zoom, required content remains operable without sideways scrolling, except a deliberately scrollable comparison/table region with a clear affordance.
- Sticky actions never cover the final field, keyboard, error summary or iOS safe area. Large choice groups wrap without shrinking labels illegibly.
- Respect reduced motion. Animations provide continuity rather than delaying form interaction.

**Performance targets:** LCP ≤2.5s, INP ≤200ms and CLS ≤0.1 at the 75th percentile of real production visits. These are release targets, not measured current results. Lazy-load maps and nonessential media; use bundled fonts and correctly sized images.

## 13. Copy examples and terminology

| Situation | Preferred copy |
| --- | --- |
| Start broker group | Add 5 properties |
| First form | Add your first property · Property 1 of 5 |
| Save acknowledged | Property 1 saved · 1 of 5 ready |
| Next action | Add property 2 |
| Missing data | Add a price to finish property 3 |
| Group complete | All 5 properties are ready to review |
| Payment CTA | Pay [amount] and submit 5 properties |
| Checking payment | Checking your payment. Your properties are saved. |
| Moderation | Payment received · Listing under review |
| Requested correction | Update the cover photo for property 2, then resubmit |
| Save failed | Changes are not saved yet. Retry before leaving. |
| Photo gate | Sign in to view the full property. Your place in this listing will be saved. |

Use `Property`, `Enquiry`, `Save draft`, `Submit for review`, `Published`, and `Renew` consistently. Avoid exposing internal terms such as entitlement, schema, epoch, callback, unlocked preview, API response or collection name in customer-facing copy.

## 14. Measurement and release gates

Instrument steps without collecting entered addresses, phone numbers, descriptions, photos or payment credentials into analytics. Suggested events: search started/completed, property opened, gate shown/completed, group started/resumed, property slot saved, validation failed (field identifier only), group reviewed, checkout opened, payment confirmed by server and listing published.

Baseline before redesign: search-to-detail rate, enquiry-start/completion rate, broker group completion, time per completed property, save failures, checkout abandonment and time spent resolving changes. Segment by mobile/desktop and new/returning user. Time-to-complete targets must be validated with real brokers, not marketed as measured facts.

Usability acceptance: in moderated tests, at least 8 of 10 representative brokers should understand the five-property requirement, save their first property and locate the next property action without assistance. Re-entering the same data after a successful save is a release blocker. Test users must include brokers with mixed property types and lower-confidence mobile users.

Release gates: current commercial rules preserved; no lost drafts; no duplicate payments; no public private-media leakage; correct role routing; accessible critical actions; usable errors; production provider failures distinguishable from empty data.

## 15. Prioritized delivery plan

| Phase | Priority | Deliverable | Exit condition |
| --- | --- | --- | --- |
| Foundation | P0 | Audit copy/prices, design tokens, account/navigation model, shared field/state components | Product rules signed off; component states designed |
| Broker core | P0 | Five-property rail, single-property canvas, saved/next-property screens and resume | Five distinct drafts survive interruption and editing |
| Conversion | P0 | Group review, server quote, payment recovery, individual approval tracking | Complete five-item flow including failure/retry tested |
| Public discovery | P0 | Homepage, result cards/filters, detail/contact and auth return path | Mobile search-to-enquiry and protected-access checks pass |
| Workspace quality | P1 | Inventory grouping, leads, owner flow, payments/help and admin queue | No critical operational screen uses an incompatible status model |
| Extended surfaces | P1 | Projects/localities/profiles, calculators/editorial/support and responsive polish | Shared patterns applied across inventory families |
| Optimization | P2 | Consented selective copying, saved searches, richer comparison and validated analytics | Measured improvement over the captured baseline |

Do not gate the first usable broker release on redesigning every legacy administrative page. Apply shared tokens/components to those pages, then prioritize their workflows by operational use.

## 16. Design and frontend handoff

For each screen ID, provide desktop (1440px), compact desktop (1280px), tablet (768px) and mobile (390px, with a 360px stress check). Supply component variants, page hierarchy, field list, actual copy, responsive behavior, focus order, validation and exceptional states. Include interaction links for forward/back/save/exit/resume and explain what happens after refresh.

Required clickable prototypes:

1. Visitor searches → compares → opens listing → authenticates → resumes enquiry.
2. New broker registers → opens workspace → saves properties 1–5 → reviews → pays → tracks moderation.
3. Broker exits during property 3 → returns → recovers changes → edits property 1 without changing the other properties.
4. Failed upload or payment → retry without duplicate assets or charges.
5. One listing needs changes while other paid listings are live.
6. Self Owner creates one property → reviews the correct fee → follows the permitted publication/renewal journey.
7. Admin reviews a property and requests a specific correction; broker finds and resolves it.

Frontend mapping: public shell and discovery components; `property-posting-wizard.tsx` and its dynamic field/media components; `broker-listings-workspace.tsx`; `listing-checkout.tsx`; owner entitlement panel; auth form/screen; property detail components; shared UI primitives. Preserve existing endpoints and data until a separately specified contract change is approved.

Suggested UI contracts to agree before implementation: group ID; stable property ID/slot; per-property completion and error summary; acknowledged save/version; pending upload state; server quote and expiry; payment verification; per-property moderation; entitlement/renewal explanation. A localStorage group identifier alone must not be treated as a complete cross-device recovery solution.

## 17. Open decisions before implementation

| Decision | Recommended default |
| --- | --- |
| Exactly five or minimum five? | Five-property guided starter; preserve current minimum-five and upper-bound policy for advanced groups |
| When to collect money? | After all selected listings are saved and reviewed, before the existing paid submission transition |
| Public media preview policy | Preserve current restrictions; only consented thumbnails are public until a separate access-policy decision |
| Current owner pricing versus old entitlement documents | Use current server rules and reconcile historical copy; no unapproved fee change |
| Autosave and draft retention | Server-backed drafts and clear save acknowledgement; retention/deletion policy confirmed by product/legal |
| Property completion requirements | Reuse current category-specific validation, simplifying presentation rather than deleting required information |
| Broker account approval | Keep current automatic eligible-account access; show document and listing review independently |
| Five-property bulk UX scope | Sequential guided entry first; spreadsheet import and AI autofill later, with explicit verification |

This PRD authorizes design work and UI planning. It does not itself approve a new pricing policy, a real payment, outbound messages, a privacy change or a database migration.
