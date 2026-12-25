# 07 — Authentication, Consent & Privacy Compliance

## Authenticated & Guest Experience
- **Guest Discovery & Enquiry:** Visitors can browse public property details, inspect advertiser profiles, and submit enquiries without forced login walls where backend policy allows public lead submission.
- **Authenticated User Prefill:** When a signed-in user opens `PropertyContactModal`, known account identity details (`name`, `phone`, `email`) prefill gracefully without overriding edits made in-session, and `trackAccountInterest()` fires non-blockingly so enquiry submission never stalls on analytics calls.
- **Access Restriction Handling:** If the backend responds with `401` / `403` (`ACCESS_RESTRICTED`), the state machine surfaces a clear, calm notice inside the sticky footer with an explicit sign-in link while preserving form data.

## Explicit DPDP-Aligned Consent Separation
- **Primary Enquiry Consent (Required):** Unchecked by default where required or explicitly acknowledged via checkbox linking directly to `/privacy`, persisted server-side as `ContactConsentRecord` (`ENQUIRY_CONTACT`).
- **WhatsApp Transactional Opt-In (Separate & Optional):** Distinct secondary checkbox (`whatsappOptIn`) never bundled silently into mandatory consent; persisted separately as `WHATSAPP_TRANSACTIONAL` when checked.

## Contact Privacy & Authorized Business Desk Reveal
- **Zero Personal Phone Leakage:** `restrictPropertyDetail()` ensures personal owner phone numbers are never serialized into public page HTML or RSC payloads.
- **Explicit Reveal Gate:** When `contactPreference === "BUSINESS_PHONE"` and an authorized business desk is configured, the user must explicitly confirm consent before calling `POST /api/properties/[slug]/contact-reveal`.
- **Rate Limiting & Auditability:** Server enforces `25/hr` reveal limit and persists `ContactRevealLog`.
- **Safe Actionable Links:** Once revealed, `Call Desk` uses sanitized `tel:` digits and `WhatsApp` uses `https://wa.me/<digits>?text=...` containing **strictly public property title and public reference code** — never private user PII, internal IDs, or private notes.
- **Zero Real Leads Created in QA:** All automated browser verification intercepted `POST /api/enquiries` cleanly in Playwright so zero real CRM leads, notifications, OTPs, calls, or WhatsApp messages were generated.
