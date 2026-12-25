"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CalendarClock,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  Heart,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Users,
} from "lucide-react";
import { OwnerAnalyticsChart } from "@/components/owner/owner-analytics-chart";
import {
  buildOwnerTrafficCsv,
  computeOwnerEnquiryRate,
  computeSeriesHalfComparison,
} from "@/components/owner/owner-analytics-helpers";
import { OwnerMetricInfoButton } from "@/components/owner/owner-performance-workspace";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import type { PropertyAnalyticsResult } from "@/modules/properties/analytics-service";
import type { ListingStatusValue } from "@/validations/property";

export interface OwnerPropertyAnalyticsViewProps {
  initialAnalytics: PropertyAnalyticsResult;
  backHref?: string;
}

export function OwnerPropertyAnalyticsView({
  initialAnalytics,
  backHref,
}: OwnerPropertyAnalyticsViewProps) {
  const [analytics, setAnalytics] = React.useState(initialAnalytics);
  const [rangeDays, setRangeDays] = React.useState<7 | 30 | 90>(
    (initialAnalytics.rangeDays as 7 | 30 | 90) || 30
  );
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const reqSeqRef = React.useRef(0);

  async function switchRange(nextRange: 7 | 30 | 90) {
    const seq = ++reqSeqRef.current;
    setRangeDays(nextRange);
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(
        `/api/owner/properties/${encodeURIComponent(analytics.propertyId)}/analytics?rangeDays=${nextRange}`,
        { cache: "no-store" }
      );
      if (seq !== reqSeqRef.current) return;
      if (!res.ok) {
        setErrorMsg("Unable to load analytics for this timeframe. Please retry.");
        return;
      }
      const fresh = (await res.json()) as PropertyAnalyticsResult;
      if (seq !== reqSeqRef.current) return;
      setAnalytics(fresh);
    } catch {
      if (seq !== reqSeqRef.current) return;
      setErrorMsg("Network connection interrupted while refreshing listing analytics.");
    } finally {
      if (seq === reqSeqRef.current) setLoading(false);
    }
  }

  const enquiryRate = React.useMemo(
    () =>
      computeOwnerEnquiryRate(
        analytics.totals.enquiryCount,
        analytics.totals.viewsTotal
      ),
    [analytics.totals.enquiryCount, analytics.totals.viewsTotal]
  );

  const halfComparison = React.useMemo(
    () => computeSeriesHalfComparison(analytics.series, "viewsCount"),
    [analytics.series]
  );

  function handleExportCsv() {
    if (!analytics.series.length) return;
    const csv = buildOwnerTrafficCsv(analytics.series, analytics.propertyTitle);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `property25-${analytics.referenceCode}-${rangeDays}d.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Top Navigation & Date Range Bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="h-9 gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-slate-blue-700 hover:bg-surface hover:text-primary"
          >
            <Link href={backHref ?? `/dashboard/owner/properties/${analytics.propertyId}`}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Property Summary</span>
            </Link>
          </Button>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="h-9 rounded-xl px-2.5 text-xs font-medium text-muted-foreground hover:bg-surface hover:text-foreground"
          >
            <Link href="/dashboard/owner/analytics">All Properties Report</Link>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Analytics timeframe"
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface p-1 shadow-subtle"
          >
            {([7, 30, 90] as const).map((days) => (
              <button
                key={days}
                type="button"
                disabled={loading}
                aria-pressed={rangeDays === days}
                onClick={() => void switchRange(days)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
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
            disabled={!analytics.series.length}
            onClick={handleExportCsv}
            className="h-9 gap-1.5 rounded-xl border-border bg-surface px-3 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
            <span>Export CSV</span>
          </Button>
        </div>
      </div>

      {/* Property Performance Header */}
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6 lg:flex-row lg:items-center">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <PropertyStatusBadge status={analytics.status as ListingStatusValue} />
            <Badge variant="outline" className="font-mono text-xs">
              {analytics.referenceCode}
            </Badge>
            <Badge variant="outline" className="border-border bg-background text-[11px] font-medium text-slate-blue-700">
              Last {rangeDays} days
            </Badge>
          </div>
          <h1 className="font-display text-2xl font-bold leading-tight text-foreground sm:text-[28px]">
            {analytics.propertyTitle}
          </h1>
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Privacy-safe daily analytics recorded strictly from non-owner public listing visits, enquiries, shortlist saves, and site visits.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button asChild size="sm" variant="outline" className="h-9 gap-1.5 rounded-xl text-xs">
            <Link href={`/dashboard/owner/enquiries?propertyId=${encodeURIComponent(analytics.propertyId)}`}>
              <MessageSquareText className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Enquiries ({analytics.totals.enquiryCount})</span>
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="h-9 gap-1.5 rounded-xl text-xs">
            <Link href={`/dashboard/owner/properties/${analytics.propertyId}/edit`}>
              <Edit3 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              <span>Edit Listing</span>
            </Link>
          </Button>
          {analytics.status === "ACTIVE" && analytics.propertySlug ? (
            <Button asChild size="sm" variant="ghost" className="h-9 gap-1 rounded-xl px-2.5 text-xs text-primary">
              <Link href={`/property/${analytics.propertySlug}`} target="_blank">
                <span>Live Page</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          ) : null}
        </div>
      </header>

      {errorMsg ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-xs"
        >
          <span className="inline-flex items-center gap-2 font-medium text-destructive">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {errorMsg}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void switchRange(rangeDays)}
            className="h-8 gap-1.5 rounded-lg bg-surface text-xs"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      ) : null}

      {/* 5 Authoritative Property Metrics (Preserves Exact "period / total" format) */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        {[
          {
            metricId: "periodViews",
            label: `Views (${rangeDays}d / Total)`,
            value: `${analytics.totals.periodViews} / ${analytics.totals.viewsTotal}`,
            note: halfComparison.available ? halfComparison.label : "Qualified visits",
            icon: Eye,
            iconClass: "bg-primary/10 text-primary",
          },
          {
            metricId: "periodUniqueViews",
            label: `Unique Visitors (${rangeDays}d / Total)`,
            value: `${analytics.totals.periodUniqueViews} / ${analytics.totals.uniqueViewsTotal}`,
            note: "Daily deduplicated",
            icon: Users,
            iconClass: "bg-slate-blue-50 text-slate-blue-700",
          },
          {
            metricId: "enquiryCount",
            label: "Buyer Enquiries",
            value: String(analytics.totals.enquiryCount),
            note: `Enquiry ratio: ${enquiryRate.formatted}`,
            icon: MessageSquareText,
            iconClass: "bg-emerald-50 text-emerald-700",
          },
          {
            metricId: "favoriteCount",
            label: "Saved Favorites",
            value: String(analytics.totals.favoriteCount),
            note: "Buyer shortlists",
            icon: Heart,
            iconClass: "bg-amber-50 text-amber-700",
          },
          {
            metricId: "siteVisitCount",
            label: "Site Visits",
            value: String(analytics.totals.siteVisitCount),
            note: "Requested & scheduled",
            icon: CalendarClock,
            iconClass: "bg-primary/10 text-primary",
          },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <Card key={metric.label} className="border-border bg-surface shadow-subtle">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1 font-medium leading-snug">
                    <span>{metric.label}</span>
                    <OwnerMetricInfoButton metricId={metric.metricId} />
                  </span>
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                      metric.iconClass
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2 font-display text-xl font-bold text-foreground tabular-nums">
                  {metric.value}
                </p>
                <p className="mt-1 truncate text-[11px] text-muted-foreground">
                  {metric.note}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Interactive Chart Card */}
      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border/80 px-5 py-4">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2 font-display text-lg">
              <BarChart3 className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Daily Traffic Trend ({rangeDays} Days)</span>
            </CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Interactive view and unique visitor chart with accessible table view.
            </p>
          </div>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
          ) : null}
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <OwnerAnalyticsChart
            series={analytics.series}
            height={264}
            interactive
            rangeDays={rangeDays}
          />
        </CardContent>
      </Card>
    </div>
  );
}
