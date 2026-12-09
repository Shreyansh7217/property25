"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Building2,
  Calculator,
  Info,
  LineChart,
  ShieldAlert,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { InvestmentCashFlowAnalysisResult } from "@/modules/market-intelligence/investment-engine";
import type { PropertyValuationResult } from "@/modules/market-intelligence/valuation-engine";

interface TrendPoint {
  periodKey: string;
  available: boolean;
  observationCount: number;
  uniquePropertyCount: number;
  medianPricePerSqftInr: number | null;
  p25PricePerSqftInr: number | null;
  p75PricePerSqftInr: number | null;
  dataQualityStatus: string;
}

interface TrendResponseDto {
  query: {
    citySlug: string;
    localitySlug: string;
    propertyCategory: string;
    listingPurpose: string;
    areaBasis: string;
    dataCategory: string;
    fromMonth: string;
    toMonth: string;
  };
  hasSufficientMultiPeriodTrend: boolean;
  populatedPeriodsCount: number;
  missingPeriodsCount: number;
  missingPeriods: string[];
  series: TrendPoint[];
  periodChangeMetric: {
    available: boolean;
    metricType: string;
    fromPeriod: string | null;
    toPeriod: string | null;
    changePct: number | null;
    disclosure: string;
  };
  methodologyNote: string;
}

function fmtInr(v: number | null | undefined): string {
  if (typeof v !== "number" || !Number.isFinite(v)) return "Unavailable";
  return `₹${Math.round(v).toLocaleString("en-IN")}`;
}

export function MarketIntelligenceWorkspace({
  initialTab = "valuation",
}: {
  initialTab?: "valuation" | "trends" | "investment";
}) {
  const [activeTab, setActiveTab] = useState<"valuation" | "trends" | "investment">(
    initialTab
  );

  // Valuation form state
  const [citySlug, setCitySlug] = useState("bengaluru");
  const [localitySlug, setLocalitySlug] = useState("whitefield");
  const [propertyCategory, setPropertyCategory] = useState("RESIDENTIAL");
  const [propertyType, setPropertyType] = useState("APARTMENT");
  const [areaValue, setAreaValue] = useState("1400");
  const [areaUnit, setAreaUnit] = useState("SQFT");
  const [areaBasis, setAreaBasis] = useState("CARPET");
  const [bedrooms, setBedrooms] = useState("3");
  const [valLoading, setValLoading] = useState(false);
  const [valError, setValError] = useState<string | null>(null);
  const [valResult, setValResult] = useState<PropertyValuationResult | null>(null);

  // Trends form state
  const [trendCity, setTrendCity] = useState("bengaluru");
  const [trendLocality, setTrendLocality] = useState("whitefield");
  const [trendCategory, setTrendCategory] = useState("RESIDENTIAL");
  const [trendAreaBasis, setTrendAreaBasis] = useState("CARPET");
  const [trendMonths, setTrendMonths] = useState("6");
  const [trendLoading, setTrendLoading] = useState(false);
  const [trendError, setTrendError] = useState<string | null>(null);
  const [trendResult, setTrendResult] = useState<TrendResponseDto | null>(null);

  // Investment form state
  const [purchasePrice, setPurchasePrice] = useState("12000000");
  const [rentAmount, setRentAmount] = useState("40000");
  const [rentPeriod, setRentPeriod] = useState<"MONTHLY" | "ANNUAL">("MONTHLY");
  const [maintenance, setMaintenance] = useState("48000");
  const [propertyTax, setPropertyTax] = useState("15000");
  const [vacancyMonths, setVacancyMonths] = useState("1");
  const [enableLoan, setEnableLoan] = useState(true);
  const [downPayment, setDownPayment] = useState("3000000");
  const [interestRate, setInterestRate] = useState("8.5");
  const [tenureYears, setTenureYears] = useState("20");
  const [invLoading, setInvLoading] = useState(false);
  const [invError, setInvError] = useState<string | null>(null);
  const [invResult, setInvResult] = useState<InvestmentCashFlowAnalysisResult | null>(null);

  async function handleValuationSubmit(e: React.FormEvent) {
    e.preventDefault();
    setValLoading(true);
    setValError(null);
    try {
      const res = await fetch("/api/market-intelligence/valuation", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          citySlug: citySlug.trim().toLowerCase(),
          localitySlug: localitySlug.trim().toLowerCase(),
          propertyCategory,
          propertyType,
          listingPurpose: "SALE",
          areaValue: Number(areaValue),
          areaUnit,
          areaBasis,
          bedrooms: bedrooms ? Number(bedrooms) : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Valuation request failed.");
      setValResult(json);
    } catch (err) {
      setValError(err instanceof Error ? err.message : "Unable to calculate estimate.");
      setValResult(null);
    } finally {
      setValLoading(false);
    }
  }

  async function handleTrendsSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTrendLoading(true);
    setTrendError(null);
    try {
      const params = new URLSearchParams({
        citySlug: trendCity.trim().toLowerCase(),
        localitySlug: trendLocality.trim().toLowerCase(),
        propertyCategory: trendCategory,
        listingPurpose: "SALE",
        areaBasis: trendAreaBasis,
        maxMonths: trendMonths,
      });
      const res = await fetch(`/api/market-intelligence/trends?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Trend lookup failed.");
      setTrendResult(json);
    } catch (err) {
      setTrendError(err instanceof Error ? err.message : "Unable to load trends.");
      setTrendResult(null);
    } finally {
      setTrendLoading(false);
    }
  }

  async function handleInvestmentSubmit(e: React.FormEvent) {
    e.preventDefault();
    setInvLoading(true);
    setInvError(null);
    try {
      const res = await fetch("/api/market-intelligence/investment-analysis", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          propertyPurchasePriceInr: Number(purchasePrice),
          rentAmountInr: Number(rentAmount),
          rentPeriod,
          rentAssumptionSource: "USER_ASSUMED_RENT",
          annualMaintenanceInr: Number(maintenance || 0),
          annualPropertyTaxInr: Number(propertyTax || 0),
          vacancyMonthsPerYear: Number(vacancyMonths || 0),
          financing: enableLoan
            ? {
                enabled: true,
                downPaymentInr: Number(downPayment || 0),
                annualInterestRatePct: Number(interestRate || 8.5),
                tenureYears: Number(tenureYears || 20),
              }
            : { enabled: false, downPaymentInr: 0, annualInterestRatePct: 8.5, tenureYears: 20 },
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Investment analysis failed.");
      setInvResult(json);
    } catch (err) {
      setInvError(err instanceof Error ? err.message : "Unable to calculate cash flow.");
      setInvResult(null);
    } finally {
      setInvLoading(false);
    }
  }

  const maxTrendPpsf = Math.max(
    1,
    ...(trendResult?.series
      .map((p) => p.medianPricePerSqftInr ?? 0)
      .filter((v) => v > 0) ?? [1])
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-3">
        <Badge variant="secondary">Explainable Market Intelligence Foundation</Badge>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
          Property Valuation, Locality Trends &amp; Investment Analysis
        </h1>
        <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
          Built on verifiable observations, explicit area-basis separation, and strict statistical
          sufficiency rules. When verified comparable evidence is insufficient, property25
          withholds estimates instead of fabricating prices.
        </p>
      </div>

      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label="Market intelligence modules"
        className="mt-6 flex flex-wrap gap-2 border-b border-border pb-4"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "valuation"}
          onClick={() => setActiveTab("valuation")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "valuation"
              ? "bg-slate-900 text-white"
              : "border border-border bg-surface text-foreground hover:bg-surface-muted"
          }`}
        >
          <Building2 className="h-4 w-4" />
          Valuation Estimator
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "trends"}
          onClick={() => setActiveTab("trends")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "trends"
              ? "bg-slate-900 text-white"
              : "border border-border bg-surface text-foreground hover:bg-surface-muted"
          }`}
        >
          <LineChart className="h-4 w-4" />
          Locality Price Trends
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "investment"}
          onClick={() => setActiveTab("investment")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "investment"
              ? "bg-slate-900 text-white"
              : "border border-border bg-surface text-foreground hover:bg-surface-muted"
          }`}
        >
          <Calculator className="h-4 w-4" />
          Rental Yield &amp; Cash Flow
        </button>
      </div>

      {/* TAB 1: EXPLAINABLE VALUATION */}
      {activeTab === "valuation" && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handleValuationSubmit}
            className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="val-city" className="block text-xs font-semibold text-foreground">
                  City Slug
                </label>
                <input
                  id="val-city"
                  value={citySlug}
                  onChange={(e) => setCitySlug(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label htmlFor="val-loc" className="block text-xs font-semibold text-foreground">
                  Locality Slug
                </label>
                <input
                  id="val-loc"
                  value={localitySlug}
                  onChange={(e) => setLocalitySlug(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label htmlFor="val-cat" className="block text-xs font-semibold text-foreground">
                  Category
                </label>
                <select
                  id="val-cat"
                  value={propertyCategory}
                  onChange={(e) => setPropertyCategory(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="RESIDENTIAL">Residential</option>
                  <option value="COMMERCIAL">Commercial</option>
                  <option value="PLOT_LAND">Plot / Land</option>
                </select>
              </div>
              <div>
                <label htmlFor="val-type" className="block text-xs font-semibold text-foreground">
                  Property Type
                </label>
                <select
                  id="val-type"
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="APARTMENT">Apartment</option>
                  <option value="VILLA">Villa</option>
                  <option value="BUILDER_FLOOR">Builder Floor</option>
                  <option value="RESIDENTIAL_PLOT">Residential Plot</option>
                  <option value="COMMERCIAL_OFFICE">Commercial Office</option>
                </select>
              </div>
              <div>
                <label htmlFor="val-area" className="block text-xs font-semibold text-foreground">
                  Area Value
                </label>
                <input
                  id="val-area"
                  type="number"
                  min={50}
                  value={areaValue}
                  onChange={(e) => setAreaValue(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label htmlFor="val-unit" className="block text-xs font-semibold text-foreground">
                  Area Unit
                </label>
                <select
                  id="val-unit"
                  value={areaUnit}
                  onChange={(e) => setAreaUnit(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="SQFT">sq.ft.</option>
                  <option value="SQM">sq.m.</option>
                  <option value="SQYD">sq.yd.</option>
                </select>
              </div>
              <div>
                <label htmlFor="val-basis" className="block text-xs font-semibold text-foreground">
                  Area Measurement Basis
                </label>
                <select
                  id="val-basis"
                  value={areaBasis}
                  onChange={(e) => setAreaBasis(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="CARPET">Carpet Area (RERA)</option>
                  <option value="BUILT_UP">Built-up Area</option>
                  <option value="SUPER_BUILT_UP">Super Built-up Area</option>
                  <option value="PLOT">Plot Area</option>
                </select>
              </div>
              <div>
                <label htmlFor="val-bhk" className="block text-xs font-semibold text-foreground">
                  Bedrooms (Optional)
                </label>
                <input
                  id="val-bhk"
                  type="number"
                  min={0}
                  max={20}
                  value={bedrooms}
                  onChange={(e) => setBedrooms(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={valLoading}>
                {valLoading ? "Evaluating Comparables..." : "Estimate Property Value"}
              </Button>
              <span className="text-xs text-muted-foreground">
                Automated baseline estimate — NOT a certified bank appraisal.
              </span>
            </div>
          </form>

          {valError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-950"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <p>{valError}</p>
            </div>
          )}

          {valResult && !valResult.estimateAvailable && (
            <div
              data-testid="valuation-insufficient-data-card"
              className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-950"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold">
                  Estimate Unavailable — Insufficient Verified Data
                </h2>
                <Badge variant="outline">{valResult.status}</Badge>
              </div>
              <p className="mt-2 text-sm leading-6">{valResult.unavailableReason}</p>
              <p className="mt-2 text-xs text-amber-900">
                {valResult.uncertainty.uncertaintyDisclosure}
              </p>
            </div>
          )}

          {valResult && valResult.estimateAvailable && valResult.estimatedRangeInr && (
            <div
              data-testid="valuation-available-card"
              className="space-y-6 rounded-2xl border border-border bg-surface p-6 shadow-subtle"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                    Automated Comparable Estimate · {valResult.modelVersion}
                  </p>
                  <p
                    data-testid="valuation-estimated-value"
                    className="mt-1 font-display text-3xl font-bold text-foreground"
                  >
                    {fmtInr(valResult.estimatedValueInr)}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Indicative Interquartile Range (P25–P75):{" "}
                    <strong className="text-foreground">
                      {fmtInr(valResult.estimatedRangeInr.lowInr)} –{" "}
                      {fmtInr(valResult.estimatedRangeInr.highInr)}
                    </strong>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">
                    Source: {valResult.priceSourceBasis}
                  </Badge>
                  <Badge variant="outline">
                    {valResult.observationCount} Comparables · {valResult.subject.areaBasis}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-border/70 bg-surface-muted/40 p-4 text-xs">
                  <p className="text-muted-foreground">Median Observed Rate</p>
                  <p className="mt-1 text-base font-bold text-foreground">
                    {fmtInr(valResult.estimatedPricePerSqftInr)} / sq.ft.
                  </p>
                  <p className="mt-0.5 text-muted-foreground">
                    Basis: {valResult.subject.areaBasis} ({valResult.subject.normalizedAreaSqft}{" "}
                    sq.ft.)
                  </p>
                </div>
                <div className="rounded-xl border border-border/70 bg-surface-muted/40 p-4 text-xs">
                  <p className="text-muted-foreground">Data Coverage &amp; Match Quality</p>
                  <p className="mt-1 text-base font-bold text-foreground">
                    {valResult.uncertainty.dataCoverageTier} Coverage
                  </p>
                  <p className="mt-0.5 text-muted-foreground">
                    {valResult.uncertainty.comparableMatchQualitySummary}
                  </p>
                </div>
                <div className="rounded-xl border border-border/70 bg-surface-muted/40 p-4 text-xs">
                  <p className="text-muted-foreground">Uncertainty Calibration</p>
                  <p className="mt-1 text-base font-bold text-foreground">
                    Uncalibrated IQR Band
                  </p>
                  <p className="mt-0.5 text-muted-foreground">
                    Not a calibrated 95% statistical probability or bank appraisal.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-950">
                <p className="font-semibold">Methodology &amp; Known Limitations</p>
                <p className="mt-1">{valResult.methodologySummary}</p>
                <ul className="mt-2 list-disc space-y-1 pl-4">
                  {valResult.limitations.map((l, idx) => (
                    <li key={idx}>{l}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-display text-base font-bold text-foreground">
                  Comparable Evidence ({valResult.comparables.length})
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {valResult.comparables.map((c) => (
                    <div
                      key={c.comparableRefId}
                      className="rounded-xl border border-border p-4 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-foreground break-all">
                          {c.comparableRefId}
                        </span>
                        <Badge variant="outline">{c.matchQualityTier} MATCH</Badge>
                      </div>
                      <p className="mt-1.5 text-sm font-bold text-foreground">
                        {fmtInr(c.observedPriceInr)} ({fmtInr(c.observedPricePerSqftInr)}/sq.ft.)
                      </p>
                      <p className="mt-1 text-muted-foreground">
                        {c.comparableAreaSqft} sq.ft. ({c.areaBasis}) · {c.geographicRelationship} ·{" "}
                        {c.recencyDays}d ago · {c.dataCategory}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: LOCALITY HISTORICAL PRICE TRENDS */}
      {activeTab === "trends" && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handleTrendsSubmit}
            className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label htmlFor="tr-city" className="block text-xs font-semibold text-foreground">
                  City Slug
                </label>
                <input
                  id="tr-city"
                  value={trendCity}
                  onChange={(e) => setTrendCity(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label htmlFor="tr-loc" className="block text-xs font-semibold text-foreground">
                  Locality Slug
                </label>
                <input
                  id="tr-loc"
                  value={trendLocality}
                  onChange={(e) => setTrendLocality(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label htmlFor="tr-cat" className="block text-xs font-semibold text-foreground">
                  Category
                </label>
                <select
                  id="tr-cat"
                  value={trendCategory}
                  onChange={(e) => setTrendCategory(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="RESIDENTIAL">Residential</option>
                  <option value="COMMERCIAL">Commercial</option>
                  <option value="PLOT_LAND">Plot / Land</option>
                </select>
              </div>
              <div>
                <label htmlFor="tr-basis" className="block text-xs font-semibold text-foreground">
                  Area Basis
                </label>
                <select
                  id="tr-basis"
                  value={trendAreaBasis}
                  onChange={(e) => setTrendAreaBasis(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="CARPET">Carpet Area</option>
                  <option value="BUILT_UP">Built-up Area</option>
                  <option value="SUPER_BUILT_UP">Super Built-up Area</option>
                  <option value="PLOT">Plot Area</option>
                </select>
              </div>
              <div>
                <label htmlFor="tr-months" className="block text-xs font-semibold text-foreground">
                  Months Window
                </label>
                <select
                  id="tr-months"
                  value={trendMonths}
                  onChange={(e) => setTrendMonths(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="3">Last 3 Months</option>
                  <option value="6">Last 6 Months</option>
                  <option value="12">Last 12 Months</option>
                </select>
              </div>
            </div>
            <div className="mt-5">
              <Button type="submit" disabled={trendLoading}>
                {trendLoading ? "Loading Observed Snapshots..." : "Load Observed Price Trends"}
              </Button>
            </div>
          </form>

          {trendError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-950"
            >
              {trendError}
            </div>
          )}

          {trendResult && (
            <div
              data-testid="trends-result-card"
              className="space-y-5 rounded-2xl border border-border bg-surface p-6 shadow-subtle"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-foreground">
                    Observed Median Asking Price/Sq.Ft. ({trendResult.query.localitySlug})
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {trendResult.query.propertyCategory} · {trendResult.query.areaBasis} ·{" "}
                    {trendResult.query.dataCategory} · Populated periods:{" "}
                    {trendResult.populatedPeriodsCount} / {trendResult.series.length}
                  </p>
                </div>
                <Badge variant="outline">
                  {trendResult.missingPeriodsCount} Empty Periods Shown Uninterpolated
                </Badge>
              </div>

              {/* Truthful Accessible Bar Chart — Empty Periods Render Explicitly Blank */}
              <div
                role="img"
                aria-label={`Observed monthly median asking price per sq.ft. chart for ${trendResult.query.localitySlug}`}
                className="overflow-x-auto rounded-xl border border-border/70 bg-surface-muted/30 p-4"
              >
                <div className="flex min-w-[360px] items-end gap-3 pt-6" style={{ minHeight: 190 }}>
                  {trendResult.series.map((pt) => {
                    const heightPct =
                      pt.available && pt.medianPricePerSqftInr
                        ? Math.max(12, Math.round((pt.medianPricePerSqftInr / maxTrendPpsf) * 100))
                        : 0;
                    return (
                      <div
                        key={pt.periodKey}
                        className="flex flex-1 flex-col items-center justify-end gap-1.5"
                      >
                        <span className="text-[11px] font-semibold text-foreground">
                          {pt.available && pt.medianPricePerSqftInr
                            ? `₹${pt.medianPricePerSqftInr.toLocaleString("en-IN")}`
                            : "No data"}
                        </span>
                        <div className="flex h-28 w-full max-w-[56px] items-end justify-center rounded-lg bg-slate-100 p-1">
                          {pt.available && heightPct > 0 ? (
                            <div
                              className="w-full rounded-md bg-slate-900"
                              style={{ height: `${heightPct}%` }}
                              title={`${pt.periodKey}: ₹${pt.medianPricePerSqftInr}/sq.ft. (n=${pt.observationCount})`}
                            />
                          ) : (
                            <span className="mb-2 text-[10px] text-muted-foreground">—</span>
                          )}
                        </div>
                        <span className="text-[11px] font-medium text-muted-foreground">
                          {pt.periodKey}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          n={pt.observationCount}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-muted/40 p-4 text-xs text-muted-foreground">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <div>
                  <p className="font-semibold text-foreground">
                    {trendResult.periodChangeMetric.available
                      ? `Observed Median Asking Change (${trendResult.periodChangeMetric.fromPeriod} → ${trendResult.periodChangeMetric.toPeriod}): ${trendResult.periodChangeMetric.changePct}%`
                      : "Period Change Withheld"}
                  </p>
                  <p className="mt-1">{trendResult.periodChangeMetric.disclosure}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: RENTAL YIELD & INVESTMENT CASH FLOW */}
      {activeTab === "investment" && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handleInvestmentSubmit}
            className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="inv-price" className="block text-xs font-semibold text-foreground">
                  Purchase Price (INR)
                </label>
                <input
                  id="inv-price"
                  type="number"
                  min={100000}
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label htmlFor="inv-rent" className="block text-xs font-semibold text-foreground">
                  Entered Rent (INR)
                </label>
                <input
                  id="inv-rent"
                  type="number"
                  min={0}
                  value={rentAmount}
                  onChange={(e) => setRentAmount(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label htmlFor="inv-period" className="block text-xs font-semibold text-foreground">
                  Rent Period
                </label>
                <select
                  id="inv-period"
                  value={rentPeriod}
                  onChange={(e) => setRentPeriod(e.target.value as "MONTHLY" | "ANNUAL")}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="MONTHLY">Monthly Rent</option>
                  <option value="ANNUAL">Annual Rent</option>
                </select>
              </div>
              <div>
                <label htmlFor="inv-maint" className="block text-xs font-semibold text-foreground">
                  Annual Maintenance (INR)
                </label>
                <input
                  id="inv-maint"
                  type="number"
                  min={0}
                  value={maintenance}
                  onChange={(e) => setMaintenance(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="inv-tax" className="block text-xs font-semibold text-foreground">
                  Annual Property Tax (INR)
                </label>
                <input
                  id="inv-tax"
                  type="number"
                  min={0}
                  value={propertyTax}
                  onChange={(e) => setPropertyTax(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="inv-vac" className="block text-xs font-semibold text-foreground">
                  Vacancy Assumption (Months / Yr)
                </label>
                <input
                  id="inv-vac"
                  type="number"
                  step="0.5"
                  min={0}
                  max={11.5}
                  value={vacancyMonths}
                  onChange={(e) => setVacancyMonths(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-border/70 bg-surface-muted/30 p-4">
              <label className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <input
                  type="checkbox"
                  checked={enableLoan}
                  onChange={(e) => setEnableLoan(e.target.checked)}
                />
                Include Home Loan Financing Cost (Reuses Verified EMI Engine)
              </label>
              {enableLoan && (
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor="inv-dp" className="block text-xs text-muted-foreground">
                      Down Payment (INR)
                    </label>
                    <input
                      id="inv-dp"
                      type="number"
                      min={0}
                      value={downPayment}
                      onChange={(e) => setDownPayment(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="inv-rate" className="block text-xs text-muted-foreground">
                      Annual Interest Rate (%)
                    </label>
                    <input
                      id="inv-rate"
                      type="number"
                      step="0.1"
                      value={interestRate}
                      onChange={(e) => setInterestRate(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="inv-ten" className="block text-xs text-muted-foreground">
                      Tenure (Years)
                    </label>
                    <input
                      id="inv-ten"
                      type="number"
                      min={1}
                      max={35}
                      value={tenureYears}
                      onChange={(e) => setTenureYears(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5">
              <Button type="submit" disabled={invLoading}>
                <BarChart3 className="mr-1.5 h-4 w-4" />
                {invLoading ? "Calculating..." : "Calculate Yield & Cash Flow"}
              </Button>
            </div>
          </form>

          {invError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-950"
            >
              {invError}
            </div>
          )}

          {invResult && (
            <div
              data-testid="investment-result-card"
              className="space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-subtle"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-border/70 bg-surface-muted/40 p-4">
                  <p className="text-xs text-muted-foreground">Gross Rental Yield</p>
                  <p
                    data-testid="gross-yield-value"
                    className="mt-1 font-display text-2xl font-bold text-foreground"
                  >
                    {invResult.yields.grossRentalYieldPct}%
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Before vacancy, expenses &amp; loan EMI
                  </p>
                </div>
                <div className="rounded-xl border border-border/70 bg-surface-muted/40 p-4">
                  <p className="text-xs text-muted-foreground">Unlevered Net Rental Yield</p>
                  <p
                    data-testid="net-yield-value"
                    className="mt-1 font-display text-2xl font-bold text-foreground"
                  >
                    {invResult.yields.unleveredNetRentalYieldPct}%
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Annual NOI: {fmtInr(invResult.operatingBreakdown.annualNetOperatingIncomeInr)}
                  </p>
                </div>
                <div className="rounded-xl border border-border/70 bg-surface-muted/40 p-4">
                  <p className="text-xs text-muted-foreground">Monthly Levered Cash Flow</p>
                  <p className="mt-1 font-display text-2xl font-bold text-foreground">
                    {invResult.financing
                      ? fmtInr(invResult.financing.monthlyLeveredPreTaxCashFlowInr)
                      : fmtInr(invResult.operatingBreakdown.monthlyNetOperatingIncomeInr)}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {invResult.financing
                      ? `EMI: ${fmtInr(invResult.financing.monthlyEmiInr)}/mo (LTV ${invResult.financing.ltvPct}%)`
                      : "Unlevered (no loan applied)"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <p>{invResult.yields.grossVsNetDisclosure}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
