"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Building2,
  Home,
  Info,
  KeyRound,
  Layers,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import {
  formatIndianPrice,
  formatPricePerSqft,
} from "@/lib/utils/format";
import type {
  LocalityInventorySnapshotDto,
  LocalityMarketIntelligenceDto,
  PriceTrendPointDto,
} from "@/lib/locality/intelligence-engine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

/**
 * Compact Architectural Property Inventory Snapshot (UI-14 Phase 09)
 */
export function LocalityInventorySnapshot({
  localityName,
  cityName,
  citySlug,
  inventory,
}: {
  localityName: string;
  cityName: string;
  citySlug: string;
  inventory: LocalityInventorySnapshotDto;
}) {
  if (inventory.totalActive === 0) {
    return (
      <section id="inventory-snapshot" className="scroll-mt-32">
        <Card className="border-border bg-surface shadow-subtle">
          <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-accent">
                Published Property Inventory
              </p>
              <h2 className="font-display text-lg font-bold text-foreground">
                No published properties are currently available in this locality.
              </h2>
              <p className="text-xs text-muted-foreground">
                Only active, approved public listings in {localityName} are counted — draft
                and demo listings are excluded.
              </p>
            </div>
            <Button asChild variant="accent" size="sm" className="w-fit shrink-0 gap-1.5">
              <Link href={`/cities/${encodeURIComponent(citySlug)}`}>
                <span>Explore {cityName} Inventory</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </section>
    );
  }

  const statBlocks: Array<{ label: string; value: number; icon: React.ReactNode }> = [
    {
      label: "Active Published",
      value: inventory.totalActive,
      icon: <Building2 className="h-4 w-4 text-accent" aria-hidden="true" />,
    },
    {
      label: "For Sale",
      value: inventory.forSaleCount,
      icon: <Home className="h-4 w-4 text-accent" aria-hidden="true" />,
    },
    {
      label: "For Rent / Lease",
      value: inventory.forRentCount,
      icon: <KeyRound className="h-4 w-4 text-accent" aria-hidden="true" />,
    },
  ];

  if (inventory.apartmentsCount > 0) {
    statBlocks.push({
      label: "Apartments",
      value: inventory.apartmentsCount,
      icon: <Layers className="h-4 w-4 text-accent" aria-hidden="true" />,
    });
  }
  if (inventory.villasAndHousesCount > 0) {
    statBlocks.push({
      label: "Villas & Houses",
      value: inventory.villasAndHousesCount,
      icon: <Home className="h-4 w-4 text-accent" aria-hidden="true" />,
    });
  }
  if (inventory.plotsAndLandCount > 0) {
    statBlocks.push({
      label: "Plots & Land",
      value: inventory.plotsAndLandCount,
      icon: <Layers className="h-4 w-4 text-accent" aria-hidden="true" />,
    });
  }
  if (inventory.commercialCount > 0) {
    statBlocks.push({
      label: "Commercial",
      value: inventory.commercialCount,
      icon: <Building2 className="h-4 w-4 text-accent" aria-hidden="true" />,
    });
  }
  if (inventory.pgColivingCount > 0) {
    statBlocks.push({
      label: "PG / Co-living",
      value: inventory.pgColivingCount,
      icon: <KeyRound className="h-4 w-4 text-accent" aria-hidden="true" />,
    });
  }

  return (
    <section id="inventory-snapshot" className="scroll-mt-32 space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {statBlocks.slice(0, 6).map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-border bg-surface p-4 shadow-subtle"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {stat.label}
              </span>
              {stat.icon}
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-primary tabular-nums">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {inventory.propertyTypeBreakdown.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground">
            Available Categories in {localityName}:
          </span>
          {inventory.propertyTypeBreakdown.map((item) => (
            <Link
              key={item.propertyType}
              href={item.href}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-primary shadow-subtle transition hover:border-accent/40 hover:text-accent"
            >
              <span>{item.label}</span>
              <span className="rounded-full bg-section px-1.5 py-0.5 text-[10px] text-muted-foreground">
                {item.count}
              </span>
            </Link>
          ))}
        </div>
      ) : null}
    </section>
  );
}

/**
 * Reusable Accessible SVG Price Trend Chart (UI-14 Phases 14 & 44)
 * Renders ONLY when >= 2 verified historical monthly points exist; displays honest empty state otherwise.
 */
export function LocalityPriceTrendChart({
  localityName,
  points,
  unavailableReason,
}: {
  localityName: string;
  points: readonly PriceTrendPointDto[];
  unavailableReason: string;
}) {
  const [selectedIdx, setSelectedIdx] = React.useState(
    Math.max(0, points.length - 1)
  );

  if (points.length < 2) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-section/60 p-5 text-xs text-muted-foreground">
        <div className="flex items-center gap-2 font-semibold text-primary">
          <TrendingUp className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>Historical Asking Price Trends — {localityName}</span>
        </div>
        <p className="mt-1.5 leading-relaxed">{unavailableReason}</p>
      </div>
    );
  }

  const values = points.map((p) => p.medianPricePerSqft);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = Math.max(1, maxVal - minVal);
  const svgWidth = 560;
  const svgHeight = 190;
  const padX = 42;
  const padY = 24;

  const coords = points.map((pt, idx) => {
    const x =
      padX +
      (idx / Math.max(1, points.length - 1)) * (svgWidth - padX * 2);
    const y =
      svgHeight -
      padY -
      ((pt.medianPricePerSqft - minVal) / span) * (svgHeight - padY * 2);
    return { pt, x, y, idx };
  });

  const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const activePoint = coords[selectedIdx] ?? coords[coords.length - 1]!;

  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-display text-sm font-bold text-primary">
            Historical Median Asking Rate ({activePoint.pt.areaBasisLabel})
          </p>
          <p className="text-[11px] text-muted-foreground">
            {activePoint.pt.periodLabel}:{" "}
            <strong className="text-primary">
              {formatPricePerSqft(activePoint.pt.medianPricePerSqft)}
            </strong>{" "}
            ({activePoint.pt.sampleCount} listings observed)
          </p>
        </div>
        <Badge variant="outline" className="text-[10px]">
          Historical Listing Data
        </Badge>
      </div>

      {/* Responsive SVG Line Chart */}
      <div className="hidden sm:block">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="img"
          aria-label={`Historical asking rate chart for ${localityName} from ${points[0]!.periodLabel} to ${points[points.length - 1]!.periodLabel}`}
          className="h-48 w-full overflow-visible"
        >
          <line
            x1={padX}
            y1={svgHeight - padY}
            x2={svgWidth - padX}
            y2={svgHeight - padY}
            stroke="#E2E8F0"
            strokeWidth="1"
          />
          <polyline
            fill="none"
            stroke="#2563EB"
            strokeWidth="2.5"
            points={polyline}
          />
          {coords.map(({ pt, x, y, idx }) => (
            <g key={pt.periodIso}>
              <circle
                cx={x}
                cy={y}
                r={idx === selectedIdx ? 5.5 : 4}
                fill={idx === selectedIdx ? "#6B1D2F" : "#D4AF37"}
                stroke="#FFFFFF"
                strokeWidth="2"
                className="cursor-pointer"
                onClick={() => setSelectedIdx(idx)}
              />
              <text
                x={x}
                y={svgHeight - 6}
                textAnchor="middle"
                className="fill-slate-500 text-[10px]"
              >
                {pt.periodLabel}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* Mobile & Accessible Summarized Data Table */}
      <div className="overflow-x-auto sm:hidden">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-border text-[10px] uppercase text-muted-foreground">
              <th className="py-1.5 pr-2">Period</th>
              <th className="py-1.5 pr-2">Median Rate</th>
              <th className="py-1.5 text-right">Samples</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {points.map((pt) => (
              <tr key={pt.periodIso}>
                <td className="py-1.5 pr-2 font-medium text-primary">{pt.periodLabel}</td>
                <td className="py-1.5 pr-2 font-semibold text-primary tabular-nums">
                  {formatPricePerSqft(pt.medianPricePerSqft)}
                </td>
                <td className="py-1.5 text-right text-muted-foreground">{pt.sampleCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Sale Asking Price Insights & Rental Market Insights Section (UI-14 Phases 13–19)
 */
export function LocalityMarketInsightsSection({
  localityName,
  market,
}: {
  localityName: string;
  market: LocalityMarketIntelligenceDto;
}) {
  const [selectedSaleCat, setSelectedSaleCat] = React.useState(
    market.saleInsights[0]?.categoryKey ?? null
  );
  const [selectedRentCat, setSelectedRentCat] = React.useState(
    market.rentalInsights[0]?.categoryKey ?? null
  );

  const activeSale =
    market.saleInsights.find((s) => s.categoryKey === selectedSaleCat) ??
    market.saleInsights[0] ??
    null;
  const activeRent =
    market.rentalInsights.find((r) => r.categoryKey === selectedRentCat) ??
    market.rentalInsights[0] ??
    null;

  const updatedLabel = market.dataTransparency.lastUpdatedAt
    ? new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(new Date(market.dataTransparency.lastUpdatedAt))
    : null;

  return (
    <section id="market-insights" className="scroll-mt-32 space-y-6">
      {/* Sale Property Asking Price Insights */}
      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-accent" aria-hidden="true" />
              <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                Sale Asking Price Insights — {localityName}
              </CardTitle>
            </div>
            <Badge variant="outline" className="text-[11px] font-semibold">
              Advertised Asking Prices
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Category-separated advertised asking prices from currently active published
            listings. Asking prices are distinct from completed government sale registrations.
          </p>

          {market.saleInsights.length > 1 ? (
            <div
              role="tablist"
              aria-label="Sale price insight categories"
              className="mt-3 flex flex-wrap gap-2"
            >
              {market.saleInsights.map((insight) => (
                <button
                  key={insight.categoryKey}
                  type="button"
                  role="tab"
                  aria-selected={activeSale?.categoryKey === insight.categoryKey}
                  onClick={() => setSelectedSaleCat(insight.categoryKey)}
                  className={cn(
                    "min-h-[34px] rounded-lg border px-3 py-1 text-xs font-semibold transition",
                    activeSale?.categoryKey === insight.categoryKey
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-section text-primary hover:border-slate-300"
                  )}
                >
                  {insight.categoryLabel} ({insight.sampleCount})
                </button>
              ))}
            </div>
          ) : null}
        </CardHeader>

        <CardContent className="space-y-5 p-5 sm:p-6">
          {activeSale ? (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-border/80 bg-section/60 p-4">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Median Asking Price
                  </span>
                  <p className="mt-1 font-display text-xl font-extrabold text-primary tabular-nums">
                    {formatIndianPrice(activeSale.medianAskingPrice).compactFormatted}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {activeSale.categoryLabel}
                  </p>
                </div>

                <div className="rounded-xl border border-border/80 bg-section/60 p-4">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Asking Price Range
                  </span>
                  <p className="mt-1 font-display text-lg font-bold text-primary tabular-nums">
                    {activeSale.minAskingPrice === activeSale.maxAskingPrice
                      ? formatIndianPrice(activeSale.medianAskingPrice).compactFormatted
                      : `${formatIndianPrice(activeSale.minAskingPrice).compactFormatted} – ${formatIndianPrice(activeSale.maxAskingPrice).compactFormatted}`}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Sample: {activeSale.sampleCount} active{" "}
                    {activeSale.sampleCount === 1 ? "listing" : "listings"}
                  </p>
                </div>

                <div className="rounded-xl border border-border/80 bg-section/60 p-4">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Available Configurations
                  </span>
                  <p className="mt-1 font-display text-sm font-bold text-primary">
                    {activeSale.configurations.join(", ")}
                  </p>
                  {activeSale.status === "LIMITED_SAMPLE" ? (
                    <Badge
                      variant="outline"
                      className="mt-1.5 border-amber-300 bg-amber-50 text-[10px] font-semibold text-amber-900"
                    >
                      Small Sample Size (n = {activeSale.sampleCount})
                    </Badge>
                  ) : null}
                </div>
              </div>

              {/* Strictly Basis-Separated Price Per Sq.Ft. */}
              {activeSale.areaBasisRates.length > 0 ? (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Asking Rate per sq.ft. (Separated by Area Basis)
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {activeSale.areaBasisRates.map((rate) => (
                      <div
                        key={rate.basis}
                        className="flex items-center justify-between rounded-xl border border-border/80 bg-section/40 px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-primary">
                            {rate.basisLabel} Basis
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {rate.sampleCount}{" "}
                            {rate.sampleCount === 1 ? "listing" : "listings"} with{" "}
                            {rate.basisLabel.toLowerCase()}
                          </p>
                        </div>
                        <p className="font-display text-base font-bold text-primary tabular-nums">
                          {formatPricePerSqft(rate.medianPricePerSqft)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <p className="flex items-start gap-2 rounded-xl border border-border/70 bg-section/50 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                <span>{activeSale.methodologyNote}</span>
              </p>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-border bg-section/60 p-5 text-xs text-muted-foreground">
              No active published for-sale listings with disclosed asking prices are
              currently available in {localityName}.
            </div>
          )}

          {/* Historical Price Trend Chart (or honest empty state) */}
          <LocalityPriceTrendChart
            localityName={localityName}
            points={market.historicalTrend.points}
            unavailableReason={market.historicalTrend.unavailableReason}
          />
        </CardContent>
      </Card>

      {/* Rental Market Insights */}
      <Card id="rental-insights" className="scroll-mt-32 border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border/70 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-accent" aria-hidden="true" />
              <CardTitle className="font-display text-lg font-bold tracking-tight text-foreground sm:text-xl">
                Rental Market Insights — {localityName}
              </CardTitle>
            </div>
            <Badge variant="outline" className="text-[11px] font-semibold">
              Advertised Monthly Rent
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Monthly asking rent separated by residential, commercial lease, and PG/co-living.
            Security deposits are disclosed independently from monthly rent.
          </p>

          {market.rentalInsights.length > 1 ? (
            <div
              role="tablist"
              aria-label="Rental insight categories"
              className="mt-3 flex flex-wrap gap-2"
            >
              {market.rentalInsights.map((insight) => (
                <button
                  key={insight.categoryKey}
                  type="button"
                  role="tab"
                  aria-selected={activeRent?.categoryKey === insight.categoryKey}
                  onClick={() => setSelectedRentCat(insight.categoryKey)}
                  className={cn(
                    "min-h-[34px] rounded-lg border px-3 py-1 text-xs font-semibold transition",
                    activeRent?.categoryKey === insight.categoryKey
                      ? "border-primary bg-primary text-white"
                      : "border-border bg-section text-primary hover:border-slate-300"
                  )}
                >
                  {insight.categoryLabel} ({insight.sampleCount})
                </button>
              ))}
            </div>
          ) : null}
        </CardHeader>

        <CardContent className="space-y-4 p-5 sm:p-6">
          {activeRent ? (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-border/80 bg-section/60 p-4">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Median Monthly Rent
                  </span>
                  <p className="mt-1 font-display text-xl font-extrabold text-primary tabular-nums">
                    {formatIndianPrice(activeRent.medianMonthlyRent).compactFormatted}/mo
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {activeRent.categoryLabel}
                  </p>
                </div>

                <div className="rounded-xl border border-border/80 bg-section/60 p-4">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Monthly Rent Range
                  </span>
                  <p className="mt-1 font-display text-lg font-bold text-primary tabular-nums">
                    {activeRent.minMonthlyRent === activeRent.maxMonthlyRent
                      ? `${formatIndianPrice(activeRent.medianMonthlyRent).compactFormatted}/mo`
                      : `${formatIndianPrice(activeRent.minMonthlyRent).compactFormatted} – ${formatIndianPrice(activeRent.maxMonthlyRent).compactFormatted}/mo`}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Sample: {activeRent.sampleCount} active rental{" "}
                    {activeRent.sampleCount === 1 ? "listing" : "listings"}
                  </p>
                </div>

                <div className="rounded-xl border border-border/80 bg-section/60 p-4">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Security Deposit &amp; Furnishing
                  </span>
                  <p className="mt-1 text-xs font-semibold text-primary">
                    {activeRent.depositRange
                      ? `Deposit: ${formatIndianPrice(activeRent.depositRange.min).compactFormatted}${
                          activeRent.depositRange.max !== activeRent.depositRange.min
                            ? ` – ${formatIndianPrice(activeRent.depositRange.max).compactFormatted}`
                            : ""
                        }`
                      : "Deposit disclosed per listing"}
                  </p>
                  {activeRent.furnishingBreakdown.length > 0 ? (
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {activeRent.furnishingBreakdown
                        .map((f) => `${f.label} (${f.count})`)
                        .join(" · ")}
                    </p>
                  ) : null}
                </div>
              </div>

              <p className="flex items-start gap-2 rounded-xl border border-border/70 bg-section/50 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                <span>{activeRent.methodologyNote}</span>
              </p>

              {/* Defensible Gross Rental Yield — strictly rendered ONLY when sample & comparability thresholds pass */}
              {market.rentalYield ? (
                <div className="rounded-xl border border-accent/25 bg-accent/5 p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-primary">
                      Gross Illustrative Asking Yield ({market.rentalYield.areaBasisLabel})
                    </span>
                    <span className="font-display text-base font-extrabold text-accent">
                      {market.rentalYield.grossAnnualYieldPercent}% p.a.
                    </span>
                  </div>
                  <p className="mt-1 leading-relaxed text-muted-foreground">
                    {market.rentalYield.disclosure}
                  </p>
                </div>
              ) : null}
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-border bg-section/60 p-5 text-xs text-muted-foreground">
              No active published rental or lease listings are currently available in{" "}
              {localityName}. Rental averages are not estimated without live inventory.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Market Data Source & Transparency Disclosure (Phase 19) */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3.5 text-xs text-muted-foreground sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          <div>
            <p className="font-semibold text-primary">
              Data Source: {market.dataTransparency.sourceName} (Active Published Asking Listings)
            </p>
            <p className="mt-0.5 leading-relaxed">
              {market.dataTransparency.methodologySummary}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2 text-[11px]">
          <Badge variant="outline">
            {market.dataTransparency.totalListingsAnalysed} Listings Analysed
          </Badge>
          {updatedLabel ? (
            <Badge variant="outline">Updated {updatedLabel}</Badge>
          ) : null}
        </div>
      </div>
    </section>
  );
}
