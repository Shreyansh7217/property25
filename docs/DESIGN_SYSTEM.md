# Design System Specification

## 1. Visual Direction & Brand Identity

BhumiSetu is designed with an **editorial, trustworthy, conversion-focused Indian real estate aesthetic**:
- **Backgrounds**: Warm ivory neutral (`--background: 40 25% 98%`) paired with crisp white elevated surfaces (`--surface: 0 0% 100%`) and subtle warm-slate muted containers (`--surface-muted: 38 22% 95%`).
- **Primary Typography & Actions**: Deep architectural navy (`--primary: 222 47% 14%`).
- **Accent**: Refined royal blue (`--accent: 221 76% 42%`) for active discovery tabs, primary CTAs, and verified indicators.
- **Semantic Status Tokens**:
  - `--success: 152 68% 31%` (RERA Registered & Active Listings)
  - `--warning: 35 90% 42%` (Pending Moderation & Under Offer)
  - `--destructive: 0 72% 48%` (Validation Errors & Rejected States)

---

## 2. Typography & Indian Numbering Conventions

- **Display Font**: `Plus Jakarta Sans` (`--font-display`) for high-contrast editorial headings.
- **UI & Data Font**: `Inter` (`--font-sans`) for dense property specifications, filters, and tables.
- **Currency & Area Formatting (`src/lib/utils/format.ts`)**:
  - Amounts $\ge ₹1,00,00,000$ format automatically in **Crores** (e.g., `₹2.45 Cr`).
  - Amounts $\ge ₹1,00,000$ format automatically in **Lakhs** (e.g., `₹78.5 Lakh`).
  - Monthly rentals format with Indian comma grouping (`₹45,000 / month`).
  - Area measurements clearly distinguish `Carpet Area` and `Super Built-up Area` in `sq.ft.`.

---

## 3. UI Primitive Catalog (`src/components/ui/`)

| Component | File | Description |
| :--- | :--- | :--- |
| `Button` | `button.tsx` | Variants: `default`, `accent`, `destructive`, `outline`, `secondary`, `ghost`, `link` |
| `Input` | `input.tsx` | Accessible text/search input with focus ring |
| `Select` | `select.tsx` | Radix Select dropdown for city & budget brackets |
| `Checkbox` | `checkbox.tsx` | Radix Checkbox for RERA & amenity toggles |
| `RadioGroup` | `radio-group.tsx` | Single-choice option group |
| `Tabs` | `tabs.tsx` | Accessible tab list and content panels |
| `Dialog` | `dialog.tsx` | Modal dialog with focus trap and backdrop |
| `Sheet` | `sheet.tsx` | Slide-over drawer used for mobile navigation |
| `DropdownMenu` | `dropdown-menu.tsx` | Contextual action menu |
| `Card` | `card.tsx` | Surface container with `shadow-card` |
| `Badge` | `badge.tsx` | Status & verification pills |
| `Tooltip` | `tooltip.tsx` | Accessible hover/focus explanation popover |
| `Toast` | `toast.tsx` | Non-blocking notification primitives |
| `Skeleton` | `skeleton.tsx` | Shimmer placeholder for loading states |
| `Table` | `table.tsx` | Responsive data table primitives |
| `Pagination` | `pagination.tsx` | Accessible page navigation controls |
| `Breadcrumb` | `breadcrumb.tsx` | Hierarchical location/category trail |
| `Avatar` | `avatar.tsx` | User/agency profile image with initials fallback |
| `EmptyState` | `empty-state.tsx` | Honest zero-data state with icon, badge, and DB metadata |
| `ErrorState` | `error-state.tsx` | Recoverable error alert with retry trigger |
| `LoadingState` | `loading-state.tsx` | Multi-card skeleton grid with `aria-live="polite"` |

---

## 4. Marketplace Component Catalog (`src/components/`)

- `PropertyCard` (`property/property-card.tsx`)
- `PropertyImageGallery` (`property/property-image-gallery.tsx`)
- `PriceDisplay` (`property/price-display.tsx`)
- `LocationDisplay` (`property/location-display.tsx`)
- `PropertySpecifications` (`property/property-specifications.tsx`)
- `PropertyStatusBadge` (`property/property-status-badge.tsx`)
- `SearchInput` (`search/search-input.tsx`)
- `BudgetSelector` (`search/budget-selector.tsx`)
- `PropertyTypeSelector` (`search/property-type-selector.tsx`)
- `FilterSection` (`search/filter-section.tsx`)
- `ResponsiveNavigation` (`navigation/responsive-navigation.tsx`)
- `SectionHeading` (`shared/section-heading.tsx`)


---

## Prompt 05 Component & Surface Patterns

- **Consistent Brand Palette**: Retained slate/navy typography (`slate-900`/`slate-600`), rich blue primary accents (`blue-600`/`blue-700`), crisp `#FFFFFF`/`#F8FAFC` surfaces, hairline `slate-200` borders, and unified `rounded-xl` / `rounded-2xl` card geometry across both `/properties` and all `/admin/*` consoles.
- **Taxonomy Icon Registry**: Replaced uncoordinated glyphs with standardized Lucide icon mapping via `TaxonomyIcon` (`src/components/property/taxonomy-icon.tsx`) constrained to `ALLOWED_TAXONOMY_ICONS`.
- **Upgraded `LocationAutocomplete`**: Grouped dropdown distinguishing **Regions & Cities** from **Localities**, keyboard arrow/Enter navigation, matched alias badge pills (e.g. `Matched alias: Gurgaon`), and `localStorage` recent selections.
- **Admin Consoles**: Tabular/split-pane workspaces in `/admin/properties/categories`, `/admin/properties/field-configurations`, and `/admin/locations` mirror the CMS console layout with clear empty states, inline validation notices, and accessible button heights (`h-9`/`h-10`).

---

## Unified UI/UX Transformation Tokens

- **Typography**: `Manrope` (`--font-display`) loaded via `next/font/google` for headings paired with `Inter` (`--font-sans`) for body copy and tabular controls.
- **Unified Surfaces & Brand Accents**: Shared `--background` (`#F8FAFC`), `--surface` (`#FFFFFF`), `--primary` (`#0F172A`), `--accent` (`#2563EB`, hover `#1D4ED8`), and `--border` (`#E2E8F0`) enforced consistently across Public, Auth, Buyer/Tenant/Owner/Broker/Builder Dashboards, CMS Studio, and Admin Consoles.
- **Media System (`MarketplaceImage` & `MediaFallbackSurface`)**: Responsive 16:10 image framing with fallback blueprint grid surfaces, custom override priority over curated defaults, and strict sample/demo isolation for non-inventory layout previews.


## Prompt 06 Search UI & Responsive Pattern Updates

- **Sticky Filter Sidebar (`>= lg`, `300px`)**: White `bg-surface` cards with crisp `border-border` borders, collapsible filter accordions, INR budget quick-select pills, area unit toggle bar (`Sq. Ft.`, `Sq. Yd.`, `Sq. Mtr.`, `Acres`), searchable amenities checkbox list, and restrained transition timings.
- **Mobile Filter Experience (`< lg`)**: Sticky trigger bar with active filter badge count + bottom `Sheet` drawer operating on isolated `mobileDraftFilters` until clicking sticky **Apply Filters (N)** or **Reset**.
- **Active Filter Chips & Empty State**: Removable blue-accent pills (`ActiveFilterChips`), warning alerts for ignored/rejected parameters, honest zero-inventory `EmptyState`, and isolated opt-in `DemoListingPreviewPanel`.


## Prompt 07 PropertyCard Grid/List & Quick-View Patterns

- **Grid Variant (`variant="grid"`)**: Vertical card with `16:10` multi-photo carousel, crisp INR `PriceDisplay`, classification pill (`For Sale · Apartment`), project sub-line, taxonomy specifications grid, compact amenity pills, Share/Heart triggers, and Quick Specs modal / locality CTA.
- **Horizontal List Variant (`variant="list"`)**: `md:grid-cols-[310px_minmax(0,1fr)]` split frame keeping crisp image aspect alignment, prominent pricing hierarchy, up to 5 amenity highlights, and single-row responsive toolbar actions.
- **Isolated Demo Preview**: Six asset classes (`Apartment`, `Villa`, `Independent House`, `Commercial Office`, `Residential Plot`, `PG Accommodation`) previewable in Grid or List mode exclusively behind opt-in sample banners.


## Prompt 09 Property Posting & Seller Inventory UI Patterns

- **9-Step Wizard (`/post-property` & `/dashboard/properties/[id]/edit`)**: Desktop clickable numbered progress stepper paired with a sticky mobile bottom Save/Back/Next action bar (`sm:hidden`) and editorial hero guidance card backed by `POST_PROPERTY_CONFIG`.
- **Media Uploader (`PropertyMediaUploader`)**: Multi-stream selector tabs (`Property Photos`, `Floor Plans (Image / PDF)`, `Walkthrough Video`, `Brochure PDF`), dashed dropzone with real upload progress badges, cover star toggle (`isPrimary`), category tagger, reorder arrows, and immediate storage-provider status pill.
- **Seller Inventory (`SellerPropertiesManager`)**: Consistent `StatusStatTile` grid, search/status filter toolbar, `CHANGES_REQUESTED` amber moderation notice callout, and single-click lifecycle buttons (`Pause`, `Resume`, `Mark Sold`, `Mark Rented`, `Edit`, `Preview`).


## Prompt 13 Enquiry, Lead CRM & Site Visit UI Patterns

- **Tabbed Contact Advertiser Modal (`PropertyContactModal`)**: Three-tab public drawer (`Enquiry`, `Callback`, `Site Visit`) with explicit consent & optional WhatsApp checkboxes, IST date & time window picker, client idempotency key preservation, and inline `View Authorized Phone Desk` panel gated by `Property.contactPreference`.
- **Buyer-Safe & Simplified Owner Consoles**: Buyer Enquiries (`/dashboard/buyer/enquiries`) renders verified `BUYER_SAFE_STATUS_LABELS` pills and inline site visit cancellation confirmation; Owner Enquiries (`/dashboard/owner/enquiries`) separates authorized buyer contact cards, simplified status updates, follow-up reminders, and site visit approvals cleanly without internal CRM clutter.
- **Brokerage CRM Workspace (`/dashboard/broker/leads` & `/dashboard/broker/leads/[id]`)**: Header KPI cards, dual `Table` and horizontally scrollable `Kanban Pipeline` views, multi-axis filters (`Search`, `Status`, `Priority`, `Agent`, `Follow-Up Window`, `City`), dedicated `Follow-Ups` queue tab (`Overdue`, `Due Today IST`, `Upcoming`, `Completed`), and 2-column Lead Detail workspace pairing actions, qualification, notes, visits, and chronological `LeadActivity` audit trail.


## Prompt 16 — Optimized Media Components & Non-Destructive Visual Studio

- **Unified Media Rendering (`src/components/media/optimized-media.tsx`)**:
  - `OptimizedMediaImage`: Single-pass responsive delivery (`tinyThumb`, `dashboardThumb`, `adminCard`, `propertyCard`, `editorialMedium`, `propertyGallery`, `hero`, `fullscreen`) with non-destructive CSS aspect ratio (`original`, `1:1`, `4:3`, `3:2`, `16:9`), focal point (`object-position`), rotation, and branded fallback surface (`MediaFallbackSurface`).
  - `OptimizedVideoPlayer`: On-demand video player (`preload="none"`) with poster frame preview that mounts `<video>` only when clicked.
  - `SafePdfPreview`: Clean document preview card with badge, file size, on-demand sandboxed `<iframe>` preview, and direct download (`?download=1`).
