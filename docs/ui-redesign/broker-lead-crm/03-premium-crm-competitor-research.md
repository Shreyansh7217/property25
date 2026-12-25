# 03 — Premium CRM Competitor Research (Prompt 30 / Phase 7)

## Benchmarked Platforms & Documentation Sources
1. **Attio (`https://attio.com/`):** Ultra-clean border-delimited data tables, two-tier filter toolbars, removable active filter chips, column visibility popovers, and non-blocking right slide-over record drawers that preserve list context.
2. **Linear (`https://linear.app/`):** Sub-200ms perceived responsiveness, quiet chrome, single-accent active indicators, monospace metadata codes, and zero visual bloat.
3. **HubSpot (`https://www.hubspot.com/`):** Stage count tabs above operational tables, contextual row selection & bulk owner assignment bar, and structured buyer qualification cards.
4. **Salesforce (`https://www.salesforce.com/`):** Role-scoped field redaction cues, auditable assignment history, and explicit activity timelines.
5. **Pipedrive (`https://www.pipedrive.com/`):** Clear distinction between pipeline stages, follow-up urgency buckets (`Overdue`, `Due Today`, `Upcoming`), and terminal win/loss close reasons.
6. **Follow Up Boss (`https://www.followupboss.com/`):** Real estate-first buyer intent, associated property price/locality directly beside the lead, and one-click Call / Email / opt-in WhatsApp controls inside authorized contact panels.
7. **shadcn/ui Data Table & Sheet Patterns (`https://ui.shadcn.com/docs/components/data-table`, `sheet`, `popover`):** Accessible Radix primitives, checkbox column toggles, and responsive mobile card fallbacks without forcing horizontal scrolling on smartphones.

## Key Adopted Patterns in Property25 Lead CRM
- **Two-Tier Filter Toolbar:** Separates Search + Sort/Columns/View Controls (Row 1) from Inline Filters + More Filters Popover (Row 2) + Removable Active Chips (Row 3) to eliminate uneven wrapping across `1024px`–`1920px`.
- **Sticky Right Actions Column:** Guarantees `Inspect` (Drawer) and `Open` (Full Workspace) remain immediately reachable even on compact laptops or when all optional columns are enabled.
- **Zero-Duplicate Mobile Card Adaptation:** Uses `matchMedia("(max-width: 767px)")` to render purpose-built touch-friendly mobile lead cards (`44px` buttons) on phones without duplicating DOM trees.
- **Attio-Grade Slide-Over Drawer (`560px`):** Lets brokers triage contact access, customer requirements, status transitions, and internal notes without leaving their filtered table position.
