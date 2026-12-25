"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Database,
  Download,
  Play,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { AdminMetricCard } from "@/components/admin/admin-enterprise-primitives";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminCommsSupportSubnav,
  LockedPlatformOpsCapabilitiesCard,
  buildFormulaSafeCsv,
} from "@/components/admin/platform-ops-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface SuperAdminBiReportDto {
  generatedAtIso: string;
  coverageDisclaimer: string;
  platformInventory: {
    totalProperties: number;
    activePublishedProperties: number;
    nonActiveProperties: number;
    saleListingsCount: number;
    rentalListingsCount: number;
    categoryBreakdown: Array<{ category: string; count: number }>;
  };
  cityCoverage: {
    canonicalCitiesInRegistry: number;
    citiesWithListingsCount: number;
    rows: Array<{ city: string; total: number; active: number; sale: number; rent: number }>;
  };
  localityCoverage: {
    canonicalLocalitiesInRegistry: number;
    localitiesWithListingsCount: number;
    rows: Array<{
      city: string;
      locality: string;
      total: number;
      active: number;
      sale: number;
      rent: number;
    }>;
  };
  priceDistributions: {
    saleAskingPriceInr: {
      sampleCount: number;
      min: number;
      median: number;
      max: number;
      dataCategory: string;
    } | null;
    monthlyRentalAskingInr: {
      sampleCount: number;
      min: number;
      median: number;
      max: number;
      dataCategory: string;
    } | null;
  };
  historicalSnapshots: {
    propertyPriceSnapshotsCount: number;
    flaggedOutlierSnapshotsCount: number;
    verifiedTransactionSnapshotsCount: number;
    localityMarketSnapshotsCount: number;
  };
  dataQualityScorecard: {
    propertiesMissingPrice: number;
    propertiesMissingArea: number;
    invalidOrUnknownAreaBasis: number;
    duplicateListingCandidates: number;
    propertiesMissingCoordinates: number;
    propertiesMissingLocality: number;
    stalePriceObservations: number;
    poorComparableCoverageLocalities: number;
    verifiedTransactionsAvailable: number;
    completenessScorePct: number;
  };
  propertyEngagement: {
    totalListingViews: number;
    totalUniqueViews: number;
    dailyAnalyticsRecordsCount: number;
    totalRecordedEnquiries: number;
    disclosure: string;
  };
  projectInventory: {
    publishedProjectsCount: number;
    disclosure: string;
  };
  dataProcessingJobs: {
    recentRunsCount: number;
    recentRuns: Array<{
      runId: string;
      jobType: string;
      mode: string;
      status: string;
      processedCount: number;
      insertedCount: number;
      skippedDuplicateCount: number;
      flaggedQualityCount: number;
      durationMs: number;
      startedAtIso: string;
    }>;
  };
  statisticalReadiness: {
    valuationPolicyMinComparables: number;
    localitiesMeetingValuationThreshold: number;
    backtestingStatus: string;
    backtestingBlockingReason: string | null;
    futureMlReadiness: {
      modelId: string;
      status: string;
      enabledInProduction: boolean;
      prerequisitesRemaining: string[];
    };
    fairnessDiagnostics: {
      totalActiveSaleListings: number;
      luxurySharePct: number;
      budgetSharePct: number;
      geographicConcentrationTopCitySharePct: number;
      warnings: string[];
    };
  };
}

function fmtInr(val: number | null | undefined): string {
  if (typeof val !== "number" || !Number.isFinite(val)) return "Unavailable";
  return `₹${Math.round(val).toLocaleString("en-IN")}`;
}

export function AdminMarketIntelligenceConsole({
  initialReport,
}: {
  initialReport: SuperAdminBiReportDto;
}) {
  const [report, setReport] = useState<SuperAdminBiReportDto>(initialReport);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function refreshReport() {
    setBusyAction("refresh");
    setErrorMessage(null);
    try {
      const res = await fetch("/api/admin/analytics/market-intelligence", {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to refresh BI report.");
      setReport(json);
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : "Refresh failed.");
    } finally {
      setBusyAction(null);
    }
  }

  async function triggerSnapshotJob(dryRun: boolean) {
    setBusyAction(dryRun ? "dryRun" : "apply");
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/admin/analytics/market-intelligence/snapshots", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          dryRun,
          batchSize: 100,
          runLocalityAggregation: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Snapshot run failed.");
      setStatusMessage(
        `${dryRun ? "Dry-run preview" : "Applied snapshot sweep"} (${json.runId}): processed ${json.processedCount} active listings, inserted ${json.insertedCount}, skipped duplicates ${json.skippedDuplicateCount}, aggregated ${json.localityAggregation?.snapshotsUpserted ?? 0} locality snapshots.`
      );
      if (!dryRun) {
        await refreshReport();
      }
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : "Snapshot job failed.");
    } finally {
      setBusyAction(null);
    }
  }

  function handleDownloadNonPiiCsv() {
    const csv = buildFormulaSafeCsv(
      ["City", "Locality", "Total Listings", "Active Listings", "Sale Listings", "Rent/Lease Listings"],
      report.localityCoverage.rows.map((r) => [
        r.city,
        r.locality,
        r.total,
        r.active,
        r.sale,
        r.rent,
      ])
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `property25-locality-inventory-${report.generatedAtIso.slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatusMessage(
      `Exported non-PII locality inventory report (${report.localityCoverage.rows.length} rows).`
    );
  }

  return (
    <AdminShell
      title="Business Intelligence & Market Analytics"
      eyebrow="Platform Analytics & Reporting"
      description="Factual inventory statistics, historical price snapshots, data quality diagnostics, and statistical valuation readiness."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDownloadNonPiiCsv}
            disabled={busyAction !== null}
          >
            <Download className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Export Non-PII CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => triggerSnapshotJob(true)}
            disabled={busyAction !== null}
          >
            <Play className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {busyAction === "dryRun" ? "Previewing..." : "Dry-Run Sweep"}
          </Button>
          <Button
            type="button"
            size="sm"
            className="bg-burgundy-700 text-white hover:bg-burgundy-800"
            onClick={() => triggerSnapshotJob(false)}
            disabled={busyAction !== null}
          >
            <Database className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {busyAction === "apply" ? "Capturing..." : "Capture Snapshots"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={refreshReport}
            disabled={busyAction !== null}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      }
    >
      <div className="space-y-6" data-testid="admin-market-intelligence-console">
        <AdminCommsSupportSubnav active="analytics" />

        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-950">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <p>{report.coverageDisclaimer}</p>
        </div>

        {statusMessage && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <p className="break-words">{statusMessage}</p>
          </div>
        )}
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-950"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <p className="break-words">{errorMessage}</p>
          </div>
        )}

        {/* Primary KPI Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AdminMetricCard
            label="Active Published Listings"
            value={report.platformInventory.activePublishedProperties}
            supportingText={`${report.platformInventory.totalProperties} total · ${report.platformInventory.saleListingsCount} sale · ${report.platformInventory.rentalListingsCount} rent`}
            icon={<BarChart3 className="h-4 w-4" aria-hidden="true" />}
            tone="brand"
          />
          <AdminMetricCard
            label="Historical Price Snapshots"
            value={report.historicalSnapshots.propertyPriceSnapshotsCount}
            supportingText={`${report.historicalSnapshots.localityMarketSnapshotsCount} locality rollups · ${report.historicalSnapshots.flaggedOutlierSnapshotsCount} flagged outliers`}
            icon={<Database className="h-4 w-4" aria-hidden="true" />}
            tone="slate"
          />
          <AdminMetricCard
            label="Data Completeness Score"
            value={`${report.dataQualityScorecard.completenessScorePct}%`}
            supportingText={`${report.dataQualityScorecard.verifiedTransactionsAvailable} verified closed transactions`}
            icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
            tone="success"
          />
          <AdminMetricCard
            label="Valuation-Ready Localities"
            value={report.statisticalReadiness.localitiesMeetingValuationThreshold}
            supportingText={`Policy ≥ ${report.statisticalReadiness.valuationPolicyMinComparables} comps · ${
              report.statisticalReadiness.backtestingStatus.startsWith("BLOCKED")
                ? "Backtesting pending"
                : "Backtested"
            }`}
            icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
            tone="warning"
          />
        </div>

        {/* Data Quality Scorecard + Statistical Readiness */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-foreground">
                Data Quality Diagnostics
              </h2>
              <Badge variant="outline">Reviewable Diagnostics Only</Badge>
            </div>
            <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-xl border border-border/70 bg-surface-muted/40 p-3">
                <dt className="text-xs text-muted-foreground">Missing Sale/Rent Price</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {report.dataQualityScorecard.propertiesMissingPrice}
                </dd>
              </div>
              <div className="rounded-xl border border-border/70 bg-surface-muted/40 p-3">
                <dt className="text-xs text-muted-foreground">Missing / Unknown Area Basis</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {report.dataQualityScorecard.propertiesMissingArea}
                </dd>
              </div>
              <div className="rounded-xl border border-border/70 bg-surface-muted/40 p-3">
                <dt className="text-xs text-muted-foreground">Duplicate Listing Candidates</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {report.dataQualityScorecard.duplicateListingCandidates}
                </dd>
              </div>
              <div className="rounded-xl border border-border/70 bg-surface-muted/40 p-3">
                <dt className="text-xs text-muted-foreground">Missing Coordinates</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {report.dataQualityScorecard.propertiesMissingCoordinates}
                </dd>
              </div>
              <div className="rounded-xl border border-border/70 bg-surface-muted/40 p-3">
                <dt className="text-xs text-muted-foreground">Stale Observations (&gt;180d)</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {report.dataQualityScorecard.stalePriceObservations}
                </dd>
              </div>
              <div className="rounded-xl border border-border/70 bg-surface-muted/40 p-3">
                <dt className="text-xs text-muted-foreground">Sparse Comparable Localities</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {report.dataQualityScorecard.poorComparableCoverageLocalities}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-foreground">
                Statistical Readiness &amp; Fairness Review
              </h2>
              <Badge variant="secondary">
                {report.statisticalReadiness.backtestingStatus}
              </Badge>
            </div>
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              {report.statisticalReadiness.backtestingBlockingReason ||
                "Out-of-time closed transaction backtesting completed."}
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
              <div className="rounded-xl border border-border/70 p-3">
                <span className="text-muted-foreground">Luxury Share (≥ ₹2 Cr)</span>
                <p className="mt-1 text-base font-bold text-foreground">
                  {report.statisticalReadiness.fairnessDiagnostics.luxurySharePct}%
                </p>
              </div>
              <div className="rounded-xl border border-border/70 p-3">
                <span className="text-muted-foreground">Budget Share (≤ ₹75L)</span>
                <p className="mt-1 text-base font-bold text-foreground">
                  {report.statisticalReadiness.fairnessDiagnostics.budgetSharePct}%
                </p>
              </div>
              <div className="rounded-xl border border-border/70 p-3">
                <span className="text-muted-foreground">Top City Concentration</span>
                <p className="mt-1 text-base font-bold text-foreground">
                  {report.statisticalReadiness.fairnessDiagnostics.geographicConcentrationTopCitySharePct}%
                </p>
              </div>
            </div>
            {report.statisticalReadiness.fairnessDiagnostics.warnings.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-amber-900">
                {report.statisticalReadiness.fairnessDiagnostics.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Price Distributions, Engagement & Projects */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-accent" />
              <h3 className="font-display text-base font-bold text-foreground">
                Observed Price Distributions
              </h3>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-xl border border-border/70 p-3">
                <p className="font-semibold text-foreground">Sale Asking Prices (Asking Only)</p>
                {report.priceDistributions.saleAskingPriceInr ? (
                  <p className="mt-1 text-muted-foreground">
                    Median {fmtInr(report.priceDistributions.saleAskingPriceInr.median)} · Range{" "}
                    {fmtInr(report.priceDistributions.saleAskingPriceInr.min)} –{" "}
                    {fmtInr(report.priceDistributions.saleAskingPriceInr.max)} (n=
                    {report.priceDistributions.saleAskingPriceInr.sampleCount})
                  </p>
                ) : (
                  <p className="mt-1 text-muted-foreground">Insufficient active sale listings.</p>
                )}
              </div>
              <div className="rounded-xl border border-border/70 p-3">
                <p className="font-semibold text-foreground">Monthly Rental Asking Prices</p>
                {report.priceDistributions.monthlyRentalAskingInr ? (
                  <p className="mt-1 text-muted-foreground">
                    Median {fmtInr(report.priceDistributions.monthlyRentalAskingInr.median)}/mo ·
                    Range {fmtInr(report.priceDistributions.monthlyRentalAskingInr.min)} –{" "}
                    {fmtInr(report.priceDistributions.monthlyRentalAskingInr.max)} (n=
                    {report.priceDistributions.monthlyRentalAskingInr.sampleCount})
                  </p>
                ) : (
                  <p className="mt-1 text-muted-foreground">Insufficient active rental listings.</p>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <h3 className="font-display text-base font-bold text-foreground">
              Platform Engagement (Aggregate Only)
            </h3>
            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <dt className="text-muted-foreground">Qualified Listing Views</dt>
                <dd className="font-semibold text-foreground">
                  {report.propertyEngagement.totalListingViews.toLocaleString("en-IN")}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <dt className="text-muted-foreground">Unique Views</dt>
                <dd className="font-semibold text-foreground">
                  {report.propertyEngagement.totalUniqueViews.toLocaleString("en-IN")}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <dt className="text-muted-foreground">Daily Analytics Records</dt>
                <dd className="font-semibold text-foreground">
                  {report.propertyEngagement.dailyAnalyticsRecordsCount}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">Recorded Enquiries</dt>
                <dd className="font-semibold text-foreground">
                  {report.propertyEngagement.totalRecordedEnquiries}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-[11px] leading-4 text-muted-foreground">
              {report.propertyEngagement.disclosure}
            </p>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
            <h3 className="font-display text-base font-bold text-foreground">
              Projects &amp; Registry Coverage
            </h3>
            <dl className="mt-4 space-y-2 text-xs">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <dt className="text-muted-foreground">Published Projects</dt>
                <dd className="font-semibold text-foreground">
                  {report.projectInventory.publishedProjectsCount}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <dt className="text-muted-foreground">Cities With Inventory</dt>
                <dd className="font-semibold text-foreground">
                  {report.cityCoverage.citiesWithListingsCount} /{" "}
                  {report.cityCoverage.canonicalCitiesInRegistry.toLocaleString("en-IN")}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">Localities With Inventory</dt>
                <dd className="font-semibold text-foreground">
                  {report.localityCoverage.localitiesWithListingsCount} /{" "}
                  {report.localityCoverage.canonicalLocalitiesInRegistry.toLocaleString("en-IN")}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-[11px] leading-4 text-muted-foreground">
              {report.projectInventory.disclosure}
            </p>
          </section>
        </div>

        {/* Locality Coverage Table */}
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
          <h2 className="font-display text-lg font-bold text-foreground">
            Locality Inventory Coverage
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2 pr-3 font-semibold">City</th>
                  <th className="py-2 pr-3 font-semibold">Locality</th>
                  <th className="py-2 pr-3 font-semibold">Total</th>
                  <th className="py-2 pr-3 font-semibold">Active</th>
                  <th className="py-2 pr-3 font-semibold">Sale</th>
                  <th className="py-2 font-semibold">Rent/Lease</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {report.localityCoverage.rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-4 text-center text-muted-foreground">
                      No locality listings observed yet.
                    </td>
                  </tr>
                ) : (
                  report.localityCoverage.rows.map((r) => (
                    <tr key={`${r.city}-${r.locality}`}>
                      <td className="py-2.5 pr-3 font-medium text-foreground">{r.city}</td>
                      <td className="py-2.5 pr-3 text-foreground">{r.locality}</td>
                      <td className="py-2.5 pr-3">{r.total}</td>
                      <td className="py-2.5 pr-3">{r.active}</td>
                      <td className="py-2.5 pr-3">{r.sale}</td>
                      <td className="py-2.5">{r.rent}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent Snapshot & Import Processing Jobs */}
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
          <h2 className="font-display text-lg font-bold text-foreground">
            Recent Data Processing Jobs ({report.dataProcessingJobs.recentRunsCount})
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2 pr-3 font-semibold">Job Type</th>
                  <th className="py-2 pr-3 font-semibold">Mode</th>
                  <th className="py-2 pr-3 font-semibold">Processed</th>
                  <th className="py-2 pr-3 font-semibold">Inserted</th>
                  <th className="py-2 pr-3 font-semibold">Duplicates</th>
                  <th className="py-2 font-semibold">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {report.dataProcessingJobs.recentRuns.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-4 text-center text-muted-foreground">
                      No snapshot or aggregation jobs executed yet.
                    </td>
                  </tr>
                ) : (
                  report.dataProcessingJobs.recentRuns.map((j) => (
                    <tr key={j.runId}>
                      <td className="py-2.5 pr-3 font-medium text-foreground">{j.jobType}</td>
                      <td className="py-2.5 pr-3">
                        <Badge variant="outline">{j.mode}</Badge>
                      </td>
                      <td className="py-2.5 pr-3">{j.processedCount}</td>
                      <td className="py-2.5 pr-3">{j.insertedCount}</td>
                      <td className="py-2.5 pr-3">{j.skippedDuplicateCount}</td>
                      <td className="py-2.5">{j.durationMs} ms</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <LockedPlatformOpsCapabilitiesCard domain="analytics" />
      </div>
    </AdminShell>
  );
}
