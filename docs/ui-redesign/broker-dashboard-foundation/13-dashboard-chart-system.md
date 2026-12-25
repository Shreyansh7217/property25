# 13 — Dashboard Chart & Data Visualization System (Prompt 29 / Phase 7)

## Architecture Decision: Zero-Bloat Custom Brand SVG Engine
Rather than installing a heavy third-party charting bundle (`recharts`, `chart.js`, or `apexcharts` — which adds 80–200 kB+ client JS), we built `BrokerPortfolioChart` and `PortfolioStatusDistribution` in [broker-dashboard-primitives.tsx](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-dashboard-primitives.tsx) using clean, responsive, keyboard-accessible SVG primitives styled directly in Property25's locked palette.

## `BrokerPortfolioChart` Capabilities
- **Real Interactive Date-Range Switching (`7D` | `30D` | `90D`):**
  - Connected directly to `GET /api/broker/analytics?rangeDays=7|30|90` (validated by `ownerAnalyticsQuerySchema`).
  - Client-side `Map` cache avoids redundant refetches when switching back to an already-loaded window.
  - Shows a quiet inline spinner during live fetch (`aria-label="Updating analytics"`) and a clean error alert banner with a `Retry` button on failure.
- **Visual Encoding:**
  - **Total Views:** Burgundy Prime (`#6B0F29`) `2.25px` stroke + soft vertical gradient area fill (`0.18` → `0.01` opacity).
  - **Unique Visitors:** Slate Blue (`#2F4A64`) rounded vertical bars (`0.36` resting opacity, `0.85` active focus/hover opacity).
  - **Gridlines & Axes:** Hairline dashed `#D5D9DD` gridlines at `0`, `mid`, `max`; clean `10px` formatted date ticks (`17 Nov`, `26 Nov`, `6 Dec`, `16 Dec`).
- **Accessibility & Interactivity:**
  - Every daily point exposes a focusable `<rect tabIndex={0} role="button" aria-label="15 Dec: 53 views, 36 unique visitors" />`.
  - Hovering or keyboard-focusing any point renders a vertical Burgundy guide line, crisp white-ringed dot marker, and an `aria-live="polite"` readout pill (`15 Dec · 53 views · 36 unique`).
- **Honest Empty State:** When every daily entry has `0` views and `0` unique visitors, displays an uncluttered dashed card explaining that daily traffic appears automatically once listings are approved and published.

## Visual Evidence
- 30D Default Chart: [01-overview-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-dashboard-foundation/screenshots/desktop/01-overview-1440.png)
- 7D Interactive Switch + Active Point Readout: [04-chart-7d-hover.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-dashboard-foundation/screenshots/interaction-states/04-chart-7d-hover.png)
- Honest Zero-Traffic Empty Chart: [02-pending-verification-1440.png](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/docs/ui-redesign/broker-dashboard-foundation/screenshots/empty-states/02-pending-verification-1440.png)
