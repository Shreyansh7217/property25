# Property25 design system

[Brand tokens](../../src/lib/constants/design-tokens.ts) define the fixed hex values. [Tailwind configuration](../../tailwind.config.ts) publishes `--brand-primary`, `--brand-secondary`, `--brand-neutral`, `--brand-background`, `--brand-dark` and their HSL channels. Use semantic utilities such as `bg-primary` and `text-foreground` on application components. The generated HSL channels let Tailwind 3 compose opacity utilities such as `bg-primary/10`. [Semantic CSS](../../src/styles/globals.css).

## Brand and theme

| Brand token | Name | Hex |
| --- | --- | --- |
| `--brand-primary` | Burgundy Prime | `#6B0F29` |
| `--brand-secondary` | Slate Blue | `#2F4A64` |
| `--brand-neutral` | Soft Gray | `#D5D9DD` |
| `--brand-background` | Ivory Creme | `#F8F4EA` |
| `--brand-dark` | Deep Slate | `#1E2936` |

The public layout and development showcase opt into `.property25-theme`. The public body supplies the same variables to body-level Radix dialogs, menus and other portals. Dashboards use the existing compatibility theme and can adopt the shared palette through their layout in their planned phases. `accent`, `accent-hover`, `accent-foreground` and `accent-subtle` resolve to their corresponding primary roles in the public theme. `brand-primary` utilities remain compatible with existing accent consumers. [Public layout](../../src/app/(public)/layout.tsx).

## Semantic colors

| CSS aliases | Public color | Usage |
| --- | --- | --- |
| `--background`, `--section-bg`, `--surface-warm` | Ivory Creme | Public canvas and warm sections. |
| `--foreground`, `--inverse`, `--overlay` | Deep Slate | Body and title ink, inverse panels and scrims. |
| `--surface`, `--surface-elevated`, `--card`, `--popover` | `#FFFFFF` | Cards, forms, dialogs and menu surfaces. |
| `--surface-muted`, `--muted` | `#F0F2F4` | Quiet surfaces and metadata. |
| `--muted-foreground`, `--ink-slate` | `#4D5D6D` | Descriptions, help and supporting text. |
| `--card-foreground`, `--popover-foreground` | Deep Slate | Content on cards and menus. |
| `--primary`, `--primary-foreground`, `--ring` | Burgundy Prime, white, Burgundy Prime | Search, posting, active controls, on-primary labels and keyboard focus. |
| `--primary-hover`, `--primary-active`, `--primary-subtle` | `#560C21`, `#430A19`, `#F2E5E9` | Hover and pressed fills and quiet selection. |
| `--secondary`, `--secondary-foreground`, `--supporting` | Slate Blue, white, Slate Blue | Secondary actions, on-secondary labels and supporting text or icons. |
| `--secondary-hover`, `--secondary-active`, `--secondary-subtle` | `#263C51`, `#1C3145`, `#E8EEF3` | Secondary states and quiet blue-gray surfaces. |
| `--border`, `--border-strong`, `--input` | Soft Gray, `#768493`, `#768493` | Dividers and stronger boundaries for controls. |
| `--inverse-foreground` | Ivory Creme | Text and focus on Deep Slate. Use `.p25-inverse` to adapt focus within a dark region. |
| `--disabled`, `--disabled-foreground` | Soft Gray, Deep Slate | Disabled fills and labels. |
| `--success` | `#18794E` | Confirmed success or available status. |
| `--warning` | `#935500` | Warnings and conditions requiring attention. |
| `--destructive` | `#B42318` | Error and destructive action. |
| `--info` | Slate Blue | Functional informational messages. |
| `--success-foreground`, `--warning-foreground`, `--destructive-foreground`, `--info-foreground` | `#FFFFFF` | Text on filled status controls. |

Representative solid-color contrast ratios are 13.41:1 for Deep Slate on Ivory Creme, 12.17:1 for white on Burgundy Prime, 9.19:1 for white on Slate Blue and 6.16:1 for muted text on Ivory Creme. The control border reaches 3.82:1 on white and 3.48:1 on Ivory Creme. Primary text on its subtle fill reaches 9.94:1. Use Soft Gray for separation and surface fill. [Contrast regression test](../../tests/design-system.test.tsx) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum).

## Typography

Manrope is the existing local display font. Inter is the existing local reading, interface and numeric font. Use 400 for body, 500 for labels, 600 for actionable controls and 700 for emphasis and display headings. INR amounts use tabular figures and the existing lakh/crore formatter. [Root fonts](../../src/app/layout.tsx) · [Currency formatter](../../src/lib/utils/format.ts).

| Role | Utility | Size |
| --- | --- | --- |
| Display | `type-display` | Fluid 32–56 px |
| Page title | `type-page-heading` | Fluid 30–44 px |
| Section | `type-section-heading` | Fluid 24–34 px |
| Subsection | `type-subsection-heading` | Fluid 20–26 px |
| Card | `type-card-heading` | 16–18 px |
| Body | `type-body`, `type-body-large` | 16–18 px |
| Labels and captions | `type-label`, `type-caption` | 14 px and 12 px |
| Price | `type-price` | Tabular Inter with context-specific size |

Public `.lsf-*` typography classes bridge existing pages to the new hierarchy. Use Deep Slate for headings and use Burgundy Prime when price or a selected action deserves emphasis. Keep the semantic heading order.

## Layout, spacing and surfaces

- `Container` caps content at 1,280 px for standard pages, 1,440 px for wide views and 768 px for reading. Gutters are 16, 20, 24, 32, 40 and 48 px at the configured viewport bands.
- `PageContainer` adds page rhythm. `PageHeader` supplies an `h1`. `Section` provides standard or compact vertical spacing. `SectionHeader` reuses `SectionHeading` with an `h2` by default.
- `ResponsiveGrid` uses 4, 8 and 12 columns at the mobile, tablet and desktop bands. `Stack` spaces vertical groups and `Cluster` wraps horizontal controls.
- Use spacing increments of 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80 and 96 px. Radii are 6, 8, 12, 16 and 20 px. `rounded-2xl` remains a 16 px compatibility alias. Reserve full rounding for elements such as avatars.
- Elevation uses one subtle border and restrained Deep Slate shadows. Use `shadow-subtle` or `shadow-card` on cards, `shadow-dropdown` for menus, and `shadow-modal` for dialog content. Existing `architectural`, `elevated` and `floating` names remain available.

[Layout primitives](../../src/components/layout/primitives.tsx) · [Component inventory](12-component-inventory.md).

## Components and accessibility

- Standard public buttons and fields have a 44 px control height. Use `variant="primary"` for primary actions, `secondary` for supporting fills, `outline` for a bordered action, and `ghost` or `link` for lighter emphasis. Busy buttons identify progress and disable duplicate activation. Icon-only controls have an accessible name.
- Use `Field` and `Label` with native input types, help and validation text. Connect help and errors to the control with `aria-describedby` and use `aria-invalid` for an invalid value. Match the select or combobox pattern to the task. Use appropriate autofill for phone, credentials and one-time codes.
- Give dialogs a title, description and visible close or cancel action. The shared Radix wrappers manage focus, Escape and scroll locking. Give scrollable sheets safe-area padding and keep keyboard focus visible as content scrolls.
- Use Lucide for UI iconography. Default icons are 16–20 px with a 2 px stroke and a separately sized hit area. Hide decorative icons from assistive technology.
- Use badges and alerts for actual data and state. Skeletons reserve the eventual content geometry. Use loading announcements, actionable empty messages and recoverable error feedback where appropriate.
- The public skip link jumps to and focuses the main region. Check focus, keyboard operation, motion preferences and text alternatives in real routes alongside calculated contrast. [Accessibility quality standards](10-quality-standards.md) · [Radix accessibility](https://www.radix-ui.com/primitives/docs/overview/accessibility).

## Images and motion

Use a 4:3 property media frame, 16:9 editorial media, responsive wide hero media and square avatars. Provide actual listing imagery through its existing authorized source and a meaningful text fallback for unavailable images. Use accurate responsive sizes, lazy loading for below-fold assets and priority for the actual hero asset. Warm surfaces and Deep Slate overlays leave listing photo colors intact.

Public motion tokens are 140 ms for fast actions, 180 ms for hover and menus, and 240 ms for dialogs and sheets. Use short opacity changes and modest movement for interactive feedback. The stylesheet honors `prefers-reduced-motion` and callers with moving media check the user’s preference. [Repository motion and surface styles](../../src/styles/globals.css).

The product targets field p75 LCP ≤ 2.5 s, INP ≤ 200 ms and CLS ≤ 0.1. Document sampled routes, devices and field data before claiming those targets. [Core Web Vitals](https://web.dev/articles/vitals) · [Implementation evidence](13-phase-02-implementation-report.md).
