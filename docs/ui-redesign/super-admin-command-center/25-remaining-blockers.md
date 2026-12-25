# 25 — Remaining Blockers & Transparent Disclosures

## Phase 41 Super Admin Command Center Blockers
- **Critical / High / Medium Blockers in Scope: `0`.**
- All build, typecheck, ESLint (`--max-warnings=0`), token hygiene (`0` `text-secondary`), 12-suite Vitest (`65/65` tests), and 11-viewport Playwright responsive/visual gates pass cleanly.

## Pre-Existing Unrelated Repository Item (Outside Phase 41 Scope)
1. **`tests/broker-agency.test.ts:884` (`periodViews` expects `12`, receives `0`):**
   - Caused by a pre-existing hardcoded `2026-11-15` analytics seed date falling >30 days before `2026-12-17`. Intentionally left untouched to preserve strict Phase 41 scope.

## Intentionally Preserved Future / Sub-Module Boundaries
1. **101 Locked Future Super Admin Capabilities & 25 Partial Capabilities:** Intentionally remain locked behind `AdminComingSoonDialog` (including System Health Monitoring, Database Health, Automated Backups, AI Fraud Detection, Automated Voice Calling Agent, and Payment Reconciliation) — zero fabricated telemetry or fake operational screens were added.
2. **Sub-Module Deep Page Redesigns (Scheduled for Prompts 42–47):**
   - Prompt 42: User Management, Brokers, Owners, Builders & Verification Workflows
   - Prompt 43: Property Management & Moderation Console
   - Prompt 44: Centralized Lead CRM, Enquiries & Site Visits
   - Prompt 45: Payments, Pricing, Subscriptions & ₹25 Offer Administration
   - Prompt 46: Website CMS, Media, Editorial Blog & SEO
   - Prompt 47: Security, RBAC, Audit Logs & System Settings Finalization
   - All existing sub-routes automatically inherit the upgraded Phase 41 `AdminShell`, single-row Global Header, Quick Actions, Command Palette, and `AdminPageHeader` immediately without regression.

## Recommended Pre-GA Staging Verification Steps (Non-Blocking)
1. Execute an authenticated staging walkthrough on live MongoDB data verifying `/admin?range=7d`, `30d`, `90d`, and `all` with seeded `ListingOrder`, `EarlyAccessLead`, `BusinessVerification`, and `Property` records.
2. Run a live VoiceOver / NVDA screen-reader pass across the Command Palette, collapsed rail Popovers, and Growth Chart Data Table mode.
3. Measure real-user Field Core Web Vitals (CrUX LCP/INP/CLS) post-deployment on Vercel.
