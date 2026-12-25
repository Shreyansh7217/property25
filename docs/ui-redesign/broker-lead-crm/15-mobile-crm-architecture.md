# 15 — Mobile CRM Architecture (Prompt 30 / Phase 7)

## Purpose-Built Mobile Strategy (Never Compressed Tables)
Rather than squishing an 8-column CRM table into horizontal phone scroll or bloating the DOM with hidden duplicate rows, `BrokerLeadsConsole` uses a safe `window.matchMedia("(max-width: 767px)")` viewport observer:
- **`≥ 768px` (Tablet & Desktop):** Renders the semantic Attio-grade `<table>` with sticky right `Actions`.
- **`< 768px` (`430px`, `390px`, `360px`, `320px`):** Renders dedicated touch-first **Mobile Lead Cards (`<article>`)** with zero horizontal overflow (`scrollWidth === clientWidth`).

## Mobile Lead Card Anatomy
1. **Header Row:** `LeadIdentityCell` (`36px` Burgundy initials avatar, buyer name, intent + contact preference, optional Lock badge for Staff) + `LeadPriorityBadge` (`HOT` / `WARM` / `COLD`).
2. **Status & Source Strip:** `BrokerStatusBadge` + `LeadSourceBadge`.
3. **Property Requirement Box:** Warm-tinted card showing property title, `{locality}, {city}`, and tabular Indian asking price (`₹5.4 Cr` / `₹2.6 Lakh / mo`).
4. **Operational Footer:** Assigned agent name + next IST follow-up / last updated date.
5. **Touch-Sized Dual Actions (`h-11` = `44px`):** `Quick View` (opens full-height `BrokerLeadDetailDrawer`) and `Full CRM →` (`/dashboard/broker/leads/[id]`).

## Accessible Mobile Filter Sheet (`Sheet`)
- Triggered by the compact `Filters` button (with live active count badge) beside the mobile search bar.
- Uses **draft filter state** while editing (`Pipeline Stage`, `Priority`, `Assigned Agent`, `Follow-Up Window`, `Lead Source`, `Property City`, `Received Date Window` — all `h-11` touch targets).
- Sticky bottom footer with explicit **`Reset`** and **`Apply Filters`** (`h-11`) buttons — zero disruptive mid-edit server reloads!

## Visual Proof
- Mobile Cards `390px`: [02-crm-cards-390.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-lead-crm/screenshots/mobile/02-crm-cards-390.png)
- Mobile Cards `320px`: [04-crm-cards-320.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-lead-crm/screenshots/mobile/04-crm-cards-320.png)
- Mobile Filter Sheet `390px`: [06-mobile-filter-sheet.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-lead-crm/screenshots/interaction-states/06-mobile-filter-sheet.png)
