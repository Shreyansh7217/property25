"use client";

import * as React from "react";
import {
  formatIndianCompactInr,
  formatInrExact,
} from "@/lib/calculators/financial-formatters";

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
  sublabel?: string;
}

/**
 * Accessible SVG Financial Donut Chart (Phase 09, 30, 44)
 * - Communicates values with color + exact INR + percentage text (never color alone).
 * - Zero heavy external chart runtime overhead.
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
  const validSegments = segments.filter((s) => Number.isFinite(s.value) && s.value > 0);
  const total = validSegments.reduce((sum, s) => sum + s.value, 0);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulativeFraction = 0;

  const ariaSummary =
    total > 0
      ? `${title}: ${validSegments
          .map((s) => `${s.label} ${formatInrExact(s.value)} (${Math.round((s.value / total) * 1000) / 10}%)`)
          .join(", ")}.`
      : `${title}: No positive values to visualize.`;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative h-40 w-40 shrink-0">
        <svg
          viewBox="0 0 144 144"
          role="img"
          aria-label={ariaSummary}
          className="h-full w-full -rotate-90"
        >
          <circle
            cx="72"
            cy="72"
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="16"
          />
          {total > 0
            ? validSegments.map((seg) => {
                const fraction = seg.value / total;
                const dashLen = fraction * circumference;
                const dashOffset = -cumulativeFraction * circumference;
                cumulativeFraction += fraction;
                return (
                  <circle
                    key={seg.label}
                    cx="72"
                    cy="72"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="16"
                    strokeDasharray={`${dashLen} ${circumference}`}
                    strokeDashoffset={dashOffset}
                  />
                );
              })
            : null}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {centerLabel}
          </span>
          <span className="mt-0.5 font-display text-sm font-bold text-primary">
            {centerValue}
          </span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2.5">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 1000) / 10 : 0;
          return (
            <div
              key={seg.label}
              className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-section/60 px-3.5 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="h-3 w-3 shrink-0 rounded-sm"
                  style={{ backgroundColor: seg.color }}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-primary">{seg.label}</p>
                  {seg.sublabel ? (
                    <p className="truncate text-[11px] text-muted-foreground">
                      {seg.sublabel}
                    </p>
                  ) : null}
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-display text-xs font-bold text-primary sm:text-sm">
                  {formatInrExact(seg.value)}
                </p>
                <p className="text-[11px] font-medium text-muted-foreground">{pct}%</p>
              </div>
            </div>
          );
        })}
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
 * Remaining Loan Balance Curve (SVG + Responsive Accessible Summary)
 * Optionally overlays a Before vs After Prepayment curve.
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
  if (points.length === 0) return null;

  const maxBalance = Math.max(
    1,
    ...points.map((p) => Math.max(p.baselineBalance, p.comparisonBalance ?? 0))
  );
  const maxYear = Math.max(1, points[points.length - 1]!.year);

  const width = 560;
  const height = 200;
  const padL = 62;
  const padR = 16;
  const padT = 16;
  const padB = 28;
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

  const hasComparison = points.some((p) => p.comparisonBalance !== undefined && p.comparisonBalance !== null);
  const comparisonPath = hasComparison
    ? points
        .filter((p) => p.comparisonBalance !== undefined && p.comparisonBalance !== null)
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

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">{title}</p>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#6B1D2F]" aria-hidden="true" />
            <span>{baselineLabel}</span>
          </span>
          {hasComparison && comparisonLabel ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" aria-hidden="true" />
              <span>{comparisonLabel}</span>
            </span>
          ) : null}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-section/40 p-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${title} declining from ${formatIndianCompactInr(maxBalance)} to ₹0 over ${maxYear} years`}
          className="h-44 w-full min-w-[300px]"
        >
          {yTicks.map((tick) => (
            <g key={tick.val}>
              <line
                x1={padL}
                y1={tick.y}
                x2={width - padR}
                y2={tick.y}
                stroke="#E2E8F0"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 8}
                y={tick.y + 4}
                textAnchor="end"
                fill="#64748B"
                fontSize="10"
              >
                {formatIndianCompactInr(tick.val)}
              </text>
            </g>
          ))}

          <path
            d={baselinePath}
            fill="none"
            stroke="#6B1D2F"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {hasComparison && comparisonPath ? (
            <path
              d={comparisonPath}
              fill="none"
              stroke="#2563EB"
              strokeWidth="2.5"
              strokeDasharray="6 3"
              strokeLinejoin="round"
            />
          ) : null}

          <text x={padL} y={height - 6} fill="#64748B" fontSize="10">
            Year 0
          </text>
          <text
            x={padL + plotW / 2}
            y={height - 6}
            textAnchor="middle"
            fill="#64748B"
            fontSize="10"
          >
            Year {Math.round(maxYear / 2)}
          </text>
          <text
            x={width - padR}
            y={height - 6}
            textAnchor="end"
            fill="#64748B"
            fontSize="10"
          >
            Year {maxYear}
          </text>
        </svg>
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
}

/**
 * Clean, responsive horizontal bar visualization for Buying Cost, Rental Cashflow,
 * and Loan Comparison — readable on 320px mobile screens with zero clipping.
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
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">{title}</p>
      <div className="space-y-3">
        {items.map((item) => {
          const widthPct = Math.max(2, Math.min(100, (Math.max(0, item.value) / maxVal) * 100));
          return (
            <div key={item.id} className="space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="font-semibold text-primary">{item.label}</span>
                <span className="font-display font-bold text-primary">
                  {item.displayValue}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-section">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    item.colorClass ?? "bg-accent"
                  }`}
                  style={{ width: `${widthPct}%` }}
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
