# 09 — Sidebar Navigation Architecture (Prompt 29 / Phase 7)

## Grouped Information Architecture
Defined in [broker-navigation-config.ts](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-navigation-config.ts), every sidebar destination maps strictly to a verified production page under `src/app/dashboard/broker/`.

### 5 Operational Sections
1. **Workspace**
   - `Overview` (`/dashboard/broker`, exact)
2. **Leads & CRM**
   - `Enquiries & Leads` (`/dashboard/broker/leads`, matches `/leads/[id]`)
   - `Inbox` (`/dashboard/broker/inbox`)
3. **Portfolio**
   - `My Properties` (`/dashboard/broker/properties`, matches `/properties/[id]/*`, explicitly excludes `/properties/new`)
   - `Add New Property` (`/dashboard/broker/properties/new`, gated by `canPost`)
   - `Pending Approvals` (`/dashboard/broker/pending-approvals`)
   - `Property Views` (`/dashboard/broker/views`)
4. **Business**
   - `Analytics` (`/dashboard/broker/analytics`)
   - `Payment History` (`/dashboard/broker/payments`, matches `/payments/[id]`, `/payment-success`, `/payment-failed`)
   - `Listing Checkout` (`/dashboard/broker/listing-checkout`, restrained `₹25` pill)
   - `Agency & Team` (when agency exists) / `Create Agency` (when independent) (`/dashboard/broker/agency`, matches `/agency/*`)
5. **Account**
   - `Broker Profile` (`/dashboard/broker/profile`)
   - `Verification` (`/dashboard/broker/verification`)
   - `Notifications` (`/dashboard/broker/notifications`, live unread count synced with `NOTIFICATION_SYNC_EVENT`)
   - `Settings` (`/dashboard/broker/settings`)
   - `Support` (`/dashboard/broker/support`)

## Active State Precision & Visual Styling
- `resolveActiveBrokerNavId()` enforces exact-match precedence first, then longest matching prefix respecting `excludePrefixes` — guaranteeing `/dashboard/broker/properties/new` highlights **Add New Property** while `/dashboard/broker/properties/prop-123/edit` highlights **My Properties** cleanly.
- Active rows render a crisp `3px` Burgundy Prime (`bg-primary`) left indicator rail paired with `#F2E5E9` (`bg-primary-subtle`) fill and `#6B0F29` (`text-primary`) bold text/icon.
- Live unread notifications badge automatically decrements/clears whenever the broker marks notifications read inside `GlobalNotificationBell` or the Notification Center.
