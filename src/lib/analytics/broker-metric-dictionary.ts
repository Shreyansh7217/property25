import type { DailyAnalyticsPoint } from "@/modules/properties/analytics-service";

/* ============================================================================
 * 1. Centralized Broker Business Analytics Metric Dictionary
 * ============================================================================ */

export interface AnalyticsMetricDefinition {
  id: string;
  label: string;
  businessMeaning: string;
  formula: string;
  dataSource: string;
  scope: "period" | "current_inventory" | "lifetime";
  unit: string;
  direction: "higher_positive" | "lower_positive" | "neutral";
  caveat: string;
}

export const BROKER_METRIC_DICTIONARY: Record<string, AnalyticsMetricDefinition> = {
  periodViews: {
    id: "periodViews",
    label: "Property Detail Views (Period)",
    businessMeaning:
      "Total recorded public detail-page views across your authorized brokerage listings during the selected reporting window.",
    formula: "SUM(PropertyAnalyticsDaily.viewsCount) over selected rangeDays (UTC daily buckets)",
    dataSource: "Prisma · PropertyAnalyticsDaily",
    scope: "period",
    unit: "views",
    direction: "higher_positive",
    caveat:
      "Views are deduplicated per 15-minute visitor window and exclude known crawler/bot user agents; views are not search impressions.",
  },
  periodUniqueViews: {
    id: "periodUniqueViews",
    label: "Unique Daily Visitors (Period)",
    businessMeaning:
      "Sum of distinct daily visitor sessions recorded on your listings within the selected reporting window.",
    formula: "SUM(PropertyAnalyticsDaily.uniqueViewsCount) over selected rangeDays",
    dataSource: "Prisma · PropertyAnalyticsDaily",
    scope: "period",
    unit: "daily unique sessions",
    direction: "higher_positive",
    caveat:
      "Aggregated from daily uniqueness buckets; a visitor returning on multiple days is counted once per active day.",
  },
  activeListings: {
    id: "activeListings",
    label: "Active Published Listings",
    businessMeaning:
      "Current count of authorized broker properties currently live (status = ACTIVE) on the public marketplace.",
    formula: "COUNT(Property WHERE status = 'ACTIVE' AND in authorized broker scope)",
    dataSource: "Prisma · Property",
    scope: "current_inventory",
    unit: "properties",
    direction: "neutral",
    caveat:
      "Point-in-time current inventory metric; does not change when switching the 7D / 30D / 90D reporting window.",
  },
  totalLeads: {
    id: "totalLeads",
    label: "Pipeline Leads (Period)",
    businessMeaning:
      "Distinct buyer/tenant CRM lead records created within the selected reporting window in your authorized scope.",
    formula: "COUNT(Lead WHERE createdAt >= now - rangeDays AND in broker scope)",
    dataSource: "Prisma · Lead (CRM)",
    scope: "period",
    unit: "leads",
    direction: "higher_positive",
    caveat:
      "A lead represents an inbound enquiry record, not a closed customer. Up to 2,000 most recent period leads are aggregated.",
  },
  conversionRatePct: {
    id: "conversionRatePct",
    label: "Lead → Closed Won Rate",
    businessMeaning:
      "Percentage of period-acquired leads that currently have status CLOSED_WON.",
    formula: "(CLOSED_WON leads in period / Total leads in period) × 100",
    dataSource: "Prisma · Lead (CRM)",
    scope: "period",
    unit: "%",
    direction: "higher_positive",
    caveat:
      "Both numerator and denominator come strictly from the same period lead cohort; displays 0% when denominator is zero.",
  },
  visitCompletionRatePct: {
    id: "visitCompletionRatePct",
    label: "Site Visit Completion Rate",
    businessMeaning:
      "Percentage of site visit requests tied to period leads that reached COMPLETED status.",
    formula: "(COMPLETED site visits / Total site visit requests in period) × 100",
    dataSource: "Prisma · SiteVisit",
    scope: "period",
    unit: "%",
    direction: "higher_positive",
    caveat:
      "Distinguishes requested, confirmed/rescheduled, and completed visits; requested visits are never counted as completed.",
  },
  overdueFollowUps: {
    id: "overdueFollowUps",
    label: "Overdue Follow-Ups",
    businessMeaning:
      "Current count of pending CRM follow-up reminders whose scheduled dueAt timestamp is in the past.",
    formula: "COUNT(LeadFollowUp WHERE status = 'PENDING' AND dueAt < now)",
    dataSource: "Prisma · LeadFollowUp",
    scope: "current_inventory",
    unit: "tasks",
    direction: "lower_positive",
    caveat:
      "Operational workload indicator (point-in-time); an overdue follow-up is not automatically a lost lead.",
  },
  propertyEnquiryRate: {
    id: "propertyEnquiryRate",
    label: "Property Enquiry / View Ratio",
    businessMeaning:
      "Ratio of cumulative property enquiries to cumulative property detail views for a listing.",
    formula: "(Property.enquiryCount / Property.viewsTotal) × 100",
    dataSource: "Prisma · Property + Enquiry",
    scope: "lifetime",
    unit: "%",
    direction: "higher_positive",
    caveat:
      "Measures buyer interest relative to views (not closed sales conversion). Displays '—' when viewsTotal is zero.",
  },
  commercialExpenditure: {
    id: "commercialExpenditure",
    label: "Confirmed Listing Expenditure",
    businessMeaning:
      "Verified INR listing fees captured via Razorpay for ₹25 new listing batches and ₹49 renewals, separating gross confirmed spend from refunded orders.",
    formula: "SUM(ListingOrder.totalPaise WHERE status = 'CAPTURED')",
    dataSource: "MongoDB · ListingOrder (Razorpay Verified)",
    scope: "period",
    unit: "INR",
    direction: "neutral",
    caveat:
      "Excludes PENDING, CREATING, and FAILED attempts. Property asking prices are never treated as broker revenue or commissions.",
  },
};

/* ============================================================================
 * 2. Pure Deterministic Analytics Calculations (Independently Testable)
 * ============================================================================ */

export type SafeComparisonResult =
  | {
      status: "comparable";
      pctChange: number;
      absDelta: number;
    }
  | {
      status: "new_activity";
      pctChange: null;
      absDelta: number;
    }
  | {
      status: "no_prior_activity";
      pctChange: null;
      absDelta: 0;
    };

/**
 * Computes percentage change cleanly without returning Infinity/NaN on zero baselines.
 */
export function calculateSafePercentageChange(
  current: number,
  previous: number
): SafeComparisonResult {
  const curr = Number.isFinite(current) ? current : 0;
  const prev = Number.isFinite(previous) ? previous : 0;

  if (prev === 0) {
    if (curr === 0) {
      return { status: "no_prior_activity", pctChange: null, absDelta: 0 };
    }
    return { status: "new_activity", pctChange: null, absDelta: curr };
  }

  const absDelta = curr - prev;
  const pctChange = Math.round(((curr - prev) / prev) * 1000) / 10;
  return { status: "comparable", pctChange, absDelta };
}

/**
 * Computes percentage-point change (e.g., 10% -> 15% = +5.0 pp) distinctly from relative % change.
 */
export function calculatePercentagePointDelta(
  currentPct: number,
  previousPct: number
): number {
  return Math.round((currentPct - previousPct) * 10) / 10;
}

/**
 * Calculates Property Enquiry / View Ratio cleanly with zero-denominator guard.
 */
export function calculatePropertyEnquiryRatePct(
  enquiryCount: number,
  viewsTotal: number
): number | null {
  if (!Number.isFinite(viewsTotal) || viewsTotal <= 0) return null;
  if (!Number.isFinite(enquiryCount) || enquiryCount < 0) return null;
  return Math.round((enquiryCount / viewsTotal) * 1000) / 10;
}

/**
 * Compares the second half vs first half of a continuous daily analytics series
 * (e.g. last 15 days vs prior 15 days inside a 30D window). Returns null if series < 6 days.
 */
export function computeSeriesHalfComparison(
  series: DailyAnalyticsPoint[]
): {
  firstHalfViews: number;
  secondHalfViews: number;
  halfDays: number;
  comparison: SafeComparisonResult;
} | null {
  if (series.length < 6) return null;
  const halfDays = Math.floor(series.length / 2);
  const firstHalf = series.slice(0, halfDays);
  const secondHalf = series.slice(series.length - halfDays);
  const firstHalfViews = firstHalf.reduce((sum, pt) => sum + pt.viewsCount, 0);
  const secondHalfViews = secondHalf.reduce((sum, pt) => sum + pt.viewsCount, 0);
  return {
    firstHalfViews,
    secondHalfViews,
    halfDays,
    comparison: calculateSafePercentageChange(secondHalfViews, firstHalfViews),
  };
}

export function formatLeadSourceLabel(source: string): string {
  const normalized = (source || "").trim().toUpperCase();
  switch (normalized) {
    case "PROPERTY_DETAIL":
    case "PROPERTY_ENQUIRY":
      return "Property Detail Enquiry";
    case "PROJECT_DETAIL":
    case "PROJECT_ENQUIRY":
      return "Project Enquiry";
    case "DIRECT":
    case "DIRECT_ENQUIRY":
      return "Direct Enquiry";
    case "WHATSAPP":
    case "WHATSAPP_AI":
      return "WhatsApp";
    case "CALL":
    case "PHONE":
      return "Phone Callback";
    case "REFERRAL":
      return "Referral";
    case "SITE_VISIT":
      return "Site Visit Request";
    case "":
      return "Unknown / Unattributed";
    default:
      return normalized
        .toLowerCase()
        .replaceAll("_", " ")
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
}

export function formatPipelineStageLabel(status: string): string {
  switch ((status || "").toUpperCase()) {
    case "NEW":
      return "New";
    case "CONTACTED":
      return "Contacted";
    case "QUALIFIED":
      return "Qualified";
    case "INTERESTED":
      return "Interested";
    case "SITE_VISIT_SCHEDULED":
      return "Site Visit Scheduled";
    case "SITE_VISIT_DONE":
      return "Site Visit Completed";
    case "NEGOTIATION":
      return "Negotiation";
    case "CLOSED_WON":
      return "Closed Won";
    case "CLOSED_LOST":
      return "Closed Lost";
    case "NOT_INTERESTED":
      return "Not Interested";
    default:
      return (status || "Unknown")
        .toLowerCase()
        .replaceAll("_", " ")
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
}

/* ============================================================================
 * 3. Commercial Expenditure Aggregation (Exact Integer Paise — Zero Float Math)
 * ============================================================================ */

export interface CommercialExpenditureRecordInput {
  status: string;
  purchaseKind?: string | null;
  totalPaise: number;
  createdAt: string | Date;
  capturedAt?: string | Date | null;
}

export interface BrokerCommercialExpenditureSummary {
  rangeDays: number;
  capturedOrdersCount: number;
  refundedOrdersCount: number;
  grossCapturedPaise: number;
  refundedPaise: number;
  initialPacksPaise: number;
  initialPacksCount: number;
  renewalsPaise: number;
  renewalsCount: number;
  allTimeCapturedPaise: number;
  allTimeCapturedCount: number;
}

/**
 * Aggregates authorized Razorpay ListingOrder records cleanly using integer paise.
 * Strictly ignores PENDING, CREATING, and FAILED attempts.
 */
export function computeCommercialExpenditureSummary(
  orders: CommercialExpenditureRecordInput[],
  rangeDays: number,
  referenceNow: Date = new Date()
): BrokerCommercialExpenditureSummary {
  const cutoffMs = referenceNow.getTime() - rangeDays * 86_400_000;

  let capturedOrdersCount = 0;
  let refundedOrdersCount = 0;
  let grossCapturedPaise = 0;
  let refundedPaise = 0;
  let initialPacksPaise = 0;
  let initialPacksCount = 0;
  let renewalsPaise = 0;
  let renewalsCount = 0;
  let allTimeCapturedPaise = 0;
  let allTimeCapturedCount = 0;

  for (const order of orders) {
    const status = (order.status || "").toUpperCase();
    const paise = Number.isSafeInteger(order.totalPaise)
      ? order.totalPaise
      : Math.trunc(Number(order.totalPaise) || 0);

    if (status === "CAPTURED") {
      allTimeCapturedPaise += paise;
      allTimeCapturedCount += 1;
    }

    const ts = new Date(order.capturedAt ?? order.createdAt).getTime();
    if (Number.isNaN(ts) || ts < cutoffMs) continue;

    if (status === "CAPTURED") {
      capturedOrdersCount += 1;
      grossCapturedPaise += paise;
      if (order.purchaseKind === "RENEWAL") {
        renewalsPaise += paise;
        renewalsCount += 1;
      } else {
        initialPacksPaise += paise;
        initialPacksCount += 1;
      }
    } else if (status === "REFUNDED" || status === "PARTIALLY_REFUNDED") {
      refundedOrdersCount += 1;
      refundedPaise += paise;
    }
  }

  return {
    rangeDays,
    capturedOrdersCount,
    refundedOrdersCount,
    grossCapturedPaise,
    refundedPaise,
    initialPacksPaise,
    initialPacksCount,
    renewalsPaise,
    renewalsCount,
    allTimeCapturedPaise,
    allTimeCapturedCount,
  };
}

/* ============================================================================
 * 4. Deterministic Evidence-Based Insights (Zero Fake AI Predictions)
 * ============================================================================ */

export interface DeterministicBusinessInsight {
  id: string;
  tone: "positive" | "warning" | "neutral";
  title: string;
  metricBadge: string;
  detail: string;
  actionLabel: string;
  actionHref: string;
}

export function buildDeterministicBrokerInsights(input: {
  rangeDays: number;
  series: DailyAnalyticsPoint[];
  topProperty?: {
    id: string;
    title: string;
    viewsTotal: number;
    enquiryCount: number;
  } | null;
  crmSummary?: {
    totalLeads: number;
    overdueFollowUps: number;
    visitsRequested: number;
    visitsCompleted: number;
    visitCompletionRatePct: number;
  } | null;
  topSource?: { source: string; count: number } | null;
}): DeterministicBusinessInsight[] {
  const insights: DeterministicBusinessInsight[] = [];

  if (input.crmSummary && input.crmSummary.overdueFollowUps > 0) {
    insights.push({
      id: "overdue-followups",
      tone: "warning",
      title: "Overdue follow-ups need immediate attention",
      metricBadge: `${input.crmSummary.overdueFollowUps} overdue`,
      detail: `You currently have ${input.crmSummary.overdueFollowUps} pending CRM follow-up reminder${
        input.crmSummary.overdueFollowUps === 1 ? "" : "s"
      } past their scheduled IST time.`,
      actionLabel: "Open Follow-Ups",
      actionHref: "/dashboard/broker/leads",
    });
  }

  const halfComp = computeSeriesHalfComparison(input.series);
  if (halfComp && halfComp.comparison.status === "comparable") {
    const pct = halfComp.comparison.pctChange;
    insights.push({
      id: "traffic-momentum",
      tone: pct > 0 ? "positive" : pct < 0 ? "warning" : "neutral",
      title:
        pct > 0
          ? "Listing views increased in the second half of this period"
          : pct < 0
            ? "Listing views softened in the second half of this period"
            : "Listing views remained steady across this period",
      metricBadge: `${pct > 0 ? "+" : ""}${pct}%`,
      detail: `Recorded ${halfComp.secondHalfViews.toLocaleString("en-IN")} views in the last ${halfComp.halfDays} days vs ${halfComp.firstHalfViews.toLocaleString("en-IN")} views in the preceding ${halfComp.halfDays} days.`,
      actionLabel: "Review Inventory",
      actionHref: "/dashboard/broker/properties",
    });
  }

  if (input.topProperty && input.topProperty.viewsTotal > 0) {
    const ratio = calculatePropertyEnquiryRatePct(
      input.topProperty.enquiryCount,
      input.topProperty.viewsTotal
    );
    insights.push({
      id: "top-property",
      tone: "positive",
      title: "Highest-viewed property in your portfolio",
      metricBadge: `${input.topProperty.viewsTotal.toLocaleString("en-IN")} views`,
      detail: `"${input.topProperty.title}" leads with ${input.topProperty.enquiryCount} cumulative enquiries${
        ratio !== null ? ` (${ratio}% enquiry/view ratio)` : ""
      }.`,
      actionLabel: "Property Analytics",
      actionHref: `/dashboard/broker/properties/${input.topProperty.id}/analytics`,
    });
  }

  if (
    input.topSource &&
    input.crmSummary &&
    input.crmSummary.totalLeads > 0
  ) {
    const share = Math.round(
      (input.topSource.count / input.crmSummary.totalLeads) * 100
    );
    insights.push({
      id: "top-lead-source",
      tone: "neutral",
      title: `Primary lead channel (${input.rangeDays}d window)`,
      metricBadge: `${share}% share`,
      detail: `${formatLeadSourceLabel(input.topSource.source)} accounted for ${input.topSource.count} of ${input.crmSummary.totalLeads} recorded leads in the last ${input.rangeDays} days.`,
      actionLabel: "Inspect Lead CRM",
      actionHref: "/dashboard/broker/leads",
    });
  }

  return insights.slice(0, 4);
}
