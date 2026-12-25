# 14 — Existing Communication Integration (Calls, WhatsApp, Email) (Prompt 31 / Phase 7)

## Verified Communication Capabilities & Privacy Enforcement
1. **Authorized Click-to-Call (`tel:`) & Email (`mailto:`):**
   - Rendered exclusively inside `AuthorizedContactActions` (in `BrokerLeadDetailDrawer` and `/dashboard/broker/leads/[id]`) when the server returns non-null `contact.phone` / `contact.email`.
   - Replaced with `LockedContactState` whenever the viewer is `STAFF` or contact is redacted.
   - Requires explicit broker click; never places automated calls, never claims call connection/recording, and provides clipboard copy feedback via `aria-live="polite"`.
2. **Authorized WhatsApp Deep Link (`wa.me`):**
   - Strictly gated by BOTH authorized contact visibility AND explicit `contact.whatsappOptIn === true`. Never triggers automated messages or claims message delivery.
3. **Existing WhatsApp CRM Shared Inbox (`/dashboard/broker/inbox` — `src/components/whatsapp-ai/shared-inbox-client.tsx`):**
   - Visually aligned with Property25's locked brand palette (`DashboardPageHeader`, Burgundy Prime `#6B0F29` active selection & outbound message bubbles, Warm Ivory `#F8F4EA` inbound surfaces, `BrokerStatusBadge`, accessible focus borders).
   - Preserves `data-testid="shared-whatsapp-inbox"`, explicit **`LIVE DISPATCH LOCKED · SIMULATION MODE`** honesty badge, 24-hour customer window state (`OPEN_24H`), `isOptedOut` suppression indicators, `Human Takeover` / `Resume Bot` controls, internal team notes, and strict organization isolation.
4. **Honesty Disclosures (Unsupported Backend Infrastructure):**
   - No automated VoIP dialer, call recording storage, manual call-duration log model, bulk WhatsApp broadcaster, or outbound CRM email composer exists in the backend — omitted transparently rather than mocked.
