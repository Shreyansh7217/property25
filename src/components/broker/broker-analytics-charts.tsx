"use client";

import * as React from "react";
import Link from "next/link";
import {
  BarChart3,
  CalendarCheck2,
  Info,
  PieChart,
  Table2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  BROKER_METRIC_DICTIONARY,
  formatLeadSourceLabel,
  formatPipelineStageLabel,
} from "@/lib/analytics/broker-metric-dictionary";
import { cn } from "@/lib/utils/cn";
import type { DailyAnalyticsPoint } from "@/modules/properties/analytics-service";

/* ============================================================================
 * 1. MetricInfoPopover — Inline Metric Dictionary Governance Control
 * ============================================================================ */

export function MetricInfoPopover({ metricId }: { metricId: string }) {
  const def = BROKER_METRIC_DICTIONARY[metricId];
  if (!def) return null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Metric definition for ${def.label}`}
          className="inline-flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-warm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="property25-theme property25-broker-shell w-72 space-y-2 p-3.5 text-xs"
      >
        <div className="flex items-start justify-between gap-2">
          <p className="font-display text-xs font-bold text-foreground">
            {def.label}
          </p>
          <Badge variant="outline" className="shrink-0 text-[9px] uppercase">
            {def.scope.replaceAll("_", " ")}
          </Badge>
        </div>
        <p className="leading-relaxed text-foreground/90">{def.businessMeaning}</p>
        <div className="rounded-lg border border-border bg-warm/50 p-2 font-mono text-[10px] text-slate-blue-700">
          {def.formula}
        </div>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          <strong>Source:</strong> {def.dataSource} · {def.caveat}
        </p>
      </PopoverContent>
    </Popover>
  );
}

/* ============================================================================
 * 2. BrokerTrafficTrendChart — Interactive Dual-Series Accessible SVG Chart
 * ============================================================================ */

function formatShortAxisDate(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  }).format(d);
}

export function BrokerTrafficTrendChart({
  series,
  rangeDays,
  emptyDescription,
  emptyCtaHref,
  emptyCtaLabel,
}: {
  series: DailyAnalyticsPoint[];
  rangeDays: number;
  emptyDescription?: string;
  emptyCtaHref?: string;
  emptyCtaLabel?: string;
}) {
  const [showViews, setShowViews] = React.useState(true);
  const [showUnique, setShowUnique] = React.useState(true);
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);
  const [showDataTable, setShowDataTable] = React.useState(false);

  const hasAnyActivity = series.some(
    (d) => d.viewsCount > 0 || d.uniqueViewsCount > 0
  );

  // Preserve at least one active visible series
  function toggleSeries(which: "views" | "unique") {
    if (which === "views") {
      if (showViews && !showUnique) return;
      setShowViews((v) => !v);
    } else {
      if (showUnique && !showViews) return;
      setShowUnique((v) => !v);
    }
  }

  if (!series.length) {
    return (
      <div className="flex h-60 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-warm/30 px-6 text-center text-xs text-muted-foreground">
        <BarChart3 className="h-7 w-7 text-slate-blue-700/50" aria-hidden="true" />
        <p className="mt-2 font-semibold text-foreground">
          No daily traffic series available
        </p>
        <p className="mt-1 max-w-md">
          {emptyDescription ??
            "Recorded public property views and unique daily visitors will appear here."}
        </p>
        {emptyCtaHref && emptyCtaLabel ? (
          <Button asChild size="compact" className="mt-4 h-9 px-4 text-xs">
            <Link href={emptyCtaHref}>{emptyCtaLabel}</Link>
          </Button>
        ) : null}
      </div>
    );
  }

  const maxDataVal = Math.max(
    1,
    ...series.map((d) =>
      Math.max(showViews ? d.viewsCount : 0, showUnique ? d.uniqueViewsCount : 0)
    )
  );
  // Zero-based nice upper bound (multiples of 4 for clean horizontal gridlines)
  const niceMax = Math.max(4, Math.ceil(maxDataVal / 4) * 4);

  const width = 760;
  const height = 264;
  const padLeft = 40;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const stepX = series.length > 1 ? innerW / (series.length - 1) : 0;
  const barW = Math.max(
    4,
    Math.min(22, (innerW / Math.max(series.length, 1)) * 0.56)
  );

  const getX = (idx: number) =>
    padLeft + (series.length > 1 ? idx * stepX : innerW / 2);
  const getY = (val: number) => padTop + innerH - (val / niceMax) * innerH;

  const uniqueLinePoints = series
    .map((pt, idx) => `${getX(idx).toFixed(1)},${getY(pt.uniqueViewsCount).toFixed(1)}`)
    .join(" ");

  const activePoint =
    activeIndex !== null && series[activeIndex] ? series[activeIndex] : null;

  const tickIndices =
    series.length <= 7
      ? series.map((_, i) => i)
      : [
          0,
          Math.floor((series.length - 1) * 0.25),
          Math.floor((series.length - 1) * 0.5),
          Math.floor((series.length - 1) * 0.75),
          series.length - 1,
        ];

  return (
    <div className="space-y-3" data-testid="broker-traffic-trend-chart">
      {/* Interactive Legend & Accessible Data Table Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={showViews}
            onClick={() => toggleSeries("views")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-semibold transition-colors",
              showViews
                ? "border-primary/30 bg-primary-subtle text-primary"
                : "border-border bg-surface text-muted-foreground opacity-65"
            )}
          >
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-sm bg-primary"
            />
            <span>Total Views</span>
          </button>

          <button
            type="button"
            aria-pressed={showUnique}
            onClick={() => toggleSeries("unique")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-semibold transition-colors",
              showUnique
                ? "border-slate-blue-700/35 bg-warm text-slate-blue-700"
                : "border-border bg-surface text-muted-foreground opacity-65"
            )}
          >
            <span
              aria-hidden="true"
              className="h-0.5 w-3.5 rounded-full bg-slate-blue-700"
            />
            <span>Unique Visitors</span>
          </button>
        </div>

        <Button
          type="button"
          size="compact"
          variant="outline"
          aria-pressed={showDataTable}
          onClick={() => setShowDataTable((v) => !v)}
          className="h-8 gap-1.5 px-2.5 text-[11px]"
        >
          <Table2 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
          <span>{showDataTable ? "Show Chart" : "Data Table"}</span>
        </Button>
      </div>

      {/* Live Inspected Point Micro-Banner (Shown in Chart Mode — Touch & Keyboard Friendly) */}
      {!showDataTable ? (
        <div
          aria-live="polite"
          className="flex min-h-[34px] flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-warm/45 px-3 py-1.5 text-[11px]"
        >
          {activePoint ? (
            <>
              <span className="font-semibold text-foreground">
                {formatShortAxisDate(activePoint.date)} ({activePoint.date})
              </span>
              <div className="flex flex-wrap items-center gap-3 tabular-nums">
                <span className="font-semibold text-primary">
                  {activePoint.viewsCount.toLocaleString("en-IN")} total views
                </span>
                <span className="font-semibold text-slate-blue-700">
                  {activePoint.uniqueViewsCount.toLocaleString("en-IN")} unique visitors
                </span>
              </div>
            </>
          ) : (
            <span className="text-muted-foreground">
              {hasAnyActivity
                ? `Hover, tap, or focus any day bucket across the ${rangeDays}-day UTC window to inspect exact counts.`
                : `No recorded public property views during the last ${rangeDays} days.`}
            </span>
          )}
        </div>
      ) : null}

      {showDataTable ? (
        /* Accessible Equivalent Data Table (WCAG 2.2 AA) */
        <div className="max-h-72 overflow-y-auto rounded-xl border border-border">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 border-b border-border bg-warm text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
              <tr>
                <th className="px-3 py-2">Date (UTC)</th>
                <th className="px-3 py-2 text-right">Total Views</th>
                <th className="px-3 py-2 text-right">Unique Visitors</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-surface">
              {[...series].reverse().map((row) => (
                <tr key={row.date}>
                  <td className="px-3 py-2 font-mono text-[11px] text-foreground">
                    {row.date}
                  </td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums text-foreground">
                    {row.viewsCount.toLocaleString("en-IN")}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-blue-700">
                    {row.uniqueViewsCount.toLocaleString("en-IN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* Responsive SVG Chart */
        <div
          className="relative w-full overflow-hidden rounded-xl border border-border/70 bg-surface p-2"
          onMouseLeave={() => setActiveIndex(null)}
        >
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="block h-auto w-full"
            role="group"
            aria-label={`Daily property views and unique visitor trend over the last ${rangeDays} days`}
          >
            {/* Zero-based Horizontal Gridlines */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const y = padTop + innerH - frac * innerH;
              const val = Math.round(niceMax * frac);
              return (
                <g key={frac}>
                  <line
                    x1={padLeft}
                    x2={width - padRight}
                    y1={y}
                    y2={y}
                    stroke="#D5D9DD"
                    strokeDasharray={frac === 0 ? undefined : "3 3"}
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    fontSize="10"
                    fill="#5B6B7C"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Primary Series: Total Views Bars (Burgundy Prime #6B0F29) */}
            {showViews
              ? series.map((item, idx) => {
                  const cx = getX(idx);
                  const barH = (item.viewsCount / niceMax) * innerH;
                  const y = padTop + innerH - barH;
                  const isActive = activeIndex === idx;
                  return (
                    <rect
                      key={`bar-${item.date}`}
                      x={cx - barW / 2}
                      y={y}
                      width={barW}
                      height={Math.max(item.viewsCount > 0 ? 3 : 0, barH)}
                      rx={3}
                      fill={isActive ? "#6B0F29" : "rgba(107, 15, 41, 0.30)"}
                      className="transition-colors duration-150"
                    />
                  );
                })
              : null}

            {/* Secondary Series: Unique Visitors Line (Slate Blue #2F4A64) */}
            {showUnique && series.length > 1 ? (
              <polyline
                fill="none"
                stroke="#2F4A64"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={uniqueLinePoints}
              />
            ) : null}

            {showUnique
              ? series.map((item, idx) => {
                  const isActive = activeIndex === idx;
                  if (series.length > 35 && !isActive && item.uniqueViewsCount === 0) {
                    return null;
                  }
                  return (
                    <circle
                      key={`pt-${item.date}`}
                      cx={getX(idx)}
                      cy={getY(item.uniqueViewsCount)}
                      r={isActive ? 4.5 : series.length <= 15 ? 3 : 2}
                      fill={isActive ? "#6B0F29" : "#2F4A64"}
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                    />
                  );
                })
              : null}

            {/* Keyboard & Pointer Interactive Hit Targets per Day */}
            {series.map((item, idx) => {
              const cx = getX(idx);
              const hitW = Math.max(
                10,
                innerW / Math.max(series.length, 1)
              );
              return (
                <rect
                  key={`hit-${item.date}`}
                  x={Math.max(padLeft, cx - hitW / 2)}
                  y={padTop}
                  width={hitW}
                  height={innerH}
                  fill="transparent"
                  tabIndex={0}
                  role="button"
                  aria-label={`${formatShortAxisDate(item.date)}: ${item.viewsCount} total views, ${item.uniqueViewsCount} unique visitors`}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onFocus={() => setActiveIndex(idx)}
                  onClick={() => setActiveIndex(idx)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight") {
                      setActiveIndex(Math.min(series.length - 1, idx + 1));
                    } else if (e.key === "ArrowLeft") {
                      setActiveIndex(Math.max(0, idx - 1));
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                />
              );
            })}

            {/* X-Axis Labels */}
            {tickIndices.map((idx) => {
              const pt = series[idx];
              if (!pt) return null;
              return (
                <text
                  key={`tick-${idx}`}
                  x={getX(idx)}
                  y={height - 10}
                  textAnchor={
                    idx === 0
                      ? "start"
                      : idx === series.length - 1
                        ? "end"
                        : "middle"
                  }
                  fontSize="10"
                  fill="#5B6B7C"
                >
                  {formatShortAxisDate(pt.date)}
                </text>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 3. LeadSourceDonutChart — Brand-Aligned Part-to-Whole SVG Donut (Max 5 Slices)
 * ============================================================================ */

const DONUT_COLORS = ["#6B0F29", "#2F4A64", "#5B7A94", "#9E3B56", "#8B95A1"];

export function LeadSourceDonutChart({
  bySource,
  rangeDays,
  layout = "stacked",
}: {
  bySource: Array<{ source: string; count: number }>;
  rangeDays: number;
  layout?: "stacked" | "horizontal";
}) {
  const [hoveredKey, setHoveredKey] = React.useState<string | null>(null);

  const sorted = [...bySource]
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count);
  const total = sorted.reduce((sum, s) => sum + s.count, 0);

  if (total === 0) {
    return (
      <div className="flex h-60 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-warm/30 px-5 text-center text-xs text-muted-foreground">
        <PieChart className="h-7 w-7 text-slate-blue-700/50" aria-hidden="true" />
        <p className="mt-2 font-semibold text-foreground">
          No lead sources recorded ({rangeDays}d)
        </p>
        <p className="mt-1">
          Inbound property and project lead channel shares will appear here once
          leads arrive.
        </p>
      </div>
    );
  }

  // Group into max 5 slices (top 4 + "Other")
  const slicesRaw =
    sorted.length <= 5
      ? sorted.map((s) => ({
          key: s.source,
          label: formatLeadSourceLabel(s.source),
          count: s.count,
        }))
      : [
          ...sorted.slice(0, 4).map((s) => ({
            key: s.source,
            label: formatLeadSourceLabel(s.source),
            count: s.count,
          })),
          {
            key: "__OTHER__",
            label: "Other Sources",
            count: sorted.slice(4).reduce((sum, s) => sum + s.count, 0),
          },
        ];

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  const slices = slicesRaw.map((slice, idx) => {
    const fraction = slice.count / total;
    const pct = Math.round(fraction * 1000) / 10;
    const dashLen = fraction * circumference;
    const offset = cumulativeOffset;
    cumulativeOffset += dashLen;
    return {
      ...slice,
      pct,
      dashLen,
      offset,
      color: DONUT_COLORS[idx % DONUT_COLORS.length]!,
    };
  });

  const activeSlice = slices.find((s) => s.key === hoveredKey) ?? null;

  return (
    <div
      className={cn(
        "flex flex-col items-center gap-4",
        layout === "horizontal" && "sm:flex-row sm:items-center sm:gap-6"
      )}
      data-testid="lead-source-donut-chart"
    >
      <div
        className={cn(
          "relative shrink-0",
          layout === "stacked" ? "h-40 w-40" : "h-44 w-44"
        )}
      >
        <svg
          viewBox="0 0 180 180"
          className="h-full w-full -rotate-90"
          role="group"
          aria-label={`Lead source breakdown across ${total} total leads in the last ${rangeDays} days`}
        >
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="#ECEFF2"
            strokeWidth="20"
          />
          {slices.map((s) => (
            <circle
              key={s.key}
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke={s.color}
              strokeWidth={hoveredKey === s.key ? 24 : 20}
              strokeDasharray={`${Math.max(1, s.dashLen - 1.5)} ${circumference}`}
              strokeDashoffset={-s.offset}
              className="cursor-pointer transition-all duration-150"
              onMouseEnter={() => setHoveredKey(s.key)}
              onMouseLeave={() => setHoveredKey(null)}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display text-2xl font-extrabold tabular-nums text-foreground">
            {activeSlice ? activeSlice.count : total}
          </span>
          <span className="max-w-[96px] truncate text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {activeSlice ? `${activeSlice.pct}%` : "Total Leads"}
          </span>
        </div>
      </div>

      <ul className="w-full min-w-0 flex-1 space-y-1.5 text-xs">
        {slices.map((s) => (
          <li key={s.key}>
            <button
              type="button"
              onMouseEnter={() => setHoveredKey(s.key)}
              onMouseLeave={() => setHoveredKey(null)}
              onFocus={() => setHoveredKey(s.key)}
              onBlur={() => setHoveredKey(null)}
              onClick={() =>
                setHoveredKey((prev) => (prev === s.key ? null : s.key))
              }
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                hoveredKey === s.key ? "bg-warm" : "hover:bg-warm/60"
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: s.color }}
                />
                <span className="truncate font-medium text-foreground">
                  {s.label}
                </span>
              </span>
              <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-slate-blue-700">
                {s.count} ({s.pct}%)
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ============================================================================
 * 4. CrmPipelineDistributionChart — Honest Current-Stage Distribution Bars
 * ============================================================================ */

const STAGE_ORDER = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "INTERESTED",
  "SITE_VISIT_SCHEDULED",
  "SITE_VISIT_DONE",
  "NEGOTIATION",
  "CLOSED_WON",
  "CLOSED_LOST",
  "NOT_INTERESTED",
];

export function CrmPipelineDistributionChart({
  byStatus,
  totalLeads,
}: {
  byStatus: Array<{ status: string; count: number }>;
  totalLeads: number;
}) {
  if (byStatus.length === 0 || totalLeads === 0) {
    return (
      <p className="py-8 text-center text-xs text-muted-foreground">
        No leads recorded in this reporting window.
      </p>
    );
  }

  const ordered = [...byStatus].sort((a, b) => {
    const ia = STAGE_ORDER.indexOf(a.status.toUpperCase());
    const ib = STAGE_ORDER.indexOf(b.status.toUpperCase());
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  const maxCount = Math.max(1, ...ordered.map((r) => r.count));

  return (
    <div className="space-y-3" data-testid="crm-pipeline-distribution">
      {ordered.map((row) => {
        const sharePct = Math.round((row.count / totalLeads) * 1000) / 10;
        const barWidthPct = Math.max(6, Math.round((row.count / maxCount) * 100));
        const isWon = row.status === "CLOSED_WON";
        const isLost =
          row.status === "CLOSED_LOST" || row.status === "NOT_INTERESTED";

        return (
          <Link
            key={row.status}
            href={`/dashboard/broker/leads?status=${encodeURIComponent(row.status)}`}
            className="group block space-y-1 rounded-lg p-1.5 transition-colors hover:bg-warm/60"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-foreground group-hover:text-primary">
                {formatPipelineStageLabel(row.status)}
              </span>
              <span className="font-mono text-[11px] font-semibold tabular-nums text-muted-foreground">
                <strong className="text-foreground">{row.count}</strong> ({sharePct}%)
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-200",
                  isWon
                    ? "bg-success"
                    : isLost
                      ? "bg-slate-blue-700/50"
                      : "bg-primary"
                )}
                style={{ width: `${barWidthPct}%` }}
              />
            </div>
          </Link>
        );
      })}
      <p className="border-t border-border pt-2.5 text-[11px] text-muted-foreground">
        Displays <strong>current stage distribution</strong> for leads acquired
        in this window (distinct from historical stage-transition cohorts).
      </p>
    </div>
  );
}

/* ============================================================================
 * 5. SiteVisitPerformancePanel — Requested -> Confirmed -> Completed
 * ============================================================================ */

export function SiteVisitPerformancePanel({
  visitsRequested,
  visitsConfirmed,
  visitsCompleted,
  visitCompletionRatePct,
}: {
  visitsRequested: number;
  visitsConfirmed: number;
  visitsCompleted: number;
  visitCompletionRatePct: number;
}) {
  const maxVal = Math.max(1, visitsRequested, visitsConfirmed, visitsCompleted);
  const rows = [
    {
      label: "Requested Visits",
      count: visitsRequested,
      tone: "bg-slate-blue-700",
    },
    {
      label: "Confirmed / Rescheduled",
      count: visitsConfirmed,
      tone: "bg-primary/75",
    },
    {
      label: "Completed Site Visits",
      count: visitsCompleted,
      tone: "bg-success",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <CalendarCheck2 className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>Site Visit Progression</span>
        </div>
        <Badge
          variant="outline"
          className="shrink-0 whitespace-nowrap border-success/35 bg-success/10 font-mono text-[11px] font-bold text-success"
        >
          {visitsRequested > 0 ? `${visitCompletionRatePct}% completed` : "No visits"}
        </Badge>
      </div>

      <div className="space-y-2.5">
        {rows.map((r) => (
          <div key={r.label} className="space-y-1 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">{r.label}</span>
              <span className="font-mono font-bold tabular-nums text-foreground">
                {r.count}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className={cn("h-full rounded-full", r.tone)}
                style={{
                  width: `${r.count === 0 ? 0 : Math.max(8, Math.round((r.count / maxVal) * 100))}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. Layout-Matched Analytics Skeleton (Zero Fictional Chart Lines)
 * ============================================================================ */

export function BrokerAnalyticsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading broker business analytics"
      className="space-y-5"
    >
      <div className="h-28 rounded-2xl border border-border bg-surface p-5 shadow-subtle">
        <div className="h-3 w-36 rounded bg-surface-muted motion-safe:animate-pulse" />
        <div className="mt-3 h-7 w-64 rounded bg-surface-muted motion-safe:animate-pulse" />
        <div className="mt-2 h-3.5 w-80 max-w-full rounded bg-surface-muted motion-safe:animate-pulse" />
      </div>

      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-28 rounded-2xl border border-border bg-surface p-4">
            <div className="h-3 w-24 rounded bg-surface-muted motion-safe:animate-pulse" />
            <div className="mt-4 h-7 w-20 rounded bg-surface-muted motion-safe:animate-pulse" />
            <div className="mt-2 h-2.5 w-32 rounded bg-surface-muted motion-safe:animate-pulse" />
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <div className="h-80 rounded-2xl border border-border bg-surface p-5 xl:col-span-8">
          <div className="h-4 w-48 rounded bg-surface-muted motion-safe:animate-pulse" />
          <div className="mt-4 h-56 rounded-xl bg-surface-muted/60 motion-safe:animate-pulse" />
        </div>
        <div className="h-80 rounded-2xl border border-border bg-surface p-5 xl:col-span-4">
          <div className="h-4 w-36 rounded bg-surface-muted motion-safe:animate-pulse" />
          <div className="mx-auto mt-8 h-40 w-40 rounded-full bg-surface-muted/70 motion-safe:animate-pulse" />
        </div>
      </div>
    </div>
  );
}
