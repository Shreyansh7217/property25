"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, BarChart3, Eye, Heart, Loader2, MessageSquareText, Users } from "lucide-react";
import { OwnerAnalyticsChart } from "@/components/owner/owner-analytics-chart";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PropertyAnalyticsResult } from "@/modules/properties/analytics-service";
import type { ListingStatusValue } from "@/validations/property";

export interface OwnerPropertyAnalyticsViewProps {
  initialAnalytics: PropertyAnalyticsResult;
  backHref?: string;
}

export function OwnerPropertyAnalyticsView({
  initialAnalytics,
  backHref,
}: OwnerPropertyAnalyticsViewProps) {
  const [analytics, setAnalytics] = React.useState(initialAnalytics);
  const [rangeDays, setRangeDays] = React.useState<7 | 30 | 90>(
    (initialAnalytics.rangeDays as 7 | 30 | 90) || 30
  );
  const [loading, setLoading] = React.useState(false);

  async function switchRange(nextRange: 7 | 30 | 90) {
    setRangeDays(nextRange);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/owner/properties/${encodeURIComponent(analytics.propertyId)}/analytics?rangeDays=${nextRange}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const fresh = (await res.json()) as PropertyAnalyticsResult;
        setAnalytics(fresh);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="gap-1.5">
          <Link href={backHref ?? `/dashboard/owner/properties/${analytics.propertyId}`}>
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Property Summary</span>
          </Link>
        </Button>

        <div className="flex items-center gap-1.5 rounded-lg border border-border bg-surface p-1">
          {([7, 30, 90] as const).map((days) => (
            <button
              key={days}
              type="button"
              disabled={loading}
              onClick={() => void switchRange(days)}
              className={
                rangeDays === days
                  ? "rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground"
                  : "rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
              }
            >
              Last {days} Days
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <PropertyStatusBadge status={analytics.status as ListingStatusValue} />
          <Badge variant="outline" className="font-mono text-xs">
            {analytics.referenceCode}
          </Badge>
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold text-foreground">
          {analytics.propertyTitle}
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Real-time privacy-safe analytics recorded strictly from non-owner public listing visits, enquiries, and saved favorites.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        {[
          {
            label: `Views (${rangeDays}d / Total)`,
            value: `${analytics.totals.periodViews} / ${analytics.totals.viewsTotal}`,
            icon: Eye,
          },
          {
            label: `Unique Visitors (${rangeDays}d / Total)`,
            value: `${analytics.totals.periodUniqueViews} / ${analytics.totals.uniqueViewsTotal}`,
            icon: Users,
          },
          {
            label: "Buyer Enquiries",
            value: String(analytics.totals.enquiryCount),
            icon: MessageSquareText,
          },
          {
            label: "Saved Favorites",
            value: String(analytics.totals.favoriteCount),
            icon: Heart,
          },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <Card key={metric.label} className="border-border bg-surface shadow-subtle">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{metric.label}</span>
                  <Icon className="h-3.5 w-3.5 text-accent" />
                </div>
                <p className="mt-1.5 font-display text-xl font-bold text-foreground">
                  {metric.value}
                </p>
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
          <OwnerAnalyticsChart series={analytics.series} height={240} />
        </CardContent>
      </Card>
    </div>
  );
}
