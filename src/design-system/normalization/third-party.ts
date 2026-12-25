/**
 * Property25 — Third-Party Component Normalization Contract
 * Governs adapting verified Phase 02 components from shadcn/ui, Radix UI,
 * Motion Primitives, Origin UI (patterns), 21st.dev, Aceternity UI, and Magic UI
 * onto Property25's Tailwind CSS 3.4.17 + React 19 + locked brand system.
 */

export interface TailwindNormalizationRule {
  readonly upstreamPrefix: string;
  readonly upstreamSuffix: string;
  readonly replacement: string;
  readonly reason: string;
}

export const TAILWIND_V4_NORMALIZATION_RULES: readonly TailwindNormalizationRule[] = [
  {
    upstreamPrefix: "shadow",
    upstreamSuffix: "xs",
    replacement: "shadow-subtle",
    reason: "Tailwind 3.4 uses shadow-sm or Property25 elevation tokens (shadow-subtle / shadow-elevation-1).",
  },
  {
    upstreamPrefix: "outline",
    upstreamSuffix: "hidden",
    replacement: "outline-none",
    reason: "Tailwind 3.4 outline reset utility is outline-none paired with visible focus-visible ring.",
  },
  {
    upstreamPrefix: "rounded",
    upstreamSuffix: "xs",
    replacement: "rounded-sm",
    reason: "Tailwind 3.4 minimum radius token is rounded-sm (or Property25 --radius-xs).",
  },
  {
    upstreamPrefix: "backdrop-blur",
    upstreamSuffix: "xs",
    replacement: "backdrop-blur-sm",
    reason: "Tailwind 3.4 backdrop blur scale begins at backdrop-blur-sm.",
  },
  {
    upstreamPrefix: "bg-linear-to",
    upstreamSuffix: "r",
    replacement: "bg-gradient-to-r",
    reason: "Tailwind 3.4 linear gradients use bg-gradient-to-*.",
  },
  {
    upstreamPrefix: "bg-linear-to",
    upstreamSuffix: "b",
    replacement: "bg-gradient-to-b",
    reason: "Tailwind 3.4 linear gradients use bg-gradient-to-*.",
  },
  {
    upstreamPrefix: "bg-linear-to",
    upstreamSuffix: "t",
    replacement: "bg-gradient-to-t",
    reason: "Tailwind 3.4 linear gradients use bg-gradient-to-*.",
  },
] as const;

export const TAILWIND_V4_TO_V3_NORMALIZATION_MAP: Readonly<Record<string, string>> = Object.fromEntries(
  TAILWIND_V4_NORMALIZATION_RULES.map((rule) => [`${rule.upstreamPrefix}-${rule.upstreamSuffix}`, rule.replacement])
);

export const DISALLOWED_UPSTREAM_DEPENDENCIES = [
  "@base-ui/react",
  "gsap",
  "@gsap/react",
  "@tabler/icons-react",
  "@hugeicons/react",
  "@radix-ui/react-icons",
  "cobe",
  "vaul",
  "react-use-measure",
] as const;

export const NORMALIZED_COMPONENT_CHECKLIST = [
  "Replace Tailwind v4 utility names (xs elevation/radius/blur/outline variants, linear-to gradients, and bare CSS var parens) with Tailwind 3.4 equivalents.",
  "Replace hardcoded library demo hex/zinc/violet colors with Property25 semantic tokens (bg-primary, bg-secondary, bg-surface, bg-warm, text-foreground, border-border).",
  "Swap non-Lucide icons (@tabler/icons-react, @hugeicons/react, @radix-ui/react-icons) to lucide-react.",
  "Add explicit 'use client' directives on interactive hooks/Radix/Motion client wrappers.",
  "Wrap every motion/react animation with useReducedMotion() and respect prefers-reduced-motion.",
  "Guard all indexed array accesses for TypeScript noUncheckedIndexedAccess: true.",
] as const;
