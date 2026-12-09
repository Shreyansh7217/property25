# Content Security & Sanitization Standards

## 1. Input Sanitization (`src/validations/website-content.ts`)
- `sanitizeEditorialText`: Strips null bytes, `<script>`, `<iframe>`, `<object>`, `<embed>`, `<applet>`, `<meta>`, `<link>`, `<style>`, `<form>`, `<input>`, `<button>` tags, inline `on*=` event handlers, and `javascript:` / `vbscript:` / `data:text/html` payloads before persistence.
- `isSafeInternalOrHttpsUrl`: Permits only clean internal paths starting with `/` (without `//` or `..` traversal) or `https://` URLs.
- `safeEditorialImageSchema`: Restricts images to verified `/images/` assets or `https://` URLs.

## 2. Support Ticket Privacy & Role Separation
- **Customer Ticket Isolation**: `getUserSupportTicketDetail` and `addUserSupportTicketReply` verify `ticket.userId === actor.userId` (`403 FORBIDDEN` on cross-account attempts).
- **Internal Admin Note Isolation**: `listUserSupportTickets` and `getUserSupportTicketDetail` filter replies with `where: { visibility: "PUBLIC_THREAD" }`, ensuring `INTERNAL_ADMIN_NOTE` moderation entries are never returned to customers.
- **RBAC Separation**:
  - `admin:manage_cms_content`: Required for Dynamic Page Builder, Blog/Guides/Help articles, categories, tags, FAQs, and redirects.
  - `support:access_tickets`: Required for `/admin/support/tickets` and `/api/admin/support/tickets` (`SUPER_ADMIN`, `ADMIN`, `SUPPORT_STAFF` only).
