# 02 — Competitor & Enterprise Component Research

## Enterprise SaaS & Real Estate Administration Benchmarks Studied
Conducted public documentation and product pattern analysis across leading enterprise administration consoles and Indian/international real estate marketplaces without bypassing any authentication barriers:

### 1. Enterprise Operating Consoles (Stripe, Linear, Vercel, Shopify, Attio, Supabase)
- **Single-Row Global Header + Collapsible Sidebar (Linear & Vercel):** Reserving the sticky top bar strictly for global breadcrumb orientation, `Cmd/Ctrl+K` command search, compact Quick Actions, notification bell, and account menu maximizes vertical space for high-density data tables and charts.
- **Restraint & State-Driven Color (Stripe):** Neutral crisp white operational surfaces (`#FFFFFF`) over subtle warm canvas (`#F8F4EA`) ensure semantic states (emerald for captured revenue/live inventory, amber for pending moderation, rose for failed orders/suspensions) stand out immediately without visual fatigue.
- **Overview-First Hierarchy (Shopify & Attio):** Surface 4–6 core macro KPIs plus an actionable Operational Attention strip above the fold, routing deeper record inspection to dedicated filtered workspaces rather than cramming 20 charts onto the executive landing screen.
- **Command Palette as Core Infrastructure (Linear):** `Cmd/Ctrl+K` combines authorized entity search with instant navigation and planned-module discovery, keyboard-operable (`↑↓`, `Enter`, `Esc`).

### 2. Observability & Data Integrity Principles (Datadog, Grafana, Sentry, Metabase)
- **Truthful Unobserved Intervals:** Never apply cubic spline interpolation across sparse dates or display `0` when a data source fails; clearly separate period counts from lifetime totals and surface exact IST snapshot timestamps instead of fake pulsing "Live" indicators.
- **Accessible Chart Alternatives:** Pair every visual trend chart with an instant WCAG 2.2 AA tabular view toggle (`Chart` / `Data Table`).

### 3. Real Estate Marketplace Operations Patterns (99acres, Magicbricks, Housing.com, Square Yards, NoBroker, Property Finder, Bayut)
- **Dual Moderation Queues:** Real estate marketplaces require immediate executive visibility into both **Property Listing Moderation** (preventing low-quality/duplicate inventory) and **Broker/Builder Business Verification** (maintaining marketplace trust without exposing Aadhaar/PAN documents on overview tables).
- **Enquiry vs Commercial Lead Separation:** Public customer enquiries (callbacks, site visits, listing requests) must never be conflated with allocated commercial broker CRM leads.
- **Monetization Clarity:** Asking property prices (Crores/Lakhs) must remain strictly separated from actual captured platform listing revenue (INR orders via Razorpay).

## Component Source Research & Reuse Decisions
Evaluated shadcn/ui (MIT), Origin UI (MIT), Radix UI (MIT), Lucide Icons (ISC), and existing Property25 components (`src/components/ui/**`):
- **Decision — Zero Redundant Dependencies Added:** Reused installed `@radix-ui/react-dialog`, `@radix-ui/react-popover`, `@radix-ui/react-tooltip`, `lucide-react`, and Property25's design tokens.
- **Charts:** Built a lightweight, zero-dependency, accessible pure-React SVG chart (`AdminMarketplaceGrowthChart`) instead of adding Recharts/Tremor bundle bloat — keeping `/admin` First Load JS at a crisp **`230 kB`**.
- **Data Tables:** Built a reusable typed semantic `AdminDataTable<T>` primitive supporting sortable headers, right-aligned `tabular-nums`, loading/empty/error states, and pagination without adding unnecessary client runtime weight.
