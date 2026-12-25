# 05 — Contact Us & Support Desk Implementation

**Routes:** `/contact`, `/support`, `/report-listing`  
**Files Modified:**
- `src/components/website/contact-support-views.tsx`
- `src/components/website/editorial-primitives.tsx`
- `src/app/(public)/report-listing/page.tsx`

## 1. Layout & UX Architecture

- **Editorial Hero:** Warm Ivory Creme header with Burgundy Prime `CONTACT PROPERTY25` eyebrow, Deep Slate `<h1>` (`Let's Find the Right Way Forward.`), concise description, and direct shortcuts (`Sign In to Track Tickets`, `Browse Help Center`).
- **60/40 Desktop Split (`max-w-[1280px]`, `lg:col-span-7` form / `lg:col-span-5` guidance sidebar):**
  - **Left (Support & Moderation Ticket Form):** Full Name, Email Address, optional Indian Mobile Number, Request Category selector (`General Enquiry`, `Technical Support`, `Listing Moderation / Report`, `Account & Billing`, `Grievance Redressal`) with contextual helper callout, optional Property Slug/Reference, Subject, and Detailed Description with live monospace character counter (`X chars (min 15)`).
  - **Typography & Control Polish:** All labels and typed field values corrected from legacy Burgundy `text-primary` to crisp Deep Slate `text-foreground`; inputs upgraded to `h-12` (`48px`) with Burgundy focus rings; primary submit button styled in Burgundy Prime (`bg-primary`, `min-h-12`).
  - **Right Sidebar:** `How property25 Support Works` (3 factual operational steps — Structured Ticket Logging, Priority Listing Moderation, In-App Thread Tracking) + `Self-Service Resources` linking to `/help`, `/faq`, `/grievance-redressal`, and `/listing-policy`.

## 2. Consent & Backend Contract Preservation

- Connects untouched to `POST /api/support/tickets` (persisted `SupportTicket` with reference code, rate limiting, and moderation audit logging).
- Explicit functional support handling notice clarifies consent applies solely to resolving the inquiry under `/privacy-policy` and confirms `(No promotional marketing opt-in is included.)`.
- No fake phone numbers, fake physical office addresses, fake business hours, or fake live chat widgets were added; verified support contact fields appear automatically only when populated via CMS/configuration.

## 3. Verification Evidence

- Desktop before/after: `screenshots/before-after/baseline-contact-1440.png` -> `screenshots/before-after/after-contact-1440.png`
- Validation/Counter state: `screenshots/interaction-states/contact-validation-state.png`
- Tablet & Mobile: `screenshots/tablet/contact-768.png`, `screenshots/mobile/contact-390.png`
- Automated tests: `tests/phase25-public-website.test.tsx` and `tests/website-prompt15-ui.test.tsx` (verified zero real tickets submitted during Playwright QA).
