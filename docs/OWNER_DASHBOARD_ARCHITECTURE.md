# Property Owner & Landlord Dashboard Architecture

## Overview
Prompt 11 implements the complete **Property Owner & Landlord Portal** inside BhumiSetu on top of the existing single-source-of-truth Next.js App Router, PostgreSQL/Prisma schema, and RBAC authorization infrastructure (`src/modules/owner/`, `src/modules/notifications/`, `src/modules/properties/analytics-service.ts`).

## Route Structure
- `/dashboard/owner` — Owner Dashboard Overview (`src/app/dashboard/owner/page.tsx`, `src/components/owner/owner-overview-view.tsx`)
- `/dashboard/owner/properties` — Enhanced Inventory Manager (`SellerPropertiesManager` with Grid/Table view toggle, quick status tabs, sort controls, Pending Revision badge)
- `/dashboard/owner/properties/new` — Redirects cleanly to `/post-property` (reusing the Prompt 09 multi-step posting wizard without duplication)
- `/dashboard/owner/properties/[id]` — Owner Property Cockpit (`src/components/owner/owner-property-cockpit.tsx`)
- `/dashboard/owner/properties/[id]/edit` — Redirects cleanly to `/dashboard/properties/[id]/edit`
- `/dashboard/owner/properties/[id]/analytics` — Property Analytics Dashboard (`src/components/owner/owner-property-analytics-view.tsx`)
- `/dashboard/owner/enquiries` — Buyer & Tenant Enquiry Inbox (`src/components/owner/owner-enquiries-console.tsx`)
- `/dashboard/owner/notifications` — Real Event Notification Center (`src/components/owner/owner-notifications-console.tsx`)
- `/dashboard/owner/profile` — Owner Profile & Public Privacy Controls (`src/components/owner/owner-profile-editor.tsx`)
- `/dashboard/owner/settings` — Owner Notification & Account Settings (`src/components/owner/owner-settings-console.tsx`)
- `/owner/[publicIdentifier]` — Opt-in Public Owner Advertiser Page (`src/app/(public)/owner/[publicIdentifier]/page.tsx`)

## Navigation & Layout
`src/app/dashboard/layout.tsx` authenticates the session once and delegates navigation framing to `src/components/dashboard/dashboard-frame.tsx`. When navigating inside `/dashboard/owner/**`, `DashboardFrame` automatically activates the tailored Owner Portal sidebar including unread notification badge counts without duplicating sidebars.
