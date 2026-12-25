# 05 — Locked Navigation Item Design Specification

## 1. Visual & Interaction Tokens (`src/components/broker/broker-shell.tsx`)
- **Semantic Element:** Native `<button type="button" data-locked-feature-id={id}>` (never HTML `disabled`, never a fake `<a>` pointing to `#` or a broken route).
- **Accessible Name:** `aria-label="${item.label} — Coming soon. Open preview dialog."` so screen-reader users immediately understand why the button is locked and what clicking does.
- **Row Dimensions:**
  - Desktop expanded: `h-10` (`40px`), horizontal padding `px-2.5` (`10px`), radius `rounded-lg` (`8px`).
  - Mobile drawer: `min-h-[44px]` (`44px`), horizontal padding `px-3` (`12px`), radius `rounded-lg`.
  - Desktop collapsed rail: `h-10 w-10` (`40 × 40px`), centered icon with `14 × 14px` bottom-right micro-lock pill.
- **Iconography & Typography:**
  - Leading feature icon: `18 × 18px` (`h-[18px] w-[18px]`), `text-slate-blue-700/70 group-hover:text-slate-blue-700`.
  - Label: `13px` (`text-[13px] font-medium`), `text-foreground/70 group-hover:text-foreground` — legible high-contrast muted slate that clearly distinguishes upcoming tools from live links without looking broken.
  - Trailing lock icon: `14 × 14px` (`h-3.5 w-3.5`), `text-muted-foreground/75 group-hover:text-primary/80`.
- **Hover & Focus Behavior:**
  - Smooth `duration-150` transition to `hover:bg-surface-muted/85`.
  - Desktop right-aligned Radix `Tooltip` (`side="right"` so adjacent sidebar rows are never obscured) displaying `"Coming soon"` (or `"<Label> · Coming Soon"` in collapsed rail mode).
  - High-contrast 2px keyboard focus ring (`focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1`).
- **Zero Side Effects on Click:** Never changes URL, never calls an API, never initiates payments/messages/AI, and never clears unsaved form state in the underlying page.
