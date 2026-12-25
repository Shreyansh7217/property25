# 18 — Security, Privacy & Cache Isolation Validation

## Security Controls Audited & Preserved
1. **Server-Side Gate Enforcement:** `src/app/admin/page.tsx` runs `assertPermission(actor, "admin:access_dashboard")` before fetching any overview data; unauthorized requests render `<AdminAccessNotice />` without executing database aggregations.
2. **Private Customer PII Minimization on Executive Overview:**
   - **Moderation Queue (`executive-overview-service.ts`):** Selects only `owner.fullName` — never selects or serializes owner/broker phone numbers or email addresses.
   - **Verification Queue:** Selects only `user.fullName`, `type`, `status`, `submittedAt` — **never** selects `details` JSON, Aadhaar numbers, PAN cards, or identity documents.
   - **Enquiries Preview & Command Search (`/api/admin/command-search`):** Never returns raw buyer phone numbers or email addresses; uses `senderLabel` (`guestName` or `"Marketplace Visitor"`).
   - **Recent Verified Transactions:** Selects only `_id`, `razorpayOrderId`, `accountType`, `purchaseKind`, `propertyIds`, `totalPaise`, `currency`, `status`, `createdAt` — **never** selects `keyId`, merchant secrets, card details, or gateway tokens.
   - **Recent Administrative Activity:** Selects only `action`, `entityType`, `actor.fullName`, `createdAt` — **never** serializes raw `previousState` / `nextState` payloads into the overview page HTML.
3. **Action Safety & Non-Destructive Command Center:**
   - Zero destructive actions (account suspension, deletion, property rejection, refunds, permission changes, feature activations) can execute from the Executive Dashboard, Quick Actions menu, or Command Palette.
   - All administrative actions route cleanly to dedicated authorized consoles with existing server-side validation and audit logging.
4. **Private Data & Cache Isolation:**
   - `src/app/admin/layout.tsx` and `src/app/admin/page.tsx` declare `export const dynamic = "force-dynamic";` and `robots: { index: false, follow: false }`, guaranteeing zero static prerendering or search-engine indexing of administrative records.
   - `/api/admin/command-search` sets `Cache-Control: no-store`.
   - `localStorage` stores ONLY non-sensitive UI preferences (`lsf_admin_sidebar_collapsed` `"0"/"1"` and up to 4 static navigation command IDs in `lsf_admin_recent_commands_v1`) — **zero** private customer, property, or financial records are persisted in browser storage.
   - Logout (`POST /api/auth/logout`) revokes session server-side, redirects via `router.replace("/login")`, and invokes `router.refresh()`.
5. **Production Dev Showroom Guard:** `src/app/design-system/showroom/super-admin-command-center/page.tsx` strictly returns `notFound()` when `process.env.NODE_ENV === "production"`.
