# 03 — Premium SaaS Competitor Research & Benchmarking (Prompt 29 / Phase 7)

## Competitive Benchmark Set
To ensure Property25's broker dashboard achieves genuine commercial SaaS maturity (rather than a generic admin template), we benchmarked seven category-leading B2B SaaS and real estate CRM products:

1. **Linear** — Quiet architectural chrome, `252px`/`72px` collapsible icon rail, `Cmd+K` keyboard-first command palette, low-chroma bordered surfaces, single primary accent restraint.
2. **Attio** — Clean modular CRM cards, crisp initials avatars, status pills with micro-dots, high-density structured records over decorative widgets.
3. **Stripe Dashboard** — Executive 4-card KPI strip with tabular numerals (`tabular-nums`), hairline borders (`#D5D9DD`), honest date-range controls (`7D / 30D / 90D`), transparent payment/order receipt lists.
4. **HubSpot CRM** — Structured portfolio distribution bars, drill-down links from overview cards directly into dedicated CRM and analytics consoles.
5. **Salesforce** — Role-aware workspace badges (Independent Broker vs Agency Owner/Admin/Agent) and clear audit activity feeds for team governance.
6. **Follow Up Boss** — Speed-to-lead prioritization on the overview: immediate Recent Leads Inbox with buyer intent, contact protection, and one-click CRM access.
7. **Property Finder Manager / 99acres Broker Portal** — Indian/MENA brokerage realities: RERA verification banners, moderation approval queues (`Pending Review`, `Revision Needed`), listing photography thumbnails, Indian Crore/Lakh price formatting, and transparent listing pack checkout.

## Pattern Adoption Matrix

| Pattern | Source Inspiration | Property25 Adaptation |
| :--- | :--- | :--- |
| Quiet Light Canvas + White Modular Cards | Linear + Stripe | Warm neutral canvas (`#F8F6F1` from Ivory `#F8F4EA`) + pure `#FFFFFF` cards + `#D5D9DD` hairline borders |
| Collapsible Desktop Icon Rail + Tooltips | Linear + Attio | `252px` expanded ↔ `72px` collapsed rail with `localStorage` persistence, `⌘B` shortcut, and Radix tooltips |
| Keyboard Navigation Command Palette | Linear | `⌘K` / `Ctrl+K` Radix `Dialog` filtering all authorized broker routes & quick actions with `↑↓/↵/Esc` |
| Single-Accent Brand Restraint | Stripe + Property Finder | Burgundy Prime `#6B0F29` reserved for active nav indicator, primary CTA, and primary views series; Slate Blue `#2F4A64` for unique visitors & secondary chrome |
| Tabular Financial & Metric Numerals | Stripe | `font-display font-extrabold tabular-nums` for listing counts, views, leads, INR prices (`₹5.4 Cr`, `₹125`), and status percentages |
| Speed-to-Lead & Moderation Priority | Follow Up Boss + 99acres | Leads Inbox preview + Pending Tasks & Review Status visible on first scroll without cluttering the KPI bar |
| Honest Commercial Billing Card | Stripe | Restrained ₹25 Listing Pack summary (₹25/new listing, min 5 listings = ₹125, 30-day live window, ₹49 renewal) with real Razorpay order history |

## Anti-Patterns Explicitly Rejected
- Heavy dark gradient hero banners with decorative gold text inside a working SaaS dashboard.
- Fabricated trend percentages (`+18.4%`) or fake sparklines with no prior-period API support.
- Overcrowded 6-card mini-KPI rows that wrap awkwardly on laptop screens.
- Unrelated electric-blue, neon-green, or purple dashboard accents.
- Exposing raw MongoDB/Prisma IDs inside page breadcrumbs.
