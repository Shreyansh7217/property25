# 06 — Reusable Coming Soon Dialog & Registry Discovery Specification

## 1. Single Shared Dialog Architecture

Rather than creating 174 placeholder pages or 174 bespoke modals, all planned (`101`) and partial (`25`) Super Admin capabilities share ONE reusable presentation component:

- **Shared Base Component:** `src/components/shared/feature-coming-soon-dialog.tsx` (`FeatureComingSoonDialog` — established in Bonus Phase 39.1 and reused cleanly across Owner and Super Admin workspaces).
- **Super Admin Wrapper:** `src/components/admin/admin-coming-soon-dialog.tsx` (`AdminComingSoonDialog`, `data-testid="admin-coming-soon-dialog"`).
- **Scoped Portal Theme:** Uses self-scoped `.property25-admin-portal` CSS variables (`src/styles/globals.css`) so the modal renders with full Property25 brand fidelity (`#6B0F29`, `#2F4A64`, `#D5D9DD`, `#F8F4EA`, `#1E2936`) while causing **zero background token shift** on legacy `/admin` pages behind the backdrop.

## 2. Modal Anatomy & Content Contract

Every modal opening dynamically hydrates from the selected `AdminPanelDefinition`:

1. **Header Tile:** `48×48px` (`sm:64×64px`) warm Ivory icon tile displaying the panel's domain-specific Lucide icon in Burgundy Prime.
2. **Status & Category Metadata:** Restrained `COMING SOON` badge with lock icon + numbered category label (e.g., `12 · AI Command Center`, `16 · Financial Operations`).
3. **Feature Title & Description:** Crisp Manrope heading (`19px` mobile / `26px` desktop) + unique, non-generic operational description.
4. **Live Capability Card (`PARTIAL` modules only):** Emerald-tinted factual card titled **"Available today in your workspace"** explaining what already works in production (e.g., `/admin/seo`, `/admin/system/performance`, `/admin/users/verifications`).
5. **Planned Capabilities Block:** Warm Ivory panel listing exactly **3 concrete, realistic planned capabilities** with Burgundy checkmarks.
6. **Honest Availability Message:**
   > `"This module is part of the planned Property25 platform expansion and is not available yet."`
7. **Action Footer:**
   - **Primary CTA:** Burgundy Prime `Got it` button (`44px` minimum touch target) dismissing the modal cleanly.
   - **Secondary CTA:** For `PARTIAL` modules with an operational route, an outline link to the live workspace (e.g., `Open SEO Workspace`, `Open Performance Monitor`); for purely `COMING_SOON` modules, an outline `Explore Command Center Registry` button launching `AdminFeatureRegistrySheet`.

## 3. Strict Prohibitions Enforced

- Zero API calls (`networkRequestsOnClick === 0`, verified across 6 dialogs in Playwright and unit tests).
- Zero browser URL / history changes (`urlPreserved === true`).
- Zero fake waitlists, zero "Notify Me" forms, zero fabricated release dates or quarter promises, and zero nonfunctional toggles.
- Full focus restoration via `restoreFocusRef` back to the triggering sidebar button upon dismissal.

## 4. Compact Searchable Command Center Registry Sheet

`src/components/admin/admin-feature-registry-sheet.tsx` (`data-testid="admin-feature-registry-sheet"`) provides a single right-hand Radix `Sheet` (`max-w-[580px]`) enabling authorized administrators to discover every permitted module without cluttering operational routes:

- Live full-text search across module name, short label, description, planned capabilities, and keywords.
- Two clean, non-wrapping filter rows:
  - **Status Filters:** `All`, `Live`, `Partial`, `Coming Soon` (dynamic actor-filtered counts).
  - **Tier Filters:** `All Tiers`, `Core (76)`, `Expansion (98)`.
- Horizontal category quick-filter rail across all visible categories.
- Clicking a `Live` item navigates directly to `existingRoute`; clicking a `Partial` or `Coming Soon` item dismisses the sheet and opens `AdminComingSoonDialog`.
