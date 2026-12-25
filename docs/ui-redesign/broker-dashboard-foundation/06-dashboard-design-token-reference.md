# 06 — Dashboard Design Token Reference (Prompt 29 / Phase 7)

## Scoped Token Architecture
Defined in [globals.css](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/styles/globals.css#L172-L189) inside `@layer base` under `:is(.property25-broker-shell, body:has(.property25-broker-shell))`, layered directly atop `.property25-theme`. This guarantees:
1. **Zero bleed** into the public marketplace, customer account, owner dashboard, or admin console.
2. **Full Radix portal inheritance** (`Dialog`, `Sheet`, `Popover`, `Tooltip`) mounted on `document.body`.

## Complete Token Table

| CSS Variable | Resolved Value | Semantic Role |
| :--- | :--- | :--- |
| `--background` / `--broker-canvas` | `40 24% 96.5%` (`#F8F6F1`) | Workspace background canvas |
| `--surface` / `--broker-sidebar-bg` | `0 0% 100%` (`#FFFFFF`) | Sidebar, header, and modular card surfaces |
| `--broker-sidebar-border` | `var(--brand-neutral-hsl)` (`#D5D9DD`) | Sidebar, header, and card hairline borders |
| `--broker-sidebar-width` | `15.75rem` (`252px`) | Expanded desktop sidebar width |
| `--broker-sidebar-collapsed-width` | `4.5rem` (`72px`) | Collapsed desktop icon rail width |
| `--broker-header-height` | `4rem` (`64px`) | Sticky top workspace header height |
| `--broker-header-bg` | `0 0% 100%` (`#FFFFFF`) | Sticky header surface (`bg-surface/95 backdrop-blur-sm`) |
| `--broker-row-hover` | `210 18% 97%` (`#F5F7F9`) | Table & list row hover highlight |
| `--broker-table-header` | `40 22% 97%` | Table header subtle band |
| `--broker-chart-primary` | `var(--brand-primary-hsl)` (`#6B0F29`) | Primary analytical line & area fill (Total Views) |
| `--broker-chart-secondary` | `var(--brand-secondary-hsl)` (`#2F4A64`) | Secondary analytical bar series (Unique Visitors) |
| `--broker-chart-grid` | `var(--brand-neutral-hsl)` (`#D5D9DD`) | Dashed chart gridlines & axis baseline |
| `--primary` | `var(--brand-primary-hsl)` (`#6B0F29`) | Primary actions, active indicator rail, focus ring |
| `--primary-subtle` | `341.54 33.33% 92.35%` (`#F2E5E9`) | Active nav highlight & brand badge tint |
| `--secondary-subtle` | `207.27 31.43% 93.14%` (`#E8EEF3`) | Slate Blue soft tint for analytical icon badges |
| `--success` | `153.4 66.9% 28.43%` (`#18794E`) | Live, Paid, Verified states (WCAG AA checked) |
| `--warning` | `34.69 100% 28.82%` (`#935500`) | Pending moderation, Revisions needed |
| `--destructive` | `4.23 76.47% 40%` (`#B42318`) | Rejected, Failed, Suspended states |

## Tailwind CSS 3.4 & Accessibility Compliance
- Verified by `tests/ui08-production-readiness.test.tsx` (7/7 PASS): **zero** Tailwind v4 utilities (`backdrop-blur-xs`, etc.) and **zero** low-contrast `text-secondary` classes across `src/`.
- Focus rings inherit `:focus-visible { outline: 2px solid hsl(var(--ring)); outline-offset: 2px; }` across all interactive broker controls.
