# 04 — Customer Account Design Direction (Phase 28)

## Selected Creative Direction: Concept C — Signature Property25 Account

Consistent with Prompts 03–27, **Concept C (Signature Property25 Account)** was selected and implemented across the entire customer account suite:

- **Locked Brand Palette:**
  - **Burgundy Prime (`#6B0F29`):** Active navigation pills, primary CTAs (`Explore properties`, `Mark All Read`, `Browse Properties`), selected filter pills, filled saved hearts, unread notification dots & badges.
  - **Slate Blue (`#2F4A64`):** Supporting section metadata icons, date-group headings (`TODAY`, `YESTERDAY`, `THIS WEEK`), secondary links (`Compare`, `Preferences`).
  - **Ivory Creme (`#F8F4EA`):** Supporting canvas backdrop (`bg-background`) and soft callout containers (`bg-warm/*`).
  - **White (`#FFFFFF`):** Crisp primary content surfaces (`bg-surface`) for cards, dialogs, and notification rows.
  - **Soft Gray (`#D5D9DD`):** Restrained 1px hairline borders (`border-border`).
  - **Deep Slate (`#1E2936`):** Primary display (`Manrope`) and body (`Inter`) typography.
- **Zero Admin Template Drift:** Avoids heavy dark dashboard sidebars, decorative analytics charts, fake growth indicators, neon/purple gradients, and glassmorphism overlays.
- **Visual Continuity Across Phase 6 (Prompts 26 + 27 + 28):** Customer account routes share `.property25-theme`, `AccountProfileSummary`, `SettingsSection`, `SettingsListSkeleton`, and Radix `Dialog` / `Badge` / `Button` / `Alert` primitives with Authentication (Prompt 26) and Account Settings (Prompt 27).
