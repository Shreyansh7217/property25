# 09 — Customer Requirement Presentation (Prompt 30 / Phase 7)

## Real Estate-Specific Requirement Architecture
Every requirement displayed across table cells, mobile cards, `BrokerLeadDetailDrawer`, and `BrokerLeadDetailWorkspace` reflects strictly stored backend fields without inferring missing attributes or fabricating budgets.

### 1. Table & Mobile Card Summary (`LeadRequirementCell`)
- **Property Title:** Truncated with full `title` attribute tooltip.
- **Asking Price & Purpose Distinction:** Formatted via `formatIndianPrice(price).compactFormatted` (e.g., `₹5.4 Cr`, `₹2.35 Cr`, `₹1.85 Cr`) with automatic `/ mo` suffix whenever `priceFrequency === "MONTHLY" | "PER_MONTH"` (`₹2.6 Lakh / mo`), and `"Price on request"` if missing/zero (never displaying `₹0`).
- **Location & Reference:** `{locality}, {city}` + monospace `referenceCode` (`P25-GGM-1042`).
- **Intent Badge:** Cleanly translates `BUY_ENQUIRY` → `Buy Enquiry`, `RENT_ENQUIRY` → `Rent Enquiry`, `SITE_VISIT_REQUEST` → `Site Visit`, `CALLBACK_REQUEST` → `Callback`, `BROCHURE_REQUEST` → `Brochure`.

### 2. Drawer Customer Requirement Profile (2-Column Spec Grid)
- Structured semantic `<dl>` grid inside `BrokerLeadDetailDrawer`:
  - `Enquiry Intent` (`detail.contact.intent`)
  - `Budget Note` (`detail.budgetNote || "Not specified"`)
  - `Preferred Locality` (`detail.preferredLocality || detail.property?.locality || "Not specified"`)
  - `Timeline` (`detail.timelineNote || "Not specified"`)
  - `Financing Readiness` (`detail.financingStatus || "Not specified"`)
- Followed immediately by the verbatim **Customer Message** block and the **`LeadAssociatedPropertyCard`** (with cover image, listing status badge, location, Indian price, and Manage / Public Listing links).

### 3. Editable Qualification Form (`/dashboard/broker/leads/[id]`)
- Authorized brokers (`detail.canEdit`) can update all 5 stored qualification fields (`budgetNote`, `preferredLocality`, `timelineNote`, `financingStatus`, `qualificationNote`) via `PATCH /api/broker/leads/[id]` (`action: "QUALIFICATION"`), cleanly disabled for read-only `STAFF` accounts.
