"use client";

import * as React from "react";
import type { DailyAnalyticsPoint } from "@/modules/properties/analytics-service";

export interface OwnerAnalyticsChartProps {
  series: DailyAnalyticsPoint[];
  height?: number;
}

export function OwnerAnalyticsChart({
  series,
  height = 200,
}: OwnerAnalyticsChartProps) {
  if (!series.length) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-border bg-background/50 text-sm text-muted-foreground">
        No recorded public property visits in this period yet.
      </div>
    );
  }

  const maxViews = Math.max(1, ...series.map((d) => d.viewsCount));
  const width = 680;
  const paddingX = 24;
  const paddingTop = 18;
  const paddingBottom = 28;
  const innerWidth = width - paddingX * 2;
  const innerHeight = height - paddingTop - paddingBottom;
  const stepX = series.length > 1 ? innerWidth / (series.length - 1) : 0;
  const barWidth = Math.max(4, Math.min(20, innerWidth / Math.max(series.length * 1.6, 1)));

  const linePoints = series
    .map((item, idx) => {
      const x = paddingX + (series.length > 1 ? idx * stepX : innerWidth / 2);
      const y = paddingTop + innerHeight - (item.uniqueViewsCount / maxViews) * innerHeight;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const firstDate = series[0]?.date ?? "";
  const midDate = series[Math.floor(series.length / 2)]?.date ?? "";
  const lastDate = series[series.length - 1]?.date ?? "";

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-52 w-full min-w-[440px]"
          role="img"
          aria-label="Daily property views and unique visitor trend chart"
        >
          {[0, 0.5, 1].map((fraction) => {
            const y = paddingTop + innerHeight - fraction * innerHeight;
            const value = Math.round(maxViews * fraction);
            return (
              <g key={fraction}>
                <line
                  x1={paddingX}
                  x2={width - paddingX}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  className="text-border"
                  strokeDasharray="3 3"
                />
                <text
                  x={4}
                  y={y + 4}
                  fontSize="10"
                  fill="currentColor"
                  className="text-muted-foreground"
                >
                  {value}
                </text>
              </g>
            );
          })}

          {series.map((item, idx) => {
            const centerX = paddingX + (series.length > 1 ? idx * stepX : innerWidth / 2);
            const barH = (item.viewsCount / maxViews) * innerHeight;
            const x = centerX - barWidth / 2;
            const y = paddingTop + innerHeight - barH;
            return (
              <g key={item.date}>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(item.viewsCount > 0 ? 3 : 0, barH)}
                  rx={3}
                  className="fill-accent/25 transition-colors hover:fill-accent/45"
                >
                  <title>{`${item.date}: ${item.viewsCount} total views, ${item.uniqueViewsCount} unique visitors`}</title>
                </rect>
              </g>
            );
          })}

          {series.length > 1 ? (
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              className="text-accent"
              points={linePoints}
            />
          ) : null}

          <text x={paddingX} y={height - 6} fontSize="10" fill="currentColor" className="text-muted-foreground">
            {firstDate}
          </text>
          {midDate && midDate !== firstDate ? (
            <text
              x={width / 2}
              y={height - 6}
              textAnchor="middle"
              fontSize="10"
              fill="currentColor"
              className="text-muted-foreground"
            >
              {midDate}
            </text>
          ) : null}
          <text
            x={width - paddingX}
            y={height - 6}
            textAnchor="end"
            fontSize="10"
            fill="currentColor"
            className="text-muted-foreground"
          >
            {lastDate}
          </text>
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-accent/30" />
          Total public views
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full bg-accent" />
          Unique daily visitors
        </span>
      </div>
    </div>
  );
}
