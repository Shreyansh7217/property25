# 15 — Calendar and Timezone Implementation

## Deterministic Asia/Kolkata (IST, UTC+05:30) Architecture
- Reused Property25's existing zero-dependency deterministic IST utility module (`src/lib/crm/ist-calendar.ts`) — **no second calendar or date library was added**.
- All visit dates, calendar cells, day agenda headings, follow-up shortcuts, and form conversions use explicit `+05:30` offset math (`IST_OFFSET_MS = 330 * 60_000`):
  - `getIstDateKey(iso)` → canonical `"YYYY-MM-DD"` key immune to browser-local timezone drift.
  - `buildIstIsoTimestamp(dateKey, timeHHMM)` → validates real calendar dates (rejecting invalid dates like Feb 30) and outputs canonical UTC ISO timestamps for `PATCH /api/owner/enquiries/[id]`.
  - `splitIsoToIstDateAndTime(iso)` → populates Reschedule and Follow-Up `<input type="date">` and `<input type="time">` controls accurately in IST.
  - `buildIstMonthGrid(year, month)` → generates the 42-cell (6 × 7) Monday-first IST month grid.
  - `formatIstDateHeading(dateKey)` → labels chronological groups cleanly (`Today · Thu, 17 Dec, 2026`, `Tomorrow · Fri, 18 Dec, 2026`, etc.).

## Desktop Month Calendar + Accessible List Equivalent
- Available on desktop (`md+`) inside the **Site Visits** tab via the `Agenda / Calendar` switcher (`src/components/owner/owner-site-visits-workspace.tsx`).
- Smart initial focus (refined in Pass 2): Automatically opens on the month and date of the first pending/upcoming site visit (falling back to today in IST) rather than past completed records.
- Event chips inside calendar cells use semantic styling + text (`11:00 am · Priya` in amber for `Visit Requested`, Burgundy Prime for `Confirmed`, Slate Blue for `New Time Proposed`) — never relying on color alone.
- Every date cell is a semantic `<button>` with `aria-label` (`"2026-12-17, 1 site visit"`) and `aria-pressed`, paired with an **Accessible Selected-Day Agenda Panel** alongside the grid displaying full appointment details and direct `Review & Confirm` / `Open Enquiry` actions.
- Mobile (`< md`) intentionally defaults to the clean chronological **Agenda** view (`groupVisitsChronologically`), avoiding cramped 7-column grids on narrow phones.
