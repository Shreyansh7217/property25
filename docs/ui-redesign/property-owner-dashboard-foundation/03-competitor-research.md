# 03 — Competitor Intelligence Research (Property Owner & Host Dashboards)

Researched official product documentation and public UX patterns for leading global and Indian property owner platforms without fabricating authenticated screens or copying competitor branding.

## 1. Verified Reference Benchmarks

| Platform | Reference URL | Key Owner UX Takeaways Adopted for Property25 |
| --- | --- | --- |
| **Airbnb Host Dashboard** | `https://www.airbnb.com/host/homes` | Context-driven overview ("Today" / Needs Attention first), minimal top-level navigation, plain-language status badges, seamless scaling between 1-property micro-hosts and multi-property owners. |
| **Zillow Rental Manager** | `https://www.zillow.com/rental-manager/` | Clean split between listing visibility and tenant/buyer enquiry handling, prominent listing performance visibility, approachable non-enterprise controls suited to 1–20 units. |
| **Avail (by Realtor.com)** | `https://www.avail.co/` | Clear single-owner portfolio command center without heavy enterprise CRM tables; transparent next-step guidance. |
| **NoBroker Owner Dashboard** | `https://www.nobroker.in/` | Direct owner-to-seeker clarity, clear Buy/Rent/PG categorization, straightforward listing editing and media updates. |
| **Housing.com Owner Portal** | `https://www.housing.com/` | Photography-led listing cards, clear Buy/Rent labels, privacy-conscious buyer enquiry handling before exposing personal phone numbers. |
| **99acres My99acres** | `https://www.99acres.com/` | Explicit moderation lifecycle clarity (`Published`, `Under Review`, `Changes Requested`, `Expired`) and transparent views + response tracking. |

## 2. Synthesized Design Rules Applied in Phase 36

1. **Action-First Attention Strip:** Surface only genuine items requiring owner action (changes requested, missing cover photos, pending verification) — hide the block completely when nothing needs action.
2. **Single-Property Respect:** Never trap a 1-property owner inside a sparse 3-column grid; promote their property into a full-width architectural **Spotlight Card**.
3. **Plain Language Over CRM Jargon:** Replace `CONTACTED` / `NEW` / `PENDING_MODERATION` with calm, readable labels (`Responded`, `New`, `Under Review`).
4. **Privacy by Default on Overview:** Keep buyer phone numbers and emails off the overview preview cards (full authorized details live exclusively inside `/dashboard/owner/enquiries`).
