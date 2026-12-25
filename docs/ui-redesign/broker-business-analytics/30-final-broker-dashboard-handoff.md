# 30 — Final Broker Dashboard Handoff (Prompt 35 Blueprint)

This audit inspects all broker modules implemented or refined across **Prompts 29–34** and establishes a concrete, prioritized refinement plan for **Super Master Prompt 35/50 (Complete Broker Dashboard Finalization, Global Visual Refinement, Cross-Module Integration, Broker Settings, Notifications, Responsive Perfection & Production Quality Audit)**.

## 1. Module-by-Module Completion & Consistency Matrix

| Broker Module | Primary Route(s) | Phase Upgraded | Design System Status | Route `loading.tsx` | Priority for Prompt 35 |
|---|---|---|---|---|---|
| Shell, Sidebar, Header & Command Palette | `src/components/broker/broker-shell.tsx` | Prompt 29 | `.property25-broker-shell` (`99/100`) | N/A | **P1:** Gate `Inbox` sidebar link behind `isWhatsappAiModuleEnabled()` |
| Business Overview | `/dashboard/broker` | Prompt 29 | Upgraded (`DashboardPageHeader`, KPIs) | Present (`loading.tsx`) | **P2:** Verify cross-links to Analytics, Payments & Leads |
| Lead CRM, Inbox & Detail Drawer | `/dashboard/broker/leads`, `/leads/[id]` | Prompt 30 | Upgraded (`broker-crm-primitives.tsx`) | `/leads` present; `/leads/[id]` **missing** | **P1:** Add `/leads/[id]/loading.tsx` |
| Sales Pipeline, Kanban, Calendar & Follow-Ups | `/dashboard/broker/leads` (views) | Prompt 31 | Upgraded (`broker-kanban-board.tsx`, `broker-sales-calendar.tsx`) | Covered by `/leads` | **P2:** Shared status badge harmonization check |
| Property Inventory & Detail Cockpit | `/dashboard/broker/properties`, `/properties/[id]`, `/pending-approvals` | Prompt 32 | Upgraded (`broker-property-primitives.tsx`) | `/properties` & `[id]` present; `/new` & `/pending-approvals` **missing** | **P1:** Add `properties/new/loading.tsx` & `pending-approvals/loading.tsx` |
| Commercial Workspace, Checkout & Billing | `/dashboard/broker/payments`, `/payments/[id]`, `/listing-checkout`, `/payment-success`, `/payment-failed` | Prompt 33 | Upgraded (`broker-commercial-primitives.tsx`) | All 3 core routes present | **P3:** Final regression pass |
| Business Analytics & Property Views | `/dashboard/broker/analytics`, `/dashboard/broker/views` | Prompt 34 | Upgraded (`broker-analytics-charts.tsx`, `broker-analytics-view.tsx`) | Both `loading.tsx` present | **P3:** Final regression pass |
| **Broker Account Settings** | `/dashboard/broker/settings` (`broker-settings-console.tsx`) | **Pre-Prompt 29** | **LEGACY** (`rounded-2xl bg-surface`, `text-accent`, generic `Card`, lowercase `"property25"`) | **Missing** | **P0 — Core Prompt 35 Target** |
| **Broker Profile & Verification** | `/dashboard/broker/profile`, `/verification` (`broker-profile-editor.tsx`) | **Pre-Prompt 29** | **LEGACY** (`Card`, generic badges/forms) | **Missing** | **P0 — Core Prompt 35 Target** |
| **Broker Notifications** | `/dashboard/broker/notifications` (renders `OwnerNotificationsConsole`) | **Pre-Prompt 29** | **LEGACY / Shared Owner UI** | **Missing** | **P0 — Core Prompt 35 Target** |
| **Agency Profile, Team, Assignments & Invitations** | `/dashboard/broker/agency*` (`agency-*.tsx`) | **Pre-Prompt 29** | **LEGACY** (`Card` headers & table styling) | **Missing (4 routes)** | **P1 — Prompt 35 Polish Target** |
| **Broker Support & WhatsApp Shared Inbox** | `/dashboard/broker/support`, `/inbox` | **Pre-Prompt 29** | Shared support / feature-flagged inbox | **Missing** | **P1/P2 — Harmonize header & nav guard** |

## 2. Concrete Cross-Module Inconsistencies Identified for Prompt 35
1. **Navigation Dead-End Risk (`broker-navigation-config.ts:148-150`):** The sidebar always renders `Inbox -> /dashboard/broker/inbox`, even though `src/app/dashboard/broker/inbox/page.tsx` returns `notFound()` when `isWhatsappAiModuleEnabled()` is `false`. **Fix in Prompt 35:** Pass `whatsappInboxEnabled={isWhatsappAiModuleEnabled()}` from `src/app/dashboard/broker/layout.tsx` into `BrokerDashboardShell` and `buildBrokerNavigationSections()` so disabled flags never expose a 404 link.
2. **Brand Casing Drift:** `broker-settings-console.tsx:76` (`"property25 Product Announcements"`) and `inbox/page.tsx:11` (`"WhatsApp Shared Inbox | property25"`) use lowercase `property25` instead of `Property25`.
3. **Un-Harmonized Account & Agency Consoles:** `broker-settings-console.tsx`, `broker-profile-editor.tsx`, `agency-profile-manager.tsx`, `agency-team-console.tsx`, `agency-assignments-console.tsx`, and `agency-invitations-console.tsx` do not yet use `DashboardPageHeader`, `DashboardSurface`, or `.property25-broker-shell` form spacing conventions established in Prompts 29–34.
4. **Shared `OwnerNotificationsConsole` Inside Broker Workspace:** `/dashboard/broker/notifications` delegates directly to `OwnerNotificationsConsole`; Prompt 35 should wrap or upgrade it cleanly with broker shell header/empty/filter polish without breaking the Owner Dashboard (Phase 8).
5. **Missing Route Skeletons (`loading.tsx`):** Add layout-matched `loading.tsx` files for `/settings`, `/profile`, `/notifications`, `/agency`, `/agency/team`, `/agency/assignments`, `/agency/invitations`, `/pending-approvals`, `/leads/[id]`, and `/properties/new`.
6. **Duplicated Small Helpers:** Status badge variants are defined cleanly in `broker-dashboard-primitives.tsx`, `broker-crm-primitives.tsx`, `broker-property-primitives.tsx`, and `broker-commercial-primitives.tsx` — audit during Prompt 35 to verify unified border/font-size/radius tokens across all 4 primitive modules.
7. **Pre-Existing Unrelated Test Fixture Date Drift (Informational):** `tests/broker-agency.test.ts:884` uses a hardcoded `2026-11-15` seed timestamp that drifts outside rolling 30-day windows after `2026-12-15` (do not touch unless explicitly authorized).

## 3. Prioritized Prompt 35 Execution Plan
1. **P0:** Redesign `/dashboard/broker/settings`, `/dashboard/broker/profile` (`/verification`), and `/dashboard/broker/notifications` using `DashboardPageHeader`, `DashboardSurface`, and locked Burgundy/Slate/Ivory tokens.
2. **P1:** Gate `/dashboard/broker/inbox` sidebar link behind `isWhatsappAiModuleEnabled()`, harmonize all 4 `/dashboard/broker/agency*` consoles, and add all missing route `loading.tsx` skeletons.
3. **P2:** Normalize `Property25` title/copy casing across all broker pages and verify unified button heights, badge scales, and card radii across Overview → Leads → Properties → Payments → Analytics → Settings.
4. **P3:** Run full cross-module 10-viewport Playwright regression sweep, accessibility keyboard audit, Next.js bundle audit, and live `next start` security verification for Broker Dashboard Final Sign-Off.
