"use client";

import * as React from "react";
import {
  formatIndianCompactInr,
  formatInrExact,
} from "@/lib/calculators/financial-formatters";

/**
 * Locked Property25 Financial Chart Palette (Strict Brand Governance)
 * - Primary series: Burgundy Prime (#6B0F29)
 * - Secondary series: Slate Blue (#2F4A64)
 * - Supporting / Tertiary: Deep Slate (#1E2936)
 * - Tracks & Gridlines: Soft Gray (#D5D9DD)
 * - Warm Canvas Accent: Ivory Creme (#F8F4EA)
 */
export const P25_CHART_COLORS = {
  primary: "#6B0F29",
  primaryTint: "rgba(107, 15, 41, 0.09)",
  secondary: "#2F4A64",
  secondaryTint: "rgba(47, 74, 100, 0.12)",
  deepSlate: "#1E2936",
  softGray: "#D5D9DD",
  mutedLabel: "#546373",
  ivory: "#F8F4EA",
} as const;

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
  sublabel?: string;
}

/**
 * Accessible SVG Financial Donut Chart (Property25 Phase 23)
 * - Uses locked Burgundy Prime (#6B0F29) and Slate Blue (#2F4A64) series with Soft Gray (#D5D9DD) track.
 * - Interactive hover/focus segment highlighting updates center readout cleanly with tabular numerals.
 * - Communicates values with color + exact INR + percentage text (never color alone).
 */
export function FinancialDonutChart({
  title,
  centerLabel,
  centerValue,
  segments,
}: {
  title: string;
  centerLabel: string;
  centerValue: string;
  segments: readonly DonutSegment[];
}) {
  const [activeIndex, setActiveIndex] = React.useState<number | null>(null);

  const validSegments = segments.filter((s) => Number.isFinite(s.value) && s.value > 0);
  const total = validSegments.reduce((sum, s) => sum + s.value, 0);

  const radius = 66;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;
  let cumulativeFraction = 0;

  const activeSegment =
    activeIndex !== null && segments[activeIndex] ? segments[activeIndex] : null;
  const activePct =
    activeSegment && total > 0
      ? Math.round((activeSegment.value / total) * 1000) / 10
      : null;

  const ariaSummary =
    total > 0
      ? `${title}: ${validSegments
          .map(
            (s) =>
              `${s.label} ${formatInrExact(s.value)} (${Math.round((s.value / total) * 1000) / 10}%)`
          )
          .join(", ")}.`
      : `${title}: No positive values to visualize.`;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
          {title}
        </p>
        {total > 0 ? (
          <span className="text-[11px] text-muted-foreground">
            Hover or focus breakdown rows to inspect
          </span>
        ) : null}
      </div>

      <div className="flex flex-col items-center gap-5 rounded-xl border border-border/80 bg-warm/35 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="relative h-[176px] w-[176px] shrink-0 sm:h-[196px] sm:w-[196px]">
          <svg
            viewBox="0 0 168 168"
            role="img"
            aria-label={ariaSummary}
            className="h-full w-full -rotate-90"
          >
            <circle
              cx="84"
              cy="84"
              r={radius}
              fill="none"
              stroke={P25_CHART_COLORS.softGray}
              strokeWidth={strokeWidth}
            />
            {total > 0
              ? validSegments.map((seg) => {
                  const origIdx = segments.findIndex((s) => s.label === seg.label);
                  const fraction = seg.value / total;
                  const dashLen = fraction * circumference;
                  const dashOffset = -cumulativeFraction * circumference;
                  cumulativeFraction += fraction;
                  const isDimmed = activeIndex !== null && activeIndex !== origIdx;
                  const isFocused = activeIndex === origIdx;
                  return (
                    <circle
                      key={seg.label}
                      cx="84"
                      cy="84"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isFocused ? strokeWidth + 3 : strokeWidth}
                      strokeDasharray={`${dashLen} ${circumference}`}
                      strokeDashoffset={dashOffset}
                      opacity={isDimmed ? 0.42 : 1}
                      className="cursor-pointer transition-all duration-200 motion-reduce:transition-none"
                      onMouseEnter={() => setActiveIndex(origIdx)}
                      onMouseLeave={() => setActiveIndex(null)}
                    />
                  );
                })
              : null}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {activeSegment ? activeSegment.label : centerLabel}
            </span>
            <span className="mt-0.5 font-display text-base font-bold text-foreground tabular-nums sm:text-lg">
              {activeSegment
                ? formatIndianCompactInr(activeSegment.value)
                : centerValue}
            </span>
            {activePct !== null ? (
              <span className="mt-0.5 text-[11px] font-semibold text-primary tabular-nums">
                {activePct}% share
              </span>
            ) : null}
          </div>
        </div>

        <div className="w-full flex-1 space-y-2.5">
          {segments.map((seg, idx) => {
            const pct = total > 0 ? Math.round((seg.value / total) * 1000) / 10 : 0;
            const isHighlighted = activeIndex === idx;
            return (
              <div
                key={seg.label}
                tabIndex={0}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseLeave={() => setActiveIndex(null)}
                onFocus={() => setActiveIndex(idx)}
                onBlur={() => setActiveIndex(null)}
                className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isHighlighted
                    ? "border-primary/40 bg-surface shadow-subtle"
                    : "border-border/80 bg-surface/90"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="h-3.5 w-3.5 shrink-0 rounded-[4px]"
                    style={{ backgroundColor: seg.color }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground">
                      {seg.label}
                    </p>
                    {seg.sublabel ? (
                      <p className="truncate text-[11px] text-muted-foreground">
                        {seg.sublabel}
                      </p>
                    ) : null}
                  </div>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className="font-display text-xs font-bold text-foreground sm:text-sm">
                    {formatInrExact(seg.value)}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-blue-700">
                    {pct}%
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export interface BalanceCurveSeriesPoint {
  year: number;
  baselineBalance: number;
  comparisonBalance?: number | null;
}

/**
 * Remaining Loan Balance Curve (SVG + Interactive Year Inspection)
 * - Uses Burgundy Prime (#6B0F29) for standard schedule + Slate Blue (#2F4A64) dashed curve for prepayment.
 */
export function LoanBalanceCurveChart({
  title,
  baselineLabel = "Scheduled Balance",
  comparisonLabel,
  points,
}: {
  title: string;
  baselineLabel?: string;
  comparisonLabel?: string;
  points: readonly BalanceCurveSeriesPoint[];
}) {
  const [hoveredYear, setHoveredYear] = React.useState<number | null>(null);

  if (points.length === 0) return null;

  const maxBalance = Math.max(
    1,
    ...points.map((p) => Math.max(p.baselineBalance, p.comparisonBalance ?? 0))
  );
  const maxYear = Math.max(1, points[points.length - 1]!.year);

  const width = 600;
  const height = 220;
  const padL = 68;
  const padR = 18;
  const padT = 18;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const xForYear = (yr: number) => padL + (yr / maxYear) * plotW;
  const yForBal = (bal: number) => padT + plotH - (bal / maxBalance) * plotH;

  const baselinePath = points
    .map(
      (p, idx) =>
        `${idx === 0 ? "M" : "L"} ${xForYear(p.year).toFixed(1)} ${yForBal(
          p.baselineBalance
        ).toFixed(1)}`
    )
    .join(" ");

  const areaPath = `${baselinePath} L ${xForYear(maxYear).toFixed(1)} ${(
    padT + plotH
  ).toFixed(1)} L ${xForYear(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const hasComparison = points.some(
    (p) => p.comparisonBalance !== undefined && p.comparisonBalance !== null
  );
  const comparisonPath = hasComparison
    ? points
        .filter(
          (p) => p.comparisonBalance !== undefined && p.comparisonBalance !== null
        )
        .map(
          (p, idx) =>
            `${idx === 0 ? "M" : "L"} ${xForYear(p.year).toFixed(1)} ${yForBal(
              p.comparisonBalance ?? 0
            ).toFixed(1)}`
        )
        .join(" ")
    : "";

  const yTicks = [0, 0.5, 1].map((frac) => ({
    val: Math.round(maxBalance * frac),
    y: yForBal(maxBalance * frac),
  }));

  const inspectedPoint =
    hoveredYear !== null
      ? points.find((p) => p.year === hoveredYear) ?? null
      : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
            {title}
          </p>
          {inspectedPoint ? (
            <p className="mt-0.5 text-xs font-semibold text-foreground tabular-nums">
              Year {inspectedPoint.year}: {formatInrExact(inspectedPoint.baselineBalance)}
              {hasComparison && inspectedPoint.comparisonBalance !== null && inspectedPoint.comparisonBalance !== undefined
                ? ` · ${comparisonLabel ?? "Prepayment"}: ${formatInrExact(
                    inspectedPoint.comparisonBalance
                  )}`
                : ""}
            </p>
          ) : (
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Declining principal from {formatIndianCompactInr(maxBalance)} to ₹0 over{" "}
              {maxYear} {maxYear === 1 ? "year" : "years"}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: P25_CHART_COLORS.primary }}
              aria-hidden="true"
            />
            <span>{baselineLabel}</span>
          </span>
          {hasComparison && comparisonLabel ? (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: P25_CHART_COLORS.secondary }}
                aria-hidden="true"
              />
              <span>{comparisonLabel}</span>
            </span>
          ) : null}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border/80 bg-warm/25 p-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${title} declining from ${formatIndianCompactInr(maxBalance)} to ₹0 over ${maxYear} years`}
          className="h-48 w-full min-w-[300px]"
          onMouseLeave={() => setHoveredYear(null)}
        >
          {yTicks.map((tick) => (
            <g key={tick.val}>
              <line
                x1={padL}
                y1={tick.y}
                x2={width - padR}
                y2={tick.y}
                stroke={P25_CHART_COLORS.softGray}
                strokeDasharray="3 3"
              />
              <text
                x={padL - 8}
                y={tick.y + 4}
                textAnchor="end"
                fill={P25_CHART_COLORS.mutedLabel}
                fontSize="10"
              >
                {formatIndianCompactInr(tick.val)}
              </text>
            </g>
          ))}

          <path d={areaPath} fill={P25_CHART_COLORS.primaryTint} />

          <path
            d={baselinePath}
            fill="none"
            stroke={P25_CHART_COLORS.primary}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {hasComparison && comparisonPath ? (
            <path
              d={comparisonPath}
              fill="none"
              stroke={P25_CHART_COLORS.secondary}
              strokeWidth="2.5"
              strokeDasharray="6 3"
              strokeLinejoin="round"
            />
          ) : null}

          {inspectedPoint ? (
            <>
              <line
                x1={xForYear(inspectedPoint.year)}
                y1={padT}
                x2={xForYear(inspectedPoint.year)}
                y2={padT + plotH}
                stroke={P25_CHART_COLORS.softGray}
                strokeWidth="1.5"
              />
              <circle
                cx={xForYear(inspectedPoint.year)}
                cy={yForBal(inspectedPoint.baselineBalance)}
                r="4.5"
                fill={P25_CHART_COLORS.primary}
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              {hasComparison &&
              inspectedPoint.comparisonBalance !== null &&
              inspectedPoint.comparisonBalance !== undefined ? (
                <circle
                  cx={xForYear(inspectedPoint.year)}
                  cy={yForBal(inspectedPoint.comparisonBalance)}
                  r="4.5"
                  fill={P25_CHART_COLORS.secondary}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              ) : null}
            </>
          ) : null}

          {/* Invisible interactive hit columns per year */}
          {points.map((pt) => {
            const x = xForYear(pt.year);
            const sliceW = Math.max(8, plotW / Math.max(1, points.length - 1));
            return (
              <rect
                key={pt.year}
                x={Math.max(padL, x - sliceW / 2)}
                y={padT}
                width={sliceW}
                height={plotH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoveredYear(pt.year)}
              />
            );
          })}

          <text x={padL} y={height - 6} fill={P25_CHART_COLORS.mutedLabel} fontSize="10">
            Year 0
          </text>
          <text
            x={padL + plotW / 2}
            y={height - 6}
            textAnchor="middle"
            fill={P25_CHART_COLORS.mutedLabel}
            fontSize="10"
          >
            Year {Math.round(maxYear / 2)}
          </text>
          <text
            x={width - padR}
            y={height - 6}
            textAnchor="end"
            fill={P25_CHART_COLORS.mutedLabel}
            fontSize="10"
          >
            Year {maxYear}
          </text>
        </svg>
      </div>
    </div>
  );
}

export interface AnnualBreakdownPoint {
  year: number;
  label: string;
  principalPaidInr: number;
  interestPaidInr: number;
  closingBalanceInr: number;
}

/**
 * Annual Principal vs Interest Stacked Bar Visualization (Prompt 23 Section 21)
 * - Burgundy Prime (#6B0F29) = Principal Repaid
 * - Slate Blue (#2F4A64) = Interest Paid
 */
export function AnnualPrincipalInterestChart({
  title = "Annual Principal vs Interest Payment Breakdown",
  rows,
}: {
  title?: string;
  rows: readonly AnnualBreakdownPoint[];
}) {
  const [selectedYear, setSelectedYear] = React.useState<number | null>(null);

  if (rows.length === 0) return null;

  const maxAnnualTotal = Math.max(
    1,
    ...rows.map((r) => r.principalPaidInr + r.interestPaidInr)
  );
  const activeRow =
    selectedYear !== null ? rows.find((r) => r.year === selectedYear) ?? null : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
            {title}
          </p>
          {activeRow ? (
            <p className="mt-0.5 text-xs font-semibold text-foreground tabular-nums">
              {activeRow.label}: Principal {formatInrExact(activeRow.principalPaidInr)} ·
              Interest {formatInrExact(activeRow.interestPaidInr)} · Balance{" "}
              {formatIndianCompactInr(activeRow.closingBalanceInr)}
            </p>
          ) : (
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Hover or tap any year bar to inspect annual principal and interest allocation
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-[3px]"
              style={{ backgroundColor: P25_CHART_COLORS.primary }}
              aria-hidden="true"
            />
            <span>Principal Paid</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-[3px]"
              style={{ backgroundColor: P25_CHART_COLORS.secondary }}
              aria-hidden="true"
            />
            <span>Interest Paid</span>
          </span>
        </div>
      </div>

      <div
        role="img"
        aria-label={`${title} across ${rows.length} years showing early-year interest weighting transitioning to principal repayment`}
        className="overflow-x-auto rounded-xl border border-border/80 bg-warm/25 p-4"
      >
        <div className="flex h-40 min-w-[320px] items-end gap-1.5 sm:gap-2">
          {rows.map((r) => {
            const total = r.principalPaidInr + r.interestPaidInr;
            const totalHeightPct = Math.max(8, (total / maxAnnualTotal) * 100);
            const principalPct = total > 0 ? (r.principalPaidInr / total) * 100 : 100;
            const interestPct = Math.max(0, 100 - principalPct);
            const isSelected = selectedYear === r.year;

            return (
              <button
                key={r.year}
                type="button"
                onMouseEnter={() => setSelectedYear(r.year)}
                onFocus={() => setSelectedYear(r.year)}
                onClick={() =>
                  setSelectedYear((prev) => (prev === r.year ? null : r.year))
                }
                aria-label={`${r.label}: Principal ${formatInrExact(r.principalPaidInr)}, Interest ${formatInrExact(r.interestPaidInr)}`}
                className="group flex h-full min-w-[14px] flex-1 flex-col items-center justify-end gap-1 focus-visible:outline-none"
              >
                <div
                  className={`flex w-full flex-col justify-end overflow-hidden rounded-t-[4px] transition-all duration-150 ${
                    isSelected ? "ring-2 ring-primary ring-offset-1" : "opacity-90 group-hover:opacity-100"
                  }`}
                  style={{ height: `${totalHeightPct}%` }}
                >
                  {interestPct > 0 ? (
                    <div
                      style={{
                        height: `${interestPct}%`,
                        backgroundColor: P25_CHART_COLORS.secondary,
                      }}
                    />
                  ) : null}
                  <div
                    style={{
                      height: `${principalPct}%`,
                      backgroundColor: P25_CHART_COLORS.primary,
                    }}
                  />
                </div>
                <span className="text-[10px] font-medium text-muted-foreground tabular-nums">
                  {rows.length <= 15 || r.year === 1 || r.year % 5 === 0 || r.year === rows.length
                    ? `Y${r.year}`
                    : ""}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export interface HorizontalBarItem {
  id: string;
  label: string;
  value: number;
  displayValue: string;
  sublabel?: string;
  colorClass?: string;
  colorHex?: string;
}

/**
 * Clean, responsive horizontal bar visualization for Buying Cost, Rental Cashflow,
 * Down Payment Split, and Loan Comparison — readable on 320px mobile screens with zero clipping.
 */
export function HorizontalComparisonBars({
  title,
  items,
}: {
  title: string;
  items: readonly HorizontalBarItem[];
}) {
  const maxVal = Math.max(1, ...items.map((i) => Math.max(0, i.value)));

  return (
    <div className="space-y-3" aria-label={title}>
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
        {title}
      </p>
      <div className="space-y-3">
        {items.map((item, idx) => {
          const widthPct = Math.max(
            2,
            Math.min(100, (Math.max(0, item.value) / maxVal) * 100)
          );
          const fallbackColor =
            idx === 0
              ? P25_CHART_COLORS.primary
              : idx === 1
                ? P25_CHART_COLORS.secondary
                : P25_CHART_COLORS.deepSlate;
          return (
            <div key={item.id} className="space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="font-semibold text-foreground">{item.label}</span>
                <span className="font-display font-bold text-foreground tabular-nums">
                  {item.displayValue}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-border/60">
                <div
                  className={`h-full rounded-full transition-all duration-200 motion-reduce:transition-none ${
                    item.colorHex ? "" : item.colorClass ?? ""
                  }`}
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: item.colorHex ?? (!item.colorClass ? fallbackColor : undefined),
                  }}
                />
              </div>
              {item.sublabel ? (
                <p className="text-[11px] text-muted-foreground">{item.sublabel}</p>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
