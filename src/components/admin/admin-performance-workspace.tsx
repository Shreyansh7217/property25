"use client";

import * as React from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Gauge,
  Loader2,
  Play,
  RefreshCw,
  Server,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminGovernanceSubnav,
  LockedSecurityGovernanceCard,
} from "@/components/admin/security-governance-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface PerformanceDashboardDto {
  health: {
    status: "HEALTHY" | "DEGRADED";
    timestamp: string;
    database: {
      connected: boolean;
      pingMs: number;
    };
    mediaStorage: {
      mode: string;
      cloudinaryConfigured: boolean;
    };
  };
  telemetryConnected: boolean;
  summary: {
    totalTelemetryEvents: number;
    routeLatencySamples: number;
    webVitalSamples: number;
    serverErrorCount: number;
    pendingOutboxJobs: number;
    failedOutboxJobs: number;
    scheduledRemindersCount: number;
  };
  webVitals: Array<{
    metricName: string;
    unit: string;
    targetThreshold: string;
    count: number;
    p50: number;
    p95: number;
    avg: number;
    max: number;
    goodCount: number;
    needsImprovementCount: number;
    poorCount: number;
  }>;
  routeLatencies: Array<{
    kind: string;
    routeOrOperation: string;
    count: number;
    p50: number;
    p95: number;
    avg: number;
    max: number;
  }>;
  recentErrors: Array<{
    id: string;
    routeOrOperation: string;
    errorCode: string | null;
    message: string | null;
    createdAt: string;
  }>;
  databaseStats: {
    activeProperties: number;
    totalUsers: number;
    totalLeads: number;
    totalNotifications: number;
    cmsPages: number;
    mediaAssets: number;
  };
}

export function AdminPerformanceWorkspace() {
  const [data, setData] = React.useState<PerformanceDashboardDto | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [probing, setProbing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/system/performance", { cache: "no-store" });
      const body = await res.json();
      if (!res.ok) {
        setError(body.message ?? "Unable to load performance telemetry.");
        return;
      }
      setData(body.data);
    } catch {
      setError("Network error while fetching system performance diagnostics.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleRunProbe() {
    setProbing(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/system/performance", {
        method: "POST",
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.message ?? "Probe execution failed.");
        return;
      }
      setData(body.data);
    } catch {
      setError("Could not execute diagnostic probe.");
    } finally {
      setProbing(false);
    }
  }

  return (
    <AdminShell
      title="System Performance, Core Web Vitals & Observability"
      description="Live PostgreSQL query latency, browser Core Web Vitals field telemetry, background queue health, and sanitized error monitoring."
      actions={
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadData()}
            disabled={loading || probing}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh Telemetry</span>
          </Button>
          <Button
            type="button"
            size="sm"
            className="bg-burgundy-700 text-white hover:bg-burgundy-800"
            onClick={() => void handleRunProbe()}
            disabled={loading || probing}
          >
            {probing ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Play className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Run Live DB Probe</span>
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        <AdminGovernanceSubnav active="health" />

        {error ? (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        {loading && !data ? (
          <div className="flex items-center justify-center rounded-2xl border border-border bg-surface py-16">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-accent" aria-hidden="true" />
            <span className="text-sm text-muted-foreground">
              Collecting live PostgreSQL and telemetry diagnostics...
            </span>
          </div>
        ) : null}

        {data ? (
          <>
            {/* Infrastructure Health Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="flex items-center gap-1.5 text-xs">
                    <Database className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    <span>PostgreSQL Ping Latency</span>
                  </CardDescription>
                  <CardTitle className="text-2xl font-bold">
                    {data.health.database.pingMs} ms
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{data.health.database.connected ? "Connected" : "Unreachable"}</span>
                  <Badge variant={data.health.database.connected ? "success" : "destructive"}>
                    {data.health.status}
                  </Badge>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="flex items-center gap-1.5 text-xs">
                    <Gauge className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    <span>Recorded Telemetry Samples</span>
                  </CardDescription>
                  <CardTitle className="text-2xl font-bold">
                    {data.summary.totalTelemetryEvents}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  {data.summary.webVitalSamples} Web Vitals · {data.summary.routeLatencySamples} Server Ops
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="flex items-center gap-1.5 text-xs">
                    <Cpu className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    <span>Background Outbox & Reminders</span>
                  </CardDescription>
                  <CardTitle className="text-2xl font-bold">
                    {data.summary.pendingOutboxJobs} / {data.summary.scheduledRemindersCount}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  {data.summary.failedOutboxJobs} failed outbox jobs
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="flex items-center gap-1.5 text-xs">
                    <Server className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    <span>Media Storage & Errors</span>
                  </CardDescription>
                  <CardTitle className="text-2xl font-bold">
                    {data.summary.serverErrorCount} Errors
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  Mode: {data.health.mediaStorage.mode}
                </CardContent>
              </Card>
            </div>

            {/* Core Web Vitals Field Distributions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Activity className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>Real-User Core Web Vitals Field Telemetry</span>
                </CardTitle>
                <CardDescription className="text-xs">
                  Collected passively from real browser navigation via PerformanceObserver (/api/monitoring/vitals). Zero fabricated graphs.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.webVitals.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border bg-surface-muted/30 p-6 text-center text-xs text-muted-foreground">
                    No browser Web Vitals samples have been recorded in SystemTelemetryEvent yet. Navigate public pages in a browser to populate live LCP, CLS, INP, and TTFB field metrics.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                    {data.webVitals.map((vital) => (
                      <div
                        key={vital.metricName}
                        className="space-y-2 rounded-xl border border-border bg-surface-muted/25 p-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display text-sm font-bold text-foreground">
                            {vital.metricName}
                          </span>
                          <Badge variant="outline" className="font-mono text-[10px]">
                            Target {vital.targetThreshold}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <div>
                            <span className="block text-[10px] text-muted-foreground">p50</span>
                            <span className="font-mono font-semibold text-foreground">
                              {vital.p50} {vital.unit === "ms" ? "ms" : ""}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[10px] text-muted-foreground">p95</span>
                            <span className="font-mono font-semibold text-foreground">
                              {vital.p95} {vital.unit === "ms" ? "ms" : ""}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[10px] text-muted-foreground">Samples</span>
                            <span className="font-mono font-semibold text-foreground">
                              {vital.count}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 pt-1 text-[11px]">
                          <span className="text-emerald-700">Good: {vital.goodCount}</span>
                          <span className="text-amber-700">
                            Needs Work: {vital.needsImprovementCount}
                          </span>
                          <span className="text-rose-700">Poor: {vital.poorCount}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Server Route & DB Operation Latency Table */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Clock className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>Route, API & Database Query Latency Distributions</span>
                </CardTitle>
                <CardDescription className="text-xs">
                  Measured p50, p95, average, and peak durations from recorded SystemTelemetryEvent samples.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.routeLatencies.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No server operation latency samples recorded yet. Click &ldquo;Run Live DB Probe&rdquo; above or run the benchmark suite.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-border text-muted-foreground">
                          <th className="pb-2 font-semibold">Category</th>
                          <th className="pb-2 font-semibold">Route / Operation</th>
                          <th className="pb-2 font-semibold">Samples</th>
                          <th className="pb-2 font-semibold">p50</th>
                          <th className="pb-2 font-semibold">p95</th>
                          <th className="pb-2 font-semibold">Avg</th>
                          <th className="pb-2 font-semibold">Max</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {data.routeLatencies.map((row) => (
                          <tr key={`${row.kind}:${row.routeOrOperation}`}>
                            <td className="py-2.5">
                              <Badge variant="outline" className="text-[10px]">
                                {row.kind}
                              </Badge>
                            </td>
                            <td className="py-2.5 font-mono font-medium text-foreground">
                              {row.routeOrOperation}
                            </td>
                            <td className="py-2.5 font-mono">{row.count}</td>
                            <td className="py-2.5 font-mono">{row.p50} ms</td>
                            <td className="py-2.5 font-mono font-semibold">{row.p95} ms</td>
                            <td className="py-2.5 font-mono">{row.avg} ms</td>
                            <td className="py-2.5 font-mono text-muted-foreground">
                              {row.max} ms
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Database Entity Volume & Sanitized Error Log */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-5">
                <CardHeader>
                  <CardTitle className="text-base">PostgreSQL Table Counts</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-border p-3">
                    <span className="block text-muted-foreground">Active Properties</span>
                    <span className="mt-0.5 block text-lg font-bold">
                      {data.databaseStats.activeProperties}
                    </span>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <span className="block text-muted-foreground">Active Users</span>
                    <span className="mt-0.5 block text-lg font-bold">
                      {data.databaseStats.totalUsers}
                    </span>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <span className="block text-muted-foreground">CRM Leads</span>
                    <span className="mt-0.5 block text-lg font-bold">
                      {data.databaseStats.totalLeads}
                    </span>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <span className="block text-muted-foreground">Published CMS Pages</span>
                    <span className="mt-0.5 block text-lg font-bold">
                      {data.databaseStats.cmsPages}
                    </span>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <span className="block text-muted-foreground">Media Library Assets</span>
                    <span className="mt-0.5 block text-lg font-bold">
                      {data.databaseStats.mediaAssets}
                    </span>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <span className="block text-muted-foreground">In-App Notifications</span>
                    <span className="mt-0.5 block text-lg font-bold">
                      {data.databaseStats.totalNotifications}
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-7">
                <CardHeader>
                  <CardTitle className="text-base">
                    Recent Sanitized Server Exceptions ({data.recentErrors.length})
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Tokens, passwords, API secrets, and personal contact fields are masked automatically before persistence.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {data.recentErrors.length === 0 ? (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                      <span>Zero unhandled server exceptions recorded in telemetry.</span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {data.recentErrors.map((err) => (
                        <div
                          key={err.id}
                          className="rounded-lg border border-border p-3 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-semibold text-rose-700">
                              {err.routeOrOperation}
                            </span>
                            <span className="text-muted-foreground">
                              {new Date(err.createdAt).toLocaleString("en-IN")}
                            </span>
                          </div>
                          {err.message ? (
                            <p className="mt-1 font-mono text-muted-foreground">
                              {err.message}
                            </p>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <LockedSecurityGovernanceCard domain="settings-system" />
          </>
        ) : null}
      </div>
    </AdminShell>
  );
}
