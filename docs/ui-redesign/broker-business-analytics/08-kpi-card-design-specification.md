# 08 — KPI Card Design Specification

## 1. Anatomy of Each Executive KPI Card
Implemented in [`src/components/broker/broker-analytics-view.tsx`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/components/broker/broker-analytics-view.tsx) across 4 top-level executive cards:
1. **Top Row:** Compact uppercase label (`text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground`) + inline `MetricInfoPopover` (`aria-label="Metric definition for ..."`) + understated right-aligned domain icon badge (`h-8 w-8 rounded-full`).
2. **Primary Value Row:** Bold tabular metric (`font-display text-2xl sm:text-[28px] font-extrabold tabular-nums tracking-tight text-foreground`) + contextual pill when supported:
   - `Views (ND)`: Half-period momentum delta pill (`+52.3%` emerald / negative slate-rose, hidden when baseline is `0`).
   - `Active Listings`: Explicit `Current inventory` neutral pill clarifying point-in-time scope.
3. **Subtext Row:** Concise supporting context from real server fields (`1,407 unique · 6,420 lifetime`, `14 new · 11 won`, `11 won of 64 cohort leads`, `142 enquiries · 318 saves`).

## 2. Guardrails Enforced
- Strictly `1` primary figure per card; zero sparklines crammed inside narrow KPI boxes.
- Zero `Infinity%`, `NaN%`, or unverified target-vs-actual progress rings.
- Clean responsive grid: `1 col` (`320px–639px`) → `2 cols` (`640px–1279px`) → `4 cols` (`1280px+`).
