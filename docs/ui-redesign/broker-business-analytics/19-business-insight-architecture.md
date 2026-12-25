# 19 — Business Insight Architecture

## 1. Deterministic Evidence-Based Engine (`buildDeterministicBrokerInsights`)
Implemented in [`src/lib/analytics/broker-metric-dictionary.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/lib/analytics/broker-metric-dictionary.ts). Generates up to **4 prioritized, directly verifiable operational observations** from live server payloads — zero LLM/AI guesses, zero fabricated forecasts, and zero unbacked benchmarks.

| Priority | Trigger Condition | Example Observation Title | Verified Badge | Direct Action Deep Link |
|---|---|---|---|---|
| 1 (`warning`) | `crmSummary.overdueFollowUps > 0` | *"Overdue follow-ups need immediate attention"* | `3 overdue` | `/dashboard/broker/leads` (`Open Follow-Ups ↗`) |
| 2 (`positive` / `warning`) | `series.length >= 6` and `|deltaPct| >= 10%` with earlier half `> 0` | *"Listing views increased/declined in the second half of this period"* | `+52.3%` / `-18.4%` | `/dashboard/broker/properties` (`Review Inventory ↗`) |
| 3 (`neutral`) | `topProperties[0].viewsTotal > 0` | *"Highest-viewed property in your portfolio"* | `1,640 views` | `/dashboard/broker/properties/[id]/analytics` (`Property Analytics ↗`) |
| 4 (`neutral`) | `bySource` top channel present and `totalLeads >= 5` | *"Primary lead channel (30d window)"* | `56% share` | `/dashboard/broker/leads` (`Inspect Lead CRM ↗`) |

## 2. Transparency Guardrail
The section header displays an explicit provenance caption:
> *"Calculated deterministically from recorded activity (not AI forecasts)"*

When an account has zero recorded traffic, leads, and overdue tasks (empty state), the observations section cleanly hides itself rather than displaying generic filler advice.
