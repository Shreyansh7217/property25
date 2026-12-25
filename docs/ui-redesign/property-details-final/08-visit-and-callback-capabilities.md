# 08 — Site Visit, Callback & Direct Phone Capabilities

## Unified Three-Mode Conversion Experience
Rather than scattering disconnected forms across the Property Details page, `PropertyContactModal` unifies all three supported backend `enquiryType` workflows behind instant, zero-layout-shift segmented tabs:

1. **General Enquiry (`GENERAL_ENQUIRY`):**
   - Triggered by the primary role CTA (`Contact Owner` / `Contact Broker` / `Enquire Now`).
   - Contextual placeholder message tailored to transaction type (`Buy` / `Rent`) and property title.
2. **Callback Request (`CALLBACK_REQUEST`):**
   - Triggered by the secondary `Request Callback` button on both desktop rail and mobile sticky bar.
   - Highlights phone reachability and preferred callback notes without unnecessary visit-date fields.
3. **Schedule Site Visit (`SITE_VISIT_REQUEST`):**
   - Triggered by `Schedule Site Visit` on desktop rail, mobile bar, or modal tab switch.
   - **5 One-Tap IST Quick Date Chips:** Dynamically computes `Today`, `Tomorrow`, and the next 3 days in `Asia/Kolkata` (`IST`), synced two-way with the `Custom Date` native `<input type="date">`.
   - **Unclipped Time Window Selector:** Responsive `sm:grid-cols-[165px_minmax(0,1fr)]` grid prevents label clipping on `Preferred Time Window` (Morning / Afternoon / Evening slots) while collapsing cleanly to single column on narrow mobile viewports.
   - **Confirmation State:** Upon server acceptance, displays the `Pending Advertiser Confirmation` status pill (`#18794E` brand-aligned semantic green), submitted reference details, and focuses the `Done` button (`doneButtonRef`) so Escape or Enter closes cleanly while keeping the customer on the property page.

## Direct Authorized Phone Desk (Conditional)
- Shown **only** when the listing actually supports `BUSINESS_PHONE` contact reveal (`canRevealContact` / business desk metadata from backend).
- Never fabricated on owner-direct listings where direct phone reveal is disabled.
- Provides consent-gated reveal → `Call Desk` (`tel:`) + `WhatsApp` (`wa.me`) action controls.
