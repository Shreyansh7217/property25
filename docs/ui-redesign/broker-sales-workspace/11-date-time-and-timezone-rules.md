# 11 — Date, Time & Timezone Accuracy Rules (Prompt 31 / Phase 7)

## Single Source of Truth (`src/lib/crm/ist-calendar.ts`)
Backend `lead-crm-service.ts` (`getIstDayBoundsUtc`, `scheduleLeadFollowUp`, `createBrokerSiteVisit`) and `scheduler.ts` store all timestamps in **UTC** paired with explicit **`Asia/Kolkata` (IST, UTC+05:30)** business-day semantics (`IST_OFFSET_MS = 330 * 60_000`).

## Audited Edge Cases & Deterministic Guarantees
1. **No Browser-Local Timezone Drift:** `buildIstIsoTimestamp(dateKey, timeHHMM)` and `parseIstDatetimeLocalToIso(localValue)` compute `Date.UTC(y, m - 1, d, hh, mm) - IST_OFFSET_MS` explicitly — preventing silent shifts when a broker or server runs in UTC, PST, or GST.
2. **UTC-to-IST Day & Year Rollover:** `getIstDateKey("2026-12-31T19:00:00.000Z")` resolves deterministically to `"2027-01-01"` (00:30 AM IST).
3. **Calendar Validity & Leap Years:** `buildIstIsoTimestamp` verifies `Date.UTC` round-trip equality so invalid dates like `2026-02-29` return `null` while leap-year `2028-02-29` resolves cleanly (`2028-02-29T05:30:00.000Z`).
4. **Overdue & Completed Semantics (`classifyFollowUpTemporalState`):**
   - `COMPLETED` and `CANCELLED` records are **NEVER** classified as `OVERDUE` regardless of how old `dueAt` is.
   - `PENDING` records use exact `due < now` (`OVERDUE`), `now <= due <= istToday.end` (`TODAY`), and `due > istToday.end` (`UPCOMING`) — matching `listBrokerFollowUpsWorkspace` identically.
5. **Quick Presets Transparency (`getIstQuickFollowUpPresets`):** Shortcuts (`Later today`, `Tomorrow 10:00 AM`, `Tomorrow 4:00 PM`, `Next week (Mon)`) populate the visible IST Date & Time inputs and display the exact preview (`"Scheduled slot: 17 Dec, 10:00 am IST"`) before the broker clicks Save.
6. **Hydration Safety:** All formatted IST timestamp nodes use `suppressHydrationWarning` to prevent React 19 locale formatting mismatches during SSR hydration.
