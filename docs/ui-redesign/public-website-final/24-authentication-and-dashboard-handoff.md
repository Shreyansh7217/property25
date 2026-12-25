# 24 — Authentication & Dashboard Handoff Specification (Prompts 26–50)

**Purpose:** Technical, visual, and architectural handoff from the completed Public Website phase (Prompts 01–25) to the next three transformation stages:
- **Phase 6 (Prompt 26):** Authentication, Account Verification & Onboarding Experience
- **Phase 7 (Prompts 27–35):** Broker & Agency Dashboard + CRM + Listing Checkout
- **Phase 8 (Prompts 36–41):** Property Owner & Customer/Buyer/Tenant/Builder Dashboards
- **Phase 9 (Prompts 42–50):** Super Admin Dashboard, Cross-Platform Integration & Production QA

## 1. Locked Shared Brand & Design System Foundation (MUST REUSE)

All upcoming auth screens and dashboards MUST consume the established design system without creating parallel themes:
- **Token Source:** `src/design-system/tokens.css`, `src/styles/globals.css`, `src/lib/constants/design-tokens.ts`
- **Theme Wrapper:** Ensure `.property25-theme` wraps auth and dashboard layouts consistently (just as verified on `(public)/layout.tsx`, `not-found.tsx`, and `error.tsx`).
- **Locked Palette:**
  - Burgundy Prime `#6B0F29` (`--primary`) — primary submit buttons, active nav states, focus rings, key KPI emphasis
  - Slate Blue `#2F4A64` (`--accent`, `slate-blue-700`) — secondary actions, broker/agency structural accents, info badges
  - Soft Gray `#D5D9DD` (`--border`) — hairline table/card/sidebar dividers
  - Ivory Creme `#F8F4EA` (`--warm`, `--section`) — warm auth side panels, highlight cards, subtle header bands
  - Deep Slate `#1E2936` (`--foreground`, `--inverse`) — headings, data typography, primary input values, dark navigation chrome where appropriate
- **Typography:** Local `Manrope` (`--font-display`) + `Inter` (`--font-sans`) with `tabular-nums` for all pricing, INR currency, lead counts, analytics tables, and payment figures.
- **Tailwind Version Constraint:** Strict **Tailwind CSS 3.4** (`node scripts/design-system/validate-tokens.mjs` + `tests/ui08-production-readiness.test.tsx` ban Tailwind v4 syntax and low-contrast `text-secondary`).

## 2. Reusable Production Components Ready for Immediate Consumption

- **Core Controls (`src/components/ui/`):** `Button`, `Input`, `Select`, `Textarea`, `Field`, `OtpInputGroup`, `SpecializedInputs`, `SegmentedControl`, `Switch`, `Slider`, `Badge`, `Card`, `Alert`, `AlertDialog`, `Dialog`, `Drawer`, `Popover`, `Combobox`, `SearchableCombobox`, `Accordion`, `Separator`, `Spinner`, `ErrorState`.
- **Global Navigation & Feedback:** `GlobalNavigationProgress` (`src/components/loading/navigation-progress.tsx`), `BrandIdentity` / `BrandSymbol` (`src/components/brand/brand-logo.tsx`), `Container` (`src/components/layout/primitives.tsx`).
- **Property & Posting Modules:** `PropertyPostingWizard`, `PropertyListingPreview`, `EditorialFaqAccordion`.

## 3. Existing Route & Security Contracts to Preserve (DO NOT BREAK)

### A. Authentication & Verification Routes (Prompt 26 Scope)
- `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/complete-profile`
- `/broker/login`, `/broker/onboarding`, `/broker/status`
- `/account/access-review`, `/account/restricted`
- `/admin/sign-in`
- **Non-Negotiable Auth Contracts (`tests/listing-payments-database.test.ts` — 63/63 PASS):**
  - Explicit Viewer vs Lister role separation (Viewer cannot log into Lister-only endpoints; Viewer requires mobile number for photo/location reveal without OTP).
  - Password broker registrations auto-approved per existing account rules while preserving account holds and owner conflict checks.
  - Explicit Google OAuth intent handling and phone completion return-path preservation.
  - Adaptive `scrypt` hashing, hashed session tokens, active session revocation (`/dashboard/sessions`), and RBAC enforcement (`src/lib/auth/rbac.ts`, `src/lib/auth/session.ts`).

### B. Broker & Agency Dashboard Routes (Prompts 27–35 Scope)
- `/dashboard/broker`, `/dashboard/broker/properties`, `/dashboard/broker/properties/new`, `/dashboard/broker/properties/[id]` (`edit`, `preview`, `analytics`), `/dashboard/broker/pending-approvals`
- `/dashboard/broker/leads`, `/dashboard/broker/leads/[id]`, `/dashboard/broker/inbox`, `/dashboard/broker/views`, `/dashboard/broker/analytics`
- `/dashboard/broker/agency`, `/dashboard/broker/agency/team`, `/dashboard/broker/agency/invitations`, `/dashboard/broker/agency/assignments`
- `/dashboard/broker/listing-checkout`, `/dashboard/broker/payments`, `/dashboard/broker/payments/[id]`, `/dashboard/broker/payment-success`, `/dashboard/broker/payment-failed`
- `/dashboard/broker/profile`, `/dashboard/broker/verification`, `/dashboard/broker/notifications`, `/dashboard/broker/settings`, `/dashboard/broker/support`
- **Critical Contracts:** Cross-agency IDOR isolation, suspended-agency mutation blocks, HMAC-SHA256 agency invitations, Broker `₹25 × min 5` batch Razorpay checkout (`₹125` minimum, `₹49` 30-day renewal), CRM Kanban/Table pipelines & IST follow-up reminders. *(Also fix pre-existing date fixture in `tests/broker-agency.test.ts:884` during this track.)*

### C. Property Owner, Buyer, Tenant & Builder Dashboards (Prompts 36–41 Scope)
- **Owner:** `/dashboard/owner`, `/dashboard/owner/properties` (`new`, `[id]`, `edit`, `analytics`), `/dashboard/owner/enquiries`, `/dashboard/owner/rentals`, `/dashboard/owner/listing-checkout` (`₹99/30d`, `₹149` renewal, 1 active/pending limit), `/dashboard/owner/payments`, `/dashboard/owner/profile`, `/dashboard/owner/notifications`, `/dashboard/owner/settings`
- **Buyer / Tenant / Shared:** `/dashboard`, `/dashboard/buyer`, `/dashboard/buyer/saved-properties`, `/dashboard/buyer/enquiries`, `/dashboard/tenant`, `/dashboard/tenant/rentals`, `/dashboard/profile`, `/dashboard/sessions`, `/dashboard/support`, `/dashboard/billing`, `/dashboard/notifications`, `/dashboard/settings`
- **Builder:** `/dashboard/builder`, `/dashboard/builder/projects`, `/dashboard/builder/projects/[id]`, `/dashboard/builder/properties`, `/dashboard/builder/leads`, `/dashboard/builder/team`, `/dashboard/builder/profile`
- **Checkout:** `/checkout/[purchaseId]`

### D. Super Admin Dashboard Routes (Prompts 42–45 Scope)
- `/admin` + 55 sub-routes across `properties`, `projects`, `societies`, `developers`, `users`, `agencies`, `verifications`, `enquiries`, `leads` (including `captured` & `early-access`), `site-visits`, `payments`, `billing`, `subscriptions`, `rentals`, `home-loans`, `cms`, `content`, `website/*`, `seo`, `locations`, `media`, `notifications`, `support/tickets`, `audit-logs`, `settings/*`, `system/performance`.
- **Critical Contracts:** `AdminShell` RBAC guards, immutable `AuditLog` entries for privileged contact reveals, moderation transitions, early-access campaign controls, and CMS publishing/versioning.

## 4. Recommended Dashboard UX Standards for Prompts 26–50
- Keep dashboard chrome crisp and dense enough for real brokerage/owner/admin workflows (compact KPI tiles, `tabular-nums`, sticky table headers, explicit status badges using semantic tokens — never marketing hero banners inside dashboards).
- Reuse `GlobalNavigationProgress`, `ErrorState`, `ContentEmptyState`, and structured route-level `loading.tsx` skeletons across every authenticated workspace.
- Maintain zero leakage between public URLs and private dashboard endpoints.
