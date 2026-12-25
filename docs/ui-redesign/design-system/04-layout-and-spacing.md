# 04 — Layout, Responsive Breakpoints, Spacing & Multi-Interface Density

**Layout Foundations:** [`src/design-system/foundations/layout.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/design-system/foundations/layout.tsx)  
**Legacy Compatibility Bridge:** [`src/components/layout/primitives.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/layout/primitives.tsx)  
**CSS Density & Spacing Tokens:** [`src/design-system/styles/semantic.css`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/design-system/styles/semantic.css)

---

## 1. 4px Spacing Foundation (`--space-*`)

All padding, margins, gaps, and section rhythms step cleanly along a `4px` base unit (`0, 2, 4, 8, 12, 16, 20, 24, 28, 32, 40, 48, 56, 64, 80, 96, 120px`).

| Semantic Slot | Desktop (`>= 1024px`) | Tablet (`768px`) | Mobile (`320px–639px`) |
|---|---:|---:|---:|
| Major Homepage Section Separation | `64px – 80px` | `48px – 64px` | `32px – 48px` |
| Supporting Section Separation | `40px – 56px` | `32px – 48px` | `24px – 32px` |
| Section Heading → Content Grid | `24px – 32px` | `20px – 24px` | `16px – 20px` |
| Property Card Grid Gap | `20px – 24px` | `16px – 20px` | `12px – 16px` |
| Horizontal Container Gutter | `32px` | `24px` | `16px` (`20px` on `>= 430px`) |

---

## 2. Production Breakpoints & Testing Matrix

Production CSS follows Tailwind's mobile-first breakpoints (`sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`, `2xl: 1440px`), verified cleanly across all 9 QA viewports:
- **Mobile:** `320×640`, `360×800`, `390×844`, `430×932` (4-column grid, stacked panels, full-width primary CTAs)
- **Tablet:** `768×1024`, `1024×768` (8-column / 2-column card grids, collapsible filter drawers)
- **Desktop:** `1280×800`, `1440×900`, `1920×1080` (12-column grid, sticky sidebar enquiry/map panes, wide SRP grids)

---

## 3. Reusable Container & Grid Primitives (`layout.tsx`)

| Primitive | Props / Variants | Max Width / Behavior | Primary Pages |
|---|---|---|---|
| `<Container>` | `width="standard" \| "wide" \| "detail" \| "narrow" \| "full"` | `1280px` / `1400px` / `1280px` / `672px` / `100%` | All pages |
| `<Section>` | `surface="page" \| "warm" \| "muted" \| "dark" \| "brand"`, `spacing="none" \| "compact" \| "default" \| "spacious"` | Full-bleed surface band with responsive vertical rhythm | Homepage, Landing, PDP bands |
| `<ResponsiveGrid>` | `cols={2 \| 3 \| 4 \| "sidebar-left" \| "sidebar-right" \| "pdp"}` | CSS Grid responsive layouts (e.g. `pdp`: `minmax(0,1fr) 380px` at `lg`) | Cards, SRP, PDP, Dashboards |
| `<Stack>` / `<Inline>` | `gap="xs" \| "sm" \| "md" \| "lg" \| "xl"` | Standardized vertical/horizontal flex rhythm | Forms, headers, card metadata |
| `<PageShell>` | `density="comfortable" \| "efficient" \| "operational"` | Applies scoped density tokens + `overflow-x-clip` | Public & Dashboard wrappers |
| `<ContentShell>` | `width`, `surface`, `spacing` | Combines `<Section>` + `<Container>` in one call | Editorial & feature sections |
| `<VisuallyHidden>` | Standard span props | Accessible screen-reader-only text (`sr-only`) | Icon buttons, skip links |

---

## 4. Three-Mode Scoped Density Architecture (Public + Future Dashboards)

Rather than creating separate disconnected themes for Broker, Property Owner, and Super Admin dashboards (Phases 21–46), all four Property25 interfaces share the exact same primitive and semantic tokens and switch density via a single CSS class scope:

| Density Class | `--density-section-y` | `--density-card-pad` | `--density-grid-gap` | `--density-row-height` | Target Interface |
|---|---:|---:|---:|---:|---|
| `.p25-density-comfortable` | `56px` | `20px` | `24px` | `48px` | Public Homepage, PDP, City & Project Landings |
| `.p25-density-efficient` | `32px` | `16px` | `16px` | `44px` | Public Search Results (SRP), Compare, Customer Account |
| `.p25-density-operational` | `24px` | `14px` | `14px` | `40px` | Broker, Property Owner & Super Admin Dashboards |
