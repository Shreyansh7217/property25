# 11 — Existing Follow-Up Management

## Backend Capability & Gating
- **API:** `PATCH /api/owner/enquiries/[id]` with `{ action: "SCHEDULE_FOLLOW_UP", dueAt: "<UTC ISO>", note: string | null }`.
- **Feature Flag:** Controlled by `crmSettings.allowOwnerFollowUps` (`getCrmPlatformSettings()`). When disabled by admin settings, the follow-up panel is cleanly hidden.
- **Persistence:** Creates a `LeadFollowUp` record (`assignedToUserId: actor.userId`, `timezone: "Asia/Kolkata"`, `status: "PENDING"`, `note`) and updates `lead.nextFollowUpAt` plus a private `LeadActivity` (`isBuyerVisible: false`).

## Owner-Friendly Follow-Up Experience (Phase 38 Upgrades)
1. **Timezone Bug Fix:** Legacy `OwnerEnquiriesConsole` passed `new Date(followUpDueLocal).toISOString()`, which parsed in browser-local timezone rather than IST. Phase 38 replaces it with separate accessible **Date (IST)** + **Time (IST)** inputs converted deterministically via `buildIstIsoTimestamp(dateKey, timeHHMM)` from `src/lib/crm/ist-calendar.ts` with an explicit `IST (UTC+5:30)` badge.
2. **Deterministic IST Quick Shortcuts:** Reuses `getIstQuickFollowUpPresets()` (`Later today`, `Tomorrow 10:00 AM`, `Tomorrow 4:00 PM`, `Next week (Mon)`) to populate the inputs for explicit owner review — never silently auto-saving on shortcut click!
3. **Privacy & Non-Automation Honesty:** Clearly labels the section **Private Follow-Up Reminder** ("Visible only to you. Reminders are private and never contact the buyer automatically.") and disables **Schedule Reminder** until a valid IST date and time are selected.
4. **Limitations Documented:** Backend does not provide a separate owner follow-up completion/edit/delete endpoint (`followUpId` mutation is broker-scoped) and does not guarantee automated SMS/WhatsApp push delivery when a reminder becomes due.
