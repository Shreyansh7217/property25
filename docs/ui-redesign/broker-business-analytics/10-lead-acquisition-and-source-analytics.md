# 10 — Lead Acquisition and Source Analytics

## 1. Data Source Activated in Phase 34
`GET /api/broker/crm-analytics?days=7|30|90` (`getBrokerCrmAnalytics()` in [`src/modules/crm/lead-crm-service.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/crm/lead-crm-service.ts)) already returned `bySource: Array<{ source: string; count: number }>`, but prior UI builds omitted it completely.

## 2. Channel Label Normalization (`formatLeadSourceLabel`)
Implemented in [`src/lib/analytics/broker-metric-dictionary.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/analytics/broker-metric-dictionary.ts):
- `PROPERTY_DETAIL` → `Property Detail Enquiry`
- `PROJECT_DETAIL` → `Project Enquiry`
- `WHATSAPP` → `WhatsApp`
- `DIRECT` → `Direct Enquiry`
- `MANUAL` → `Manual CRM Entry`
- `IMPORT` → `Imported Lead`
- Unknown enum values gracefully title-case (`replace(/_/g, " ")`) rather than showing raw screaming-snake codes.

## 3. UI Presentation & Interaction
- Rendered in **Executive Overview** (`4-column stacked donut`) and **Leads & Pipeline** (`full-width horizontal donut`).
- Interactive hover, click, and keyboard focus highlight individual slices and show exact slice count + share (`%`).
- Deterministic insight engine (`buildDeterministicBrokerInsights`) highlights the dominant acquisition channel when `totalLeads >= 5` (e.g., `"Property Detail Enquiry accounted for 36 of 64 recorded leads in the last 30 days"`).

## 4. Explicit Scope Limitation
Per-source closed-won conversion rates and paid-channel attribution (UTM/ad-click CPL) are not exposed by `/api/broker/crm-analytics` and are therefore not fabricated.
