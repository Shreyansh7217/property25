# 02 — Property Owner vs. Broker Product Architecture

Phase 8 establishes intentional product differentiation between Property25's **Broker Operating System** (Phase 7) and the **Property Owner Dashboard** (Phase 8).

| Dimension | Broker Business Dashboard (Phase 7) | Property Owner Dashboard (Phase 8) |
| --- | --- | --- |
| **Target User** | Full-time real estate agents, agencies & sub-agents managing 10–500+ leads/listings | Individual home sellers, landlords & multi-property owners (typically 1–3 properties) |
| **Workspace Surface** | `.property25-broker-shell` (`#F8F6F1` crisp architectural slate-tinted canvas) | `.property25-owner-shell` (`#F8F4EA` warmer Ivory Creme approachable canvas) |
| **Navigation Model** | 4 operational groups + 9 collapsible Broker OS groups (`18` locked upcoming modules) | Concise 3-group flat list (`Workspace`, `Listing Plan`, `Account` — 9 real routes max, zero locked OS bloat) |
| **Header Complexity** | `Cmd+K` global command palette, Quick Create menu, Agency identity, bell, account | Lightweight breadcrumb, single `Post Property` CTA, notification bell, account menu |
| **Visual Density** | High-density Attio/Linear CRM tables & 6-stage Kanban columns | Comfortable Airbnb Host / Zillow Rental Manager spacing (`28–32px` sections, photography-led cards) |
| **Portfolio Presentation** | Bulk table-first inventory with agency assignment columns | Adaptive: First-time onboarding (0) → Full-width Spotlight card (1) → 16:10 Photography Grid (2+) |
| **Enquiry Experience** | Lead marketplace, Kanban pipeline, lead assignment, follow-up SLA workspace | Approachable `Recent Buyer Enquiries` cards with plain-language status labels & privacy-first preview |
| **Commercial Rules** | `₹25` / listing min-5 launch batch (`₹125`) vs. `₹49` standard | Self-Owner 30-day single active listing slot: `₹99` new / `₹149` renewal; slot releases on `SOLD`/`RENTED` |
| **Terminology** | CRM, Pipeline, Agency Scope, Sub-Agent Routing, Lead Acquisition | My Properties, Buyer Enquiries, Listing Plan, Active Listings, Pending Review |
