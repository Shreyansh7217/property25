# 07 — Technical Integration & Third-Party Component Normalization

**Target Stack:** Next.js `15.5.29` (App Router) · React `19.0.0` · TypeScript `5.7.3` (`strict`, `noUncheckedIndexedAccess`) · Tailwind CSS `3.4.17` + `tailwindcss-animate@1.0.7` · 15 installed `@radix-ui/*` primitives · `lucide-react@0.475.0` · `motion@12.4.7`.

---

## 1. Production Integration Map

| File | Role in Phase 04 | Safety & Backward Compatibility |
|---|---|---|
| [`src/design-system/tokens/primitives.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/design-system/tokens/primitives.ts) | Authoritative TS brand colors, 50–950 tonal scales, HSL & WCAG math | Consumed by `design-tokens.ts`, `tailwind.config.ts` conventions, tests |
| [`src/design-system/tokens/semantic.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/design-system/tokens/semantic.ts) | Semantic actions/ink/surfaces/borders/status, typography, layout, elevation, layers | Imported across TS components & unit tests |
| [`src/design-system/styles/index.css`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/design-system/styles/index.css) | Imports `primitives.css`, `semantic.css`, `typography.css`, `components.css` | Pure CSS custom properties + namespaced `.p25-*` classes |
| [`src/styles/globals.css`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/styles/globals.css) | Added `@import "../design-system/styles/index.css";` at line 1 | Preserves `:root` private-dashboard tokens, `.property25-theme` scope, and `.lsf-*` legacy classes 100% untouched |
| [`tailwind.config.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tailwind.config.ts) | Scans `./src/design-system/**/*`; exposes `burgundy`, `slate-blue`, `ivory`, `p25-neutral`, `elevation-0..3`, `zIndex` layers; cleans sans fallback | Preserves all existing Tailwind theme keys (`primary`, `secondary`, `surface`, `warm`, `canvas`, etc.) |
| [`src/lib/constants/design-tokens.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/constants/design-tokens.ts) | Re-exports `BRAND_PALETTE` & helpers from `@/design-system/tokens/primitives` | Zero duplicate hex definitions; 100% API-compatible with all existing imports |
| [`src/components/layout/primitives.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/layout/primitives.tsx) | Re-exports `Container`, `Section`, `Stack`, `Inline`, `ResponsiveGrid`, `PageShell`, `ContentShell`, `VisuallyHidden` alongside preserved `Cluster`, `PageContainer`, `PageHeader`, `SectionHeader` | Zero breaking changes to existing pages or dashboards |
| [`src/app/layout.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/app/layout.tsx) | Updated viewport `themeColor` from stale `#110D10` to `#1E2936` (Deep Slate) | Preserves local `Manrope` + `Inter` fonts and provider stack |

---

## 2. Scoped Migration Strategy (Protecting Private Dashboards)

- **Public Marketplace (`.property25-theme`):** Currently scoped via `:is(.property25-theme, body:has(.property25-theme))` in `src/styles/globals.css`. Phases 05–20 will incrementally replace public components using `.p25-*` classes and semantic tokens while keeping routes working continuously.
- **Broker, Property Owner & Super Admin Dashboards:** Protected behind `:root` compatibility variables until Phases 21–46. When each dashboard phase begins, simply applying `.p25-density-operational` and migrating components to `src/design-system/` brings unified branding without premature regressions.
- **Server vs. Client Rendering:** All token files (`tokens/*`), icon constants (`foundations/icons.ts`), and layout primitives (`foundations/layout.tsx`) are **Server Component safe** (zero client hooks, zero `"use client"` overhead). Interactive components built in Phase 05+ add `"use client"` strictly at leaf boundaries.

---

## 3. Third-Party Component Normalization Rules (`third-party.ts`)

Because Property25 runs **Tailwind CSS 3.4.17** (and existing guardrail [`tests/ui08-production-readiness.test.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/ui08-production-readiness.test.tsx) forbids Tailwind v4-only utility names anywhere in `src/`), any upstream snippet adapted from `21st.dev`, `shadcn/ui`, `Origin UI`, `Aceternity UI`, `Motion Primitives`, `Magic UI`, `React Bits`, `Animate UI`, or `Cult UI` MUST be normalized before commit:

1. **Tailwind v4 → v3 Translation:** Convert v4 `xs` shadow/radius/blur/outline helpers to `shadow-subtle`, `rounded-sm`, `backdrop-blur-sm`, `outline-none`; convert `bg-linear-to-*` to `bg-gradient-to-*`; wrap CSS vars in brackets (`border-[var(--...)]`, `w-[var(--...)]`).
2. **Color Stripping:** Delete all upstream `zinc-*`, `violet-*`, `purple-*`, `blue-*`, neon, or hardcoded `#hex` demo values; replace exclusively with Property25 semantic tokens.
3. **Icon & Dependency Hygiene:** Replace disallowed upstream deps (`@base-ui/react`, `gsap`, `@tabler/icons-react`, `@hugeicons/react`, `@radix-ui/react-icons`, `cobe`, `vaul`, `react-use-measure`) with already-installed `lucide-react`, `@radix-ui/*`, and `motion/react`.
4. **TypeScript Strictness:** Guard all indexed array lookups for `noUncheckedIndexedAccess: true`.
