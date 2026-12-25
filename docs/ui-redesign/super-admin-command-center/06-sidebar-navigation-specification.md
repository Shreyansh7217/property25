# 06 — Sidebar Navigation Specification

## Production File
- `src/components/admin/admin-shell.tsx`

## Five-Section Enterprise Sidebar Hierarchy (Section 10 Alignment)
1. **Section A — Command Center (`ADMIN_NAV_GROUPS`):**
   - `Command Center`: Executive Dashboard (`/admin`)
   - `Property Operations` (collapsible group, preserved for `ui06` contract): Property Management (`/admin/properties`), Add / Edit Property (`/admin/properties/new`)
   - `Website Management`: Website Control Center, Edit Pages & Text, Visual Page Builder, Images & Videos, Logo & Branding
   - `System & Governance`: Feature Management, Potential User Leads, ₹25 Early Access Leads, Broker Listing Pricing, Stamp Duty Rules
2. **Section B — Marketplace (`admin-sidebar-core-management` — Categories 02–06):**
   - `02` Users & Accounts, `03` Properties, `04` Leads & Enquiries, `05` Projects & Builders, `06` Locations
3. **Section C — Business Management (`admin-sidebar-core-management` — Categories 07–10):**
   - `07` Payments & Revenue, `08` Website CMS, `09` Analytics & Reports, `10` Support & Safety
4. **Section D — Future Expansion (`admin-sidebar-future-expansion` — Categories 12–23):**
   - Prominent `Explore Registry (174)` trigger opening `AdminFeatureRegistrySheet`
   - All 12 advanced categories (`AI Command Center`, `Marketing & Growth`, `Communications`, `Advanced CRM`, `Financial Ops`, `Trust & Compliance`, `SEO & Growth`, `Advertising`, `Infrastructure`, `Business Ops`, `Property Services`, `Product Intelligence`) collapsed by default with lock indicators
5. **Section E — Administration (`admin-sidebar-administration-security` — Category 11 + Release Locks):**
   - `11` Admin & Security (RBAC-hidden from non-admin roles such as `MODERATOR`) + collapsible Release Locks governance group

## Visual & Dimensional Specification
- **Desktop Expanded Width:** `264px` (`w-[264px]`) with crisp `border-r border-p25-neutral-200` on pure white `bg-surface`.
- **Desktop Collapsed Icon Rail:** `80px` (`w-20`), persisted in `localStorage` (`lsf_admin_sidebar_collapsed`), with accessible `Tooltip` labels and solid white (`bg-white`) `PopoverContent` nested navigation panels (verified in `screenshots/05-sidebar-collapsed-rail-1440.png`) so collapsed users access all 174 items without forced expansion.
- **Active Item Treatment:** Burgundy Prime `bg-burgundy-50 font-semibold text-burgundy-700` with a `3px` left active indicator bar (`bg-burgundy-700`); inactive items use Deep Slate typography with Slate Blue (`text-slate-blue-700`) icons and subtle Ivory hover (`hover:bg-ivory-50`).
- **Mobile Drawer (`<1024px`):** Accessible `Sheet` (`w-72`, safe-area bottom inset, `overscroll-contain-safe`) verified in `screenshots/23-mobile-drawer-390.png`.
- **Zero Fake Badges:** No fabricated pending counts or fake notification dots appear in sidebar links.
