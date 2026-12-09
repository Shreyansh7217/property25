"use client";

import * as React from "react";
import Link from "next/link";
import { BarChart3, Building2, Eye, Heart, Loader2, MessageSquareText, Users } from "lucide-react";
import { OwnerAnalyticsChart } from "@/components/owner/owner-analytics-chart";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { getBrokerAnalyticsOverview } from "@/modules/broker/service";
import type { getBrokerCrmAnalytics } from "@/modules/crm/lead-crm-service";
import type { ListingStatusValue } from "@/validations/property";

type BrokerAnalyticsData = Awaited<ReturnType<typeof getBrokerAnalyticsOverview>>;
type BrokerCrmAnalyticsData = Awaited<ReturnType<typeof getBrokerCrmAnalytics>>;

export function BrokerAnalyticsView({
  initialData,
  initialCrmAnalytics,
  heading,
  metricsNote,
  emptyDescription,
}: {
  initialData: BrokerAnalyticsData;
  initialCrmAnalytics?: BrokerCrmAnalyticsData;
  heading: string;
  metricsNote: string;
  emptyDescription: string;
}) {
  const [data, setData] = React.useState(initialData);
  const [crmData, setCrmData] = React.useState<BrokerCrmAnalyticsData | undefined>(
    initialCrmAnalytics
  );
  const [rangeDays, setRangeDays] = React.useState<7 | 30 | 90>(
    (initialData.rangeDays as 7 | 30 | 90) || 30
  );
  const [loading, setLoading] = React.useState(false);

  async function switchRange(next: 7 | 30 | 90) {
    setRangeDays(next);
    setLoading(true);
    try {
      const [res, crmRes] = await Promise.all([
        fetch(`/api/broker/analytics?rangeDays=${next}`, { cache: "no-store" }),
        initialCrmAnalytics
          ? fetch(`/api/broker/crm-analytics?days=${next}`, { cache: "no-store" })
          : Promise.resolve(null),
      ]);
      if (res.ok) {
        setData(await res.json());
      }
      if (crmRes?.ok) {
        setCrmData(await crmRes.json());
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-6 shadow-subtle sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Verified Portfolio Metrics
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-foreground">{heading}</h1>
          <p className="mt-1 text-xs text-muted-foreground">{metricsNote}</p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-border bg-background p-1">
          {([7, 30, 90] as const).map((days) => (
            <button
              key={days}
              type="button"
              disabled={loading}
              onClick={() => void switchRange(days)}
              className={
                rangeDays === days
                  ? "rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground"
                  : "rounded-md px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
              }
            >
              {days}D
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        {[
          { label: "Active Listings", value: String(data.totals.activeListings), icon: Building2 },
          {
            label: `Views (${rangeDays}d / Total)`,
            value: `${data.totals.periodViews} / ${data.totals.viewsTotal}`,
            icon: Eye,
          },
          { label: "Enquiries", value: String(data.totals.enquiryCount), icon: MessageSquareText },
          { label: "Favorites", value: String(data.totals.favoriteCount), icon: Heart },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="border-border bg-surface shadow-subtle">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{kpi.label}</span>
                  <Icon className="h-3.5 w-3.5 text-accent" />
                </div>
                <p className="mt-1.5 font-display text-2xl font-bold text-foreground">{kpi.value}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="border-border bg-surface shadow-subtle">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
          <CardTitle className="flex items-center gap-2 font-display text-lg">
            <BarChart3 className="h-4 w-4 text-accent" />
            <span>Daily Traffic Trend ({rangeDays} Days)</span>
          </CardTitle>
          {loading ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : null}
        </CardHeader>
        <CardContent className="p-5">
          {data.totals.viewsTotal === 0 ? (
            <div className="space-y-3">
              <OwnerAnalyticsChart series={data.series} />
              <p className="text-center text-xs text-muted-foreground">{emptyDescription}</p>
            </div>
          ) : (
            <OwnerAnalyticsChart series={data.series} />
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="font-display text-lg">Top Performing Properties</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {data.topProperties.length === 0 ? (
              <p className="p-6 text-center text-xs text-muted-foreground">No scoped listings yet.</p>
            ) : (
              data.topProperties.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 p-4 text-xs">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <PropertyStatusBadge status={p.status as ListingStatusValue} />
                      {p.assignedToName ? <span className="text-accent">{p.assignedToName}</span> : null}
                    </div>
                    <Link
                      href={`/dashboard/broker/properties/${p.id}/analytics`}
                      className="mt-1 block truncate font-semibold text-foreground hover:text-accent hover:underline"
                    >
                      {p.title}
                    </Link>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-bold text-foreground">{p.viewsTotal} views</p>
                    <p className="text-muted-foreground">{p.enquiryCount} enq · {p.favoriteCount} fav</p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {data.byAgentSummary.length > 0 ? (
          <Card className="border-border bg-surface shadow-subtle">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="flex items-center gap-2 font-display text-lg">
                <Users className="h-4 w-4 text-accent" />
                <span>Performance by Assigned Agent</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {data.byAgentSummary.map((agent) => (
                <div key={agent.userId} className="flex items-center justify-between p-4 text-xs">
                  <div>
                    <p className="font-semibold text-foreground">{agent.fullName}</p>
                    <p className="text-muted-foreground">{agent.assignedCount} assigned properties</p>
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/dashboard/broker/agency/assignments">{agent.viewsTotal} total views</Link>
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}
      </div>

      {crmData ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            {[
              { label: `Pipeline Leads (${crmData.rangeDays}d)`, value: String(crmData.summary.totalLeads) },
              { label: "Lead → Won Rate", value: `${crmData.summary.conversionRatePct}%` },
              {
                label: "Visits Completed / Req",
                value: `${crmData.summary.visitsCompleted} / ${crmData.summary.visitsRequested}`,
              },
              { label: "Overdue Follow-Ups", value: String(crmData.summary.overdueFollowUps) },
            ].map((item) => (
              <Card key={item.label} className="border-border bg-surface shadow-subtle">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                  <p className="mt-1 font-display text-xl font-bold text-foreground">
                    {item.value}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader className="border-b border-border pb-3">
                <CardTitle className="font-display text-base">CRM Funnel by Stage</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-border p-0 text-xs">
                {crmData.byStatus.length === 0 ? (
                  <p className="p-5 text-muted-foreground">No leads recorded in this period.</p>
                ) : (
                  crmData.byStatus.map((row) => (
                    <div key={row.status} className="flex items-center justify-between px-4 py-2.5">
                      <span className="font-medium text-foreground">{row.status.replaceAll("_", " ")}</span>
                      <span className="font-mono font-bold text-foreground">{row.count}</span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader className="border-b border-border pb-3">
                <CardTitle className="font-display text-base">Lead Conversion by Agent</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-border p-0 text-xs">
                {crmData.byAgent.length === 0 ? (
                  <p className="p-5 text-muted-foreground">
                    No agent-assigned conversion metrics recorded yet.
                  </p>
                ) : (
                  crmData.byAgent.map((ag) => (
                    <div key={ag.agentId} className="flex items-center justify-between px-4 py-2.5">
                      <span className="font-medium text-foreground">{ag.agentName}</span>
                      <span className="text-muted-foreground">
                        {ag.totalLeads} leads · <strong className="text-foreground">{ag.closedWon}</strong> won
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
