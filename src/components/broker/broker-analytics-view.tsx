"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Building2,
  CreditCard,
  Eye,
  Heart,
  Loader2,
  MessageSquareText,
  PieChart,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  BrokerTrafficTrendChart,
  CrmPipelineDistributionChart,
  LeadSourceDonutChart,
  MetricInfoPopover,
  SiteVisitPerformancePanel,
} from "@/components/broker/broker-analytics-charts";
import { formatInrExactPaise } from "@/components/broker/broker-commercial-primitives";
import {
  BrokerStatusBadge,
  DashboardPageHeader,
} from "@/components/broker/broker-dashboard-primitives";
import { formatPropertyListingStatusLabel } from "@/components/broker/broker-property-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  BROKER_METRIC_DICTIONARY,
  buildDeterministicBrokerInsights,
  calculatePropertyEnquiryRatePct,
  computeSeriesHalfComparison,
  type BrokerCommercialExpenditureSummary,
} from "@/lib/analytics/broker-metric-dictionary";
import { cn } from "@/lib/utils/cn";
import type { getBrokerAnalyticsOverview } from "@/modules/broker/service";
import type { getBrokerCrmAnalytics } from "@/modules/crm/lead-crm-service";

export type BrokerAnalyticsData = Awaited<
  ReturnType<typeof getBrokerAnalyticsOverview>
>;
export type BrokerCrmAnalyticsData = Awaited<
  ReturnType<typeof getBrokerCrmAnalytics>
>;
export type AnalyticsRangeDays = 7 | 30 | 90;
export type AnalyticsSectionTab =
  | "overview"
  | "leads"
  | "properties"
  | "expenditure";

export interface BrokerAnalyticsViewProps {
  initialData: BrokerAnalyticsData;
  initialCrmAnalytics?: BrokerCrmAnalyticsData;
  initialExpenditureByRange?: Record<
    AnalyticsRangeDays,
    BrokerCommercialExpenditureSummary
  > | null;
  heading: string;
  metricsNote: string;
  emptyDescription: string;
  initialTab?: AnalyticsSectionTab;
  /** Optional range loader override for isolated tests & dev showroom */
  onSwitchRange?: (days: AnalyticsRangeDays) => Promise<{
    analytics: BrokerAnalyticsData;
    crm?: BrokerCrmAnalyticsData;
  }>;
}

export function BrokerAnalyticsView({
  initialData,
  initialCrmAnalytics,
  initialExpenditureByRange = null,
  heading,
  metricsNote,
  emptyDescription,
  initialTab = "overview",
  onSwitchRange,
}: BrokerAnalyticsViewProps) {
  const [data, setData] = React.useState<BrokerAnalyticsData>(initialData);
  const [crmData, setCrmData] = React.useState<
    BrokerCrmAnalyticsData | undefined
  >(initialCrmAnalytics);
  const [rangeDays, setRangeDays] = React.useState<AnalyticsRangeDays>(
    initialData.rangeDays === 7 || initialData.rangeDays === 90
      ? initialData.rangeDays
      : 30
  );
  const [activeTab, setActiveTab] =
    React.useState<AnalyticsSectionTab>(initialTab);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [dictionaryOpen, setDictionaryOpen] = React.useState(false);

  const reqSeqRef = React.useRef(0);
  const abortRef = React.useRef<AbortController | null>(null);
  const tabButtonRefs = React.useRef<
    Partial<Record<AnalyticsSectionTab, HTMLButtonElement | null>>
  >({});

  React.useEffect(() => {
    const activeEl = tabButtonRefs.current[activeTab];
    if (activeEl && typeof activeEl.scrollIntoView === "function") {
      activeEl.scrollIntoView({
        behavior: "instant",
        inline: "center",
        block: "nearest",
      });
    }
  }, [activeTab]);

  const fetchRange = React.useCallback(
    async (next: AnalyticsRangeDays) => {
      const seq = ++reqSeqRef.current;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setRangeDays(next);
      setLoading(true);
      setError(null);

      try {
        if (onSwitchRange) {
          const result = await onSwitchRange(next);
          if (seq !== reqSeqRef.current) return;
          setData(result.analytics);
          if (result.crm !== undefined) setCrmData(result.crm);
          return;
        }

        const [res, crmRes] = await Promise.all([
          fetch(`/api/broker/analytics?rangeDays=${next}`, {
            cache: "no-store",
            signal: controller.signal,
          }),
          initialCrmAnalytics !== undefined
            ? fetch(`/api/broker/crm-analytics?days=${next}`, {
                cache: "no-store",
                signal: controller.signal,
              })
            : Promise.resolve(null),
        ]);

        if (!res.ok) {
          throw new Error(
            res.status === 401
              ? "Your session expired. Sign in again to view analytics."
              : "Unable to load portfolio analytics for the selected period."
          );
        }

        const nextAnalytics = (await res.json()) as BrokerAnalyticsData;
        const nextCrm =
          crmRes && crmRes.ok
            ? ((await crmRes.json()) as BrokerCrmAnalyticsData)
            : undefined;

        if (seq !== reqSeqRef.current) return;
        setData(nextAnalytics);
        if (nextCrm !== undefined) setCrmData(nextCrm);
      } catch (err) {
        if (
          (err as Error)?.name === "AbortError" ||
          seq !== reqSeqRef.current
        ) {
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : "Network error while refreshing analytics."
        );
      } finally {
        if (seq === reqSeqRef.current) setLoading(false);
      }
    },
    [initialCrmAnalytics, onSwitchRange]
  );

  const expenditure = initialExpenditureByRange
    ? initialExpenditureByRange[rangeDays]
    : null;
  const halfComp = React.useMemo(
    () => computeSeriesHalfComparison(data.series),
    [data.series]
  );
  const topSource = React.useMemo(() => {
    if (!crmData?.bySource?.length) return null;
    return (
      [...crmData.bySource].sort((a, b) => b.count - a.count)[0] ?? null
    );
  }, [crmData?.bySource]);

  const insights = React.useMemo(
    () =>
      buildDeterministicBrokerInsights({
        rangeDays,
        series: data.series,
        topProperty: data.topProperties[0] ?? null,
        crmSummary: crmData?.summary ?? null,
        topSource,
      }),
    [rangeDays, data.series, data.topProperties, crmData?.summary, topSource]
  );

  const lastBucketDate = data.series[data.series.length - 1]?.date ?? null;

  return (
    <div className="space-y-5" data-testid="broker-analytics-workspace">
      {/* 1. Compact Executive Analytics Header */}
      <DashboardPageHeader
        eyebrow="Broker Intelligence · Verified Activity"
        title={heading || "Business Analytics"}
        badges={
          <Badge
            variant="outline"
            className="bg-warm/70 text-[11px] font-semibold tabular-nums"
          >
            Last {rangeDays} Days
            {lastBucketDate ? ` · through ${lastBucketDate}` : ""}
          </Badge>
        }
        description={<p>{metricsNote}</p>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {/* Synchronized Server-Supported Date Range Control (7D / 30D / 90D) */}
            <div
              role="group"
              aria-label="Reporting date range"
              className="inline-flex items-center gap-0.5 rounded-lg border border-border bg-warm/60 p-0.5"
            >
              {([7, 30, 90] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  aria-pressed={rangeDays === days}
                  disabled={loading}
                  onClick={() => void fetchRange(days)}
                  className={cn(
                    "h-9 rounded-md px-3 text-xs font-semibold tabular-nums transition-colors",
                    rangeDays === days
                      ? "bg-primary text-primary-foreground shadow-subtle"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {days}D
                </button>
              ))}
            </div>

            <Button
              type="button"
              size="compact"
              variant="outline"
              disabled={loading}
              onClick={() => void fetchRange(rangeDays)}
              aria-label="Refresh analytics"
              className="h-10 gap-1.5 px-3 text-xs"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">Refresh</span>
            </Button>

            <Button
              type="button"
              size="compact"
              variant="outline"
              onClick={() => setDictionaryOpen(true)}
              className="h-10 gap-1.5 px-3 text-xs"
            >
              <BookOpen className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Metric Guide</span>
            </Button>
          </div>
        }
      />

      {/* 2. Domain Navigation Sub-Tabs */}
      <div className="overflow-x-auto rounded-2xl border border-border bg-surface px-3 pt-1 shadow-subtle">
        <div
          role="tablist"
          aria-label="Analytics report sections"
          className="flex min-w-max items-center gap-1"
        >
          {(
            [
              { id: "overview", label: "Executive Overview" },
              { id: "leads", label: "Leads & Pipeline" },
              { id: "properties", label: "Property Performance" },
              { id: "expenditure", label: "Commercial Spend" },
            ] as const
          ).map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabButtonRefs.current[tab.id] = el;
                }}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative whitespace-nowrap px-3 py-2.5 text-xs font-semibold transition-colors sm:px-3.5",
                  selected
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
                {selected ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 bottom-0 h-[2px] rounded-t-full bg-primary"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Recoverable Error Banner */}
      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/35 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </span>
          <Button
            type="button"
            size="compact"
            variant="outline"
            onClick={() => void fetchRange(rangeDays)}
            className="h-8 gap-1.5 border-destructive/30 bg-surface text-destructive"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      ) : null}

      {/* 4. Tier 1 — Executive 4-Card KPI Strip (Period vs Inventory Explicitly Distinguished) */}
      <section aria-label="Executive performance KPIs">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {/* KPI 1: Period Views */}
          <article className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  Views ({rangeDays}D)
                </span>
                <MetricInfoPopover metricId="periodViews" />
              </div>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary-subtle text-primary">
                <Eye className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3">
              <div className="flex flex-wrap items-baseline gap-2">
                <p className="font-display text-2xl font-extrabold tabular-nums text-foreground sm:text-[30px]">
                  {data.totals.periodViews.toLocaleString("en-IN")}
                </p>
                {halfComp && halfComp.comparison.status === "comparable" ? (
                  <span
                    title={`Last ${halfComp.halfDays}d (${halfComp.secondHalfViews}) vs prior ${halfComp.halfDays}d (${halfComp.firstHalfViews})`}
                    className={cn(
                      "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums",
                      halfComp.comparison.pctChange > 0
                        ? "bg-success/10 text-success"
                        : halfComp.comparison.pctChange < 0
                          ? "bg-warning/15 text-warning"
                          : "bg-surface-muted text-muted-foreground"
                    )}
                  >
                    {halfComp.comparison.pctChange > 0 ? "+" : ""}
                    {halfComp.comparison.pctChange}%
                  </span>
                ) : halfComp?.comparison.status === "new_activity" ? (
                  <span className="rounded-full bg-primary-subtle px-2 py-0.5 text-[10px] font-semibold text-primary">
                    New activity
                  </span>
                ) : null}
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                {data.totals.periodUniqueViews.toLocaleString("en-IN")} unique ·{" "}
                {data.totals.viewsTotal.toLocaleString("en-IN")} lifetime
              </p>
            </div>
          </article>

          {/* KPI 2: Period Pipeline Leads */}
          <article className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  Pipeline Leads ({rangeDays}D)
                </span>
                <MetricInfoPopover metricId="totalLeads" />
              </div>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-warm text-slate-blue-700">
                <MessageSquareText className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3">
              <p className="font-display text-2xl font-extrabold tabular-nums text-foreground sm:text-[30px]">
                {crmData
                  ? crmData.summary.totalLeads.toLocaleString("en-IN")
                  : data.totals.enquiryCount.toLocaleString("en-IN")}
              </p>
              <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                {crmData
                  ? `${crmData.summary.newLeads} new · ${crmData.summary.closedWon} won`
                  : `${data.totals.favoriteCount} property saves`}
              </p>
            </div>
          </article>

          {/* KPI 3: Lead -> Closed Won Conversion Rate */}
          <article className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  Lead → Won ({rangeDays}D)
                </span>
                <MetricInfoPopover metricId="conversionRatePct" />
              </div>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-success/25 bg-success/10 text-success">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3">
              <p className="font-display text-2xl font-extrabold tabular-nums text-foreground sm:text-[30px]">
                {crmData
                  ? crmData.summary.totalLeads > 0
                    ? `${crmData.summary.conversionRatePct}%`
                    : "0%"
                  : "Unavailable"}
              </p>
              <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                {crmData
                  ? `${crmData.summary.closedWon} won of ${crmData.summary.totalLeads} cohort leads`
                  : "CRM funnel data not loaded"}
              </p>
            </div>
          </article>

          {/* KPI 4: Current Active Listings (Explicitly Tagged Current Inventory) */}
          <article className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  Active Listings
                </span>
                <MetricInfoPopover metricId="activeListings" />
              </div>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-warm text-slate-blue-700">
                <Building2 className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3">
              <div className="flex items-baseline gap-2">
                <p className="font-display text-2xl font-extrabold tabular-nums text-foreground sm:text-[30px]">
                  {data.totals.activeListings.toLocaleString("en-IN")}
                </p>
                <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                  Current inventory
                </span>
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
                {data.totals.enquiryCount.toLocaleString("en-IN")} enquiries ·{" "}
                {data.totals.favoriteCount.toLocaleString("en-IN")} saves
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* 5. OVERVIEW OR PROPERTY TAB: Primary 8/4 Traffic & Lead Source Grid */}
      {activeTab === "overview" || activeTab === "properties" ? (
        <section
          aria-label="Primary performance visualizations"
          className="grid grid-cols-1 gap-5 xl:grid-cols-12"
        >
          <div
            className={cn(
              "min-w-0 rounded-2xl border border-border bg-surface p-5 shadow-subtle",
              activeTab === "overview" && crmData
                ? "xl:col-span-8"
                : "xl:col-span-12"
            )}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                  <BarChart3 className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Daily Property Traffic Trend ({rangeDays} Days)</span>
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Deduplicated public detail-page views and unique daily visitor
                  sessions across your authorized listings.
                </p>
              </div>
              {loading ? (
                <Loader2
                  className="h-4 w-4 animate-spin text-primary"
                  aria-hidden="true"
                />
              ) : null}
            </div>
            <BrokerTrafficTrendChart
              series={data.series}
              rangeDays={rangeDays}
              emptyDescription={emptyDescription}
              emptyCtaHref={
                data.totals.activeListings === 0
                  ? "/dashboard/broker/properties/new"
                  : undefined
              }
              emptyCtaLabel={
                data.totals.activeListings === 0
                  ? "Add New Property"
                  : undefined
              }
            />
          </div>

          {activeTab === "overview" && crmData ? (
            <div className="min-w-0 rounded-2xl border border-border bg-surface p-5 shadow-subtle xl:col-span-4">
              <div className="mb-4 border-b border-border pb-3">
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                  <PieChart className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Lead Source Breakdown</span>
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Recorded acquisition channel mix ({rangeDays}d cohort).
                </p>
              </div>
              <LeadSourceDonutChart
                bySource={crmData.bySource}
                rangeDays={rangeDays}
                layout="stacked"
              />
            </div>
          ) : null}
        </section>
      ) : null}

      {/* 6. OVERVIEW TAB: Evidence-Based Deterministic Business Insights */}
      {activeTab === "overview" && insights.length > 0 ? (
        <section
          aria-label="Evidence-based business insights"
          className="space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
              <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Evidence-Based Activity Observations</span>
            </h2>
            <span className="text-[11px] font-medium text-muted-foreground">
              Calculated deterministically from recorded activity (not AI
              forecasts)
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {insights.map((ins) => (
              <article
                key={ins.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-subtle"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-foreground sm:text-sm">
                      {ins.title}
                    </h3>
                    <Badge
                      variant="outline"
                      className={cn(
                        "shrink-0 font-mono text-[10px] font-bold",
                        ins.tone === "positive" &&
                          "border-success/35 bg-success/10 text-success",
                        ins.tone === "warning" &&
                          "border-warning/40 bg-warning/10 text-warning",
                        ins.tone === "neutral" &&
                          "border-primary/25 bg-primary-subtle text-primary"
                      )}
                    >
                      {ins.metricBadge}
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {ins.detail}
                  </p>
                </div>
                <div>
                  <Link
                    href={ins.actionHref}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <span>{ins.actionLabel}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {/* 7. OVERVIEW OR LEADS TAB: Pipeline Distribution, Source Donut, Visits & Follow-Ups */}
      {(activeTab === "overview" || activeTab === "leads") && crmData ? (
        <section
          aria-label="Lead pipeline, site visits, and follow-up analytics"
          className="space-y-5"
        >
          {activeTab === "leads" ? (
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
              <div className="mb-4 border-b border-border pb-3">
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                  <PieChart className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Lead Acquisition Channel Distribution ({rangeDays}D)</span>
                </h2>
              </div>
              <LeadSourceDonutChart
                bySource={crmData.bySource}
                rangeDays={rangeDays}
                layout="horizontal"
              />
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            {/* Current Pipeline Stage Distribution */}
            <div className="min-w-0 rounded-2xl border border-border bg-surface p-5 shadow-subtle xl:col-span-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div>
                  <h2 className="font-display text-base font-bold text-foreground">
                    Current Pipeline Stage Distribution
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Click any stage bar to filter your CRM leads workspace.
                  </p>
                </div>
                <Button asChild size="compact" variant="outline" className="h-8 text-xs">
                  <Link href="/dashboard/broker/leads">Open CRM</Link>
                </Button>
              </div>
              <CrmPipelineDistributionChart
                byStatus={crmData.byStatus}
                totalLeads={crmData.summary.totalLeads}
              />
            </div>

            {/* Site Visits + Overdue Follow-Ups + Lost Leads */}
            <div className="min-w-0 space-y-5 xl:col-span-5">
              <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
                <SiteVisitPerformancePanel
                  visitsRequested={crmData.summary.visitsRequested}
                  visitsConfirmed={crmData.summary.visitsConfirmed}
                  visitsCompleted={crmData.summary.visitsCompleted}
                  visitCompletionRatePct={
                    crmData.summary.visitCompletionRatePct
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="rounded-2xl border border-border bg-surface p-4 shadow-subtle">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                      Overdue Tasks
                    </span>
                    <MetricInfoPopover metricId="overdueFollowUps" />
                  </div>
                  <p
                    className={cn(
                      "mt-2 font-display text-2xl font-extrabold tabular-nums",
                      crmData.summary.overdueFollowUps > 0
                        ? "text-warning"
                        : "text-foreground"
                    )}
                  >
                    {crmData.summary.overdueFollowUps}
                  </p>
                  <Link
                    href="/dashboard/broker/leads"
                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                  >
                    <span>Review follow-ups</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>

                <div className="rounded-2xl border border-border bg-surface p-4 shadow-subtle">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                    Closed Lost ({rangeDays}D)
                  </span>
                  <p className="mt-2 font-display text-2xl font-extrabold tabular-nums text-foreground">
                    {crmData.summary.closedLost}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Includes Not Interested
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Lead Conversion by Agency Member */}
          {crmData.byAgent.length > 0 ? (
            <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                  <Users className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Agent Lead Conversion ({rangeDays}D Cohort)</span>
                </h2>
              </div>
              {/* Mobile Compact Agent Conversion Rows */}
              <div className="divide-y divide-border sm:hidden">
                {crmData.byAgent.map((ag) => {
                  const winPct =
                    ag.totalLeads > 0
                      ? Math.round((ag.closedWon / ag.totalLeads) * 1000) / 10
                      : 0;
                  return (
                    <div
                      key={ag.agentId}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">
                          {ag.agentName}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                          {ag.totalLeads} leads ·{" "}
                          <span className="font-bold text-success">
                            {ag.closedWon} won
                          </span>
                        </p>
                      </div>
                      <span className="shrink-0 rounded-lg border border-border bg-warm/60 px-2 py-1 font-mono text-[11px] font-bold tabular-nums text-slate-blue-700">
                        {winPct}% win
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="h-10 border-b border-border bg-warm/50 text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                      <th className="px-5 py-2">Agent</th>
                      <th className="px-4 py-2 text-right">Assigned Leads</th>
                      <th className="px-4 py-2 text-right">Closed Won</th>
                      <th className="px-5 py-2 text-right">Win Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {crmData.byAgent.map((ag) => {
                      const winPct =
                        ag.totalLeads > 0
                          ? Math.round((ag.closedWon / ag.totalLeads) * 1000) /
                            10
                          : 0;
                      return (
                        <tr key={ag.agentId} className="hover:bg-warm/40">
                          <td className="px-5 py-3 font-semibold text-foreground">
                            {ag.agentName}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-foreground">
                            {ag.totalLeads}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-success">
                            {ag.closedWon}
                          </td>
                          <td className="px-5 py-3 text-right font-mono tabular-nums text-slate-blue-700">
                            {winPct}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* 8. OVERVIEW OR PROPERTIES TAB: Top Performing Properties & Agent Portfolio */}
      {activeTab === "overview" || activeTab === "properties" ? (
        <section
          aria-label="Property performance rankings"
          className={cn(
            "grid grid-cols-1 gap-5",
            data.byAgentSummary.length > 0 &&
              "xl:grid-cols-[minmax(0,1fr)_272px]"
          )}
        >
          <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-foreground">
                  Top Performing Properties (Ranked by Cumulative Views)
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Includes lifetime views, enquiries, favorites, and enquiry/view
                  ratio.
                </p>
              </div>
              <Button asChild size="compact" variant="outline" className="h-8 text-xs">
                <Link href="/dashboard/broker/properties">All Properties</Link>
              </Button>
            </div>

            {data.topProperties.length === 0 ? (
              <p className="p-8 text-center text-xs text-muted-foreground">
                No scoped properties recorded yet.
              </p>
            ) : (
              <>
                {/* Mobile Card Stack (All Metrics Visible Without Horizontal Scroll) */}
                <div className="divide-y divide-border md:hidden">
                  {data.topProperties.map((p) => {
                    const ratio = calculatePropertyEnquiryRatePct(
                      p.enquiryCount,
                      p.viewsTotal
                    );
                    return (
                      <div key={p.id} className="space-y-2.5 p-4 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/dashboard/broker/properties/${p.id}/analytics`}
                              className="line-clamp-2 font-semibold leading-snug text-foreground hover:text-primary hover:underline"
                            >
                              {p.title}
                            </Link>
                            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                              <span className="font-mono">{p.referenceCode}</span>
                              {p.assignedToName
                                ? ` · ${p.assignedToName}`
                                : ""}
                            </p>
                          </div>
                          <BrokerStatusBadge
                            status={p.status}
                            customLabel={formatPropertyListingStatusLabel(
                              p.status
                            )}
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-2 rounded-xl border border-border/80 bg-warm/45 p-2.5 font-mono tabular-nums">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                              Views
                            </p>
                            <p className="mt-0.5 font-bold text-foreground">
                              {p.viewsTotal.toLocaleString("en-IN")}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {p.uniqueViewsTotal} uniq
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                              Enquiries
                            </p>
                            <p className="mt-0.5 font-bold text-primary">
                              {p.enquiryCount}
                            </p>
                            <p className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground">
                              <Heart className="h-2.5 w-2.5" aria-hidden="true" />
                              {p.favoriteCount}
                            </p>
                          </div>
                          <div className="flex flex-col justify-between text-right">
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Enq/View
                              </p>
                              <p className="mt-0.5 font-bold text-slate-blue-700">
                                {ratio !== null ? `${ratio}%` : "—"}
                              </p>
                            </div>
                            <Link
                              href={`/dashboard/broker/properties/${p.id}/analytics`}
                              className="inline-flex items-center justify-end gap-0.5 font-sans text-[11px] font-semibold text-primary hover:underline"
                            >
                              <span>Inspect</span>
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop & Tablet Full Rankings Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="h-10 border-b border-border bg-warm/50 text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                        <th className="px-4 py-2">Property</th>
                        <th className="px-2.5 py-2">Status</th>
                        <th className="px-2.5 py-2 text-right">Views</th>
                        <th className="px-2.5 py-2 text-right">Enquiries</th>
                        <th className="whitespace-nowrap px-2.5 py-2 text-right">
                          Enq / View
                        </th>
                        <th className="px-4 py-2 text-right">Report</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.topProperties.map((p) => {
                        const ratio = calculatePropertyEnquiryRatePct(
                          p.enquiryCount,
                          p.viewsTotal
                        );
                        return (
                          <tr key={p.id} className="hover:bg-warm/40">
                            <td className="max-w-[230px] px-4 py-3 2xl:max-w-[340px]">
                              <Link
                                href={`/dashboard/broker/properties/${p.id}/analytics`}
                                title={p.title}
                                className="block truncate font-semibold text-foreground hover:text-primary hover:underline"
                              >
                                {p.title}
                              </Link>
                              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                <span className="font-mono">{p.referenceCode}</span>
                                {p.assignedToName
                                  ? ` · ${p.assignedToName}`
                                  : ""}
                              </p>
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-3">
                              <BrokerStatusBadge
                                status={p.status}
                                customLabel={formatPropertyListingStatusLabel(
                                  p.status
                                )}
                              />
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-3 text-right font-mono tabular-nums">
                              <p className="font-bold text-foreground">
                                {p.viewsTotal.toLocaleString("en-IN")}
                              </p>
                              <p className="text-[10px] text-muted-foreground">
                                {p.uniqueViewsTotal} uniq
                              </p>
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-3 text-right font-mono tabular-nums">
                              <p className="font-semibold text-primary">
                                {p.enquiryCount}
                              </p>
                              <p className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground">
                                <Heart className="h-2.5 w-2.5" aria-hidden="true" />
                                {p.favoriteCount}
                              </p>
                            </td>
                            <td className="whitespace-nowrap px-2.5 py-3 text-right font-mono tabular-nums text-slate-blue-700">
                              {ratio !== null ? `${ratio}%` : "—"}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-right">
                              <Link
                                href={`/dashboard/broker/properties/${p.id}/analytics`}
                                className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                              >
                                <span>Inspect</span>
                                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          {data.byAgentSummary.length > 0 ? (
            <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
              <div className="border-b border-border px-5 py-4">
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                  <Users className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Views by Assigned Agent</span>
                </h2>
              </div>
              <div className="divide-y divide-border">
                {data.byAgentSummary.map((agent) => (
                  <div
                    key={agent.userId}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">
                        {agent.fullName}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {agent.assignedCount} assigned propert
                        {agent.assignedCount === 1 ? "y" : "ies"}
                      </p>
                    </div>
                    <Link
                      href="/dashboard/broker/agency/assignments"
                      className="shrink-0 rounded-lg border border-border bg-warm/50 px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums text-foreground hover:border-primary/40 hover:text-primary"
                    >
                      {agent.viewsTotal.toLocaleString("en-IN")} views
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* 9. OVERVIEW OR EXPENDITURE TAB: Confirmed Listing Spend & Honest Revenue Disclosure */}
      {activeTab === "overview" || activeTab === "expenditure" ? (
        <section
          aria-label="Commercial expenditure and revenue boundaries"
          className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                  <CreditCard className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>
                    Commercial Listing Expenditure ({rangeDays}D · Razorpay
                    Verified)
                  </span>
                </h2>
                <MetricInfoPopover metricId="commercialExpenditure" />
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Tracks confirmed Razorpay listing batches (₹25/listing) and
                30-day renewals (₹49/listing). Pending and failed attempts are
                excluded.
              </p>
            </div>
            <Button asChild size="compact" variant="outline" className="h-9 gap-1.5 text-xs">
              <Link href="/dashboard/broker/payments">
                <span>Open Payments &amp; Billing</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          {expenditure ? (
            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-border bg-warm/35 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  Confirmed Spend ({rangeDays}D)
                </p>
                <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-primary">
                  {formatInrExactPaise(expenditure.grossCapturedPaise).formatted}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {expenditure.capturedOrdersCount} captured order
                  {expenditure.capturedOrdersCount === 1 ? "" : "s"}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-warm/35 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  ₹25 New Listing Packs
                </p>
                <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-foreground">
                  {formatInrExactPaise(expenditure.initialPacksPaise).formatted}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {expenditure.initialPacksCount} initial batch
                  {expenditure.initialPacksCount === 1 ? "" : "es"}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-warm/35 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  ₹49 Listing Renewals
                </p>
                <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-foreground">
                  {formatInrExactPaise(expenditure.renewalsPaise).formatted}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {expenditure.renewalsCount} renewal order
                  {expenditure.renewalsCount === 1 ? "" : "s"}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-warm/35 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  Refunded ({rangeDays}D)
                </p>
                <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-blue-700">
                  {formatInrExactPaise(expenditure.refundedPaise).formatted}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  All-time captured:{" "}
                  {formatInrExactPaise(expenditure.allTimeCapturedPaise).formatted}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-border bg-warm/35 p-4 text-xs text-muted-foreground">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700"
                aria-hidden="true"
              />
              <p>
                Commercial expenditure summary is unavailable for this account
                view or billing session. Open{" "}
                <Link
                  href="/dashboard/broker/payments"
                  className="font-semibold text-primary underline underline-offset-2"
                >
                  Payments &amp; Billing
                </Link>{" "}
                to inspect authorized Razorpay orders directly.
              </p>
            </div>
          )}

          {/* Explicit Accounting & Revenue Honesty Boundary */}
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-border bg-warm/45 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-slate-blue-700"
              aria-hidden="true"
            />
            <p>
              <strong>Accounting Scope:</strong> Property25 records verified
              listing fees paid on the platform. Realized brokerage commissions,
              deal revenue, and paid ad-impression ROI are not tracked in this
              release—property asking prices are never counted as broker
              revenue.
            </p>
          </div>
        </section>
      ) : null}

      {/* 10. Metric Dictionary Slide-Over Drawer (Sheet) */}
      <Sheet open={dictionaryOpen} onOpenChange={setDictionaryOpen}>
        <SheetContent
          side="right"
          closeLabel="Close metric dictionary"
          className="property25-theme property25-broker-shell flex w-full flex-col gap-0 p-0 sm:max-w-[520px]"
        >
          <div className="border-b border-border px-6 py-5 pr-12">
            <SheetTitle className="font-display text-lg font-bold">
              Broker Analytics Metric Dictionary
            </SheetTitle>
            <SheetDescription className="mt-1 text-xs">
              Authoritative definitions, formulas, data sources, and reporting
              boundaries used across Property25.
            </SheetDescription>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-6 py-5 text-xs">
            {Object.values(BROKER_METRIC_DICTIONARY).map((def) => (
              <article
                key={def.id}
                className="space-y-1.5 rounded-xl border border-border bg-surface p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-xs font-bold text-foreground">
                    {def.label}
                  </h3>
                  <Badge variant="outline" className="shrink-0 text-[9px] uppercase">
                    {def.scope.replaceAll("_", " ")}
                  </Badge>
                </div>
                <p className="leading-relaxed text-foreground/90">
                  {def.businessMeaning}
                </p>
                <p className="rounded-lg bg-warm/60 px-2.5 py-1.5 font-mono text-[10px] text-slate-blue-700">
                  {def.formula}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  <strong>{def.dataSource}:</strong> {def.caveat}
                </p>
              </article>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
