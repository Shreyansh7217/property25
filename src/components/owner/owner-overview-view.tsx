"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  Building2,
  CheckCircle2,
  Clock3,
  Edit3,
  Heart,
  HelpCircle,
  LifeBuoy,
  MessageSquareText,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { OwnerAnalyticsChart } from "@/components/owner/owner-analytics-chart";
import { OwnerRecentEnquiriesCard } from "@/components/owner/owner-enquiry-preview";
import { OwnerPropertyCard } from "@/components/owner/owner-property-card";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { OwnerDashboardOverviewDto } from "@/modules/owner/service";

export interface OwnerOverviewViewProps {
  initialOverview: OwnerDashboardOverviewDto;
  /** Optional Self-Owner 30-day listing plan slot rendered cleanly beneath page intro */
  planBanner?: React.ReactNode;
  /** Optional recoverable error notice (never masquerades as an empty portfolio) */
  errorMessage?: string | null;
  /** Optional custom retry handler */
  onRetry?: () => void | Promise<void>;
}

export function OwnerOverviewView({
  initialOverview,
  planBanner,
  errorMessage = null,
  onRetry,
}: OwnerOverviewViewProps) {
  const [overview, setOverview] = React.useState(initialOverview);
  const [refreshError, setRefreshError] = React.useState<string | null>(errorMessage);
  const [retrying, setRetrying] = React.useState(false);

  React.useEffect(() => {
    setOverview(initialOverview);
  }, [initialOverview]);

  React.useEffect(() => {
    setRefreshError(errorMessage);
  }, [errorMessage]);

  async function handleRetry() {
    if (onRetry) {
      setRetrying(true);
      try {
        await onRetry();
        setRefreshError(null);
      } finally {
        setRetrying(false);
      }
      return;
    }
    setRetrying(true);
    try {
      const res = await fetch("/api/owner/overview", { cache: "no-store" });
      if (!res.ok) {
        setRefreshError("Could not refresh your portfolio right now. Please try again.");
        return;
      }
      const next = (await res.json()) as OwnerDashboardOverviewDto;
      setOverview(next);
      setRefreshError(null);
    } catch {
      setRefreshError("Network connection interrupted. Your last confirmed portfolio remains visible.");
    } finally {
      setRetrying(false);
    }
  }

  const {
    summary,
    recentProperties,
    pendingActionProperties,
    recentEnquiries,
    analyticsOverview,
    recentNotifications,
    isVerificationPending,
    showOwnerAnalytics,
    cmsConfig,
    cmsFaqs,
    accountSummary,
  } = overview;

  const isEmptyInventory = summary.totalListings === 0 && recentProperties.length === 0;
  const isSingleProperty =
    !isEmptyInventory &&
    summary.totalListings === 1 &&
    recentProperties.length === 1;
  const pendingReviewTotal =
    summary.pendingModerationListings + summary.pendingRevisionListings;
  const hasActionRequired =
    isVerificationPending || pendingActionProperties.length > 0;
  const ownerDisplayName =
    accountSummary.displayName || accountSummary.fullName || "Property Owner";

  const portfolioMetrics = [
    {
      label: "Total Properties",
      value: summary.totalListings,
      detail:
        summary.draftListings > 0
          ? `${summary.draftListings} draft${summary.draftListings === 1 ? "" : "s"} · ${summary.soldOrRentedListings} closed`
          : `${summary.soldOrRentedListings} sold or rented`,
      icon: Building2,
      iconClass: "text-slate-blue-700 bg-secondary/10",
    },
    {
      label: "Active Listings",
      value: summary.activeListings,
      detail:
        summary.pausedListings > 0
          ? `${summary.pausedListings} paused`
          : "Live on marketplace",
      icon: CheckCircle2,
      iconClass: "text-emerald-700 bg-emerald-50",
    },
    {
      label: "Pending Review",
      value: pendingReviewTotal,
      detail:
        summary.changesRequestedListings > 0
          ? `${summary.changesRequestedListings} need attention`
          : "Awaiting moderation",
      icon: Clock3,
      iconClass: "text-amber-700 bg-amber-50",
    },
    {
      label: "Buyer Enquiries",
      value: summary.totalEnquiries,
      detail: `${summary.totalViews.toLocaleString("en-IN")} views · ${summary.totalFavorites.toLocaleString("en-IN")} saved`,
      icon: MessageSquareText,
      iconClass: "text-primary bg-primary/10",
    },
  ];

  const performanceSection =
    showOwnerAnalytics && cmsConfig.showPerformanceWidget ? (
      <Card className="min-w-0 border-border bg-surface shadow-subtle">
        <CardHeader className="flex flex-col justify-between gap-2 border-b border-border/80 px-5 py-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2 font-display text-lg text-foreground">
              <BarChart3 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>30-Day Listing Performance</span>
            </CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {cmsConfig.analyticsDisclaimer}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3 text-left sm:text-right">
            <div>
              <p className="text-sm font-bold text-foreground tabular-nums">
                {analyticsOverview.totals.periodViews.toLocaleString("en-IN")} views
              </p>
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {analyticsOverview.totals.periodUniqueViews.toLocaleString("en-IN")} unique (30d)
              </p>
            </div>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-9 gap-1 rounded-xl border-border bg-background/60 px-3 text-xs font-semibold text-primary hover:bg-primary/5"
            >
              <Link href="/dashboard/owner/analytics">
                <span>Full Report</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 p-4 sm:p-5">
          {/* Equivalent Numeric Summary Row */}
          <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-border/70 bg-background/60 p-3 text-center sm:text-left">
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">All-Time Views</p>
              <p className="mt-0.5 font-display text-base font-bold text-foreground tabular-nums sm:text-lg">
                {analyticsOverview.totals.viewsTotal.toLocaleString("en-IN")}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">30-Day Unique</p>
              <p className="mt-0.5 font-display text-base font-bold text-foreground tabular-nums sm:text-lg">
                {analyticsOverview.totals.periodUniqueViews.toLocaleString("en-IN")}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-muted-foreground">Shortlisted</p>
              <p className="mt-0.5 font-display text-base font-bold text-foreground tabular-nums sm:text-lg">
                {analyticsOverview.totals.favoriteCount.toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          <OwnerAnalyticsChart series={analyticsOverview.series} />

          {analyticsOverview.topProperties.length > 0 ? (
            <div className="min-w-0 space-y-2.5 border-t border-border/80 pt-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                Property Performance Summary
              </p>
              <div className="grid min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-2">
                {analyticsOverview.topProperties.slice(0, 4).map((tp) => (
                  <Link
                    key={tp.id}
                    href={`/dashboard/owner/properties/${tp.id}/analytics`}
                    className="flex min-w-0 items-center justify-between gap-2.5 overflow-hidden rounded-xl border border-border/80 bg-background/50 px-3 py-2.5 text-xs transition-colors hover:border-primary/40 hover:bg-background"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-foreground">{tp.title}</p>
                      <p className="mt-0.5 truncate text-[11px] text-muted-foreground tabular-nums">
                        {tp.enquiryCount} {tp.enquiryCount === 1 ? "enquiry" : "enquiries"} ·{" "}
                        {tp.favoriteCount} saved
                      </p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap font-semibold text-primary tabular-nums">
                      {tp.viewsTotal.toLocaleString("en-IN")} views
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    ) : null;

  return (
    <div className="space-y-7 sm:space-y-8">
      {/* 1. CALM ARCHITECTURAL PAGE INTRODUCTION (Single H1 — No Dark Marketing Banner) */}
      <header className="flex flex-col justify-between gap-4 border-b border-border/80 pb-6 sm:flex-row sm:items-end">
        <div className="max-w-2xl space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
            {cmsConfig.welcomeEyebrow || "Property Owner Workspace"}
          </p>
          <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-foreground sm:text-[32px]">
            {cmsConfig.welcomeHeading || "My property dashboard"}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            Welcome back,{" "}
            <span className="font-semibold text-foreground">{ownerDisplayName}</span>.{" "}
            Manage your listings, respond to genuine buyer enquiries, and monitor real listing views.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <Button
            asChild
            size="lg"
            className="h-12 w-full gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-subtle hover:bg-primary-hover sm:h-11 sm:w-auto"
          >
            <Link href="/post-property">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>Post Property</span>
            </Link>
          </Button>
          {!isEmptyInventory ? (
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-11 w-full rounded-xl border-border bg-surface px-4 text-sm font-medium text-foreground hover:bg-background sm:w-auto"
            >
              <Link href="/dashboard/owner/properties">All Properties</Link>
            </Button>
          ) : null}
        </div>
      </header>

      {/* Recoverable Error Alert (Never Disguised as Empty Portfolio) */}
      {refreshError ? (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-destructive"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-foreground">
                Unable to load latest owner updates
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">{refreshError}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={retrying}
            onClick={handleRetry}
            className="h-10 shrink-0 gap-1.5 border-border bg-surface text-xs font-semibold sm:h-9"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${retrying ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>{retrying ? "Retrying..." : "Retry"}</span>
          </Button>
        </div>
      ) : null}

      {/* 2. SELF-OWNER 30-DAY LISTING PLAN SLOT (Passed cleanly from Server Page) */}
      {planBanner}

      {/* 3. ACTION REQUIRED CENTER (Only Shown When Actual Actionable Conditions Exist) */}
      {hasActionRequired && cmsConfig.showPendingActions ? (
        <section aria-label="Listing items requiring attention" className="space-y-3">
          {isVerificationPending ? (
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/75 p-4 text-sm sm:flex-row sm:items-center sm:p-5">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  className="mt-0.5 h-5 w-5 shrink-0 text-amber-800"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <p className="font-semibold text-foreground">
                    {cmsConfig.verificationNoticeTitle}
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {cmsConfig.verificationNoticeBody}
                  </p>
                </div>
              </div>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-10 shrink-0 border-amber-300 bg-surface text-xs font-semibold text-foreground hover:bg-amber-50 sm:h-9"
              >
                <Link href="/dashboard/owner/profile">Review Owner Profile</Link>
              </Button>
            </div>
          ) : null}

          {pendingActionProperties.length > 0 ? (
            <div className="rounded-2xl border border-amber-200/90 bg-surface p-4 shadow-subtle sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle
                    className="h-4 w-4 shrink-0 text-amber-700"
                    aria-hidden="true"
                  />
                  <h2 className="font-display text-base font-semibold text-foreground">
                    Needs Your Attention ({pendingActionProperties.length})
                  </h2>
                </div>
                <Link
                  href="/dashboard/owner/properties"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Open Property Manager
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {pendingActionProperties.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border/80 bg-background/60 p-3.5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <PropertyStatusBadge status={item.status} />
                        {item.hasPendingRevision ? (
                          <Badge variant="warning" className="text-[10px]">
                            Revision Queued
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-sm font-semibold text-foreground">{item.title}</p>
                      {item.moderationReason ? (
                        <p className="text-xs leading-relaxed text-amber-900">
                          {item.moderationReason}
                        </p>
                      ) : item.mediaCount === 0 ? (
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          Add at least one clear property photograph before submitting for review.
                        </p>
                      ) : (
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          Review listing details and complete any remaining fields.
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                      <Link
                        href={`/dashboard/owner/properties/${item.id}/edit`}
                        className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Resume Editing</span>
                      </Link>
                      <Link
                        href={`/dashboard/owner/properties/${item.id}`}
                        className="font-medium text-slate-blue-700 hover:text-foreground hover:underline"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* 4. COMPACT 4-CARD OWNER PORTFOLIO SUMMARY (Tabular Numerals, Comfortable Spacing) */}
      <section aria-label="Property portfolio summary">
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
          {portfolioMetrics.map((metric) => {
            const Icon = metric.icon;
            return (
              <Card
                key={metric.label}
                className="rounded-2xl border-border bg-surface shadow-subtle"
              >
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground sm:text-[13px]">
                      {metric.label}
                    </span>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${metric.iconClass}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-3 font-display text-[26px] font-bold leading-none tracking-tight text-foreground tabular-nums sm:text-[32px]">
                    {metric.value.toLocaleString("en-IN")}
                  </p>
                  <p className="mt-2 truncate text-xs text-muted-foreground">
                    {metric.detail}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 5. ADAPTIVE PORTFOLIO EXPERIENCE (0 Properties / 1 Property Spotlight / 2+ Properties Grid) */}
      {isEmptyInventory ? (
        <section aria-label="List your first property">
          <Card className="overflow-hidden rounded-2xl border-border bg-surface shadow-card">
            <div className="grid items-center md:grid-cols-[1.25fr_0.95fr]">
              <CardContent className="space-y-5 p-6 sm:p-8 lg:p-10">
                <Badge
                  variant="secondary"
                  className="w-fit gap-1.5 border-primary/20 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Property Owner Onboarding</span>
                </Badge>

                <div className="space-y-2">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
                    {cmsConfig.onboardingTitle}
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                    {cmsConfig.onboardingDescription}
                  </p>
                </div>

                {/* Clear 3-Step Guidance (Honest, Zero Guaranteed-Sale Promises) */}
                <ol className="grid gap-2.5 text-xs text-foreground sm:grid-cols-3">
                  <li className="rounded-xl border border-border/80 bg-background/70 p-3">
                    <span className="font-display text-sm font-bold text-primary">01</span>
                    <p className="mt-1 font-semibold">Add property details</p>
                    <p className="mt-0.5 text-muted-foreground">
                      Location, configuration, carpet area, and expected price.
                    </p>
                  </li>
                  <li className="rounded-xl border border-border/80 bg-background/70 p-3">
                    <span className="font-display text-sm font-bold text-primary">02</span>
                    <p className="mt-1 font-semibold">Upload clear photos</p>
                    <p className="mt-0.5 text-muted-foreground">
                      Bright daytime rooms, exterior facade, and floor plans.
                    </p>
                  </li>
                  <li className="rounded-xl border border-border/80 bg-background/70 p-3">
                    <span className="font-display text-sm font-bold text-primary">03</span>
                    <p className="mt-1 font-semibold">Submit for review</p>
                    <p className="mt-0.5 text-muted-foreground">
                      Every listing is checked by moderators before going live.
                    </p>
                  </li>
                </ol>

                <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap">
                  <Button
                    asChild
                    size="lg"
                    className="h-12 w-full gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary-hover sm:h-11 sm:w-auto"
                  >
                    <Link href="/post-property">
                      <PlusCircle className="h-4 w-4" aria-hidden="true" />
                      <span>{cmsConfig.onboardingCtaLabel}</span>
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="h-11 w-full rounded-xl border-border bg-surface px-5 text-sm font-medium sm:w-auto"
                  >
                    <Link href="/dashboard/owner/profile">
                      Set Owner Profile Preferences
                    </Link>
                  </Button>
                </div>
              </CardContent>

              {cmsConfig.emptyInventoryImageUrl ? (
                <div className="relative h-64 w-full bg-background md:h-full md:min-h-[340px]">
                  <Image
                    src={cmsConfig.emptyInventoryImageUrl}
                    alt={
                      cmsConfig.emptyInventoryImageAlt ||
                      "Bright residential living interior"
                    }
                    fill
                    unoptimized
                    sizes="(max-width: 768px) 100vw, 42vw"
                    className="object-cover"
                  />
                </div>
              ) : null}
            </div>
          </Card>
        </section>
      ) : (
        <>
          {/* MY PROPERTIES SECTION (Spotlight for 1 Property / Responsive Grid for 2+) */}
          <section aria-label="My properties overview" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  My Properties Preview
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                  {isSingleProperty
                    ? "Your property listing status, engagement, and quick controls"
                    : `Showing ${recentProperties.length} recently updated of ${summary.totalListings.toLocaleString("en-IN")} total listings`}
                </p>
              </div>
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="h-9 gap-1.5 text-xs font-semibold text-primary hover:bg-primary/5"
              >
                <Link href="/dashboard/owner/properties">
                  <span>Manage All Properties</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>

            {isSingleProperty ? (
              <OwnerPropertyCard
                property={recentProperties[0]!}
                variant="spotlight"
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {recentProperties.slice(0, 6).map((prop) => (
                  <OwnerPropertyCard key={prop.id} property={prop} variant="grid" />
                ))}
              </div>
            )}
          </section>

          {/* LOWER WORKSPACE: PERFORMANCE + RECENT ENQUIRIES & NOTIFICATIONS */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="min-w-0 space-y-6 xl:col-span-7">
              {performanceSection}
            </div>

            <div className="min-w-0 space-y-6 xl:col-span-5">
              {cmsConfig.showEnquiryPreview ? (
                <OwnerRecentEnquiriesCard
                  enquiries={recentEnquiries}
                  totalEnquiries={summary.totalEnquiries}
                  emptyNotice={cmsConfig.enquiryFeatureNotice}
                />
              ) : null}

              {/* Compact Owner Notifications Feed */}
              <Card className="border-border bg-surface shadow-subtle">
                <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/80 px-5 py-4">
                  <CardTitle className="flex items-center gap-2 font-display text-lg text-foreground">
                    <Bell className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>Recent Notifications</span>
                  </CardTitle>
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="h-9 px-2.5 text-xs font-semibold text-primary hover:bg-primary/5"
                  >
                    <Link href="/dashboard/owner/notifications">
                      View All ({summary.unreadNotifications})
                    </Link>
                  </Button>
                </CardHeader>
                <CardContent className="p-4 sm:p-5">
                  {recentNotifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">
                      Moderation updates, enquiry alerts, and payment confirmations appear here.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {recentNotifications.slice(0, 4).map((n) => (
                        <div
                          key={n.id}
                          className="rounded-xl border border-border/80 bg-background/50 p-3.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-foreground">{n.title}</span>
                            {!n.readAt ? (
                              <Badge variant="accent" className="text-[10px]">
                                New
                              </Badge>
                            ) : null}
                          </div>
                          <p className="mt-1 leading-relaxed text-muted-foreground">{n.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}

      {/* 6. CALM OWNER GUIDANCE, QUICK LINKS & SUPPORT ACCESS */}
      <section aria-label="Owner guidance and helpful resources" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/80 px-5 py-4">
            <CardTitle className="font-display text-lg text-foreground">
              Owner Quick Actions
            </CardTitle>
            <Link
              href="/dashboard/support"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-blue-700 hover:text-primary"
            >
              <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Need Help?</span>
            </Link>
          </CardHeader>
          <CardContent className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
            {cmsConfig.quickActions.map((qa) => (
              <Link
                key={qa.id}
                href={qa.href}
                className="group flex flex-col justify-between rounded-xl border border-border/80 bg-background/50 p-4 transition-colors hover:border-primary/35 hover:bg-background"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground group-hover:text-primary">
                    {qa.label}
                  </span>
                  {qa.badge ? (
                    <Badge
                      variant="secondary"
                      className="border-primary/20 bg-primary/10 text-[10px] font-semibold text-primary"
                    >
                      {qa.badge}
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {qa.description}
                </p>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border/80 px-5 py-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg text-foreground">
              <Heart className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Owner Tips &amp; Listing Guidance</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-4 sm:p-5">
            {cmsConfig.ownerTips.map((tip) => (
              <div
                key={tip.id}
                className="rounded-xl border border-border/80 bg-background/50 p-3.5 text-xs"
              >
                <p className="font-semibold text-foreground">{tip.title}</p>
                <p className="mt-1 leading-relaxed text-muted-foreground">{tip.body}</p>
              </div>
            ))}

            {cmsFaqs.length > 0 ? (
              <div className="space-y-2 border-t border-border/80 pt-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <HelpCircle className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Frequently Asked Questions</span>
                </p>
                {cmsFaqs.map((faq) => (
                  <details
                    key={faq.question}
                    className="rounded-xl border border-border/80 bg-background/40 px-3.5 py-2.5 text-xs"
                  >
                    <summary className="cursor-pointer font-semibold text-foreground">
                      {faq.question}
                    </summary>
                    <p className="mt-1.5 leading-relaxed text-muted-foreground">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
