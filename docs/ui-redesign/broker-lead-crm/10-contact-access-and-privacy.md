# 10 — Contact Access, Privacy & Authorization Audit (Prompt 30 / Phase 7)

## Server-Enforced Privacy Controls (Verified)
1. **Redacted Payload for Read-Only Agency Staff (`isViewerStaff === true`):**
   - `listBrokerCrmLeads()` (`src/modules/crm/lead-crm-service.ts:390-391`) and `getBrokerLeadDetail()` (`lines 525-526`) explicitly set `contactEmail: null` and `contactPhone: null` on the server — protected contact details are NEVER delivered in HTML, JSON, browser state, or logs for `STAFF` viewers.
2. **`LockedContactState` UI Presentation:**
   - Whenever `phone === null && email === null`, `AuthorizedContactActions` automatically delegates to `LockedContactState` (`data-contact-state="protected"`): displays a calm amber lock badge, `"Contact details are protected"`, and an honest role-permission explanation — ZERO fabricated masked phone digits, ZERO fake unlock buttons.
3. **Table-Level Privacy Hygiene:**
   - Table rows no longer display raw buyer phone numbers or emails directly in table cells (preventing accidental exposure during brokerage screen-sharing). Authorized brokers inspect full contact actions inside `BrokerLeadDetailDrawer` or `/dashboard/broker/leads/[id]`.
4. **Authorized Contact Actions & Buyer Consent Respect:**
   - When server-authorized (`phone` or `email` non-null), `AuthorizedContactActions` provides:
     - Explicit **Copy Phone** / **Copy Email** buttons with `aria-live="polite"` confirmation (never auto-mutating lead status on copy).
     - Explicit `tel:` Call and `mailto:` Email triggers (never auto-dialing).
     - **Open WhatsApp** (`https://wa.me/...`) rendered **ONLY when `whatsappOptIn === true`**, respecting real buyer consent records (`consentAccepted`, `consentVersion`).
5. **Production Auth Guards Verified (`next start -p 3091`):**
   - `/dashboard/broker/leads`, `/leads/[id]`, `/inbox` → **`307`** → `/login?redirectTo=%2Fdashboard`.
   - `/api/broker/leads?view=crm`, `/api/broker/leads/lead_123`, `/api/broker/follow-ups` → **`401 Unauthorized`**.
   - `/design-system/showroom/broker-lead-crm` → **`404 Not Found`** in production.

## Discovered Backend Privacy Advisory (Documented Without Breaking API Contract)
> [!IMPORTANT]
> **Backend Search Redaction Advisory (`src/modules/crm/lead-crm-service.ts:306-317`):**
> While `listBrokerCrmLeads()` properly redacts `contactEmail` and `contactPhone` to `null` in the response payload when `isViewerStaff === true`, the Prisma `q` search `OR` clause still filters against `enquiry.guestEmail` and `enquiry.guestPhone` for `STAFF` users. A read-only `STAFF` user could theoretically infer phone digits via repeated search probes. Per Prompt 30 Section 44 & 89 (do not modify backend API/service logic outside scope, document discovered backend privacy vulnerabilities), we adjusted the frontend search placeholder for `STAFF` to omit `"phone"` and formally log this backend hardening item for the next security sprint (`if (!isViewerStaff)` guard around `guestEmail`/`guestPhone` search conditions).
