# 12 — Available Leads Marketplace Assessment (Prompt 30 / Phase 7)

## Ground-Truth Business Model Audit
An exhaustive audit of `src/app/api/`, `src/modules/crm/`, `src/modules/broker/`, and `src/modules/listing-payments/` confirmed:
- **Property25 does NOT currently operate a separate "Available Leads Marketplace" or pay-per-lead credit store.**
- Instead, Property25 uses an **organic listing-driven enquiry model**:
  1. Brokers and agencies publish verified property listings (using the ₹25/listing batch pack, min 5 listings = ₹125 for 30 days via `/dashboard/broker/listing-checkout`).
  2. Property buyers and tenants submit verified enquiries (`PublicEnquiryCreateInput` with mandatory privacy consent) directly on published property and project pages.
  3. Enquiries automatically create scoped `Lead` records inside the advertiser's or agency's `/dashboard/broker/leads` CRM workspace (`Unassigned Queue` for agency managers to assign, or directly owned for independent brokers).

## Honest Product Representation (Zero Fabrication)
In strict compliance with Prompt 30 Section 06, 52, 55, and 89 (*"Do not assume every potential CRM capability exists. Do not create unsupported functionality merely to make the CRM look complete. Do not invent scarcity indicators or fake lead availability."*):
- No fictional "Available Leads to Buy" tab, fake locked-lead cards, synthetic lead prices, or fake competing-broker counts were fabricated.
- Agency managers have immediate 1-click access to their real **`Unassigned Queue`** (via the Summary KPI card and `Owner: Unassigned Only` filter) to distribute unassigned agency enquiries across their team.
- Brokers with zero leads see a clear, honest onboarding path connecting directly to **`Manage Shared Inventory`** (`/dashboard/broker/properties`) and **`₹25 Listing Pack Checkout`** (`/dashboard/broker/listing-checkout`).
