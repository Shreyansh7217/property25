# 01 — Property25 Production Component Inventory

**Phase:** 05 / 50 — Reusable Production UI Component Library  
**Showroom Route (Dev-Only):** [`src/app/design-system/showroom/page.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/design-system/showroom/page.tsx) (`/design-system/showroom`)

---

## 1. Layer 1 & Layer 2 — UI Primitives (`src/components/ui/`)

| Component | File | Status | Key Variants / Capabilities |
|---|---|---|---|
| `Button` | [`button.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/ui/button.tsx) | Upgraded | `primary`, `secondary`, `outline`, `ghost`, `text`, `destructive`, `icon`, `link`, `warm`; sizes `compact` (36px), `default` (44px), `lg` (48px), `search` (52px); `loading`/`isLoading`, `loadingText`, `asChild`, zero layout shift |
| `IconButton` | [`icon-button.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/ui/icon-button.tsx) | New | Mandatory `label`, optional `tooltip`, `active` (`aria-pressed`), `loading`, `variant` (`ghost`/`outline`/`surface`/`brand`), `shape` (`rounded`/`circle`), `compact`/`default`/`lg` |
| `FormField`, `RequiredIndicator`, `FormControl`, `FormLabel`, `FormDescription`, `FormError` | [`field.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/ui/field.tsx) | Upgraded | Server-safe composition preserving `Field`, `Label`, `FieldDescription`, `FieldError`, `Textarea`, `InputGroup`, `OtpInput` |
| `PasswordInput`, `PhoneInput`, `CurrencyInput`, `AreaInput`, `SearchInputField`, `TextareaWithCounter` | [`specialized-inputs.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/ui/specialized-inputs.tsx) | New | `+91` phone prefix, `₹` currency, `sq.ft.`/`sq.yd.`/`acres` area suffix, accessible password toggle, clearable search, live character counter |
| `OtpInputGroup` | [`otp-input-group.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/ui/otp-input-group.tsx) | New | 6-slot fluid OTP (`320px`-safe), full-code paste distribution, numeric filtering, Backspace/Arrow nav, `autocomplete="one-time-code"`, error/loading |
| `SegmentedControl` | [`segmented-control.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/ui/segmented-control.tsx) | New | Keyboard Arrow/Home/End `radiogroup`, Burgundy active fill + border contrast, optional icons & counts |
| `SearchableCombobox` | [`searchable-combobox.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/ui/searchable-combobox.tsx) | New | Sync/async `loadOptions`, debounce, `AbortController` + monotonic stale guard, grouped listbox, Arrow/Enter/Escape, clearable |
| `AccordionGroup` + `AccordionItem` | [`accordion-group.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/ui/accordion-group.tsx) · [`accordion.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/ui/accordion.tsx) | New + Retained | Controlled/uncontrolled `single`/`multiple`, keyboard nav, reduced-motion `MotionDisclosure` |
| `Switch` | [`switch.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/ui/switch.tsx) | Upgraded | Native `role="switch"` checkbox preserving `FormData` + added `onCheckedChange` API |
| `Table`, `SortableTableHead`, `EmptyTableRow`, `TableSkeleton` | [`table.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/ui/table.tsx) | Upgraded | `aria-sort` sortable headers, empty row, operational density skeleton |
| `MotionFadeIn`, `MotionDisclosure`, `MotionScaleTap` | [`motion-primitives.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/ui/motion-primitives.tsx) | New | Restrained `motion/react` wrappers with mandatory `useReducedMotion()` guards |
| `TextSkeleton`, `AvatarSkeleton`, `PropertyImageSkeleton`, `FormSkeleton`, `GallerySkeleton`, `SectionSkeleton` | [`skeleton-patterns.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/ui/skeleton-patterns.tsx) | Upgraded | Dimension-matched neutral skeletons alongside existing `PropertyCardSkeleton` & `PropertySearchSkeleton` |
| Existing Retained Radix Primitives | `input.tsx`, `select.tsx`, `checkbox.tsx`, `radio-group.tsx`, `slider.tsx`, `tabs.tsx`, `dialog.tsx`, `alert-dialog.tsx`, `sheet.tsx`, `drawer.tsx`, `popover.tsx`, `dropdown-menu.tsx`, `tooltip.tsx`, `badge.tsx`, `avatar.tsx`, `breadcrumb.tsx`, `pagination.tsx`, `toast.tsx`, `empty-state.tsx`, `error-state.tsx`, `card.tsx`, `separator.tsx`, `spinner.tsx` | Retained & Verified | Consuming Phase 04 semantic tokens with zero breakage |

---

## 2. Layer 3 — Forms, Filters, Search & Marketplace Composites

| Component | File | Status | Purpose |
|---|---|---|---|
| `EnquiryFormFoundation` | [`src/components/forms/enquiry-form-foundation.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/forms/enquiry-form-foundation.tsx) | New | Zod-validated contact/enquiry form, un-preselected consent, duplicate-submission lock |
| `FileUploadFoundation` | [`src/components/forms/file-upload-foundation.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/forms/file-upload-foundation.tsx) | New | Drag & drop + mobile picker, MIME/size/count validation, local preview + cleanup |
| `TransactionTabs` | [`src/components/filters/transaction-tabs.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/filters/transaction-tabs.tsx) | New | Buy, Rent, Commercial, New Projects, Plots/Land, PG tabs (tablist or button-group semantics) |
| `BudgetRange` | [`src/components/filters/budget-range.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/filters/budget-range.tsx) | New | Separate Sale (Lakhs/Crores) vs. Rent (`₹/mo`) domains, dual slider + numeric inputs + validation |
| `ConfigurationSelector` | [`src/components/filters/configuration-selector.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/filters/configuration-selector.tsx) | New | Studio / 1 RK / 1–5+ BHK single or multi-select; suppressed on Commercial & Land |
| `FilterChip`, `FilterChipBar`, `FilterGroup`, `AdvancedFilterPanelFoundation` | [`src/components/filters/filter-primitives.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/filters/filter-primitives.tsx) | New | Removable chips, collapsible searchable filter groups, shared desktop sidebar & mobile sheet |
| `MarketplaceLocationAutocomplete` | [`src/components/search/marketplace-location-autocomplete.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/search/marketplace-location-autocomplete.tsx) | New | City/Locality/Sector/Project async search, AbortController stale guard, multi-chips, recents |
| `PropertyPrice` | [`src/components/marketplace/property-price.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/marketplace/property-price.tsx) | New | Indian sale, monthly rent (+ deposit/maint.), project range, `₹/sq.ft.`, Price on Request |
| `PropertySpecification`, `PropertySpecificationList` | [`src/components/marketplace/property-specification.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/marketplace/property-specification.tsx) | New | Compact card & detail grid specs; omits null/zero & blocks residential BHK on Commercial/Land |
| `PropertyCardRoot` + 8 Subcomponents | [`src/components/marketplace/property-card-foundation.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/marketplace/property-card-foundation.tsx) | New | Composable `grid`, `list`, and `compact` map preview card anatomy |
| `PropertyImage`, `ImageCarousel`, `FullscreenGallery` | [`src/components/marketplace/property-media.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/marketplace/property-media.tsx) | New | Aspect-locked media + honest fallback, touch/keyboard carousel, Radix Dialog lightbox |
| `WishlistButton`, `ShareButton`, `ContactIdentity` | [`src/components/marketplace/marketplace-actions.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/marketplace/marketplace-actions.tsx) | New | Async error-honest wishlist, Web Share/clipboard share, Avatar/initials advertiser identity |
| `MarketplaceSectionHeader`, `DiscoveryGrid`, `DiscoveryCarousel` | [`src/components/marketplace/discovery-layouts.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/marketplace/discovery-layouts.tsx) | New | Section header, skeleton/empty-aware grids, horizontal snap rail with zero page overflow |
| `MarketplaceNavLink`, `MegaMenuPanel`, `MobileNavItem`, `LocationTriggerButton`, `NavigationCta`, `AccountMenuTrigger` | [`src/components/marketplace/navigation-foundations.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/marketplace/navigation-foundations.tsx) | New | Reusable Phase 06 global header & mega-menu building blocks |
