# Broker & Agency Dashboard Architecture

## Overview

The Prompt 12 Broker & Agency Management System extends **BhumiSetu — Property Exchange** inside the existing Modular Monolith without introducing separate multi-tenant backends or duplicating property models. Both **Mode A (Independent Broker)** and **Mode B (Multi-Agent Real Estate Agency)** operate over unified Prisma entities and server-side RBAC boundaries.

## Mode Detection & Portal Navigation

1. **`requireVerifiedBrokerOrOnboardingUser(actor)`** (`src/modules/agency/service.ts`):
   - Allows authenticated users holding `BROKER`, `AGENCY_ADMIN`, or `SUPER_ADMIN` roles, users with `UserProfile.accountType === "BROKER"`, OR active members of any `BROKER_AGENCY` `Organization`.
   - Rejects `GUEST`, non-broker `BUYER` / `OWNER` / `BUILDER` accounts, and suspended accounts with `401` / `403`.
2. **`getBrokerDashboardOverview(actor)`** (`src/modules/broker/service.ts`):
   - Resolves `agency = await getBrokerAgencyContext(actor)`.
   - Switches cleanly between `mode: "INDEPENDENT"` and `mode: "AGENCY"` without mock data or synthetic metrics.
3. **Role-Adaptive Navigation (`src/app/dashboard/layout.tsx` & `src/components/dashboard/dashboard-frame.tsx`)**:
   - Independent Brokers see Dashboard Overview, Properties, Post Property, Agency Setup / Invitations, Leads / Enquiries, Analytics, Notifications, Profile, and Settings.
   - Agency Owners, Admins, and Managers unlock Team & Roles, Invitations, and Property Assignments.
   - Agency Agents see Assigned Portfolio and their own listings while hiding Admin/Agency profile editing.
   - Read-only Viewers (`STAFF`) retain read visibility with listing mutation links disabled (`Add Property` hidden).

## App Router Modules (`/dashboard/broker/*` & Public)

| Route | Server Guard / Service | Purpose |
| --- | --- | --- |
| `/dashboard/broker` | `getBrokerDashboardOverview` | Overview KPIs, onboarding or agency banner, task reminders, chart, CMS FAQs |
| `/dashboard/broker/properties` | `listManagedProperties` + `getBrokerAgencyContext` | Scope-aware inventory (`all`, `mine`, `assigned`, `agency`), agent filter |
| `/dashboard/broker/properties/new` | `redirect("/post-property")` | Canonical 9-step property posting flow |
| `/dashboard/broker/properties/[id]` | `getBrokerPropertyDetail` | Listing summary, assignment switcher/history, moderation timeline |
| `/dashboard/broker/properties/[id]/analytics` | `getOwnerPropertyAnalytics` | Individual property analytics (shared securely for assigned agents) |
| `/dashboard/broker/agency` | `getBrokerAgencyContext` | Establish an agency or edit corporate/RERA agency profile |
| `/dashboard/broker/agency/team` | `listAgencyTeamAndInvitations` | Team roster, role transitions, suspension/removal, invite dispatch |
| `/dashboard/broker/agency/invitations` | `listIncomingInvitationsForActor` | Incoming invites list & single-use cryptographic token claim |
| `/dashboard/broker/agency/assignments` | `listAgencyPropertyAssignments` | Portfolio-wide agent assignment board & assignment audit trail |
| `/dashboard/broker/leads` | `listBrokerLeads` | Enquiry CRM pipeline scoped to own/assigned/agency listings |
| `/dashboard/broker/analytics` | `getBrokerAnalyticsOverview` | Consolidated brokerage analytics & agent attribution breakdown |
| `/dashboard/broker/notifications` | `listUserNotifications` | Persistent database alerts across invites, moderation & assignments |
| `/dashboard/broker/profile` | `getBrokerProfileAndSettings` | Broker identity, RERA compliance, opt-in public handle |
| `/dashboard/broker/settings` | `getBrokerProfileAndSettings` | Notification toggles, contact preference & active sessions |
| `/broker/[publicIdentifier]` | `getPublicBrokerProfile` | Opt-in public broker showcase (no raw emails/phones or drafts) |
| `/agency/[slug]` | `getPublicAgencyProfile` | Verified public agency storefront showcasing active inventory |
