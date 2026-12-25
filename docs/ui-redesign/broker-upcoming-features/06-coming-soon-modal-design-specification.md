# 06 — Coming Soon Modal Design Specification

Implemented as a single centralized, data-driven component: [`BrokerComingSoonDialog`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-coming-soon-dialog.tsx).

## 1. Visual Proportions & Surfaces
- **Theme Scoping:** Portaled Radix `DialogContent` carries `.property25-theme.property25-broker-shell` so Ivory/Burgundy/Slate design tokens render identically inside the modal subtree.
- **Dimensions:** `w-[calc(100vw-24px)] max-w-[496px]`, `max-h-[90dvh] overflow-y-auto`, padding `p-6 sm:p-7`, `rounded-2xl`, crisp `#FFFFFF` surface with `border-border` and `shadow-strong`.
- **Header Block:** `56 × 56px` (`sm:64 × 64px`) Burgundy-tinted icon container (`border-primary/15 bg-primary-subtle text-primary`), small `Coming Soon` (or `Enhanced Soon`) lock pill + category label, Plus Jakarta Sans title (`22px` mobile / `24px` desktop), and explicit `36 × 36px` accessible close (`X`) button (`aria-label="Close upcoming feature dialog"`).
- **Partial-Feature Honesty Callout:** When `feature.availability === "PARTIALLY_IMPLEMENTED"`, displays a crisp emerald-tinted `"Live today in your workspace"` notice summarizing what already works today.
- **Conceptual Preview (`BrokerFeaturePreview`):** Lightweight custom SVG architectural micro-illustration strictly in Burgundy Prime `#6B0F29`, Slate Blue `#2F4A64`, Soft Gray `#D5D9DD`, and Ivory Creme `#F8F4EA` — explicitly captioned `"Conceptual preview · Not active yet"`, containing zero fake live metrics, zero fake customer PII, and zero purple AI gradients.
- **Capability List:** `"What you will be able to do"` heading + 4 concise bullet rows with subtle Burgundy checkmark badges.
- **Honest Availability Footer:** *"This feature is currently in development and is not yet available. No action or payment is required."* Zero fake launch dates, zero countdown timers, zero Notify Me / fake waitlist forms.
- **Actions:** Primary Burgundy button **`Got it`** (`h-11`, full-width on mobile, auto-width on desktop) + contextual secondary outline button (`"Open current workspace"` for partially implemented features, or `"Explore upcoming features"` when opened outside the directory).

## 2. Focus & Mobile Drawer Handoff
- Opening from the mobile navigation `Sheet` cleanly closes the drawer first and registers `mobileMenuTriggerRef` as `restoreFocusRef`, preventing stacked focus-trap collisions and returning focus predictably upon `Escape` or `Got it`.
- Desktop triggers restore focus back to the clicked sidebar item cleanly.
