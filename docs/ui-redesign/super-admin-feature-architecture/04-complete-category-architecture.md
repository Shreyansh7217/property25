# 04 — Complete 23-Category Navigation Architecture

## 1. Four-Tier Sidebar Hierarchy

To keep the Super Admin sidebar calm, authoritative, and scalable across **174 definitions and 23 categories**, navigation is structured into four distinct visual tiers inside `src/components/admin/admin-shell.tsx`:

| Tier | Scope | Categories Included | Default State | Purpose |
|---|---|---|---|---|
| **Tier 1 — Main Operational Workspace** | Quick operational links + Cat 01 | Overview, Property Operations, Website Management, System & Governance | Expanded | Immediate zero-click access to daily operational routes and 100% compatibility with existing Super Admin workflows |
| **Tier 2 — Core Platform Management** | Categories 02–10 | Users & Accounts, Properties, Leads & Enquiries, Projects & Builders, Locations, Payments & Revenue, Website CMS, Analytics & Reports, Support & Safety | **Collapsed by default** | Complete 76-panel core platform taxonomy with clean live/partial/planned status visibility |
| **Tier 3 — Future Expansion** | Categories 12–23 + Registry Discovery CTA | AI Command Center, Marketing & Growth, Communications, Advanced CRM, Financial Ops, Trust & Compliance, SEO & Growth Intel, Ad Management, Infrastructure, Business Ops, Property Services, Product Intel | **Collapsed by default** | Complete 98-capability long-term roadmap architecture; operational modules (`Feature Flag Management`) surface first inside mixed categories |
| **Tier 4 — Administration & Security** | Category 11 | Admin & Security | **Collapsed by default** | High-privilege governance strictly hidden from unauthorized staff roles via RBAC |

> In addition, the preserved **Release Locks** section (`data-testid="admin-sidebar-locked-features"`) remains available at the bottom of the sidebar to maintain 100% backward compatibility with the platform release-flag governance contract (`src/modules/features/registry.ts`).

## 2. Complete 23-Category Summary Table (`SUPER_ADMIN` View)

| # | Category Name | Sidebar Short Label | Tier | Total | Available | Partial | Coming Soon | Deduplicated Route Aliases |
|---:|---|---|---|---:|---:|---:|---:|---:|
| 01 | Platform Overview | Platform Overview | `MAIN_WORKSPACE` | 5 | 5 | 0 | 0 | 2 |
| 02 | User Management | Users & Accounts | `CORE_MANAGEMENT` | 7 | 7 | 0 | 0 | 0 |
| 03 | Property Management | Properties | `CORE_MANAGEMENT` | 9 | 6 | 2 | 1 | 0 |
| 04 | Lead and Enquiry Management | Leads & Enquiries | `CORE_MANAGEMENT` | 6 | 3 | 3 | 0 | 0 |
| 05 | Projects and Developers | Projects & Builders | `CORE_MANAGEMENT` | 5 | 3 | 2 | 0 | 1 |
| 06 | Location Management | Locations | `CORE_MANAGEMENT` | 6 | 5 | 1 | 0 | 3 |
| 07 | Payments and Revenue | Payments & Revenue | `CORE_MANAGEMENT` | 9 | 3 | 3 | 3 | 1 |
| 08 | Website CMS | Website CMS | `CORE_MANAGEMENT` | 9 | 8 | 1 | 0 | 3 |
| 09 | Analytics and Reports | Analytics & Reports | `CORE_MANAGEMENT` | 7 | 0 | 3 | 4 | 0 |
| 10 | Support and Moderation | Support & Safety | `CORE_MANAGEMENT` | 5 | 1 | 1 | 3 | 0 |
| 11 | Administration and Security | Admin & Security | `ADMINISTRATION` | 8 | 6 | 2 | 0 | 1 |
| 12 | AI Command Center | AI Command Center | `FUTURE_EXPANSION` | 8 | 0 | 0 | 8 | 0 |
| 13 | Marketing and Growth | Marketing & Growth | `FUTURE_EXPANSION` | 10 | 0 | 0 | 10 | 0 |
| 14 | Communication Center | Communications | `FUTURE_EXPANSION` | 7 | 0 | 1 | 6 | 0 |
| 15 | Advanced CRM | Advanced CRM | `FUTURE_EXPANSION` | 8 | 0 | 1 | 7 | 0 |
| 16 | Financial Operations | Financial Ops | `FUTURE_EXPANSION` | 8 | 0 | 0 | 8 | 0 |
| 17 | Trust Safety and Compliance | Trust & Compliance | `FUTURE_EXPANSION` | 9 | 0 | 1 | 8 | 0 |
| 18 | SEO and Growth Intelligence | SEO & Growth Intel | `FUTURE_EXPANSION` | 8 | 0 | 2 | 6 | 0 |
| 19 | Advertising Management | Ad Management | `FUTURE_EXPANSION` | 6 | 0 | 0 | 6 | 0 |
| 20 | Platform Infrastructure | Infrastructure | `FUTURE_EXPANSION` | 10 | 1 | 1 | 8 | 0 |
| 21 | Business Operations | Business Ops | `FUTURE_EXPANSION` | 8 | 0 | 0 | 8 | 0 |
| 22 | Property Services Ecosystem | Property Services | `FUTURE_EXPANSION` | 8 | 0 | 1 | 7 | 0 |
| 23 | Product Intelligence | Product Intel | `FUTURE_EXPANSION` | 8 | 0 | 0 | 8 | 0 |
| **Total** | **23 Categories** | — | **4 Tiers** | **174** | **48** | **25** | **101** | **11** |

## 3. Sidebar Deduplication Policy

Eleven core panel definitions map to shared multi-tab operational pages (for example, `Platform Statistics` -> `/admin`, `States` / `Cities` / `Localities` -> `/admin/locations`, `Hero Banners` / `Featured Listings` -> `/admin/cms`, `Activity Logs` -> `/admin/audit-logs`). Marking those 11 definitions with `deduplicatedInSidebar: true` keeps the sidebar uncluttered while retaining all **174** items inside `SUPER_ADMIN_COMPLETE_REGISTRY`, `AdminFeatureRegistrySheet`, and `AdminCommandCenter` (Cmd/Ctrl+K).
