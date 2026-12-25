# 05 — Final Dashboard Creative Direction (Prompt 29 / Phase 7)

## Brand-Locked Visual Identity: "Property25 Architectural SaaS"
The broker dashboard extends the public marketplace `.property25-theme` via a dedicated `.property25-broker-shell` token layer so brokers experience seamless brand continuity while gaining true B2B SaaS operational density.

### Locked Palette Application Rules
- **Burgundy Prime (`#6B0F29` / `hsl(var(--primary))`):** Reserved strictly for high-signal brand anchors: left `3px` active sidebar rail, active navigation tint (`#F2E5E9`), primary `+ Add Property` CTA, primary `Total Views` analytics line, and focused input rings.
- **Slate Blue (`#2F4A64` / `text-slate-blue-700`):** Secondary analytical visual voice: sidebar inactive icons, `Unique Visitors` chart column bars, secondary links (`Edit`, `Public Marketplace`), and metadata accents.
- **Ivory Creme / Quiet Canvas (`#F8F6F1` derived from `#F8F4EA`):** Ultra-clean background canvas providing crisp visual separation behind pure `#FFFFFF` workspace cards without harsh gray sterility.
- **Soft Gray (`#D5D9DD` / `border-border`):** Hairline `1px` card borders, table row dividers, and dashed SVG chart gridlines.
- **Deep Slate (`#1E2936` / `text-foreground`):** Primary display headings, KPI values, property titles, and primary body text (WCAG AAA contrast on `#FFFFFF`).
- **Semantic Status Accents (Strictly State-Bound):**
  - Success Emerald (`#18794E`): Live properties, Paid orders, Verified brokers.
  - Warning Amber (`#935500`): Pending moderation, Revisions needed, Pending verification.
  - Destructive Crimson (`#B42318`): Rejected listings, Failed payments, Suspended agencies.

### Typography Hierarchy
- **Display & Numerals (`Manrope` / `font-display`):** Workspace page titles (`24px–26px`, bold, `-0.024em`), KPI figures (`24px–28px`, extrabold, `tabular-nums`), card titles (`14px–16px`, bold).
- **UI & Data Body (`Inter` / `font-sans`):** Navigation items (`14px`, medium/semibold), structured table/list rows (`12px–14px`), uppercase micro-labels (`10px–11px`, bold, `0.12em–0.16em` tracking).
- **Reference Codes & Shortcuts (`ui-monospace` / `font-mono`):** Property codes (`P25-GGM-1042`) and keyboard shortcut chips (`⌘K`, `⌘B`).

### Motion & Interaction Restraint
- Transitions strictly use `--motion-fast` (`140ms`) and `--motion-base` (`180ms`) with architectural easing (`cubic-bezier(0.22, 1, 0.36, 1)`).
- Sidebar collapse animates `width` smoothly without causing horizontal page overflow.
- Zero decorative bounce animations, zero glassmorphism overlays on data cards, and zero fake skeleton spinners on already-hydrated content.
