# Notification Security, Privacy & Consent Safeguards

## 1. Recipient Authorization & Agency Isolation

1. **Strict User-Scoped Queries**:
   - Every user notification API (`/api/notifications`, `/api/notifications/[id]`, `/api/notifications/bell`, `/api/notifications/preferences`) scopes Prisma `WHERE` clauses by `userId: actor.userId`. Attempting to read or mutate another user's notification ID returns `404`.
2. **Agency Membership Verification**:
   - When an event is scoped to an agency (`organizationId`), `createUserNotification` and `dispatchNotificationEvent` verify that the target user holds an `ACTIVE` `OrganizationMembership`. Suspended or revoked agents never receive agency lead or property notifications.
3. **Safe Action URL Enforcement**:
   - `isSafeNotificationActionUrl()` blocks `javascript:`, `data:`, `vbscript:`, protocol-relative `//`, and path-traversal `..` URLs, falling back to `/dashboard`.

## 2. Template & Secret Protection

1. **Strict Variable Allowlist**:
   - `interpolateTemplateSafe()` only replaces placeholders in `ALLOWED_TEMPLATE_VARIABLES`. Unknown placeholders are stripped and HTML output is escaped via `escapeHtmlSafe()`.
2. **Zero Secret or Token Exposure**:
   - Provider API keys (`RESEND_API_KEY`, `MSG91_AUTH_KEY`, `TWILIO_AUTH_TOKEN`, `WHATSAPP_CLOUD_ACCESS_TOKEN`) are never returned in admin API responses.
   - Authentication verification/reset tokens are generated exclusively by `src/modules/auth/` and are never stored in admin delivery logs.
3. **Privacy-Masked Delivery Logs**:
   - `listAdminDeliveryLogs()` masks recipient emails (`su***@bhumisetu.in`) and phone numbers (`******3456`) via `maskRecipientIdentifier()`.

## 3. Demo Contact Isolation (`isDemoOrReservedRecipient`)

- Outbound external delivery (`EMAIL`, `SMS`, `WHATSAPP`) to `@avenueindia.local`, `@bhumisetu.local`, `@example.com`, `+91900000xxxx`, or records with `isDemo = true` is intercepted server-side and recorded as `status = "SIMULATED"` (`providerName = "demo-sandbox-guard"`).
