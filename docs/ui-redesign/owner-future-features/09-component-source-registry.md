# 09 — Component Source Registry

**Phase:** Bonus Super Master Prompt 39.1  
Zero unnecessary third-party dependencies were installed; every component builds strictly on Property25's existing Radix UI primitives, Lucide React icons, Tailwind CSS 3.4 tokens, and shared dashboard patterns.

## 1. Existing Shared & UI Primitives Reused

| Primitive / Pattern | Source Path | Origin / License |
| --- | --- | --- |
| Accessible Modal Dialog | `src/components/ui/dialog.tsx` (`@radix-ui/react-dialog`) | shadcn/ui + Radix UI (MIT) |
| Responsive Slide-Over Sheet | `src/components/ui/sheet.tsx` (`@radix-ui/react-dialog`) | shadcn/ui + Radix UI (MIT) |
| Collapsed Rail Popover | `src/components/ui/popover.tsx` (`@radix-ui/react-popover`) | shadcn/ui + Radix UI (MIT) |
| Rail Icon Tooltips | `src/components/ui/tooltip.tsx` (`@radix-ui/react-tooltip`) | shadcn/ui + Radix UI (MIT) |
| Badge, Button, Input | `src/components/ui/badge.tsx`, `button.tsx`, `input.tsx` | Property25 Design System (Prompts 04–05) |
| Vector Icons | `lucide-react` (all 44 category + feature icons verified installed) | Lucide Icons (ISC) |
| Broker Coming Soon Architecture Pattern | `src/components/broker/broker-coming-soon-dialog.tsx`, `src/lib/broker/broker-feature-registry.ts` | Property25 Bonus Phase 34.1 (preserved 100% intact) |

## 2. New Reusable & Owner Components Created

| File | Purpose |
| --- | --- |
| `src/lib/owner/owner-feature-registry.ts` | Centralized typed 38-feature, 6-category registry + status & role helpers |
| `src/components/shared/feature-coming-soon-dialog.tsx` | Shared, role-agnostic premium Coming Soon modal consumable by any Property25 dashboard role |
| `src/components/owner/owner-feature-icon.tsx` | Lightweight tree-shakeable icon switch for all verified owner category & feature icons |
| `src/components/owner/owner-coming-soon-dialog.tsx` | Owner-scoped adapter wrapping `FeatureComingSoonDialog` (`property25-owner-shell`) |
| `src/components/owner/owner-upcoming-tools-sheet.tsx` | Compact Future Features Discovery Sheet (search + 6 category filters, zero decorative route) |
| `src/components/owner/owner-shell.tsx` (updated) | Integrated `EXPLORE UPCOMING TOOLS` collapsible categories, collapsed rail popovers, mobile overlay coordination, and single dialog/sheet instance |
