# 25 — Remaining Blockers, Limitations & Transparent Disclosures

## Production Blockers Inside Owner Dashboard Scope
- **Count: 0 critical / 0 high / 0 medium UI or build blockers inside `/dashboard/owner/**`.**
- All TypeScript (`npm run typecheck`), ESLint (`--max-warnings=0`), Next.js Production Build (`npm run build`), 11 cross-platform Vitest regression suites (`60/60`), and 11-viewport Playwright visual checks (`0px` overflow, `0` console/page errors) pass cleanly.

## Pre-Existing Unrelated Repository Item (Outside Prompt 40 Scope)
1. **`tests/broker-agency.test.ts:884` (`periodViews` expects `12`, receives `0`):**
   - **Cause:** Pre-existing test fixture hardcodes analytics seed date `2026-11-15`, which now falls outside the rolling 30-day window relative to `2026-12-17`.
   - **Status:** Intentionally untouched to keep Prompt 40 scoped strictly to Owner Dashboard Finalization without altering Broker backend test fixtures. Recommended for a 1-line relative-date fix in a dedicated test-hygiene maintenance task.

## Intentionally Locked / Unavailable Backend Capabilities (Honest Scope Boundaries)
1. **38 Locked Future Owner Capabilities (Bonus 39.1):** Remain intentionally locked behind `OwnerComingSoonDialog` until corresponding backend services, AI pipelines, or legal/payment integrations are built.
2. **Rental Operations Module (`BE-12` — `/dashboard/owner/rentals`):** Remains feature-gated (`notFound()`) and excluded from active navigation until backend rental workflows are enabled.
3. **Owner Profile Photo Upload:** Not currently backed by an owner avatar upload endpoint; Profile cleanly renders an elevated initials badge without a fake upload button.
4. **Automated SMS & WhatsApp Alert Channels:** Explicitly disclosed in Owner Settings -> Notification Preferences as not active yet; only live In-App and Email notification preferences are togglable.
5. **Self-Owner Document KYC Upload & TOTP 2FA:** Not backed by Self-Owner backend workflows; Verification & Security tabs present only real account verification fields and live `PUT /api/account/password` + `/dashboard/sessions` + `/dashboard/settings` links.
6. **Paid Featured Listing Boosts / Wallet Credits for Self-Owners:** Remain disabled by business rule; Self-Owner monetization stays transparently scoped to ₹99 new 30-day listings and ₹149 30-day renewals.

## Recommended Pre-GA Staging Checks (Non-Blocking for Phase 41 Handoff)
1. Run an authenticated end-to-end Razorpay sandbox payment + email verification + password reset smoke test against a live staging Postgres instance.
2. Perform a live VoiceOver / NVDA screen-reader walkthrough across Owner Profile, Settings, and Notifications on staging.
3. Capture real-user Field Core Web Vitals (CrUX LCP/INP/CLS) once deployed to Vercel production (never fabricate lab numbers as field CWV).
4. Remember to remove or keep dev-only `src/app/design-system/showroom/owner-dashboard-final/` guarded (it is already strictly protected via `if (process.env.NODE_ENV === "production") notFound();`).
