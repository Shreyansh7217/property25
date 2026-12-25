# 11 — Lead Conversion and Funnel Definitions

## 1. Authoritative Conversion Formulas
All conversion metrics match `getBrokerCrmAnalytics()` in [`src/modules/crm/lead-crm-service.ts`](file:///Users/sumitthakur/Desktop/99%20Acres%20Replica/src/modules/crm/lead-crm-service.ts):
- **Overall Cohort Conversion Rate (`conversionRatePct`):** `(closedWon / totalLeads) × 100`, rounded to 1 decimal place (`0%` when `totalLeads === 0`). Denominator is strictly leads created inside the selected `7D | 30D | 90D` window.
- **Per-Agent Win Rate (`Agent Lead Conversion`):** `(agent.closedWon / agent.totalLeads) × 100` for leads assigned to that agency member within the selected cohort window.
- **Site Visit Completion Rate (`visitCompletionRatePct`):** `(visitsCompleted / visitsRequested) × 100` (`0%` when `visitsRequested === 0`).

## 2. Critical Analytical Honesty: Snapshot Distribution vs. Historical Funnel
Property25's Prisma schema stores a single current `Lead.status` per lead and does not aggregate historical stage-to-stage transition cohorts in `/api/broker/crm-analytics`.
- **Decision:** We explicitly title the visualization **Current Pipeline Stage Distribution** (never a misleading inverted-pyramid "Historical Drop-Off Funnel") and include the inline footnote:
  > *"Displays current stage distribution for leads acquired in this window (distinct from historical stage-transition cohorts)."*
- Every bar shows `count (share% of total cohort leads)` and links directly to `/dashboard/broker/leads?status=<STAGE>` for immediate operational action.
