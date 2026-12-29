"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Loader2,
  RefreshCw,
  Search,
  Tag,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BROKER_OFFER } from "@/lib/broker/listing-offer";
import { cn } from "@/lib/utils/cn";
import type { DailyAnalyticsPoint } from "@/modules/properties/analytics-service";

/* ============================================================================
 * 1. DashboardPageHeader — Light Architectural SaaS Header
 * ============================================================================ */

export interface DashboardPageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  badges?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export function DashboardPageHeader({
  eyebrow,
  title,
  description,
  badges,
  actions,
  className,
}: DashboardPageHeaderProps) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6",
        className
      )}
    >
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="min-w-0 max-w-3xl space-y-2">
          {eyebrow || badges ? (
            <div className="flex flex-wrap items-center gap-2">
              {eyebrow ? (
                <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                  <span
                    aria-hidden="true"
                    className="inline-block h-[2px] w-4 rounded-full bg-primary"
                  />
                  {eyebrow}
                </span>
              ) : null}
              {badges}
            </div>
          ) : null}
          <h1 className="font-display text-2xl font-bold tracking-[-0.024em] text-foreground sm:text-[26px] sm:leading-[1.2]">
            {title}
          </h1>
          {description ? (
            <div className="text-sm leading-relaxed text-muted-foreground">
              {description}
            </div>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {actions}
          </div>
        ) : null}
      </div>
    </section>
  );
}

/* ============================================================================
 * 2. BusinessMetricCard — Restrained Linear / Stripe KPI Card
 * ============================================================================ */

export type MetricTone = "primary" | "slate" | "success" | "warning" | "destructive";

const METRIC_ICON_TONES: Record<MetricTone, string> = {
  primary: "border-primary/15 bg-primary-subtle text-primary",
  slate: "border-border bg-secondary-subtle text-slate-blue-700",
  success: "border-success/20 bg-success/10 text-success",
  warning: "border-warning/25 bg-warning/10 text-warning",
  destructive: "border-destructive/20 bg-destructive/10 text-destructive",
};

export interface BusinessMetricCardProps {
  label: string;
  value: number | string;
  supportingText: string;
  icon: React.ReactNode;
  tone?: MetricTone;
  href?: string;
  actionLabel?: string;
  className?: string;
}

export function BusinessMetricCard({
  label,
  value,
  supportingText,
  icon,
  tone = "primary",
  href,
  actionLabel,
  className,
}: BusinessMetricCardProps) {
  const formattedValue =
    typeof value === "number" ? value.toLocaleString("en-IN") : value;

  const inner = (
    <div
      className={cn(
        "group relative flex h-full flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-subtle transition-colors duration-fast sm:p-5",
        href && "hover:border-primary/35 hover:bg-surface",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
          {label}
        </span>
        <span
          aria-hidden="true"
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
            METRIC_ICON_TONES[tone]
          )}
        >
          {icon}
        </span>
      </div>

      <div className="mt-3">
        <p className="font-display text-2xl font-extrabold tracking-[-0.025em] text-foreground tabular-nums sm:text-[28px] sm:leading-none">
          {formattedValue}
        </p>
        <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="line-clamp-2 min-w-0">{supportingText}</span>
          {href ? (
            <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-primary transition-transform group-hover:translate-x-0.5">
              {actionLabel ? <span>{actionLabel}</span> : null}
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full focus-visible:rounded-2xl">
        {inner}
      </Link>
    );
  }

  return inner;
}

/* ============================================================================
 * 3. BrokerStatusBadge — Unified Domain Status Semantics (WCAG AA)
 * ============================================================================ */

export type BrokerBadgeDomain = "property" | "lead" | "payment" | "verification" | "agency";

interface BadgeStyleSpec {
  label: string;
  classes: string;
  dotClass: string;
}

const STATUS_MAP: Record<string, BadgeStyleSpec> = {
  // Property statuses
  ACTIVE: {
    label: "Live",
    classes: "border-success/25 bg-success/10 text-success",
    dotClass: "bg-success",
  },
  PENDING_MODERATION: {
    label: "Pending Review",
    classes: "border-warning/30 bg-warning/10 text-warning",
    dotClass: "bg-warning",
  },
  CHANGES_REQUESTED: {
    label: "Revision Needed",
    classes: "border-warning/30 bg-warning/10 text-warning",
    dotClass: "bg-warning",
  },
  DRAFT: {
    label: "Draft",
    classes: "border-border bg-surface-muted text-slate-blue-700",
    dotClass: "bg-slate-blue-700",
  },
  REJECTED: {
    label: "Rejected",
    classes: "border-destructive/25 bg-destructive/10 text-destructive",
    dotClass: "bg-destructive",
  },
  PAUSED: {
    label: "Paused",
    classes: "border-border bg-surface-muted text-muted-foreground",
    dotClass: "bg-muted-foreground",
  },
  EXPIRED: {
    label: "Expired",
    classes: "border-destructive/25 bg-destructive/10 text-destructive",
    dotClass: "bg-destructive",
  },

  // Lead CRM statuses
  NEW: {
    label: "New Lead",
    classes: "border-primary/25 bg-primary-subtle text-primary",
    dotClass: "bg-primary",
  },
  CONTACTED: {
    label: "Contacted",
    classes: "border-border bg-secondary-subtle text-slate-blue-700",
    dotClass: "bg-slate-blue-700",
  },
  QUALIFIED: {
    label: "Qualified",
    classes: "border-border bg-secondary-subtle text-slate-blue-700",
    dotClass: "bg-slate-blue-700",
  },
  INTERESTED: {
    label: "Interested",
    classes: "border-primary/25 bg-primary-subtle text-primary",
    dotClass: "bg-primary",
  },
  SITE_VISIT_SCHEDULED: {
    label: "Site Visit",
    classes: "border-warning/30 bg-warning/10 text-warning",
    dotClass: "bg-warning",
  },
  SITE_VISIT_COMPLETED: {
    label: "Visit Done",
    classes: "border-success/25 bg-success/10 text-success",
    dotClass: "bg-success",
  },
  NEGOTIATION: {
    label: "Negotiation",
    classes: "border-primary/25 bg-primary-subtle text-primary",
    dotClass: "bg-primary",
  },
  CLOSED_WON: {
    label: "Closed Won",
    classes: "border-success/25 bg-success/10 text-success",
    dotClass: "bg-success",
  },
  CLOSED_LOST: {
    label: "Closed Lost",
    classes: "border-border bg-surface-muted text-muted-foreground",
    dotClass: "bg-muted-foreground",
  },
  NOT_INTERESTED: {
    label: "Not Interested",
    classes: "border-border bg-surface-muted text-muted-foreground",
    dotClass: "bg-muted-foreground",
  },
  SPAM: {
    label: "Spam",
    classes: "border-destructive/25 bg-destructive/10 text-destructive",
    dotClass: "bg-destructive",
  },

  // Site visit and follow-up statuses
  REQUESTED: {
    label: "Requested",
    classes: "border-warning/30 bg-warning/10 text-warning",
    dotClass: "bg-warning",
  },
  PENDING_CONFIRMATION: {
    label: "Not confirmed yet",
    classes: "border-warning/30 bg-warning/10 text-warning",
    dotClass: "bg-warning",
  },
  RESCHEDULE_REQUESTED: {
    label: "New time requested",
    classes: "border-warning/30 bg-warning/10 text-warning",
    dotClass: "bg-warning",
  },
  CONFIRMED: {
    label: "Confirmed",
    classes: "border-success/25 bg-success/10 text-success",
    dotClass: "bg-success",
  },
  RESCHEDULED: {
    label: "Rescheduled",
    classes: "border-border bg-secondary-subtle text-slate-blue-700",
    dotClass: "bg-slate-blue-700",
  },
  COMPLETED: {
    label: "Completed",
    classes: "border-border bg-surface-muted text-foreground",
    dotClass: "bg-success",
  },
  CANCELLED: {
    label: "Cancelled",
    classes: "border-border bg-surface-muted text-muted-foreground",
    dotClass: "bg-muted-foreground",
  },
  DECLINED: {
    label: "Declined",
    classes: "border-border bg-surface-muted text-muted-foreground",
    dotClass: "bg-muted-foreground",
  },
  NO_SHOW: {
    label: "No-show",
    classes: "border-destructive/25 bg-destructive/10 text-destructive",
    dotClass: "bg-destructive",
  },

  // Payment statuses
  CAPTURED: {
    label: "Paid",
    classes: "border-success/25 bg-success/10 text-success",
    dotClass: "bg-success",
  },
  PENDING: {
    label: "Pending",
    classes: "border-warning/30 bg-warning/10 text-warning",
    dotClass: "bg-warning",
  },
  CREATING: {
    label: "Initiated",
    classes: "border-border bg-surface-muted text-slate-blue-700",
    dotClass: "bg-slate-blue-700",
  },
  FAILED: {
    label: "Failed",
    classes: "border-destructive/25 bg-destructive/10 text-destructive",
    dotClass: "bg-destructive",
  },
  REFUNDED: {
    label: "Refunded",
    classes: "border-border bg-secondary-subtle text-slate-blue-700",
    dotClass: "bg-slate-blue-700",
  },
  PARTIALLY_REFUNDED: {
    label: "Partial Refund",
    classes: "border-border bg-secondary-subtle text-slate-blue-700",
    dotClass: "bg-slate-blue-700",
  },

  // Verification / Agency statuses
  VERIFIED: {
    label: "Verified",
    classes: "border-success/25 bg-success/10 text-success",
    dotClass: "bg-success",
  },
  PENDING_REVIEW: {
    label: "Under Review",
    classes: "border-warning/30 bg-warning/10 text-warning",
    dotClass: "bg-warning",
  },
  NOT_SUBMITTED: {
    label: "Action Needed",
    classes: "border-warning/30 bg-warning/10 text-warning",
    dotClass: "bg-warning",
  },
  SUSPENDED: {
    label: "Suspended",
    classes: "border-destructive/25 bg-destructive/10 text-destructive",
    dotClass: "bg-destructive",
  },
};

export function BrokerStatusBadge({
  status,
  customLabel,
  showDot = true,
  className,
}: {
  status: string;
  customLabel?: string;
  showDot?: boolean;
  className?: string;
}) {
  const key = status.toUpperCase();
  const spec = STATUS_MAP[key] ?? {
    label: status
      .toLowerCase()
      .split("_")
      .map((s) => (s.length > 0 ? (s[0] ?? "").toUpperCase() + s.slice(1) : ""))
      .join(" "),
    classes: "border-border bg-surface-muted text-foreground",
    dotClass: "bg-slate-blue-700",
  };

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-tight",
        spec.classes,
        className
      )}
    >
      {showDot ? (
        <span
          aria-hidden="true"
          className={cn("h-1.5 w-1.5 shrink-0 rounded-full", spec.dotClass)}
        />
      ) : null}
      <span>{customLabel ?? spec.label}</span>
    </span>
  );
}

/* ============================================================================
 * 4. BrokerPortfolioChart — Interactive 7D / 30D / 90D SVG Analytics Chart
 * ============================================================================ */

export interface BrokerAnalyticsSnapshot {
  rangeDays: number;
  totals: {
    activeListings: number;
    viewsTotal: number;
    uniqueViewsTotal: number;
    periodViews: number;
    periodUniqueViews: number;
    enquiryCount: number;
    favoriteCount: number;
  };
  series: DailyAnalyticsPoint[];
}

export interface BrokerPortfolioChartProps {
  initialAnalytics: BrokerAnalyticsSnapshot;
  subtitle?: string;
  fullReportHref?: string;
  /** Optional custom range loader for tests or preview fixtures */
  onRangeFetch?: (rangeDays: 7 | 30 | 90) => Promise<BrokerAnalyticsSnapshot>;
  className?: string;
}

const CHART_RANGES: readonly (7 | 30 | 90)[] = [7, 30, 90];

function formatShortChartDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const monthIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
  return `${Number(parts[2])} ${months[monthIdx]}`;
}

export function BrokerPortfolioChart({
  initialAnalytics,
  subtitle = "Daily views and unique visitors on all your listings",
  fullReportHref = "/dashboard/broker/analytics",
  onRangeFetch,
  className,
}: BrokerPortfolioChartProps) {
  const initialRange: 7 | 30 | 90 =
    initialAnalytics.rangeDays === 7 || initialAnalytics.rangeDays === 90
      ? initialAnalytics.rangeDays
      : 30;

  const [selectedRange, setSelectedRange] = React.useState<7 | 30 | 90>(initialRange);
  const [data, setData] = React.useState<BrokerAnalyticsSnapshot>(initialAnalytics);
  const [loadingRange, setLoadingRange] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);

  const cacheRef = React.useRef<Map<number, BrokerAnalyticsSnapshot>>(
    new Map([[initialRange, initialAnalytics]])
  );

  const handleSelectRange = React.useCallback(
    async (rangeDays: 7 | 30 | 90, forceRefresh = false) => {
      setSelectedRange(rangeDays);
      setActiveIndex(null);
      setErrorMsg(null);

      const cached = cacheRef.current.get(rangeDays);
      if (cached && !forceRefresh) {
        setData(cached);
        return;
      }

      setLoadingRange(true);
      try {
        let next: BrokerAnalyticsSnapshot;
        if (onRangeFetch) {
          next = await onRangeFetch(rangeDays);
        } else {
          const response = await fetch(`/api/broker/analytics?rangeDays=${rangeDays}`, {
            cache: "no-store",
          });
          if (!response.ok) {
            throw new Error(`Could not load ${rangeDays}-day analytics.`);
          }
          const payload = (await response.json()) as {
            data?: BrokerAnalyticsSnapshot;
          };
          if (!payload.data) {
            throw new Error("Analytics response was incomplete.");
          }
          next = payload.data;
        }
        cacheRef.current.set(rangeDays, next);
        setData(next);
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Could not refresh analytics right now."
        );
      } finally {
        setLoadingRange(false);
      }
    },
    [onRangeFetch]
  );

  const series = data.series ?? [];
  const hasAnyTraffic = series.some(
    (point) => point.viewsCount > 0 || point.uniqueViewsCount > 0
  );
  const maxVal = Math.max(
    4,
    ...series.map((p) => Math.max(p.viewsCount, p.uniqueViewsCount))
  );

  // SVG coordinate system
  const width = 640;
  const height = 216;
  const padLeft = 36;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const getX = (idx: number) => {
    if (series.length <= 1) return padLeft + plotW / 2;
    return padLeft + (idx / (series.length - 1)) * plotW;
  };
  const getY = (val: number) =>
    padTop + plotH - (Math.max(0, val) / maxVal) * plotH;

  const linePath = series
    .map((p, i) => `${i === 0 ? "M" : "L"}${getX(i).toFixed(1)},${getY(p.viewsCount).toFixed(1)}`)
    .join(" ");

  const areaPath =
    series.length > 0
      ? `${linePath} L${getX(series.length - 1).toFixed(1)},${(padTop + plotH).toFixed(1)} L${getX(0).toFixed(1)},${(padTop + plotH).toFixed(1)} Z`
      : "";

  const barWidth =
    series.length > 0
      ? Math.max(3, Math.min(12, Math.floor((plotW / series.length) * 0.42)))
      : 6;

  const yTicks = [0, Math.round(maxVal / 2), maxVal];
  const xLabelIndices =
    series.length <= 1
      ? [0]
      : series.length <= 7
        ? series.map((_, idx) => idx)
        : [
            0,
            Math.floor((series.length - 1) * 0.33),
            Math.floor((series.length - 1) * 0.66),
            series.length - 1,
          ];

  const activePoint =
    activeIndex !== null && series[activeIndex] ? series[activeIndex] : null;

  return (
    <section
      aria-label="Portfolio performance analytics"
      className={cn(
        "rounded-2xl border border-border bg-surface shadow-subtle",
        className
      )}
    >
      {/* Header + Date Range Switcher */}
      <div className="flex flex-col justify-between gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-start">
        <div className="min-w-0 max-w-lg">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-foreground">
              Portfolio Views &amp; Reach
            </h2>
            {loadingRange ? (
              <Loader2
                className="h-3.5 w-3.5 animate-spin text-primary"
                aria-label="Updating analytics"
              />
            ) : null}
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div
            role="group"
            aria-label="Analytics date range"
            className="inline-flex rounded-lg border border-border bg-warm/70 p-0.5"
          >
            {CHART_RANGES.map((days) => {
              const active = selectedRange === days;
              return (
                <button
                  key={days}
                  type="button"
                  disabled={loadingRange}
                  aria-pressed={active}
                  onClick={() => void handleSelectRange(days)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors",
                    active
                      ? "bg-surface text-primary shadow-subtle"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {days}D
                </button>
              );
            })}
          </div>

          {fullReportHref ? (
            <Button asChild size="compact" variant="outline" className="h-8 px-3 text-xs">
              <Link href={fullReportHref}>Full Report</Link>
            </Button>
          ) : null}
        </div>
      </div>

      {/* Period Summary Strip */}
      <div className="grid grid-cols-2 divide-y divide-border border-b border-border bg-warm/35 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {[
          {
            label: `${selectedRange}d Views`,
            value: data.totals.periodViews,
          },
          {
            label: `${selectedRange}d Unique`,
            value: data.totals.periodUniqueViews,
          },
          {
            label: "Active Listings",
            value: data.totals.activeListings,
          },
          {
            label: "Saved Shortlists",
            value: data.totals.favoriteCount,
          },
        ].map((stat) => (
          <div key={stat.label} className="px-4 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              {stat.label}
            </p>
            <p className="mt-0.5 font-display text-lg font-bold tabular-nums text-foreground">
              {stat.value.toLocaleString("en-IN")}
            </p>
          </div>
        ))}
      </div>

      <div className="p-4 sm:p-5">
        {errorMsg ? (
          <div
            role="alert"
            className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/25 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </span>
            <button
              type="button"
              onClick={() => void handleSelectRange(selectedRange, true)}
              className="inline-flex items-center gap-1 rounded-md border border-destructive/30 bg-surface px-2.5 py-1 font-semibold text-destructive hover:bg-destructive/5"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : null}

        {/* Legend + Interactive Readout Bar */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full bg-primary"
              />
              Total views
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-sm bg-slate-blue-700/75"
              />
              Unique visitors
            </span>
          </div>

          <div
            aria-live="polite"
            className="min-h-[22px] text-xs font-medium tabular-nums text-foreground"
          >
            {activePoint ? (
              <span className="inline-flex items-center gap-2 rounded-md border border-border bg-warm/70 px-2.5 py-0.5">
                <span className="font-semibold text-slate-blue-700">
                  {formatShortChartDate(activePoint.date)}
                </span>
                <span>
                  <strong className="text-primary">
                    {activePoint.viewsCount.toLocaleString("en-IN")}
                  </strong>{" "}
                  views
                </span>
                <span aria-hidden="true" className="text-border-strong">
                  ·
                </span>
                <span>
                  <strong>
                    {activePoint.uniqueViewsCount.toLocaleString("en-IN")}
                  </strong>{" "}
                  unique
                </span>
              </span>
            ) : hasAnyTraffic ? (
              <span className="text-[11px] text-muted-foreground">
                Point at or tap a day to see its numbers
              </span>
            ) : null}
          </div>
        </div>

        {/* Empty State vs Interactive SVG Chart */}
        {!series.length || !hasAnyTraffic ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-warm/40 px-4 py-10 text-center">
            <BarChart3 className="h-7 w-7 text-slate-blue-700/70" aria-hidden="true" />
            <p className="mt-2.5 text-sm font-semibold text-foreground">
              No daily listing views recorded in the last {selectedRange} days
            </p>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
              Once your listings are approved and published on Property25, daily buyer views and
              unique visitor activity appear here automatically.
            </p>
          </div>
        ) : (
          <div className="w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              role="group"
              aria-label={`Daily portfolio views and unique visitors over the last ${selectedRange} days`}
              className="h-auto w-full select-none"
              onMouseLeave={() => setActiveIndex(null)}
            >
              <defs>
                <linearGradient id="p25BrokerViewsArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6B0F29" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#6B0F29" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal Gridlines & Y-Axis Ticks */}
              {yTicks.map((tick) => {
                const y = getY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke="#D5D9DD"
                      strokeDasharray={tick === 0 ? undefined : "3 3"}
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fill="#4D5D6D"
                      fontSize="10"
                      fontFamily="var(--font-sans)"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Soft Area Fill under Total Views */}
              {areaPath ? <path d={areaPath} fill="url(#p25BrokerViewsArea)" /> : null}

              {/* Unique Visitors Slate Blue Bars */}
              {series.map((point, idx) => {
                const x = getX(idx);
                const y = getY(point.uniqueViewsCount);
                const h = Math.max(0, padTop + plotH - y);
                const isSelected = activeIndex === idx;
                return (
                  <rect
                    key={`bar-${point.date}-${idx}`}
                    x={x - barWidth / 2}
                    y={y}
                    width={barWidth}
                    height={h}
                    rx="2"
                    fill={isSelected ? "#2F4A64" : "#2F4A64"}
                    opacity={isSelected ? 0.85 : 0.36}
                  />
                );
              })}

              {/* Total Views Burgundy Prime Stroke */}
              {linePath ? (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#6B0F29"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}

              {/* Active Vertical Guide + Data Marker */}
              {activeIndex !== null && series[activeIndex] ? (
                <g>
                  <line
                    x1={getX(activeIndex)}
                    y1={padTop}
                    x2={getX(activeIndex)}
                    y2={padTop + plotH}
                    stroke="#6B0F29"
                    strokeOpacity="0.3"
                    strokeWidth="1"
                  />
                  <circle
                    cx={getX(activeIndex)}
                    cy={getY(series[activeIndex].viewsCount)}
                    r="4.5"
                    fill="#6B0F29"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                </g>
              ) : null}

              {/* Interactive Hit Targets for Mouse + Keyboard */}
              {series.map((point, idx) => {
                const x = getX(idx);
                const hitW = Math.max(10, plotW / Math.max(1, series.length));
                return (
                  <rect
                    key={`hit-${point.date}-${idx}`}
                    x={Math.max(padLeft, x - hitW / 2)}
                    y={padTop}
                    width={hitW}
                    height={plotH}
                    fill="transparent"
                    tabIndex={0}
                    role="button"
                    aria-label={`${formatShortChartDate(point.date)}: ${point.viewsCount} views, ${point.uniqueViewsCount} unique visitors`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onFocus={() => setActiveIndex(idx)}
                    onBlur={() => setActiveIndex(null)}
                    className="cursor-pointer focus:outline-none"
                  />
                );
              })}

              {/* X-Axis Labels */}
              {xLabelIndices.map((idx) => {
                const point = series[idx];
                if (!point) return null;
                return (
                  <text
                    key={`xlabel-${point.date}`}
                    x={getX(idx)}
                    y={height - 8}
                    textAnchor={
                      idx === 0
                        ? "start"
                        : idx === series.length - 1
                          ? "end"
                          : "middle"
                    }
                    fill="#4D5D6D"
                    fontSize="10"
                    fontFamily="var(--font-sans)"
                  >
                    {formatShortChartDate(point.date)}
                  </text>
                );
              })}
            </svg>
          </div>
        )}
      </div>
    </section>
  );
}

/* ============================================================================
 * 5. PortfolioStatusDistribution — Real Count Breakdown Bar
 * ============================================================================ */

export interface PortfolioStatusDistributionProps {
  totalListings: number;
  publishedListings: number;
  pendingApprovalListings: number;
  changesRequestedListings: number;
  draftListings: number;
  rejectedListings: number;
  /** Full count per status; adds paused, expired and closed listings so the bar covers everything. */
  otherCounts?: Record<string, number>;
  className?: string;
}

export function PortfolioStatusDistribution({
  totalListings,
  publishedListings,
  pendingApprovalListings,
  changesRequestedListings,
  draftListings,
  rejectedListings,
  otherCounts,
  className,
}: PortfolioStatusDistributionProps) {
  const segments = [
    {
      id: "live",
      label: "Published Live",
      count: publishedListings,
      barClass: "bg-success",
      dotClass: "bg-success",
      href: "/dashboard/broker/properties?status=ACTIVE",
    },
    {
      id: "pending",
      label: "Pending Review",
      count: pendingApprovalListings,
      barClass: "bg-warning",
      dotClass: "bg-warning",
      href: "/dashboard/broker/pending-approvals",
    },
    {
      id: "revision",
      label: "Revision Needed",
      count: changesRequestedListings,
      barClass: "bg-primary",
      dotClass: "bg-primary",
      href: "/dashboard/broker/properties?status=CHANGES_REQUESTED",
    },
    {
      id: "draft",
      label: "Drafts",
      count: draftListings,
      barClass: "bg-slate-blue-700/70",
      dotClass: "bg-slate-blue-700/70",
      href: "/dashboard/broker/properties?status=DRAFT",
    },
    {
      id: "rejected",
      label: "Rejected",
      count: rejectedListings,
      barClass: "bg-destructive",
      dotClass: "bg-destructive",
      href: "/dashboard/broker/properties?status=REJECTED",
    },
    ...(otherCounts
      ? (
          [
            { status: "PAUSED", label: "Paused", tone: "bg-slate-blue-700/40" },
            { status: "EXPIRED", label: "Expired", tone: "bg-destructive/60" },
            { status: "UNDER_OFFER", label: "Under offer", tone: "bg-warning/60" },
            { status: "SOLD", label: "Sold", tone: "bg-success/50" },
            { status: "RENTED", label: "Rented", tone: "bg-success/40" },
            { status: "ARCHIVED", label: "Archived", tone: "bg-muted-foreground/50" },
          ] as const
        )
          .filter((entry) => (otherCounts[entry.status] ?? 0) > 0)
          .map((entry) => ({
            id: entry.status.toLowerCase(),
            label: entry.label,
            count: otherCounts[entry.status] ?? 0,
            barClass: entry.tone,
            dotClass: entry.tone,
            href: `/dashboard/broker/properties?status=${entry.status}`,
          }))
      : []),
  ];

  const sumCount = segments.reduce((acc, seg) => acc + seg.count, 0);
  const denominator = Math.max(totalListings, sumCount);

  return (
    <section
      aria-label="Portfolio listing status breakdown"
      className={cn(
        "rounded-2xl border border-border bg-surface p-5 shadow-subtle",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-sm font-bold text-foreground">
            Listings by status
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {totalListings.toLocaleString("en-IN")} listing
            {totalListings === 1 ? "" : "s"} in total
          </p>
        </div>
        <Link
          href="/dashboard/broker/properties"
          className="text-xs font-semibold text-primary hover:underline"
        >
          Manage
        </Link>
      </div>

      {denominator === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border bg-warm/40 px-3.5 py-4 text-center text-xs text-muted-foreground">
          Add your first property to see live, in-review and draft counts here.
        </p>
      ) : (
        <>
          <div
            aria-hidden="true"
            className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-muted"
          >
            {segments.map((seg) => {
              if (seg.count <= 0) return null;
              const pct = (seg.count / denominator) * 100;
              return (
                <div
                  key={seg.id}
                  style={{ width: `${Math.max(pct, 3)}%` }}
                  className={cn("h-full transition-all", seg.barClass)}
                />
              );
            })}
          </div>

          <ul className="mt-4 space-y-2">
            {segments.map((seg) => {
              const share =
                denominator > 0 ? Math.round((seg.count / denominator) * 100) : 0;
              return (
                <li
                  key={seg.id}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <Link
                    href={seg.href}
                    className="inline-flex items-center gap-2 text-foreground/85 hover:text-primary"
                  >
                    <span
                      aria-hidden="true"
                      className={cn("h-2 w-2 rounded-full", seg.dotClass)}
                    />
                    <span>{seg.label}</span>
                  </Link>
                  <span className="font-semibold tabular-nums text-foreground">
                    {seg.count.toLocaleString("en-IN")}
                    <span className="ml-1.5 text-[11px] font-normal text-muted-foreground">
                      ({share}%)
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

/* ============================================================================
 * 6. BrokerOfferSummaryCard — Honest ₹25 Listing Pack Integration
 * ============================================================================ */

export interface BrokerRecentPaymentSummary {
  id: string;
  propertyCount: number;
  status: string;
  totalPaise: number;
  createdAt?: string | null;
}

export interface BrokerOfferSummaryCardProps {
  draftCount?: number;
  recentPayments?: readonly BrokerRecentPaymentSummary[];
  className?: string;
}

export function BrokerOfferSummaryCard({
  draftCount = 0,
  recentPayments = [],
  className,
}: BrokerOfferSummaryCardProps) {
  const formatInr = (paise: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(paise / 100);

  return (
    <section
      aria-label="Broker listing pack and recent payments"
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle",
        className
      )}
    >
      {/* Calm Branded Header Strip */}
      <div className="border-b border-border bg-warm/70 px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary-subtle px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-primary">
              <Tag className="h-3 w-3" aria-hidden="true" />
              Broker Listing Pack
            </span>
            <h2 className="mt-2 font-display text-base font-bold text-foreground">
              {BROKER_OFFER.newPrice} per New Listing
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Pay for {BROKER_OFFER.minListings} or more new listings together (minimum{" "}
              {BROKER_OFFER.minBatchPrice} per payment). Each stays live for {BROKER_OFFER.days} days
              after approval. Renewal is {BROKER_OFFER.renewalPrice} per listing.
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button asChild size="compact" className="h-8 gap-1.5 px-3 text-xs">
            <Link href="/dashboard/broker/listing-checkout">
              <span>Open Listing Checkout</span>
            </Link>
          </Button>
          <Button asChild size="compact" variant="outline" className="h-8 px-3 text-xs">
            <Link href="/dashboard/broker/payments">Payment History</Link>
          </Button>
          {draftCount > 0 ? (
            <span className="text-[11px] font-medium text-slate-blue-700">
              {draftCount} draft{draftCount === 1 ? "" : "s"} in workspace
            </span>
          ) : null}
        </div>
      </div>

      {/* Recent Payments List (100% Real Orders from listingPaymentHistory) */}
      <div className="p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
            <CreditCard className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
            <span>Recent Listing Orders</span>
          </h3>
          <Link
            href="/dashboard/broker/payments"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <span>View all</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>

        {recentPayments.length === 0 ? (
          <div className="mt-3 rounded-xl border border-dashed border-border bg-warm/40 px-3.5 py-4 text-xs text-muted-foreground">
            No payments yet. Drafts go for review after you pay for them.
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
            {recentPayments.slice(0, 4).map((payment) => (
              <li key={payment.id}>
                <Link
                  href={`/dashboard/broker/payments/${payment.id}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs transition-colors hover:bg-warm/50"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">
                      {payment.propertyCount} listing
                      {payment.propertyCount === 1 ? "" : "s"}
                    </p>
                    <div className="mt-1">
                      <BrokerStatusBadge status={payment.status} />
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-display text-sm font-bold tabular-nums text-foreground">
                      {formatInr(payment.totalPaise)}
                    </p>
                    <span className="text-[11px] font-medium text-primary">
                      Receipt
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
          <CheckCircle2
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-blue-700"
            aria-hidden="true"
          />
          <span>
            Payment sends your listings for review. They go live only after approval.
          </span>
        </p>
      </div>
    </section>
  );
}

/* ============================================================================
 * 7. BrokerFilterBar & BrokerDataTableShell — Reusable CRM/Inventory Primitives
 * ============================================================================ */

export interface BrokerFilterOption {
  value: string;
  label: string;
  count?: number;
}

export interface BrokerFilterBarProps {
  searchValue: string;
  onSearchChange: (next: string) => void;
  searchPlaceholder?: string;
  filters?: readonly BrokerFilterOption[];
  activeFilter?: string;
  onFilterChange?: (next: string) => void;
  hasActiveFilters?: boolean;
  onReset?: () => void;
  rightSlot?: React.ReactNode;
  className?: string;
}

export function BrokerFilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search records…",
  filters,
  activeFilter,
  onFilterChange,
  hasActiveFilters,
  onReset,
  rightSlot,
  className,
}: BrokerFilterBarProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-border bg-surface p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="text"
            role="searchbox"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="h-9 w-full rounded-lg border border-border bg-warm/40 pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-surface focus:outline-none"
          />
        </div>

        {filters && filters.length > 0 && onFilterChange ? (
          <div
            role="group"
            aria-label="Filter options"
            className="flex flex-wrap items-center gap-1.5"
          >
            {filters.map((option) => {
              const selected = activeFilter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onFilterChange(option.value)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors",
                    selected
                      ? "border-primary/30 bg-primary-subtle font-semibold text-primary"
                      : "border-border bg-surface text-muted-foreground hover:bg-warm/60 hover:text-foreground"
                  )}
                >
                  <span>{option.label}</span>
                  {typeof option.count === "number" ? (
                    <span className="tabular-nums text-[10px] opacity-80">
                      {option.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : null}

        {hasActiveFilters && onReset ? (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-slate-blue-700 hover:bg-surface-muted hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        ) : null}
      </div>

      {rightSlot ? <div className="flex shrink-0 items-center gap-2">{rightSlot}</div> : null}
    </div>
  );
}

export interface BrokerDataTableShellProps {
  title: string;
  description?: string;
  headerActions?: React.ReactNode;
  toolbar?: React.ReactNode;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export function BrokerDataTableShell({
  title,
  description,
  headerActions,
  toolbar,
  loading = false,
  error = null,
  onRetry,
  isEmpty = false,
  emptyTitle = "No records found",
  emptyDescription = "Matching items will appear here as activity is recorded.",
  emptyAction,
  children,
  footer,
  className,
}: BrokerDataTableShellProps) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0">
          <h2 className="font-display text-base font-bold text-foreground">
            {title}
          </h2>
          {description ? (
            <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {headerActions ? (
          <div className="flex shrink-0 items-center gap-2">{headerActions}</div>
        ) : null}
      </div>

      {toolbar ? (
        <div className="border-b border-border bg-warm/30 px-4 py-3">{toolbar}</div>
      ) : null}

      {error ? (
        <div role="alert" className="p-6 text-center">
          <AlertCircle className="mx-auto h-6 w-6 text-destructive" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold text-foreground">{error}</p>
          {onRetry ? (
            <Button
              type="button"
              variant="outline"
              size="compact"
              onClick={onRetry}
              className="mt-3 gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </Button>
          ) : null}
        </div>
      ) : loading ? (
        <div className="divide-y divide-border p-4" aria-busy="true" aria-label="Loading records">
          {[1, 2, 3].map((row) => (
            <div key={row} className="flex items-center justify-between gap-4 py-3">
              <div className="flex flex-1 items-center gap-3">
                <div className="h-10 w-10 animate-pulse rounded-lg bg-surface-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-48 max-w-full animate-pulse rounded bg-surface-muted" />
                  <div className="h-3 w-32 max-w-full animate-pulse rounded bg-surface-muted" />
                </div>
              </div>
              <div className="h-6 w-20 animate-pulse rounded-full bg-surface-muted" />
            </div>
          ))}
        </div>
      ) : isEmpty ? (
        <div className="px-6 py-10 text-center">
          <p className="text-sm font-semibold text-foreground">{emptyTitle}</p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
            {emptyDescription}
          </p>
          {emptyAction ? <div className="mt-4">{emptyAction}</div> : null}
        </div>
      ) : (
        <div className="overflow-x-auto">{children}</div>
      )}

      {footer ? (
        <div className="border-t border-border bg-warm/30 px-5 py-3">{footer}</div>
      ) : null}
    </section>
  );
}
