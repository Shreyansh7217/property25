"use client";

import * as React from "react";
import { BarChart3, Table2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { DailyAnalyticsPoint } from "@/modules/properties/analytics-service";

export interface OwnerAnalyticsChartProps {
  series: DailyAnalyticsPoint[];
  height?: number;
  /** Optional interactive toolbar (series toggles + accessible data table switcher) */
  interactive?: boolean;
  /** Optional range label displayed in the freshness footer */
  rangeDays?: number;
}

function formatShortDate(raw: string): string {
  try {
    const d = new Date(raw.includes("T") ? raw : `${raw}T00:00:00Z`);
    if (Number.isNaN(d.getTime())) return raw;
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }).format(d);
  } catch {
    return raw;
  }
}

function formatFullDate(raw: string): string {
  try {
    const d = new Date(raw.includes("T") ? raw : `${raw}T00:00:00Z`);
    if (Number.isNaN(d.getTime())) return raw;
    return new Intl.DateTimeFormat("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(d);
  } catch {
    return raw;
  }
}

/**
 * Interactive, zero-dependency SVG performance chart using Property25 brand tokens:
 * - Burgundy Prime (#6B0F29) for primary total qualified views (bars)
 * - Slate Blue (#2F4A64) for unique daily visitors (trend line + focus nodes)
 * Supports hover, touch tap, keyboard focus tooltips, series toggles, and an
 * accessible numeric table equivalent with zero horizontal overflow down to 320px.
 */
export function OwnerAnalyticsChart({
  series,
  height = 248,
  interactive = true,
  rangeDays,
}: OwnerAnalyticsChartProps) {
  const [showViews, setShowViews] = React.useState(true);
  const [showUnique, setShowUnique] = React.useState(true);
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);
  const [viewMode, setViewMode] = React.useState<"chart" | "table">("chart");

  const hasActivity = React.useMemo(
    () => series.some((pt) => pt.viewsCount > 0 || pt.uniqueViewsCount > 0),
    [series]
  );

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
      <div className="flex min-h-[200px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/60 px-4 py-8 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-slate-blue-700">
          <BarChart3 className="h-4 w-4" aria-hidden="true" />
        </div>
        <p className="mt-3 text-sm font-semibold text-foreground">
          No historical view series recorded yet
        </p>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
          Once your property is live and home seekers inspect the page, daily qualified views and unique visitors appear here automatically.
        </p>
      </div>
    );
  }

  const maxRaw = Math.max(
    1,
    ...series.map((d) =>
      Math.max(showViews ? d.viewsCount : 0, showUnique ? d.uniqueViewsCount : 0)
    )
  );
  const niceMax = Math.max(4, Math.ceil(maxRaw / 4) * 4);

  const width = 760;
  const paddingLeft = 44;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 32;
  const innerWidth = width - paddingLeft - paddingRight;
  const innerHeight = height - paddingTop - paddingBottom;
  const barWidth = Math.max(
    6,
    Math.min(34, (innerWidth / Math.max(series.length, 1)) * 0.52)
  );
  const plotInset = Math.ceil(barWidth / 2) + 8;
  const usableSpan = Math.max(1, innerWidth - plotInset * 2);
  const stepX = series.length > 1 ? usableSpan / (series.length - 1) : 0;

  const coords = series.map((item, idx) => {
    const x =
      paddingLeft +
      (series.length > 1 ? plotInset + idx * stepX : innerWidth / 2);
    const viewsY =
      paddingTop + innerHeight - (item.viewsCount / niceMax) * innerHeight;
    const uniqueY =
      paddingTop +
      innerHeight -
      (item.uniqueViewsCount / niceMax) * innerHeight;
    return { x, viewsY, uniqueY, item, idx };
  });

  const uniqueLinePoints = coords
    .map((pt) => `${pt.x.toFixed(1)},${pt.uniqueY.toFixed(1)}`)
    .join(" ");

  const firstDate = formatShortDate(series[0]?.date ?? "");
  const q1Date =
    series.length >= 8
      ? formatShortDate(series[Math.floor(series.length * 0.33)]?.date ?? "")
      : "";
  const q2Date =
    series.length >= 8
      ? formatShortDate(series[Math.floor(series.length * 0.66)]?.date ?? "")
      : series.length > 2
        ? formatShortDate(series[Math.floor(series.length / 2)]?.date ?? "")
        : "";
  const lastDate = formatShortDate(series[series.length - 1]?.date ?? "");

  const activePoint =
    activeIndex !== null ? coords[activeIndex] ?? null : null;

  return (
    <div className="w-full min-w-0 space-y-3">
      {/* Interactive Legend, Series Toggles & Table Switcher */}
      {interactive ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => toggleSeries("views")}
              aria-pressed={showViews}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                showViews
                  ? "border-primary/30 bg-primary/5 text-foreground"
                  : "border-border bg-background text-muted-foreground opacity-60"
              )}
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-sm bg-primary/75"
              />
              <span>Total Views</span>
            </button>
            <button
              type="button"
              onClick={() => toggleSeries("unique")}
              aria-pressed={showUnique}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                showUnique
                  ? "border-slate-blue-200 bg-slate-blue-50 text-foreground"
                  : "border-border bg-background text-muted-foreground opacity-60"
              )}
            >
              <span
                aria-hidden="true"
                className="h-0.5 w-3.5 rounded-full bg-slate-blue-700"
              />
              <span>Unique Daily Visitors</span>
            </button>
          </div>

          <div
            role="group"
            aria-label="Chart display mode"
            className="inline-flex items-center rounded-lg border border-border bg-background p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode("chart")}
              aria-pressed={viewMode === "chart"}
              className={cn(
                "inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-[11px] font-semibold transition-colors",
                viewMode === "chart"
                  ? "bg-surface text-primary shadow-subtle"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <BarChart3 className="h-3 w-3" aria-hidden="true" />
              <span>Chart</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-pressed={viewMode === "table"}
              className={cn(
                "inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-[11px] font-semibold transition-colors",
                viewMode === "table"
                  ? "bg-surface text-primary shadow-subtle"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Table2 className="h-3 w-3" aria-hidden="true" />
              <span>Table</span>
            </button>
          </div>
        </div>
      ) : null}

      {viewMode === "table" ? (
        /* Accessible Numeric Table Equivalent */
        <div className="max-h-[300px] overflow-auto rounded-xl border border-border bg-surface">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 bg-background text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-3.5 py-2.5">Date (UTC)</th>
                <th className="px-3.5 py-2.5 text-right">Total Views</th>
                <th className="px-3.5 py-2.5 text-right">Unique Visitors</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/80">
              {[...series].reverse().map((pt) => (
                <tr key={pt.date} className="hover:bg-background/50">
                  <td className="px-3.5 py-2 font-medium text-foreground">
                    {formatFullDate(pt.date)}
                  </td>
                  <td className="px-3.5 py-2 text-right font-semibold text-foreground tabular-nums">
                    {pt.viewsCount.toLocaleString("en-IN")}
                  </td>
                  <td className="px-3.5 py-2 text-right font-medium text-slate-blue-700 tabular-nums">
                    {pt.uniqueViewsCount.toLocaleString("en-IN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* Interactive SVG Chart Surface */
        <div className="relative w-full overflow-hidden rounded-xl border border-border/80 bg-background/45 p-2.5 sm:p-3.5">
          {/* Interactive Tooltip Banner (stays strictly inside container bounds on all screens!) */}
          <div
            aria-live="polite"
            className="mb-2 flex min-h-[28px] flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-surface px-3 py-1.5 text-xs"
          >
            {activePoint ? (
              <>
                <span className="font-semibold text-foreground">
                  {formatFullDate(activePoint.item.date)}
                </span>
                <div className="flex flex-wrap items-center gap-3 tabular-nums">
                  {showViews ? (
                    <span className="font-semibold text-primary">
                      {activePoint.item.viewsCount.toLocaleString("en-IN")} views
                    </span>
                  ) : null}
                  {showUnique ? (
                    <span className="font-semibold text-slate-blue-700">
                      {activePoint.item.uniqueViewsCount.toLocaleString("en-IN")}{" "}
                      unique
                    </span>
                  ) : null}
                </div>
              </>
            ) : (
              <span className="text-[11px] text-muted-foreground">
                {hasActivity
                  ? "Hover, tap, or focus any day on the chart to inspect exact counts."
                  : `0 qualified public views recorded in this${rangeDays ? ` ${rangeDays}-day` : ""} period.`}
              </span>
            )}
          </div>

          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="block h-[215px] w-full sm:h-[260px]"
            preserveAspectRatio="xMidYMid meet"
            role="group"
            aria-label="Daily property views and unique visitor trend chart"
            onMouseLeave={() => setActiveIndex(null)}
          >
            {/* Reference Gridlines (0, 25%, 50%, 75%, 100%) */}
            {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
              const y = paddingTop + innerHeight - fraction * innerHeight;
              const value = Math.round(niceMax * fraction);
              return (
                <g key={fraction}>
                  <line
                    x1={paddingLeft}
                    x2={width - paddingRight}
                    y1={y}
                    y2={y}
                    stroke="#D5D9DD"
                    strokeWidth="1"
                    strokeDasharray={fraction === 0 ? undefined : "3 3"}
                  />
                  <text
                    x={paddingLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="#5A6775"
                  >
                    {value}
                  </text>
                </g>
              );
            })}

            {/* Active Column Vertical Guide */}
            {activePoint ? (
              <line
                x1={activePoint.x}
                x2={activePoint.x}
                y1={paddingTop}
                y2={paddingTop + innerHeight}
                stroke="#6B0F29"
                strokeWidth="1"
                strokeDasharray="3 3"
                strokeOpacity="0.45"
              />
            ) : null}

            {/* Primary Series: Total Views Bars — Burgundy Prime #6B0F29 */}
            {showViews
              ? coords.map((pt) => {
                  const barH = (pt.item.viewsCount / niceMax) * innerHeight;
                  const x = pt.x - barWidth / 2;
                  const y = paddingTop + innerHeight - barH;
                  const isActive = activeIndex === pt.idx;
                  return (
                    <rect
                      key={`bar-${pt.item.date}`}
                      x={x}
                      y={y}
                      width={barWidth}
                      height={Math.max(pt.item.viewsCount > 0 ? 4 : 0, barH)}
                      rx={4}
                      fill="#6B0F29"
                      fillOpacity={isActive ? "0.92" : "0.62"}
                    />
                  );
                })
              : null}

            {/* Secondary Series: Unique Visitors Line — Slate Blue #2F4A64 */}
            {showUnique && series.length > 1 ? (
              <polyline
                fill="none"
                stroke="#2F4A64"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={uniqueLinePoints}
              />
            ) : null}

            {/* Unique Visitor Nodes */}
            {showUnique
              ? coords.map((pt) => {
                  const isActive = activeIndex === pt.idx;
                  return (
                    <circle
                      key={`dot-${pt.item.date}`}
                      cx={pt.x}
                      cy={pt.uniqueY}
                      r={isActive ? 5 : series.length <= 16 ? 3.5 : 2.2}
                      fill={isActive ? "#2F4A64" : "#FFFFFF"}
                      stroke="#2F4A64"
                      strokeWidth="2"
                    />
                  );
                })
              : null}

            {/* Keyboard & Pointer Accessible Hit Columns */}
            {coords.map((pt) => {
              const hitW = Math.max(
                14,
                series.length > 1 ? stepX : innerWidth
              );
              return (
                <rect
                  key={`hit-${pt.item.date}`}
                  x={pt.x - hitW / 2}
                  y={paddingTop}
                  width={hitW}
                  height={innerHeight}
                  fill="transparent"
                  tabIndex={0}
                  role="button"
                  aria-label={`${formatFullDate(pt.item.date)}: ${pt.item.viewsCount} views, ${pt.item.uniqueViewsCount} unique visitors`}
                  className="cursor-pointer focus:outline-none"
                  onMouseEnter={() => setActiveIndex(pt.idx)}
                  onFocus={() => setActiveIndex(pt.idx)}
                  onClick={() =>
                    setActiveIndex((prev) => (prev === pt.idx ? null : pt.idx))
                  }
                />
              );
            })}

            {/* Date Ticks */}
            <text x={paddingLeft} y={height - 8} fontSize="11" fill="#5A6775">
              {firstDate}
            </text>
            {q1Date && q1Date !== firstDate && q1Date !== lastDate ? (
              <text
                x={paddingLeft + innerWidth * 0.33}
                y={height - 8}
                textAnchor="middle"
                fontSize="11"
                fill="#5A6775"
              >
                {q1Date}
              </text>
            ) : null}
            {q2Date &&
            q2Date !== firstDate &&
            q2Date !== q1Date &&
            q2Date !== lastDate ? (
              <text
                x={paddingLeft + innerWidth * (series.length >= 8 ? 0.66 : 0.5)}
                y={height - 8}
                textAnchor="middle"
                fontSize="11"
                fill="#5A6775"
              >
                {q2Date}
              </text>
            ) : null}
            {lastDate && lastDate !== firstDate ? (
              <text
                x={width - paddingRight}
                y={height - 8}
                textAnchor="end"
                fontSize="11"
                fill="#5A6775"
              >
                {lastDate}
              </text>
            ) : null}
          </svg>
        </div>
      )}

      {/* Honest Freshness & Deduplication Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span>
          Daily buckets in UTC · 15-minute visitor deduplication · Excludes owner previews &amp; bots
        </span>
        {!interactive ? (
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-primary/75" aria-hidden="true" />
              Total views
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-slate-blue-700" aria-hidden="true" />
              Unique visitors
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
