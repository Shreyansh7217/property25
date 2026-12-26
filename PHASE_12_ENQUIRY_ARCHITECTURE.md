# Phase 12 — Enquiry architecture

For developers.

```
Contact form or project panel
  → POST /api/enquiries      origin check, limits, consent, duplicate check
  → enquiry + lead (+ visit) in one transaction
  → recipient chosen on the server
  → notification row and email job
```

| Rule | Where |
|---|---|
| Recipient: assigned agent, then who listed it, then the owner | [enquiry-service.ts](src/modules/crm/enquiry-service.ts) |
| Project enquiry: the developer organisation's owner, admin or manager | same file |
| Same request again within 30 minutes is refused | same file |
| A retry reuses the same key, so it cannot create a second lead | contact forms |
| Visit times are Indian time, at least two hours ahead | [visit-time.ts](src/lib/property/visit-time.ts) |

The browser never says who receives an enquiry.
