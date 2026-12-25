# 15 — Component Source Registry & License Verification

## Adopted Open-Source Primitives & Internal Sources

| Dependency / Source | Upstream URL | License | Usage in Phase 41 Super Admin Command Center | Compatibility |
|---|---|---|---|---|
| **Radix UI Dialog** (`@radix-ui/react-dialog`) | `https://www.radix-ui.com/primitives/docs/components/dialog` | MIT | `AdminComingSoonDialog`, `AdminConfirmDialog`, `AdminFeatureRegistrySheet`, mobile Sheet Drawer (`src/components/ui/dialog.tsx`, `sheet.tsx`) | Verified React 19 / Next.js 15.5 |
| **Radix UI Popover** (`@radix-ui/react-popover`) | `https://www.radix-ui.com/primitives/docs/components/popover` | MIT | Collapsed desktop sidebar icon-rail category navigation popovers (`src/components/ui/popover.tsx`) | Verified React 19 / Next.js 15.5 |
| **Radix UI Tooltip** (`@radix-ui/react-tooltip`) | `https://www.radix-ui.com/primitives/docs/components/tooltip` | MIT | Accessible icon-rail hover/focus tooltips (`src/components/ui/tooltip.tsx`) | Verified React 19 / Next.js 15.5 |
| **shadcn/ui Pattern Architecture** | `https://ui.shadcn.com/` | MIT | Source-owned Tailwind + Radix patterns for Sidebar rail, Sheet drawer, Dialog, Button, Badge, Skeleton | Source-owned in `src/components/ui/**` |
| **Origin UI Enterprise Patterns** | `https://originui.com/` | MIT | Compact enterprise filter chip bar, keyboard-first search trigger (`⌘K`), segmented reporting period control | Implemented cleanly via Property25 tokens |
| **Lucide Icons** (`lucide-react`) | `https://lucide.dev/` | ISC | Uniform stroke-width enterprise iconography across sidebar, header, KPIs, queues, and Quick Actions | Already installed (`^0.475.0`) |
| **React DOM Portal** (`react-dom`) | `https://react.dev/reference/react-dom/createPortal` | MIT | Full-viewport `AdminCommandCenter` backdrop escaping sticky header `backdrop-blur` containing block | Built-in React 19 |
| **Pure-React SVG Visualization** | Internal (`src/components/admin/admin-marketplace-chart.tsx`) | Proprietary (Property25) | Multi-series IST growth chart + WCAG Data Table toggle without adding heavy third-party chart packages | Zero extra bundle weight |

## Dependency Discipline Verification
- **New npm packages installed in Phase 41:** **`0`** (`package.json` and `package-lock.json` untouched!).
- **Chart libraries installed:** `0` redundant chart libraries added.
- **Zero visual mismatch:** Every primitive consumes Property25's exact Tailwind semantic tokens (`burgundy-700`, `slate-blue-700`, `ivory-50`, `p25-neutral-200`, `p25-neutral-900`).
