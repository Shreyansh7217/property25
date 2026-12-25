# 02 — Complete Production Design Token Reference

**TypeScript Source:** [`src/design-system/tokens/primitives.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/design-system/tokens/primitives.ts) · [`src/design-system/tokens/semantic.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/design-system/tokens/semantic.ts)  
**CSS Source:** [`src/design-system/styles/primitives.css`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/design-system/styles/primitives.css) · [`src/design-system/styles/semantic.css`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/design-system/styles/semantic.css)

All future UI components in Phases 05–50 MUST reference semantic CSS custom properties or Tailwind tokens mapped to them—never raw hex literals.

---

## 1. Semantic Color Tokens (`semantic.css` & `SEMANTIC_COLORS`)

### Brand & Interactive Actions
| CSS Custom Property | TypeScript Path | Resolved Value | Role |
|---|---|---|---|
| `--action-primary` | `SEMANTIC_COLORS.action.primary` | `#6B0F29` | Primary conversion CTAs (Search, Enquire, Post Property) |
| `--action-primary-hover` | `SEMANTIC_COLORS.action.primaryHover` | `#560C21` | Hover fill for Primary CTAs |
| `--action-primary-pressed` | `SEMANTIC_COLORS.action.primaryPressed` | `#430A19` | Active/pressed Primary CTA |
| `--action-primary-foreground` | `SEMANTIC_COLORS.action.primaryForeground` | `#FFFFFF` | Foreground ink on Primary CTA |
| `--action-secondary` | `SEMANTIC_COLORS.action.secondary` | `#2F4A64` | Secondary CTAs (Explore Project, Compare, Filter Apply) |
| `--action-secondary-hover` | `SEMANTIC_COLORS.action.secondaryHover` | `#243A4F` | Hover fill for Secondary CTAs |
| `--action-secondary-pressed` | `SEMANTIC_COLORS.action.secondaryPressed` | `#1C2E40` | Pressed Secondary CTA |
| `--action-secondary-foreground` | `SEMANTIC_COLORS.action.secondaryForeground` | `#FFFFFF` | Foreground ink on Secondary CTA |
| `--action-outline-bg` | `SEMANTIC_COLORS.action.outlineBg` | `#FFFFFF` | Resting outline button background |
| `--action-outline-border` | `SEMANTIC_COLORS.action.outlineBorder` | `#D5D9DD` | Resting outline button border |
| `--action-disabled` | `SEMANTIC_COLORS.action.disabled` | `#D5D9DD` | Disabled button fill |
| `--action-disabled-foreground` | `SEMANTIC_COLORS.action.disabledForeground` | `#3E4D5D` | Disabled button ink (`6.10:1` legible) |

### Typography Ink
| CSS Custom Property | Resolved Value | Role |
|---|---|---|
| `--text-primary` | `#1E2936` | Headings, INR prices, property titles, primary body |
| `--text-secondary` | `#3E4D5D` | Body paragraphs, card descriptions, form helpers |
| `--text-muted` | `#546373` | Captions, metadata timestamps, input placeholders |
| `--text-inverse` | `#FFFFFF` | Text on Deep Slate, Burgundy, or Slate Blue fills |
| `--text-link` | `#2F4A64` | Default inline & navigation links |
| `--text-link-hover` | `#6B0F29` | Link hover emphasis |
| `--text-disabled` | `#738190` | Disabled non-interactive text |

### Surfaces & Borders
| CSS Custom Property | Resolved Value | Role |
|---|---|---|
| `--surface-page` | `#FFFFFF` | Primary clean marketplace canvas |
| `--surface-card` | `#FFFFFF` | Resting property card, modal, panel |
| `--surface-raised` | `#FFFFFF` | Dropdowns, popovers, command sheets |
| `--surface-warm-brand` | `#F8F4EA` | Warm alternating homepage bands, callouts, panel headers |
| `--surface-muted-neutral` | `#F0F2F4` | Spec strips, neutral tags, preview canvas |
| `--surface-selected` | `#F7ECEF` | Active filter pills, active sidebar items |
| `--surface-brand` | `#6B0F29` | Highlighted brand announcement/CTA strips |
| `--surface-dark` | `#1E2936` | Footer, dark editorial headers |
| `--surface-overlay` | `rgba(18, 26, 35, 0.56)` | Dialog/drawer backdrop scrim |
| `--border-default` | `#D5D9DD` | Hairline borders & card frames |
| `--border-subtle` | `#E6E9EC` | Internal card dividers & table rows |
| `--border-strong-hex` | `#738190` | Input controls (`3.98:1` WCAG 1.4.11 boundary) |
| `--border-interactive` | `#2F4A64` | Active hover border on outline controls |
| `--border-selected` | `#6B0F29` | Active tab underline, selected chip border |
| `--border-focus` | `#6B0F29` | Keyboard focus ring color |

### Semantic Status & Interaction
| CSS Custom Property | Resolved Value | Role |
|---|---|---|
| `--status-success` / `--status-success-background` | `#18794E` / `#E7F5EE` | RERA recorded, verified, approved listings |
| `--status-warning` / `--status-warning-background` | `#935500` / `#FEF4E6` | Pending verification, expiring soon |
| `--status-error` / `--status-error-background` | `#B42318` / `#FDECEB` | Validation errors, rejected listings, destructive actions |
| `--status-info` / `--status-info-background` | `#2F4A64` / `#E8EEF3` | New launches, informational alerts |
| `--focus-ring-shadow` | `0 0 0 2px #FFFFFF, 0 0 0 4px #6B0F29` | High-contrast double-ring focus indicator (`12.17:1`) |
| `--skeleton-background` / `--skeleton-highlight` | `#E6E9EC` / `#F3F5F7` | Neutral shimmer loading placeholders |

---

## 2. Structural, Component, Layer & Motion Tokens

### Radii & Restrained Neutral Elevation
| Token | Value | Use Case |
|---|---|---|
| `--radius-xs` / `--radius-sm-token` | `4px` / `6px` | Compact tags, micro-pills, inline bars |
| `--radius-md-token` / `--radius-control` | `8px` / `10px` | Buttons, inputs, selects, tabs |
| `--radius-lg-token` / `--radius-card` | `12px` / `14px` | Property cards, project cards, search panels |
| `--radius-xl-token` / `--radius-2xl-token` | `16px` / `20px` | Dialogs, sheets, hero search omnibox |
| `--radius-full` | `9999px` | Circular icon actions (`40px` heart), status pills |
| `--elevation-0` | `none` | Flat badges, static containers |
| `--elevation-1` | `0 1px 2px rgba(30,41,54,0.05), 0 1px 3px rgba(30,41,54,0.04)` | Resting interactive cards & panels |
| `--elevation-2` | `0 6px 16px -4px rgba(30,41,54,0.08), 0 2px 6px -2px rgba(30,41,54,0.04)` | Hover cards, dropdown menus, popovers |
| `--elevation-3` | `0 16px 36px -8px rgba(30,41,54,0.14), 0 6px 14px -4px rgba(30,41,54,0.06)` | Hero omnibox, modals, drawers |

### Control Heights, Navigation, Search & Card Tokens
| Token | Value | Purpose |
|---|---|---|
| `--control-h-compact` | `36px` | Dense toolbar & dashboard inline actions |
| `--control-h-default` | `44px` | Standard buttons, text inputs, WCAG touch target |
| `--control-h-large` | `48px` | Prominent modal/enquiry form CTAs |
| `--control-h-search` | `52px` | Hero search omnibox CTA & inputs |
| `--nav-height-desktop` / `--nav-height-mobile` | `72px` / `60px` | Fixed/sticky global header geometry |
| `--card-media-ratio` / `--card-padding` | `16 / 10` / `16px` | Standardized property card image frame & body padding |
| `--card-wishlist-size` | `40px` | Touch-friendly circular wishlist toggle |

### Centralized Z-Index Layers (`LAYER_Z_INDEX`)
| Layer Token | Value | Consumers |
|---|---|---|
| `--layer-base` | `0` | Standard document flow |
| `--layer-sticky-controls` | `20` | SRP sort/filter bar, PDP sticky sidebar |
| `--layer-header` | `40` | Global site header & dashboard topbar |
| `--layer-dropdown` | `50` | Navigation mega-menus, city popover, select dropdowns |
| `--layer-drawer` | `60` | Mobile menu drawer, SRP filter sheet |
| `--layer-modal` | `70` | Auth dialog, enquiry modal, image lightbox |
| `--layer-toast` | `80` | Sonner notifications & live regions |
| `--layer-tooltip` | `90` | High-priority pointer/focus tooltips |
