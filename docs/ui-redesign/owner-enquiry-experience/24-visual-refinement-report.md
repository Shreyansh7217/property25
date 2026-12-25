# 24 — Visual Refinement Report (3-Pass Evidence Log)

## Baseline Audit (`screenshots/baseline/`)
Inspected `before-enquiries-1440.png` and `before-enquiries-mobile-390.png`:
- Broker CRM jargon (`OWNER LEAD & VISIT INBOX`, `All Lead Statuses`, `Closed Won`, raw `SITE VISIT REQUEST` / `NEGOTIATION` enums).
- No summary metric strip, no Site Visits agenda/calendar view, no search input, no status tabs, no avatars or timestamps on inbox rows.
- Related property buried as a 1-line link at the bottom without thumbnail, locality, or price.
- Phone and email shown as static text without explicit Call, WhatsApp, Email, or Copy actions.
- Raw unlabelled `datetime-local` fields using browser-local timezone instead of IST, and immediate single-click `Decline` with no confirmation dialog.
- Mobile detail card rendered far below the entire enquiry list instead of opening an accessible mobile sheet.

## Pass 1 → Pass 2 Concrete Visual Defects Found & Fixed
Visual inspection of the 27 Pass 1 screenshots surfaced 4 real defects that were corrected before Pass 3:
1. **`1024×768` Cramped Right Panel (`after-enquiries-tablet-1024.png`):** With the `256px` sidebar open at `1024px`, forcing a 2-panel split squeezed the detail panel and caused `Call Buyer` / `View Property` / `Save Status` / `Schedule Reminder` overlaps. **Fixed:** Raised the 2-panel split breakpoint from `lg:` (`1024px`) to `xl:` (`1280px`) and switched `1024px` to the clean full-width list → accessible Sheet navigation pattern (`0` overlaps, `0` clipping in Pass 3).
2. **Site Visits Toolbar Clipping (`after-site-visits-agenda-1440.png`):** Single-row `md:flex-row` toolbar clipped `Cancelled & Declined` against the property select and pushed `Agenda / Calendar` awkwardly onto a second row. **Fixed:** Structured as a clean two-row toolbar (Row 1: full-width status tabs; Row 2: property dropdown left + Agenda/Calendar switcher right).
3. **Calendar Initial Focus (`after-site-visits-calendar-1440.png`):** Defaulted to the first chronological visit (`Mon, 14 Dec`, completed) rather than Today's pending visit (`Thu, 17 Dec`). **Fixed:** Smart default selects the first pending or upcoming visit so Today's actionable request appears immediately beside the calendar.
4. **Showroom Fixture Image Paths (`404`s in Pass 1):** Corrected 3 showroom fixture paths to verified public assets (`residential-apartments.jpg`, `independent-villas.jpg`, `land-plots.jpg`).

## Pass 3 Final Verification
Re-captured all **27 screenshots** across all **11 viewports** and visually inspected updated desktop, `1024px` tablet, Site Visits agenda, IST Month Calendar, mobile detail sheet, and mobile filter sheet captures:
- **`0` horizontal overflows** across all 11 viewports (`1920px` down to `320px`).
- **`0` console errors** and **`0` page errors** across all 27 captures.
- **`100%` of visible images loaded cleanly** with crisp architectural photography.
