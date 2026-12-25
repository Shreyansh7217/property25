import { evaluateListingExpiry } from "@/components/owner/owner-property-lifecycle";
import type {
  DailyAnalyticsPoint,
  OwnerAnalyticsOverviewResult,
  PropertyAnalyticsResult,
} from "@/modules/properties/analytics-service";
import type { ManagedPropertyRowDto } from "@/modules/properties/posting-service";

export interface OwnerMetricDefinition {
  id: string;
  label: string;
  scope: "Selected Period" | "All-Time Total" | "All-Time Ratio";
  summary: string;
  formula: string;
  source: string;
  caveat: string;
}

export const OWNER_METRIC_DICTIONARY: Record<string, OwnerMetricDefinition> = {
  periodViews: {
    id: "periodViews",
    label: "Property Views",
    scope: "Selected Period",
    summary:
      "Qualified public listing page visits during the selected 7, 30, or 90 day window, excluding your own previews, staff visits, bots, and 15-minute repeat refreshes.",
    formula: "SUM(PropertyAnalyticsDaily.viewsCount) over selected UTC range",
    source: "PropertyAnalyticsDaily & Property.viewsTotal",
    caveat:
      "Counts qualified listing views (including repeat visits on different days), not unique individuals or confirmed buyers.",
  },
  periodUniqueViews: {
    id: "periodUniqueViews",
    label: "Unique Daily Visitors",
    scope: "Selected Period",
    summary:
      "Privacy-safe deduplicated visitors recorded per property per day using hashed visitor keys without storing raw IP addresses.",
    formula: "SUM(PropertyAnalyticsDaily.uniqueViewsCount) over selected UTC range",
    source: "PropertyViewDeduplication & PropertyAnalyticsDaily",
    caveat:
      "Daily unique counts are summed across days in the range; a person visiting on two separate days is counted once per day.",
  },
  enquiryCount: {
    id: "enquiryCount",
    label: "Buyer Enquiries",
    scope: "All-Time Total",
    summary:
      "Total verified buyer or tenant enquiries submitted through Property25 for the selected listing scope.",
    formula: "COUNT(Enquiry) for owned properties in scope",
    source: "Enquiry table",
    caveat:
      "Represents all-time submitted enquiries across the selected property scope; enquiries are expressions of interest, not completed sales or leases.",
  },
  favoriteCount: {
    id: "favoriteCount",
    label: "Saved / Shortlisted",
    scope: "All-Time Total",
    summary:
      "Number of signed-in home seekers who currently have your property saved in their Property25 shortlist.",
    formula: "COUNT(SavedProperty) for owned properties in scope",
    source: "SavedProperty table",
    caveat:
      "Current active shortlist count; buyers may shortlist multiple listings while comparing options.",
  },
  siteVisitCount: {
    id: "siteVisitCount",
    label: "Site Visits",
    scope: "All-Time Total",
    summary:
      "Total property walkthrough requests and scheduled appointments linked to this listing.",
    formula: "COUNT(SiteVisit) for selected property",
    source: "SiteVisit table",
    caveat:
      "Includes requested, confirmed, and completed visits; review status breakdown inside Buyer Enquiries → Site Visits.",
  },
  enquiryRate: {
    id: "enquiryRate",
    label: "Enquiry Rate (All-Time)",
    scope: "All-Time Ratio",
    summary:
      "Ratio of all-time recorded buyer enquiries to all-time total public listing views within the same property scope.",
    formula: "(All-Time Enquiries ÷ All-Time Total Views) × 100",
    source: "Enquiry count & Property.viewsTotal",
    caveat:
      "Uses compatible all-time totals on the same property scope. Because repeat views and enquiries exist, this is an activity ratio, not unique buyer conversion.",
  },
};

export interface EnquiryRateSummary {
  valid: boolean;
  ratePct: number | null;
  formatted: string;
  basisNote: string;
}

export function computeOwnerEnquiryRate(
  enquiries: number,
  totalViews: number
): EnquiryRateSummary {
  if (!Number.isFinite(enquiries) || !Number.isFinite(totalViews) || totalViews <= 0) {
    return {
      valid: false,
      ratePct: null,
      formatted: "—",
      basisNote: "Requires at least 1 recorded public view",
    };
  }
  const raw = (Math.max(0, enquiries) / totalViews) * 100;
  const rounded = Math.round(raw * 10) / 10;
  return {
    valid: true,
    ratePct: rounded,
    formatted: `${rounded.toFixed(1)}%`,
    basisNote: `${enquiries.toLocaleString("en-IN")} enquiries per ${totalViews.toLocaleString("en-IN")} all-time views`,
  };
}

export interface PeriodHalfComparison {
  available: boolean;
  recentSum: number;
  earlierSum: number;
  absoluteDelta: number;
  percentDelta: number | null;
  halfDays: number;
  label: string;
  tone: "positive" | "negative" | "neutral";
}

/**
 * Compares two equal-length consecutive windows inside the fetched series
 * (e.g. second half vs first half of the 7d/30d/90d series).
 * Never produces infinite percentages when the earlier window is zero.
 */
export function computeSeriesHalfComparison(
  series: DailyAnalyticsPoint[],
  field: "viewsCount" | "uniqueViewsCount" = "viewsCount"
): PeriodHalfComparison {
  if (series.length < 6) {
    return {
      available: false,
      recentSum: 0,
      earlierSum: 0,
      absoluteDelta: 0,
      percentDelta: null,
      halfDays: 0,
      label: "Not enough daily history for period comparison",
      tone: "neutral",
    };
  }

  const halfDays = Math.floor(series.length / 2);
  const trimmed = series.slice(series.length - halfDays * 2);
  const earlierSlice = trimmed.slice(0, halfDays);
  const recentSlice = trimmed.slice(halfDays);

  const earlierSum = earlierSlice.reduce((sum, pt) => sum + pt[field], 0);
  const recentSum = recentSlice.reduce((sum, pt) => sum + pt[field], 0);
  const absoluteDelta = recentSum - earlierSum;

  if (earlierSum === 0 && recentSum === 0) {
    return {
      available: true,
      recentSum,
      earlierSum,
      absoluteDelta: 0,
      percentDelta: null,
      halfDays,
      label: `No recorded views across the last ${halfDays * 2} days`,
      tone: "neutral",
    };
  }

  if (earlierSum === 0 && recentSum > 0) {
    return {
      available: true,
      recentSum,
      earlierSum,
      absoluteDelta,
      percentDelta: null,
      halfDays,
      label: `+${recentSum.toLocaleString("en-IN")} in recent ${halfDays}d (0 in prior ${halfDays}d)`,
      tone: "positive",
    };
  }

  const percentDelta = Math.round(((recentSum - earlierSum) / earlierSum) * 100);
  const sign = absoluteDelta > 0 ? "+" : "";
  return {
    available: true,
    recentSum,
    earlierSum,
    absoluteDelta,
    percentDelta,
    halfDays,
    label: `${sign}${absoluteDelta.toLocaleString("en-IN")} (${sign}${percentDelta}%) vs prior ${halfDays}d`,
    tone: absoluteDelta > 0 ? "positive" : absoluteDelta < 0 ? "negative" : "neutral",
  };
}

export interface OwnerAttentionItem {
  propertyId: string;
  propertyTitle: string;
  severity: "warning" | "info" | "destructive";
  reason: string;
  actionLabel: string;
  actionHref: string;
}

export function extractListingsNeedingAttention(
  properties: ManagedPropertyRowDto[]
): OwnerAttentionItem[] {
  const items: OwnerAttentionItem[] = [];

  for (const prop of properties) {
    if (prop.status === "CHANGES_REQUESTED" || prop.status === "REJECTED") {
      items.push({
        propertyId: prop.id,
        propertyTitle: prop.title,
        severity: "destructive",
        reason: prop.moderationReason
          ? `Moderation feedback: ${prop.moderationReason}`
          : prop.status === "REJECTED"
            ? "Listing was rejected during review and requires updates before resubmission."
            : "Moderator requested updates before your listing can go live.",
        actionLabel: "Update Listing",
        actionHref: `/dashboard/owner/properties/${prop.id}/edit`,
      });
      continue;
    }

    const expiry = evaluateListingExpiry(prop.expiresAt, prop.status);
    if (expiry.kind === "expired") {
      items.push({
        propertyId: prop.id,
        propertyTitle: prop.title,
        severity: "destructive",
        reason: `${expiry.label}. Renew for 30 days (₹149) to restore public marketplace visibility.`,
        actionLabel: "Renew (₹149)",
        actionHref: `/dashboard/owner/listing-checkout?renew=${encodeURIComponent(prop.id)}`,
      });
      continue;
    }

    if (expiry.kind === "approaching") {
      items.push({
        propertyId: prop.id,
        propertyTitle: prop.title,
        severity: "warning",
        reason: `${expiry.label}. Plan a 30-day renewal (₹149) to maintain uninterrupted visibility.`,
        actionLabel: "Renew (₹149)",
        actionHref: `/dashboard/owner/listing-checkout?renew=${encodeURIComponent(prop.id)}`,
      });
      continue;
    }

    if (prop.mediaCount === 0 && prop.status !== "SOLD" && prop.status !== "RENTED" && prop.status !== "ARCHIVED") {
      items.push({
        propertyId: prop.id,
        propertyTitle: prop.title,
        severity: "info",
        reason: "No property photographs uploaded yet. Clear daytime photos help buyers evaluate your listing.",
        actionLabel: "Add Photos",
        actionHref: `/dashboard/owner/properties/${prop.id}/edit`,
      });
      continue;
    }

    if (prop.status === "DRAFT") {
      items.push({
        propertyId: prop.id,
        propertyTitle: prop.title,
        severity: "info",
        reason: "Saved as a private draft and not yet visible to buyers on Property25.",
        actionLabel: "Review Draft",
        actionHref: `/dashboard/owner/properties/${prop.id}`,
      });
    }
  }

  return items;
}

export interface EvidenceBasedInsight {
  id: string;
  title: string;
  detail: string;
  basis: string;
  tone: "primary" | "slate" | "warning" | "success";
  actionLabel?: string;
  actionHref?: string;
}

export function buildOwnerPerformanceInsights(options: {
  properties: ManagedPropertyRowDto[];
  rangeDays: number;
  series: DailyAnalyticsPoint[];
  viewsTotal: number;
  enquiryCount: number;
  favoriteCount: number;
  selectedPropertyId: string;
}): EvidenceBasedInsight[] {
  const {
    properties,
    rangeDays,
    series,
    viewsTotal,
    enquiryCount,
    favoriteCount,
    selectedPropertyId,
  } = options;
  const insights: EvidenceBasedInsight[] = [];

  const comparison = computeSeriesHalfComparison(series, "viewsCount");
  if (comparison.available && comparison.absoluteDelta !== 0) {
    insights.push({
      id: "trend-half",
      title:
        comparison.absoluteDelta > 0
          ? "Higher listing views in the recent half of this period"
          : "Fewer listing views in the recent half of this period",
      detail: `Recorded ${comparison.recentSum.toLocaleString("en-IN")} views over the most recent ${comparison.halfDays} days compared with ${comparison.earlierSum.toLocaleString("en-IN")} views in the prior ${comparison.halfDays} days.`,
      basis: `Based on daily qualified views across the last ${rangeDays} days`,
      tone: comparison.absoluteDelta > 0 ? "success" : "slate",
    });
  }

  if (selectedPropertyId === "ALL" && properties.length >= 2) {
    const byViews = [...properties].sort((a, b) => b.viewsTotal - a.viewsTotal);
    const leader = byViews[0];
    if (leader && leader.viewsTotal > 0) {
      insights.push({
        id: "most-viewed",
        title: `Most viewed property: ${leader.title}`,
        detail: `Has recorded ${leader.viewsTotal.toLocaleString("en-IN")} all-time public views and ${leader.enquiryCount.toLocaleString("en-IN")} buyer ${leader.enquiryCount === 1 ? "enquiry" : "enquiries"}.`,
        basis: "Compared across all owned listings on Property25",
        tone: "primary",
        actionLabel: "Inspect Property",
        actionHref: `/dashboard/owner/properties/${leader.id}/analytics`,
      });
    }
  }

  if (viewsTotal >= 20 && enquiryCount === 0) {
    insights.push({
      id: "views-no-enquiries",
      title: "Views recorded with no enquiries yet",
      detail: `Your selected scope has ${viewsTotal.toLocaleString("en-IN")} recorded views${favoriteCount > 0 ? ` and ${favoriteCount.toLocaleString("en-IN")} shortlist saves` : ""}, but 0 submitted enquiries so far. Double-check that pricing, description, and contact preferences are complete.`,
      basis: "Based on all-time views and enquiry records in scope",
      tone: "warning",
      actionLabel: "Review Properties",
      actionHref:
        selectedPropertyId !== "ALL"
          ? `/dashboard/owner/properties/${selectedPropertyId}/edit`
          : "/dashboard/owner/properties",
    });
  }

  const expiringCount = properties.filter((p) => {
    const exp = evaluateListingExpiry(p.expiresAt, p.status);
    return exp.kind === "approaching" || exp.kind === "expired";
  }).length;

  if (expiringCount > 0) {
    insights.push({
      id: "expiring-listings",
      title: `${expiringCount} ${expiringCount === 1 ? "listing needs" : "listings need"} renewal review`,
      detail:
        "One or more listings are expired or within 7 days of expiry. Renewing keeps public visibility active for another 30 days.",
      basis: "Based on recorded listing expiry timestamps",
      tone: "warning",
      actionLabel: "Review Renewals",
      actionHref: "/dashboard/owner/payments",
    });
  }

  if (insights.length === 0 && properties.length > 0) {
    insights.push({
      id: "steady-baseline",
      title: "Tracking qualified non-owner visits",
      detail:
        "Property25 filters out your own previews, staff reviews, bots, and rapid repeat refreshes so every view reflects genuine public marketplace inspection.",
      basis: `Selected ${rangeDays}-day performance window`,
      tone: "slate",
    });
  }

  return insights.slice(0, 4);
}

/**
 * Generates an RFC-4180 CSV containing strictly owner-authorized daily traffic counts.
 * Zero buyer PII or private messages are ever included.
 */
export function buildOwnerTrafficCsv(
  series: DailyAnalyticsPoint[],
  scopeTitle: string
): string {
  const safeScope = `"${scopeTitle.replaceAll('"', '""')}"`;
  const header = "Date (UTC),Scope,Total Qualified Views,Unique Daily Visitors";
  const rows = series.map(
    (pt) => `${pt.date},${safeScope},${pt.viewsCount},${pt.uniqueViewsCount}`
  );
  return [header, ...rows].join("\n");
}

/**
 * Builds a clean, privacy-safe prefilled link into Property25's existing
 * Prompt 23 calculators (`parseCalculatorPrefillParams`).
 */
export function buildOwnerToolHref(
  toolPath: string,
  property: ManagedPropertyRowDto | null
): string {
  if (!property) return toolPath;
  const params = new URLSearchParams();
  const isRental =
    property.purposeCode === "RENT" || property.purposeCode === "LEASE";

  if (property.price > 0) {
    if (isRental) {
      params.set("rent", String(Math.round(property.price)));
    } else {
      params.set("price", String(Math.round(property.price)));
    }
  }
  if (property.title) params.set("title", property.title.slice(0, 120));
  if (property.slug) params.set("slug", property.slug);
  if (property.referenceCode) params.set("ref", property.referenceCode);

  const qs = params.toString();
  return qs ? `${toolPath}?${qs}` : toolPath;
}

export function normalizeOverviewToPropertyAnalytics(
  overview: OwnerAnalyticsOverviewResult
): PropertyAnalyticsResult {
  return {
    propertyId: "ALL",
    propertyTitle: "All Owned Properties",
    propertySlug: "",
    referenceCode: "PORTFOLIO",
    status: "ACTIVE",
    rangeDays: overview.rangeDays,
    totals: {
      viewsTotal: overview.totals.viewsTotal,
      uniqueViewsTotal: overview.totals.uniqueViewsTotal,
      periodViews: overview.totals.periodViews,
      periodUniqueViews: overview.totals.periodUniqueViews,
      enquiryCount: overview.totals.enquiryCount,
      favoriteCount: overview.totals.favoriteCount,
      siteVisitCount: 0,
    },
    series: overview.series,
  };
}
