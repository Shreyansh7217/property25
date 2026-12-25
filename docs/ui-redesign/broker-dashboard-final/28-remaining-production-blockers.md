# 28 — Remaining Production Blockers & Unsupported Capabilities

## 1. Phase 7 Broker Dashboard Critical Blockers
**Zero critical blockers** remain for supported operational broker dashboard functionality (Overview, Lead CRM, Sales Pipeline/Kanban/Calendar, Property Inventory & Approvals, Commercial ₹25/₹49 Checkout & Payments, Business Analytics, Settings, Profile & Verification, Notification Center, Agency Management, and Locked Broker OS Previews).

## 2. Non-Critical Pre-Existing Repo Item (Transparently Disclosed)
- **`tests/broker-agency.test.ts:884` (Pre-Existing Date-Drift Test Fixture):** Hardcodes a `2026-11-15` analytics seed date that falls 31 days outside the rolling 30-day window on `2026-12-16` (`periodViews` expects `12`, gets `0`). Pre-dates Phase 7 redesign and was intentionally left untouched per strict preservation rules.

## 3. Unsupported Future Capabilities (Intentionally Locked `COMING_SOON` or Omitted)
- **18 Locked Broker OS Features:** Buyer Requirements, Smart Property Matching, Intelligent Lead Scoring, Duplicate Lead Detection, Lead Verification & Quality, Lead Disputes & Protection, Lead Import & Export, WhatsApp CRM, Unified Communication Inbox, AI Broker Assistant, AI Voice Calling Agent, Automation Builder, AI Property Description Generator, Bulk Property Upload, Property Brochure Generator, Advanced Property Sharing, Broker Network, and Co-Brokerage & Shared Deals.
- **Unsupported Commercial / Analytics Backend Ledgers:** Prepaid broker wallet, recurring memberships, pay-per-lead marketplace/CPL, realized broker revenue/commission ledgers, search impressions/CTR, custom date ranges, historical stage-transition cohorts, first-response SLA timing, CSV/PDF analytics exports, and MFA/2FA controls.
- **Environment Dependencies:** Live Razorpay credentials, Prisma PostgreSQL, and optional MongoDB `ListingOrder` store remain governed by deployment environment configuration (degrading gracefully when secondary stores are absent).
