"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  BarChart3,
  Building2,
  CalendarClock,
  Download,
  Eye,
  Heart,
  Info,
  Loader2,
  MapPin,
  MessageSquareText,
  PlusCircle,
  RefreshCw,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { OwnerAnalyticsChart } from "@/components/owner/owner-analytics-chart";
import {
  buildOwnerPerformanceInsights,
  buildOwnerTrafficCsv,
  computeOwnerEnquiryRate,
  computeSeriesHalfComparison,
  extractListingsNeedingAttention,
  normalizeOverviewToPropertyAnalytics,
  OWNER_METRIC_DICTIONARY,
} from "@/components/owner/owner-analytics-helpers";
import { evaluateListingExpiry } from "@/components/owner/owner-property-lifecycle";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils/cn";
import { formatIndianPrice } from "@/lib/utils/format";
import type {
  OwnerAnalyticsOverviewResult,
  PropertyAnalyticsResult,
} from "@/modules/properties/analytics-service";
import type { ManagedPropertyRowDto } from "@/modules/properties/posting-service";
import type { ListingStatusValue } from "@/validations/property";
import { needsOriginalPhoto } from "@/lib/media/media-utils";

export interface OwnerPerformanceWorkspaceProps {
  initialOverview: OwnerAnalyticsOverviewResult;
  properties: ManagedPropertyRowDto[];
  initialPropertyId?: string;
  initialError?: string | null;
}

export function OwnerMetricInfoButton({ metricId }: { metricId: string }) {
  const def = OWNER_METRIC_DICTIONARY[metricId];
  if (!def) return null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`How ${def.label} is calculated`}
          className="inline-flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="property25-theme property25-owner-shell w-72 space-y-2 rounded-xl border border-border bg-surface p-3.5 text-xs shadow-dropdown"
      >
        <div className="flex items-start justify-between gap-2">
          <p className="font-display text-xs font-bold text-foreground">
            {def.label}
          </p>
          <Badge variant="outline" className="shrink-0 text-[9px] font-semibold">
            {def.scope}
          </Badge>
        </div>
        <p className="leading-relaxed text-foreground/90">{def.summary}</p>
        <div className="rounded-lg border border-border bg-background p-2 font-mono text-[10px] text-slate-blue-700">
          {def.formula}
        </div>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          <strong>Note:</strong> {def.caveat}
        </p>
      </PopoverContent>
    </Popover>
  );
}

export function OwnerPerformanceWorkspace({
  initialOverview,
  properties,
  initialPropertyId = "ALL",
  initialError = null,
}: OwnerPerformanceWorkspaceProps) {
  const [selectedPropertyId, setSelectedPropertyId] = React.useState<string>(
    initialPropertyId && properties.some((p) => p.id === initialPropertyId)
      ? initialPropertyId
      : "ALL"
  );
  const [rangeDays, setRangeDays] = React.useState<7 | 30 | 90>(
    (initialOverview.rangeDays as 7 | 30 | 90) || 30
  );
  const [activeData, setActiveData] = React.useState<PropertyAnalyticsResult>(() =>
    normalizeOverviewToPropertyAnalytics(initialOverview)
  );
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(initialError);
  const [sortBy, setSortBy] = React.useState<"views" | "enquiries" | "saved">("views");
  const reqSeqRef = React.useRef(0);

  const selectedProperty = React.useMemo(
    () =>
      selectedPropertyId !== "ALL"
        ? properties.find((p) => p.id === selectedPropertyId) ?? null
        : null,
    [properties, selectedPropertyId]
  );

  const fetchScope = React.useCallback(
    async (nextPropId: string, nextRange: 7 | 30 | 90) => {
      const seq = ++reqSeqRef.current;
      setLoading(true);
      setErrorMsg(null);
      try {
        const url =
          nextPropId === "ALL"
            ? `/api/owner/analytics?rangeDays=${nextRange}`
            : `/api/owner/properties/${encodeURIComponent(nextPropId)}/analytics?rangeDays=${nextRange}`;
        const res = await fetch(url, { cache: "no-store" });
        if (seq !== reqSeqRef.current) return;
        if (!res.ok) {
          setErrorMsg(
            res.status === 401
              ? "Your session expired. Sign in again to refresh listing performance."
              : "Could not load analytics for the selected scope. Please retry."
          );
          return;
        }
        const body = await res.json();
        if (seq !== reqSeqRef.current) return;
        if (nextPropId === "ALL") {
          setActiveData(
            normalizeOverviewToPropertyAnalytics(body as OwnerAnalyticsOverviewResult)
          );
        } else {
          setActiveData(body as PropertyAnalyticsResult);
        }
      } catch {
        if (seq !== reqSeqRef.current) return;
        setErrorMsg(
          "Network connection interrupted while refreshing analytics. Previously loaded figures remain visible."
        );
      } finally {
        if (seq === reqSeqRef.current) setLoading(false);
      }
    },
    []
  );

  const halfComparison = React.useMemo(
    () => computeSeriesHalfComparison(activeData.series, "viewsCount"),
    [activeData.series]
  );

  const enquiryRate = React.useMemo(
    () =>
      computeOwnerEnquiryRate(
        activeData.totals.enquiryCount,
        activeData.totals.viewsTotal
      ),
    [activeData.totals.enquiryCount, activeData.totals.viewsTotal]
  );

  const insights = React.useMemo(
    () =>
      buildOwnerPerformanceInsights({
        properties,
        rangeDays,
        series: activeData.series,
        viewsTotal: activeData.totals.viewsTotal,
        enquiryCount: activeData.totals.enquiryCount,
        favoriteCount: activeData.totals.favoriteCount,
        selectedPropertyId,
      }),
    [
      activeData.series,
      activeData.totals.enquiryCount,
      activeData.totals.favoriteCount,
      activeData.totals.viewsTotal,
      properties,
      rangeDays,
      selectedPropertyId,
    ]
  );

  const attentionItems = React.useMemo(
    () => extractListingsNeedingAttention(properties),
    [properties]
  );

  const sortedProperties = React.useMemo(() => {
    const copy = [...properties];
    copy.sort((a, b) => {
      if (sortBy === "enquiries") return b.enquiryCount - a.enquiryCount;
      if (sortBy === "saved") return b.favoriteCount - a.favoriteCount;
      return b.viewsTotal - a.viewsTotal;
    });
    return copy;
  }, [properties, sortBy]);

  function handleExportCsv() {
    if (!activeData.series.length) return;
    const csv = buildOwnerTrafficCsv(
      activeData.series,
      selectedProperty?.title ?? "All Owned Properties"
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `property25-performance-${selectedPropertyId === "ALL" ? "portfolio" : selectedProperty?.referenceCode ?? selectedPropertyId}-${rangeDays}d.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // Interest funnel / activity horizontal bars (never misleading donut because categories overlap)
  const maxInterestCount = Math.max(
    1,
    activeData.totals.viewsTotal,
    activeData.totals.uniqueViewsTotal,
    activeData.totals.favoriteCount,
    activeData.totals.enquiryCount,
    activeData.totals.siteVisitCount
  );

  const interestRows = [
    {
      label: "All-time public views",
      count: activeData.totals.viewsTotal,
      barClass: "bg-primary",
    },
    {
      label: "All-time unique daily visitors",
      count: activeData.totals.uniqueViewsTotal,
      barClass: "bg-slate-blue-700",
    },
    {
      label: "Shortlist saves",
      count: activeData.totals.favoriteCount,
      barClass: "bg-amber-600",
    },
    {
      label: "Buyer enquiries",
      count: activeData.totals.enquiryCount,
      barClass: "bg-emerald-600",
    },
    ...(selectedPropertyId !== "ALL"
      ? [
          {
            label: "Site visits (requested & scheduled)",
            count: activeData.totals.siteVisitCount,
            barClass: "bg-primary/75",
          },
        ]
      : []),
  ];

  const isEmptyPortfolio = properties.length === 0;
  const hasPublishedProperty = properties.some((p) => p.status === "ACTIVE");

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* 1. CALM ARCHITECTURAL PAGE HEADER */}
      <header className="flex flex-col justify-between gap-4 border-b border-border/80 pb-5 lg:flex-row lg:items-end">
        <div className="min-w-0 max-w-2xl space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              Property Owner Performance
            </p>
            <Badge
              variant="outline"
              className="border-border bg-surface text-[11px] font-semibold text-foreground"
            >
              Last {rangeDays} days
            </Badge>
          </div>
          <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-foreground sm:text-[32px]">
            Listing performance
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            Understand how buyers discover your properties, compare listing interest, and spot listings needing attention.
          </p>
        </div>

        {/* Controls: Property Selector, Date Range Presets, CSV Export */}
        {!isEmptyPortfolio ? (
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <select
              aria-label="Select property scope"
              value={selectedPropertyId}
              disabled={loading}
              onChange={(e) => {
                const next = e.target.value;
                setSelectedPropertyId(next);
                void fetchScope(next, rangeDays);
              }}
              className="h-10 min-w-[210px] max-w-full rounded-xl border border-border bg-surface px-3 text-xs font-medium text-foreground shadow-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="ALL">
                All Properties ({properties.length})
              </option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} · {p.locality}
                </option>
              ))}
            </select>

            <div
              role="group"
              aria-label="Analytics date range"
              className="inline-flex rounded-xl border border-border bg-surface p-1 shadow-subtle"
            >
              {([7, 30, 90] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  disabled={loading}
                  aria-pressed={rangeDays === days}
                  onClick={() => {
                    setRangeDays(days);
                    void fetchScope(selectedPropertyId, days);
                  }}
                  className={cn(
                    "h-8 rounded-lg px-3 text-xs font-semibold transition-colors",
                    rangeDays === days
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Last {days} Days
                </button>
              ))}
            </div>

            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!activeData.series.length}
              onClick={handleExportCsv}
              className="h-10 gap-1.5 rounded-xl border-border bg-surface px-3.5 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              <span>Export CSV</span>
            </Button>
          </div>
        ) : null}
      </header>

      {/* RECOVERABLE ERROR BANNER */}
      {errorMsg ? (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-xs sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5 text-destructive">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold text-foreground">
                Unable to refresh analytics right now
              </p>
              <p className="mt-0.5 text-muted-foreground">{errorMsg}</p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void fetchScope(selectedPropertyId, rangeDays)}
            className="h-9 shrink-0 gap-1.5 rounded-xl bg-surface text-xs font-semibold"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      ) : null}

      {/* EMPTY PORTFOLIO STATE */}
      {isEmptyPortfolio ? (
        <section className="rounded-2xl border border-border bg-surface px-6 py-12 text-center shadow-subtle">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background text-slate-blue-700">
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-foreground">
            No properties listed yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
            Once you publish a property on Property25, qualified listing views, shortlist saves, and buyer enquiries appear here automatically.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <Button asChild className="h-10 gap-1.5 rounded-xl bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover">
              <Link href="/post-property">
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>Post Your First Property</span>
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-10 rounded-xl px-5 text-xs font-semibold">
              <Link href="/dashboard/owner/tools">Explore Property Tools</Link>
            </Button>
          </div>
        </section>
      ) : (
        <>
          {/* NON-PUBLISHED NOTICE (HONEST EMPTY VISIBILITY EXPLANATION) */}
          {!hasPublishedProperty && selectedPropertyId === "ALL" ? (
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950 sm:flex-row sm:items-center">
              <div className="space-y-0.5">
                <p className="font-semibold">
                  None of your listings are currently live on the public marketplace
                </p>
                <p className="text-amber-900/80">
                  Views are counted strictly on published properties. Complete any drafts or awaiting reviews to begin recording public buyer traffic.
                </p>
              </div>
              <Button
                asChild
                size="sm"
                variant="outline"
                className="h-9 shrink-0 rounded-xl border-amber-300 bg-surface text-xs font-semibold text-foreground"
              >
                <Link href="/dashboard/owner/properties">Review My Properties</Link>
              </Button>
            </div>
          ) : null}

          {/* SELECTED PROPERTY CONTEXT BAR (WHEN SCOPED TO A SINGLE PROPERTY) */}
          {selectedProperty ? (
            <section className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:flex-row sm:items-center sm:p-5">
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-border bg-background">
                  {selectedProperty.coverImageUrl ? (
                    <Image
                      src={selectedProperty.coverImageUrl}
                      alt={selectedProperty.title}
                      fill
                      unoptimized={needsOriginalPhoto(selectedProperty.coverImageUrl)}
                      sizes="96px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-blue-700">
                      <Building2 className="h-5 w-5" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <PropertyStatusBadge
                      status={selectedProperty.status as ListingStatusValue}
                    />
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {selectedProperty.referenceCode}
                    </span>
                  </div>
                  <p className="truncate font-display text-base font-bold text-foreground">
                    {selectedProperty.title}
                  </p>
                  <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
                      {selectedProperty.locality}, {selectedProperty.city}
                    </span>
                    {selectedProperty.price > 0 ? (
                      <span className="font-semibold text-foreground tabular-nums">
                        {formatIndianPrice(selectedProperty.price).compactFormatted}
                      </span>
                    ) : null}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button asChild size="sm" variant="outline" className="h-9 rounded-xl text-xs">
                  <Link href={`/dashboard/owner/enquiries?propertyId=${encodeURIComponent(selectedProperty.id)}`}>
                    Property Enquiries
                  </Link>
                </Button>
                <Button asChild size="sm" className="h-9 rounded-xl bg-primary text-xs text-primary-foreground hover:bg-primary-hover">
                  <Link href={`/dashboard/owner/properties/${selectedProperty.id}`}>
                    Manage Listing
                  </Link>
                </Button>
              </div>
            </section>
          ) : null}

          {/* 2. 4 PREMIUM KPI CARDS WITH METRIC DICTIONARY POPOVERS */}
          <section
            aria-label="Key listing performance metrics"
            className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4"
          >
            {/* KPI 1 — Views */}
            <Card className="border-border bg-surface shadow-subtle">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground sm:text-[13px]">
                    <span>Views ({rangeDays}d)</span>
                    <OwnerMetricInfoButton metricId="periodViews" />
                  </div>
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2.5 font-display text-[28px] font-bold leading-none text-foreground tabular-nums sm:text-[32px]">
                  {activeData.totals.periodViews.toLocaleString("en-IN")}
                </p>
                <p className="mt-1.5 text-[11px] text-muted-foreground tabular-nums">
                  {activeData.totals.viewsTotal.toLocaleString("en-IN")} all-time total
                </p>
                {halfComparison.available ? (
                  <p
                    className={cn(
                      "mt-2 flex items-start gap-1 text-[11px] font-semibold leading-snug",
                      halfComparison.tone === "positive"
                        ? "text-emerald-700"
                        : halfComparison.tone === "negative"
                          ? "text-amber-800"
                          : "text-muted-foreground"
                    )}
                  >
                    {halfComparison.tone === "positive" ? (
                      <TrendingUp className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                    ) : halfComparison.tone === "negative" ? (
                      <TrendingDown className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                    ) : null}
                    <span>{halfComparison.label}</span>
                  </p>
                ) : null}
              </CardContent>
            </Card>

            {/* KPI 2 — Unique Visitors */}
            <Card className="border-border bg-surface shadow-subtle">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground sm:text-[13px]">
                    <span>Unique Visitors</span>
                    <OwnerMetricInfoButton metricId="periodUniqueViews" />
                  </div>
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-blue-50 text-slate-blue-700">
                    <Users className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2.5 font-display text-[28px] font-bold leading-none text-foreground tabular-nums sm:text-[32px]">
                  {activeData.totals.periodUniqueViews.toLocaleString("en-IN")}
                </p>
                <p className="mt-1.5 text-[11px] text-muted-foreground tabular-nums">
                  {activeData.totals.uniqueViewsTotal.toLocaleString("en-IN")} all-time daily unique
                </p>
                <p className="mt-2 text-[11px] text-slate-blue-700">
                  Last {rangeDays} days · Deduplicated
                </p>
              </CardContent>
            </Card>

            {/* KPI 3 — Buyer Enquiries + Accurate Enquiry Rate */}
            <Card className="border-border bg-surface shadow-subtle">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground sm:text-[13px]">
                    <span>Buyer Enquiries</span>
                    <OwnerMetricInfoButton metricId="enquiryCount" />
                  </div>
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2.5 font-display text-[28px] font-bold leading-none text-foreground tabular-nums sm:text-[32px]">
                  {activeData.totals.enquiryCount.toLocaleString("en-IN")}
                </p>
                <div className="mt-1.5 flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
                  <span>Enquiry ratio: {enquiryRate.formatted}</span>
                  <OwnerMetricInfoButton metricId="enquiryRate" />
                </div>
                <Link
                  href={
                    selectedPropertyId !== "ALL"
                      ? `/dashboard/owner/enquiries?propertyId=${encodeURIComponent(selectedPropertyId)}`
                      : "/dashboard/owner/enquiries"
                  }
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                >
                  <span>Open Enquiries</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </CardContent>
            </Card>

            {/* KPI 4 — Saved / Shortlisted (+ Site Visits on Property Scope) */}
            <Card className="border-border bg-surface shadow-subtle">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground sm:text-[13px]">
                    <span>Saved Properties</span>
                    <OwnerMetricInfoButton metricId="favoriteCount" />
                  </div>
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                    <Heart className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2.5 font-display text-[28px] font-bold leading-none text-foreground tabular-nums sm:text-[32px]">
                  {activeData.totals.favoriteCount.toLocaleString("en-IN")}
                </p>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  {selectedPropertyId !== "ALL"
                    ? `${activeData.totals.siteVisitCount} site ${activeData.totals.siteVisitCount === 1 ? "visit" : "visits"} recorded`
                    : "Active buyer shortlists"}
                </p>
                <Link
                  href="/dashboard/owner/enquiries?tab=visits"
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-blue-700 hover:text-primary hover:underline"
                >
                  <CalendarClock className="h-3 w-3" aria-hidden="true" />
                  <span>View Site Visits</span>
                </Link>
              </CardContent>
            </Card>
          </section>

          {/* 3. PRIMARY PERFORMANCE CHART + BUYER INTEREST BREAKDOWN */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.85fr)]">
            <Card className="min-w-0 border-border bg-surface shadow-subtle">
              <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/80 px-5 py-4">
                <div className="min-w-0">
                  <CardTitle className="flex items-center gap-2 font-display text-lg text-foreground">
                    <BarChart3 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>Daily Views &amp; Visitor Trend ({rangeDays} Days)</span>
                  </CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {selectedProperty
                      ? `Showing qualified public visits for ${selectedProperty.title}`
                      : `Combined qualified public visits across ${properties.length} owned ${properties.length === 1 ? "property" : "properties"}`}
                  </p>
                </div>
                {loading ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" aria-hidden="true" />
                ) : null}
              </CardHeader>
              <CardContent className="p-4 sm:p-5">
                <OwnerAnalyticsChart
                  series={activeData.series}
                  height={256}
                  interactive
                  rangeDays={rangeDays}
                />
              </CardContent>
            </Card>

            {/* Buyer Interest Breakdown (Horizontal Bars — Honest Non-Exclusive Activity) */}
            <Card className="min-w-0 border-border bg-surface shadow-subtle">
              <CardHeader className="border-b border-border/80 px-5 py-4">
                <CardTitle className="font-display text-lg text-foreground">
                  Buyer Interest Activity
                </CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  All-time recorded interactions for this scope. Categories can overlap across the same home seeker.
                </p>
              </CardHeader>
              <CardContent className="space-y-4 p-5">
                <div className="space-y-3.5">
                  {interestRows.map((row) => {
                    const widthPct =
                      row.count > 0
                        ? Math.max(6, Math.round((row.count / maxInterestCount) * 100))
                        : 0;
                    return (
                      <div key={row.label} className="space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-foreground">
                            {row.label}
                          </span>
                          <span className="font-bold text-foreground tabular-nums">
                            {row.count.toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-background">
                          <div
                            className={cn("h-full rounded-full transition-all", row.barClass)}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-xl border border-border/80 bg-background/60 p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      All-time enquiry ratio
                    </span>
                    <span className="font-display text-base font-bold text-primary tabular-nums">
                      {enquiryRate.formatted}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    {enquiryRate.basisNote}. Enquiries reflect buyer interest and do not represent completed sales or leases.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 4. PROPERTY PERFORMANCE COMPARISON (ONLY WHEN OWNER HAS 2+ PROPERTIES) */}
          {properties.length >= 2 ? (
            <Card className="overflow-hidden border-border bg-surface shadow-subtle">
              <CardHeader className="flex flex-col justify-between gap-3 border-b border-border/80 px-5 py-4 sm:flex-row sm:items-center">
                <div>
                  <CardTitle className="font-display text-lg text-foreground">
                    Property Performance Comparison
                  </CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Compare all-time visibility, buyer enquiries, and shortlist saves side by side across your portfolio.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs">
                  <ArrowUpDown className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  <select
                    aria-label="Sort property comparison"
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(e.target.value as "views" | "enquiries" | "saved")
                    }
                    className="h-9 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground"
                  >
                    <option value="views">Sort by Views</option>
                    <option value="enquiries">Sort by Enquiries</option>
                    <option value="saved">Sort by Saved</option>
                  </select>
                </div>
              </CardHeader>

              {/* Desktop Table (>= xl so 1024px tablet never clips action buttons) */}
              <div className="hidden overflow-x-auto xl:block">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="h-11 border-b border-border bg-background/70 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      <th className="px-5 py-2.5">Property</th>
                      <th className="px-3 py-2.5">Status &amp; Expiry</th>
                      <th className="px-3 py-2.5 text-right">All-Time Views</th>
                      <th className="px-3 py-2.5 text-right">Enquiries</th>
                      <th className="px-3 py-2.5 text-right">Saved</th>
                      <th className="px-5 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/80">
                    {sortedProperties.map((prop) => {
                      const expiry = evaluateListingExpiry(prop.expiresAt, prop.status);
                      return (
                        <tr
                          key={prop.id}
                          className="transition-colors hover:bg-background/50"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-border bg-background">
                                {prop.coverImageUrl ? (
                                  <Image
                                    src={prop.coverImageUrl}
                                    alt={prop.title}
                                    fill
                                    unoptimized={needsOriginalPhoto(prop.coverImageUrl)}
                                    sizes="64px"
                                    className="object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-slate-blue-700">
                                    <Building2 className="h-4 w-4" aria-hidden="true" />
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="max-w-[280px] truncate text-sm font-semibold text-foreground">
                                  {prop.title}
                                </p>
                                <p className="truncate text-[11px] text-muted-foreground">
                                  {prop.locality}, {prop.city}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3.5">
                            <div className="space-y-1">
                              <PropertyStatusBadge
                                status={prop.status as ListingStatusValue}
                              />
                              {expiry.kind !== "none" ? (
                                <p
                                  className={cn(
                                    "text-[11px] font-medium",
                                    expiry.kind === "expired"
                                      ? "text-destructive"
                                      : expiry.kind === "approaching"
                                        ? "text-amber-800"
                                        : "text-muted-foreground"
                                  )}
                                >
                                  {expiry.label}
                                </p>
                              ) : null}
                            </div>
                          </td>
                          <td className="px-3 py-3.5 text-right font-semibold text-foreground tabular-nums">
                            {prop.viewsTotal.toLocaleString("en-IN")}
                            <span className="block text-[10px] font-normal text-muted-foreground">
                              {prop.uniqueViewsTotal.toLocaleString("en-IN")} unique
                            </span>
                          </td>
                          <td className="px-3 py-3.5 text-right font-semibold text-foreground tabular-nums">
                            {prop.enquiryCount.toLocaleString("en-IN")}
                          </td>
                          <td className="px-3 py-3.5 text-right font-semibold text-foreground tabular-nums">
                            {prop.favoriteCount.toLocaleString("en-IN")}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                asChild
                                size="sm"
                                variant="outline"
                                className="h-8 rounded-lg px-2.5 text-xs"
                              >
                                <Link href={`/dashboard/owner/properties/${prop.id}/analytics`}>
                                  Report
                                </Link>
                              </Button>
                              <Button
                                asChild
                                size="sm"
                                variant="ghost"
                                className="h-8 rounded-lg px-2.5 text-xs text-primary"
                              >
                                <Link href={`/dashboard/owner/enquiries?propertyId=${encodeURIComponent(prop.id)}`}>
                                  Enquiries
                                </Link>
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Responsive Tablet & Mobile Comparison Cards (< xl) */}
              <div className="divide-y divide-border/80 xl:hidden">
                {sortedProperties.map((prop) => (
                  <div key={prop.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {prop.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {prop.locality}, {prop.city}
                        </p>
                      </div>
                      <PropertyStatusBadge status={prop.status as ListingStatusValue} />
                    </div>
                    <div className="grid grid-cols-3 gap-2 rounded-xl border border-border/70 bg-background/60 p-2.5 text-center text-xs tabular-nums">
                      <div>
                        <p className="text-[10px] text-muted-foreground">Views</p>
                        <p className="font-bold text-foreground">{prop.viewsTotal}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground">Enquiries</p>
                        <p className="font-bold text-foreground">{prop.enquiryCount}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground">Saved</p>
                        <p className="font-bold text-foreground">{prop.favoriteCount}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button asChild size="sm" variant="outline" className="h-10 flex-1 rounded-xl text-xs">
                        <Link href={`/dashboard/owner/properties/${prop.id}/analytics`}>
                          View Performance
                        </Link>
                      </Button>
                      <Button asChild size="sm" variant="outline" className="h-10 flex-1 rounded-xl text-xs">
                        <Link href={`/dashboard/owner/enquiries?propertyId=${encodeURIComponent(prop.id)}`}>
                          Enquiries
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}

          {/* 5. EVIDENCE-BASED INSIGHTS & LISTINGS REQUIRING ATTENTION */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Evidence-Based Performance Observations */}
            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader className="border-b border-border/80 px-5 py-4">
                <CardTitle className="flex items-center gap-2 font-display text-lg text-foreground">
                  <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Performance Observations</span>
                </CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Factual summaries derived strictly from your recorded Property25 metrics.
                </p>
              </CardHeader>
              <CardContent className="space-y-3 p-5">
                {insights.map((insight) => (
                  <div
                    key={insight.id}
                    className="rounded-xl border border-border/80 bg-background/60 p-4 text-xs"
                  >
                    <p className="font-semibold text-foreground">{insight.title}</p>
                    <p className="mt-1 leading-relaxed text-muted-foreground">
                      {insight.detail}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-blue-700">
                        {insight.basis}
                      </span>
                      {insight.actionHref && insight.actionLabel ? (
                        <Link
                          href={insight.actionHref}
                          className="font-semibold text-primary hover:underline"
                        >
                          {insight.actionLabel} →
                        </Link>
                      ) : null}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Listings Requiring Attention */}
            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader className="border-b border-border/80 px-5 py-4">
                <CardTitle className="flex items-center gap-2 font-display text-lg text-foreground">
                  <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden="true" />
                  <span>Listings Requiring Attention</span>
                </CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Actionable review feedback, approaching expiries, and incomplete drafts.
                </p>
              </CardHeader>
              <CardContent className="p-5">
                {attentionItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border bg-background/60 px-4 py-8 text-center text-xs">
                    <p className="font-semibold text-foreground">
                      All owned listings are in good standing
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      No moderation changes, missing photos, or urgent renewals detected right now.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {attentionItems.slice(0, 5).map((item) => (
                      <div
                        key={`${item.propertyId}-${item.actionLabel}`}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-border/80 bg-background/60 p-3.5 text-xs sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 space-y-1">
                          <p className="truncate font-semibold text-foreground">
                            {item.propertyTitle}
                          </p>
                          <p className="leading-relaxed text-muted-foreground">
                            {item.reason}
                          </p>
                        </div>
                        <Button
                          asChild
                          size="sm"
                          variant="outline"
                          className="h-9 shrink-0 rounded-xl bg-surface text-xs font-semibold"
                        >
                          <Link href={item.actionHref}>{item.actionLabel}</Link>
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
