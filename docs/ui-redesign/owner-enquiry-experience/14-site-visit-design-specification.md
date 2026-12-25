# 14 — Site Visit Design Specification

Implemented in `src/components/owner/owner-site-visits-workspace.tsx` (dedicated **Site Visits** tab inside `/dashboard/owner/enquiries`) and integrated inline inside `OwnerEnquiryDetailPanel`.

## Site Visits Workspace Layout
1. **Header:** Dynamic page title switches to **`Site visits`** ("Review property visit requests and manage your upcoming appointments in IST.") while preserving the same route and `OwnerDashboardShell`.
2. **4-Card Site Visit Summary (`grid-cols-2 lg:grid-cols-4`):**
   - `Pending Requests` (amber icon — strictly `REQUESTED` / `PENDING_CONFIRMATION` / `RESCHEDULE_REQUESTED`)
   - `Today's Visits` (Burgundy Prime icon — strictly `CONFIRMED` visits falling on today's IST date)
   - `Upcoming Confirmed` (emerald icon — strictly `CONFIRMED` appointments, never counting pending requests or cancelled visits)
   - `Completed Visits` (Slate Blue icon — explicitly recorded completions)
3. **Two-Row Filter & View Toolbar (Refined in Pass 2):**
   - Row 1: Horizontally scrollable status tabs (`All Visits`, `Pending Requests`, `Upcoming`, `Completed`, `Cancelled & Declined`) with real counts.
   - Row 2: Property filter dropdown on left + `Agenda / Calendar` desktop view switcher on right (mobile defaults strictly to chronological **Agenda** view without forcing dense calendar grids onto `320–430px` screens).
4. **Premium Site Visit Card Anatomy (`p-4 sm:p-5`, `rounded-2xl`):**
   - `64px` IST Date Block (Month, Day, Weekday — amber-tinted for pending requests, Burgundy-tinted for confirmed appointments).
   - `92×72px` actual property photography thumbnail (`sm+`).
   - Status badge + bold IST time (`11:00 am IST`) + requested window + property title + buyer initials & display name + locality/city + existing visit note.
   - Explicit actions: `Review & Confirm` (opens Appointment Confirmation `Dialog` detailing Property, Buyer, Date & Time, Requested Window, Asia/Kolkata Timezone, and consequences), `Reschedule` (opens `480px` Rescheduling `Dialog`), `Decline` (opens `460px` Confirmation `AlertDialog`), `Mark Completed` (opens `460px` Confirmation `AlertDialog`), and `Open Enquiry`.
5. **Empty Site Visit States:** Distinguishes `No upcoming site visits` (zero visits across portfolio), `No confirmed appointments yet` (when viewing `Upcoming` with only pending requests), and `No visits match your current filter` (with `Show All Visits` recovery).
