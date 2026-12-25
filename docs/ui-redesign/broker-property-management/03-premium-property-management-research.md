# 03 — Premium Property Management Research

## 1. Commercial Platform Benchmarks Analyzed

| Benchmark Platform | Pattern Studied | Direct Application to Property25 Phase 32 |
|---|---|---|
| **Property Finder Manager (PF Expert)** | Photography-first inventory rows (`80×56px` thumbnails with photo count badge), separated verification badge, reference codes (`P25-XXX-NNNN`), and instant live/preview routing. | Adopted in `PropertyIdentityCell`, `ManagedPropertyGridCard`, and `BrokerPropertyCockpit` header. |
| **Bayut Profolio** | Clear separation of listing status, moderation feedback banners with direct Edit + Resubmit paths, and real views/enquiries/saves engagement metrics per listing. | Adopted in status/payment/expiry tri-axis display, rejection feedback alert banner, and 4-card engagement strip. |
| **Shopify Admin (Polaris Index Table)** | Primary status tab bar with real server counts above the filter toolbar, cleanly separated search/filter/sort controls, and confirmation dialogs for high-impact visibility changes. | Adopted in `PRIMARY_STATUS_TABS` backed by real Prisma `statusCounts`, two-tier toolbar, and `PropertyStatusConfirmDialog`. |
| **Attio CRM & Linear** | High-density data tables with tabular numeric alignment, customizable column visibility (`localStorage`), quiet `#F8F6F1` workspace canvas, 1px hairline borders, and opaque sticky right action columns. | Adopted in desktop `BrokerListingsWorkspace` table (`p25.broker.propertyColumns`, sticky opaque `Actions` column). |
| **Zillow & Square Yards** | Accurate Indian/regional compact pricing (`₹5.4 Cr`, `₹4.6 Lakh / mo`), clear category/purpose tags (`Residential · Apartment · SALE`), and clean visual card grids. | Adopted in `formatPropertyPriceSummary()` and 1–3 column responsive `ManagedPropertyGridCard`. |

---

## 2. Open-Source Component Pattern Research

Researched MIT-licensed Radix UI + shadcn/ui patterns already installed in Property25 (requiring **zero new npm dependencies**):
- **Data Table + Column Visibility:** `@radix-ui/react-popover` (`src/components/ui/popover.tsx`) + semantic HTML `<table>` with `tabular-nums` and sticky action rail.
- **Row Context Menu:** `@radix-ui/react-dropdown-menu` (`src/components/ui/dropdown-menu.tsx`) with keyboard (`Enter`, `ArrowDown`, `Escape`) navigation.
- **Confirmation Dialogs:** `@radix-ui/react-alert-dialog` (`src/components/ui/alert-dialog.tsx`) for irreversible or visibility-changing status mutations.
- **Media Lightbox:** `@radix-ui/react-dialog` (`src/components/ui/dialog.tsx`) with `object-contain` architectural viewer.
- **Mobile Filter Sheet:** `@radix-ui/react-dialog`-backed `Sheet` (`src/components/ui/sheet.tsx`) with `44px` touch targets.
