# 09 — Contact Permission and Communication Rules

## Contact Visibility Rules
- **Authorized Direct Contact:** Displayed inside `OwnerEnquiryDetailPanel` ONLY when the authenticated server response (`listOwnerEnquiriesEnhanced`) populates `senderPhone` and/or `senderEmail`.
- **Restricted Contact Fallback:** Whenever both `senderPhone` and `senderEmail` are null/absent, the UI displays a calm dashed privacy card showing `senderContactSummary` (when provided by the backend) or a clear restriction notice. No phone/email inputs, hidden DOM data attributes, or contact links are rendered.
- **Zero List/URL Leakage:** Buyer phone numbers and emails are excluded from inbox list items, Overview preview cards, search URLs, and error banners.

## Communication Channel Safeguards
1. **Phone Call (`Call Buyer`):**
   - Uses sanitized `tel:` link (`buildTelHref(senderPhone)`).
   - Never triggers on page load or row selection.
   - Never automatically marks the enquiry as `CONTACTED`, never fabricates call duration, and never fabricates call completion.
2. **WhatsApp (`WhatsApp`):**
   - Desktop button opens an accessible **Review WhatsApp message** `Dialog` pre-populated with a polite, property-contextual editable draft (`buildDefaultWhatsAppDraft`).
   - Only after explicit owner confirmation on **Open WhatsApp** does a new tab open `https://wa.me/<digits>?text=...` (`rel="noopener noreferrer"`).
   - Never sends automatically, never integrates a new WhatsApp Business API, never fabricates delivery or read receipts, and never marks the enquiry as responded simply because WhatsApp opened.
3. **Email (`Email Buyer`):**
   - Uses explicit user-triggered `mailto:` link (`buildMailtoHref`) with reviewable property subject and greeting in the owner's email client.
   - Never sends emails server-side automatically or fabricates delivery status.
4. **Copy to Clipboard:**
   - Provides a temporary 2-second visual checkmark (`Check` icon) without triggering any API mutation or status change.
