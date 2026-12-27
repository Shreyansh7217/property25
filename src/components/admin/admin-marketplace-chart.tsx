"use client";

import * as React from "react";
import { BarChart3, Table2 } from "lucide-react";
import { AdminEmptyPanel } from "@/components/admin/admin-enterprise-primitives";
import type { ExecutiveGrowthBucket } from "@/modules/admin/executive-overview-service";
import { cn } from "@/lib/utils/cn";

export interface AdminMarketplaceGrowthChartProps {
  buckets: readonly ExecutiveGrowthBucket[];
  hasObservedActivity: boolean;
  periodLabel: string;
  showUsersSeries?: boolean;
}

/**
 * Pure-React SVG Executive Marketplace Activity Chart
 * - Burgundy Prime (#6B0F29): New Property Listings
 * - Slate Blue (#2F4A64): Buyer Enquiries
 * - Emerald (#047857): New Registered Users (when authorized)
 * - Straight line segments only (never uses smooth splines that imply unobserved values)
 * - Includes an accessible tabular data view toggle (WCAG 2.2 AA compliance)
 */
export function AdminMarketplaceGrowthChart({
  buckets,
  hasObservedActivity,
  periodLabel,
  showUsersSeries = true,
}: AdminMarketplaceGrowthChartProps) {
  const [viewMode, setViewMode] = React.useState<"chart" | "table">("chart");
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);
  const plotRef = React.useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = React.useState(760);

  // Draw at the real width, so axis text keeps its size on a phone.
  React.useEffect(() => {
    const node = plotRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry?.contentRect.width ?? 0);
      if (next > 0) setWidth(next);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [viewMode]);

  if (!hasObservedActivity || buckets.length === 0) {
    return (
      <AdminEmptyPanel
        icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
        title={`No marketplace activity recorded in ${periodLabel.toLowerCase()}`}
        description="New properties, enquiries and sign-ups in this period will appear here."
      />
    );
  }

  const maxVal = Math.max(
    4,
    ...buckets.flatMap((b) => [
      b.properties,
      b.enquiries,
      showUsersSeries ? b.users : 0,
    ])
  );
  // Round up cleanly to nice grid steps
  const yStep = Math.max(1, Math.ceil(maxVal / 4));
  const yMax = yStep * 4;
  const yTicks = [0, yStep, yStep * 2, yStep * 3, yMax];

  const height = 286;
  const padLeft = 40;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 38;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const getX = (idx: number) =>
    buckets.length <= 1
      ? padLeft + innerW / 2
      : padLeft + (idx / (buckets.length - 1)) * innerW;

  const getY = (val: number) => padTop + innerH - (val / yMax) * innerH;

  const buildPolyline = (getter: (b: ExecutiveGrowthBucket) => number) =>
    buckets.map((b, idx) => `${getX(idx).toFixed(1)},${getY(getter(b)).toFixed(1)}`).join(" ");

  const buildAreaPath = (getter: (b: ExecutiveGrowthBucket) => number) => {
    const firstX = getX(0).toFixed(1);
    const lastX = getX(buckets.length - 1).toFixed(1);
    const baseY = (padTop + innerH).toFixed(1);
    const pts = buckets
      .map((b, idx) => `L ${getX(idx).toFixed(1)} ${getY(getter(b)).toFixed(1)}`)
      .join(" ");
    return `M ${firstX} ${baseY} ${pts} L ${lastX} ${baseY} Z`;
  };

  const labelEvery = Math.max(1, Math.ceil(buckets.length / Math.max(1, Math.floor(innerW / 64))));
  const activeBucket = hoveredIdx !== null ? buckets[hoveredIdx] ?? null : null;

  return (
    <div className="space-y-4">
      {/* Legend + Accessible View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-p25-neutral-800">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#6B0F29]" aria-hidden="true" />
            <span>New Properties</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2F4A64]" aria-hidden="true" />
            <span>Buyer Enquiries</span>
          </span>
          {showUsersSeries ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#047857]" aria-hidden="true" />
              <span>User Registrations</span>
            </span>
          ) : null}
        </div>

        <div
          role="group"
          aria-label="Chart display mode"
          className="inline-flex rounded-lg border border-p25-neutral-200 bg-ivory-50 p-0.5"
        >
          <button
            type="button"
            aria-pressed={viewMode === "chart"}
            onClick={() => setViewMode("chart")}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-semibold transition-colors",
              viewMode === "chart"
                ? "bg-surface text-burgundy-700 shadow-subtle"
                : "text-slate-blue-700 hover:text-p25-neutral-900"
            )}
          >
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Chart</span>
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "table"}
            onClick={() => setViewMode("table")}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-semibold transition-colors",
              viewMode === "table"
                ? "bg-surface text-burgundy-700 shadow-subtle"
                : "text-slate-blue-700 hover:text-p25-neutral-900"
            )}
          >
            <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Data Table</span>
          </button>
        </div>
      </div>

      {viewMode === "table" ? (
        <div className="overflow-x-auto rounded-lg border border-p25-neutral-200">
          <table className="w-full min-w-[420px] border-collapse text-left text-xs">
            <caption className="sr-only">
              Observed marketplace activity counts for {periodLabel}
            </caption>
            <thead className="border-b border-p25-neutral-200 bg-ivory-50 text-[11px] font-bold uppercase tracking-wider text-slate-blue-700">
              <tr>
                <th scope="col" className="px-3.5 py-2.5">
                  Interval (IST)
                </th>
                <th scope="col" className="px-3.5 py-2.5 text-right">
                  Properties
                </th>
                <th scope="col" className="px-3.5 py-2.5 text-right">
                  Enquiries
                </th>
                {showUsersSeries ? (
                  <th scope="col" className="px-3.5 py-2.5 text-right">
                    Users
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-p25-neutral-100">
              {buckets.map((bucket) => (
                <tr key={bucket.bucketKey} className="hover:bg-ivory-50/50">
                  <td className="px-3.5 py-2 font-medium text-p25-neutral-900">
                    {bucket.label}
                  </td>
                  <td className="px-3.5 py-2 text-right font-semibold text-burgundy-700 tabular-nums">
                    {bucket.properties.toLocaleString("en-IN")}
                  </td>
                  <td className="px-3.5 py-2 text-right font-semibold text-slate-blue-700 tabular-nums">
                    {bucket.enquiries.toLocaleString("en-IN")}
                  </td>
                  {showUsersSeries ? (
                    <td className="px-3.5 py-2 text-right font-semibold text-emerald-700 tabular-nums">
                      {bucket.users.toLocaleString("en-IN")}
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={plotRef} className="relative">
          {/* Interactive Hover Readout Strip */}
          <div className="mb-2 flex min-h-[28px] flex-wrap items-center justify-between gap-2 rounded-lg border border-p25-neutral-200/80 bg-ivory-50/70 px-3 py-1 text-[11px] text-slate-blue-700">
            {activeBucket ? (
              <>
                <span className="font-bold text-p25-neutral-900">
                  {activeBucket.label} (IST)
                </span>
                <div className="flex flex-wrap items-center gap-3 tabular-nums">
                  <span className="font-semibold text-burgundy-700">
                    Properties: {activeBucket.properties}
                  </span>
                  <span className="font-semibold text-slate-blue-700">
                    Enquiries: {activeBucket.enquiries}
                  </span>
                  {showUsersSeries ? (
                    <span className="font-semibold text-emerald-700">
                      Users: {activeBucket.users}
                    </span>
                  ) : null}
                </div>
              </>
            ) : (
              <span>
                <strong>{periodLabel}</strong>. Point at or tap the chart for exact numbers.
              </span>
            )}
          </div>

          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="group"
            aria-label={`Marketplace activity chart showing properties, enquiries${
              showUsersSeries ? ", and user registrations" : ""
            } for ${periodLabel}`}
            className="h-[286px] w-full select-none"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id="p25AdminBurgundyArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6B0F29" stopOpacity="0.16" />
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
                    strokeDasharray={tick === 0 ? undefined : "3 4"}
                    strokeWidth={1}
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize={11}
                    fill="#2F4A64"
                    className="tabular-nums"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Restrained Burgundy Prime Fill under New Properties */}
            <path d={buildAreaPath((b) => b.properties)} fill="url(#p25AdminBurgundyArea)" />

            {/* Straight Line Series (Honest observed intervals) */}
            {showUsersSeries ? (
              <polyline
                fill="none"
                stroke="#047857"
                strokeWidth={2}
                strokeDasharray="4 3"
                points={buildPolyline((b) => b.users)}
              />
            ) : null}
            <polyline
              fill="none"
              stroke="#2F4A64"
              strokeWidth={2.25}
              points={buildPolyline((b) => b.enquiries)}
            />
            <polyline
              fill="none"
              stroke="#6B0F29"
              strokeWidth={2.5}
              points={buildPolyline((b) => b.properties)}
            />

            {/* Hover Crosshair & Data Points */}
            {buckets.map((bucket, idx) => {
              const cx = getX(idx);
              const isActive = hoveredIdx === idx;
              const hitW = innerW / Math.max(1, buckets.length);
              return (
                <g key={bucket.bucketKey}>
                  {isActive ? (
                    <line
                      x1={cx}
                      y1={padTop}
                      x2={cx}
                      y2={padTop + innerH}
                      stroke="#6B0F29"
                      strokeOpacity={0.35}
                      strokeWidth={1.5}
                    />
                  ) : null}

                  <circle
                    cx={cx}
                    cy={getY(bucket.properties)}
                    r={isActive ? 5 : 3.2}
                    fill="#6B0F29"
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                  <circle
                    cx={cx}
                    cy={getY(bucket.enquiries)}
                    r={isActive ? 4.5 : 3}
                    fill="#2F4A64"
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                  {showUsersSeries ? (
                    <circle
                      cx={cx}
                      cy={getY(bucket.users)}
                      r={isActive ? 4 : 2.5}
                      fill="#047857"
                      stroke="#FFFFFF"
                      strokeWidth={1.25}
                    />
                  ) : null}

                  {/* X-Axis Label */}
                  {(buckets.length - 1 - idx) % labelEvery === 0 ? (
                  <text
                    x={cx}
                    y={height - 12}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={isActive ? 700 : 500}
                    fill={isActive ? "#6B0F29" : "#2F4A64"}
                  >
                    {bucket.label}
                  </text>
                  ) : null}

                  {/* Invisible Interactive Hover/Focus Band */}
                  <rect
                    x={cx - hitW / 2}
                    y={padTop}
                    width={hitW}
                    height={innerH + padBottom}
                    fill="transparent"
                    tabIndex={0}
                    role="button"
                    aria-label={`${bucket.label}: ${bucket.properties} properties, ${bucket.enquiries} enquiries${
                      showUsersSeries ? `, ${bucket.users} users` : ""
                    }`}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onFocus={() => setHoveredIdx(idx)}
                    onBlur={() => setHoveredIdx(null)}
                    className="cursor-pointer focus:outline-none"
                  />
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}
