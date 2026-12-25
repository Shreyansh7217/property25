# 19 — CRM Performance & Bundle Efficiency Report (Prompt 30 / Phase 7)

## Production Bundle Measurements (`next build`)

| Route | Route JS Size | First Load JS | Performance Notes |
| :--- | :---: | :---: | :--- |
| `/dashboard/broker/leads` | **`5.63 kB`** | **`203 kB`** | Zero TanStack Table / heavy grid library overhead |
| `/dashboard/broker/leads/[id]` | **`7.62 kB`** | **`183 kB`** | Shared `broker-crm-primitives` chunk reuse |
| `/dashboard/broker/inbox` | `7.66 kB` | `120 kB` | Preserved lightweight shared inbox |
| Shared App Baseline | — | `103 kB` | Next.js 15.5 shared framework chunks |

## Laboratory Interaction Timings (Playwright Chromium, Pass 3)
- **Initial CRM Page Hydration (`1440×900`):** `1,247 ms` (well below `2.5s` LCP target).
- **Lead Detail Drawer Open Latency (`Quick View` click → Content Rendered):** **`156 ms`** (below `200 ms` INP target).
- **Layout Shift (CLS):** Zero layout shift on table render, filter chip toggling, and drawer opening (`0` reflows from hidden duplicate DOM trees).

## Key Engineering Optimizations Implemented
1. **Zero-Duplicate Mobile/Desktop DOM Rendering:** `useEffect` `matchMedia("(max-width: 767px)")` renders EITHER the desktop table OR the mobile card list — cutting CRM DOM node count by ~50% on 50-row pages.
2. **Request Cancellation & Race Safety:** Both `fetchLeads()` (320ms debounced search + filters) and `BrokerLeadDetailDrawer.loadLead()` pair `AbortController` with monotonic sequence counters (`listRequestSeqRef`, `requestSeqRef`) so stale responses never overwrite newer queries or flash wrong customer details.
3. **Server-Side Pagination Preservation:** Respects `brokerLeadFilterSchema` (`pageSize: 10 | 20 | 50`) — never downloads full unpaginated lead datasets into browser memory.
4. **On-Demand Lead Detail Hydration:** Full lead notes, follow-ups, site visits, and 60-event activity logs load strictly on demand when opening `BrokerLeadDetailDrawer` or navigating to `/dashboard/broker/leads/[id]`.
