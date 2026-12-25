# 15 — End-to-End Owner Customer Journeys

## Verified Real-World Homeowner Workflows

### Journey 1: First-Time Homeowner Onboarding & Listing Publication
1. Homeowner signs in and lands on `/dashboard/owner` with zero listings (`02-first-time-empty-state-1440.png`).
2. Calm welcome card explains Self-Owner listing flow transparently (`₹99` new 30-day slot, moderation review, direct buyer enquiries).
3. Clicking `+ Post Property` routes to `/post-property` (6-step Property Posting Wizard with media upload & live preview).
4. Once submitted, property appears immediately under `/dashboard/owner/properties` (`PENDING_MODERATION`) and `/dashboard/owner` Overview.
5. If moderation requests changes (e.g., clearer boundary photos), the Overview attention banner and Property Cockpit surface the exact moderation note with a 1-click link to `/dashboard/owner/properties/[id]/edit`.

### Journey 2: Managing Active Properties & Previewing Before Publication
1. Owner opens `/dashboard/owner/properties` (`04-property-inventory-1440.png`, `26-mobile-properties-390.png`).
2. Switches between photography-first cards and compact list view, filters by status (`Active`, `Under Review`, `Changes Requested`, `Draft`).
3. Opens `/dashboard/owner/properties/[id]/preview` to verify buyer-facing layout prior to publication, or opens `/property/[slug]` for active public listings.
4. Pauses, resumes, marks sold/rented, or updates details cleanly with confirmation dialogs.

### Journey 3: Responding to Buyer Enquiries & Confirming Site Visits
1. Unread badge in header bell and sidebar alerts owner to new buyer activity (`01-owner-overview-1440.png`).
2. Clicking notification opens `/dashboard/owner/notifications` (`15-notification-center-1440.png`), marking it read immediately decrements both shell counters via `NOTIFICATION_SYNC_EVENT`.
3. Owner opens `/dashboard/owner/enquiries` (`05-buyer-enquiries-1440.png`, `27-mobile-enquiries-390.png`), inspects buyer intent and message, uses authorized Call/WhatsApp/Email controls (or sees masked privacy banner if restricted), sets IST follow-up reminder, and confirms/updates weekend site visits under the `Site Visits` tab (`06-site-visits-1440.png`).

### Journey 4: Tracking Listing Performance & Renewing a 30-Day Slot
1. Owner reviews `/dashboard/owner/analytics` (`07-property-analytics-1440.png`) across `7d`/`30d`/`90d` to compare views, unique visitors, shortlists, and enquiries across properties.
2. Navigates to `/dashboard/owner/payments` (`08-payment-history-1440.png`) to inspect Razorpay receipts (`/dashboard/owner/payments/[id]`) or renew an expiring listing slot (`₹149` for 30 days) via `/dashboard/owner/listing-checkout`.

### Journey 5: Updating Public Profile, Privacy, Notifications & Password Security
1. Owner visits `/dashboard/owner/profile` (`10-profile-settings-1440.png`, `28-mobile-profile-390.png`), updates public display name, city, bio, or `/owner/[publicIdentifier]` handle, and toggles `Show Public Owner Profile` with unsaved-change protection (`Discard` / `Save Owner Profile`).
2. Navigates to `/dashboard/owner/settings` (`11`–`14`, `24-tablet-settings-768.png`, `29-mobile-settings-security-390.png`) to tune Essential vs Optional notification toggles, control `Public Contact Preference`, inspect Email/Mobile/Self-Owner verification status, update password via live `PUT /api/account/password`, or jump to `/dashboard/sessions` and `/dashboard/settings`.

### Journey 6: Discovering Upcoming Owner Tools Without Disruption
1. Owner explores `/dashboard/owner/tools` (`09-property-tools-1440.png`), expands any of the 6 collapsed sidebar groups, or presses `Cmd/Ctrl+K` (`18-header-quick-jump-1440.png`).
2. Clicking any of the 38 upcoming features opens its feature-specific `OwnerComingSoonDialog` (`19`–`22`, `32-mobile-coming-soon-dialog-390.png`) with zero API errors, zero page loss, and live links to current operational equivalents where applicable.

### Journey 7: Resilient Recovery on Loading or Transient Failure
1. Navigating across Owner routes renders route-matched `OwnerRouteSkeleton` frames (`16-loading-skeleton-1440.png`).
2. Unexpected runtime exceptions render `src/app/dashboard/owner/error.tsx` (`17-error-recovery-state-1440.png`) with `Try again` and `Return to Owner Overview` actions.
