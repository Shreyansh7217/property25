# 08 — Design System Governance & Quality Gates (Phases 05–50)

**Automated Token Validator:** [`scripts/design-system/validate-tokens.mjs`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/scripts/design-system/validate-tokens.mjs)  
**Unit Test Guardrails:** [`tests/design-system-tokens.test.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/design-system-tokens.test.tsx) · [`tests/design-system.test.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/design-system.test.tsx) · [`tests/ui08-production-readiness.test.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/tests/ui08-production-readiness.test.tsx)

---

## 1. Non-Negotiable Engineering Rules for Phases 05–50

1. **Single Palette Truth:** Never define raw `#6B0F29`, `#2F4A64`, `#D5D9DD`, `#F8F4EA`, `#1E2936`, or ad-hoc hex colors directly inside React component JSX or feature CSS. Always consume Tailwind tokens (`bg-primary`, `bg-burgundy-700`, `text-foreground`, `border-border`) or semantic CSS variables (`var(--action-primary)`, `var(--surface-warm-brand)`).
2. **Zero Competing Design Systems:** Do not install MUI, Chakra UI, Ant Design, DaisyUI, HeroUI, Mantine, or duplicate icon/animation frameworks. Build exclusively on `@radix-ui/*`, Tailwind 3.4, `lucide-react`, `motion/react`, and `src/design-system/`.
3. **Zero Unverified Trust or Luxury Fluff:** Do not add fake property counts, fabricated "Verified" badges without backing database fields, metallic gold accents, neon glow shadows, or purple SaaS gradients.
4. **Strict Tailwind 3.4 Compliance:** Never paste Tailwind v4 utility names directly into `src/`. All adapted upstream snippets must pass `node scripts/design-system/validate-tokens.mjs` and `tests/ui08-production-readiness.test.tsx`.
5. **Preserve Business & API Contracts:** UI redesign phases must never break existing routes, MongoDB schemas, API contracts, NextAuth/RBAC checks, or Indian INR formatting helpers in `src/lib/utils/format.ts`.
6. **Accessible by Construction:** Every new interactive control must ship with visible `:focus-visible` rings, `>= 44px` primary mobile touch targets, explicit `<label>` associations, non-color error messaging, and `prefers-reduced-motion` support.

---

## 2. Required Verification Gate Per Implementation Phase

Every future redesign phase (Phases 05–50) must pass all six checks before sign-off:

```bash
node scripts/design-system/validate-tokens.mjs
npm run typecheck
npm run lint
npm test
npm run build
```

Plus Playwright desktop (`1440×900`) and mobile (`390×844` + `320×640`) visual inspection confirming zero horizontal overflow, zero broken images, and zero console errors.

---

## 3. Safe Deprecation Path for Legacy Styling

- **Legacy `.lsf-*` utility classes (`src/styles/globals.css`):** Retained intact during Phase 04 to preserve `tests/ui09-architectural-clarity.test.tsx` and existing pages. Mark `.lsf-*` deprecated for new work in Phase 05+; remove only after the final consumer component is migrated in Phases 20–48 and legacy tests are updated cleanly.
- **Legacy `:root` dashboard color tokens:** Retained intact during Phases 04–20 so Broker, Owner, and Super Admin dashboards remain unaffected while the public marketplace transforms first.
- **Dev `/design-system` Showcase Route (`src/app/design-system/page.tsx`):** Remains strictly development-only (`notFound()` in production) and can be incrementally enriched with new Phase 05–10 production primitives alongside `docs/ui-redesign/design-system-preview/index.html`.
