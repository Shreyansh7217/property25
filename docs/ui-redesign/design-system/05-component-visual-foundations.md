# 05 — Component Visual Foundations, Iconography & States

**Production Styles:** [`src/design-system/styles/components.css`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/design-system/styles/components.css) · [`src/design-system/styles/semantic.css`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/design-system/styles/semantic.css)  
**Iconography Standards:** [`src/design-system/foundations/icons.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/design-system/foundations/icons.ts)  
**Live Interactive Reference:** [`docs/ui-redesign/design-system-preview/index.html`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/design-system-preview/index.html)

*(Full React component refactoring across the public UI begins in Phase 05. Phase 04 locks the visual tokens, proportions, and CSS foundations every component consumes.)*

---

## 1. Button Hierarchy & Control Size Standards

| Variant | CSS Class | Background | Foreground | Border | Hover State | Primary Usage |
|---|---|---|---|---|---|---|
| Primary | `.p25-btn-primary` | `#6B0F29` | `#FFFFFF` | None | `#560C21` | Primary Search, Submit Enquiry, Post Property, Confirm |
| Secondary | `.p25-btn-secondary` | `#2F4A64` | `#FFFFFF` | None | `#243A4F` | Explore Project, Apply Filters, Secondary workflow action |
| Outline | `.p25-btn-outline` | `#FFFFFF` | `#1E2936` | `1px #D5D9DD` | `#F8F9FA` + `#2F4A64` border | Reset, Share, View All, Secondary neutral action |
| Outline Slate | `.p25-btn-outline-slate` | `#FFFFFF` | `#2F4A64` | `1px #2F4A64` | `#E8EEF3` | Filter triggers, Reset Filters, Compare |
| Ghost | `.p25-btn-ghost` | Transparent | `#1E2936` | None | `#F0F2F4` | Header icon buttons, toolbar toggles, dismiss |
| Destructive | `.p25-btn-destructive` | `#B42318` | `#FFFFFF` | None | `#911B12` | Delete listing, Cancel account, Retry failed critical action |
| Disabled | `:disabled` | `#D5D9DD` | `#3E4D5D` (`6.10:1`) | None | `cursor: not-allowed` | Unavailable actions (remains readable) |

- **Height Scale:** Compact `36px` (`.p25-btn-compact`), Default `44px` (`.p25-btn`, WCAG touch-safe), Large `48px` (`.p25-btn-lg`), Hero Search CTA `52px` (`--control-h-search`).
- **Radius:** `10px` (`--radius-control`). Pill shapes (`9999px`) are reserved strictly for status badges and circular icon toggles—never applied uniformly to buttons or inputs.

---

## 2. Form Controls & Marketplace Search Tokens

- **Inputs (`.p25-input`):** `44px` minimum height, `10px` radius, `1px solid #738190` (`--border-strong-hex`, `3.98:1` WCAG 1.4.11 non-text boundary), `#FFFFFF` fill, `#1E2936` ink, `#546373` placeholder (`6.16:1`), `2px #FFFFFF + 4px #6B0F29` focus ring (`12.17:1`).
- **Accessible Labels & Errors:** Labels sit visibly above controls (`.p25-nav-label`)—never placeholder-only. Invalid inputs use `aria-invalid="true"` with `#B42318` border, `#FDECEB` subtle background tint, AND explicit inline helper text (`5.75:1` contrast) so errors are never communicated by color alone.
- **India-Specific Controls:**
  - `+91` Phone prefix group uses `--surface-warm-brand` (`#F8F4EA`) prefix box seamlessly joined to `.p25-input.p25-tnum`.
  - 6-digit SMS OTP uses fluid 6-column grid (`repeat(6, minmax(0, 44px))`, `max-width: 304px`) so `320px` mobile screens never clip or overflow.
  - Budget sliders use `accent-color: var(--brand-burgundy)` paired with tabular INR readouts.

---

## 3. Property, Project, Commercial & Land Card Tokens

| Token | Value | Purpose |
|---|---|---|
| `--card-bg` | `#FFFFFF` | Clean white separation on both `#FFFFFF` and `#F8F4EA` page bands |
| `--card-border` | `#D5D9DD` | Hairline border (preferred over floating drop shadows) |
| `--card-radius` | `14px` | Crisp commercial card silhouette |
| `--card-media-ratio` | `16 / 10` | Uniform photography ratio preventing vertical jitter in grids |
| `--card-padding` | `16px` | Balanced content rhythm (adapts in dense views via `--density-card-pad`) |
| `--card-wishlist-size` | `40px` | Top-right circular toggle (`aria-pressed="true"` fills `#6B0F29`) |

**Strict Domain Hierarchy (Never Flatten Categories):**
- **Residential Buy / Rent:** Price (`.p25-price`) + `₹/sq.ft.` or Deposit → Title (`.p25-h4`) → Locality → Carpet Area · BHK · Advertiser Role (Owner/Broker).
- **New Projects:** Price Range (`₹1.35 – ₹2.95 Cr`) → Project & Builder → Configs (2, 3 & 4 BHK) · Towers · Possession Date.
- **Commercial:** Price/Rent + Rate → Commercial Type (Office/Retail/Warehouse) → Super Area · Floor · Furnishing/Parking (NO residential BHK tags).
- **Plots / Land:** Total Price + Rate/sq.yd. → Plot Area (`sq.ft.`/`sq.yd.`/`acres`) → Road Width · Facing · Boundary/Approvals.

---

## 4. Standardized Iconography (`icons.ts`) & Status Badges

- **Single Library:** Exclusively `lucide-react` (`ICON_STROKE_WIDTH.default = 1.75`, `emphasis = 2.0`). Never mix FontAwesome, Heroicons, or raw mismatched SVGs.
- **Canonical Sizes (`ICON_SIZES`):** `xs: 14px` (badges/breadcrumbs), `sm: 16px` (buttons/inputs), `md: 20px` (nav/card controls), `lg: 24px` (section headers/empties), `xl: 32px` (empty states).
- **Real Workflow Badges Only:**
  - `.p25-badge-success` (`#18794E` on `#E7F5EE`): `RERA Recorded`, `Verified`, `Approved` (ONLY when backed by actual DB fields—never fabricated).
  - `.p25-badge-info` (`#2F4A64` on `#E8EEF3`): `New Launch`, `Under Construction`.
  - `.p25-badge-brand` (`#6B0F29` on `#F7ECEF`): `Featured`, `Direct Owner`.
  - `.p25-badge-warning` (`#935500` on `#FEF4E6`): `Pending Verification`, `Draft`.
  - `.p25-badge-error` (`#B42318` on `#FDECEB`): `Rejected`, `Expired`.
  - `.p25-badge-neutral` (`#3E4D5D` on `#F0F2F4`): `Ready to Move`, `Furnished`.

---

## 5. Loading, Empty & Error States

- **Skeletons (`.p25-skeleton`):** Match exact final card aspect ratio (`16/10` media + price/title bar heights) to hold CLS near `0`. Uses Soft Gray neutral shimmer that pauses immediately under `prefers-reduced-motion: reduce`.
- **Empty States:** Concise, warm-tinted card (`--surface-warm-brand`) with clear cause and immediate recovery action (`Reset Filters`, `Broaden Search`)—no oversized cartoon illustrations.
- **Error States:** High-contrast error surface (`--status-error-background`) with explicit recovery CTA (`Retry Search`) preserving user inputs and active filters.
