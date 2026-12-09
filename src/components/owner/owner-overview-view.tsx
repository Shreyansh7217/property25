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
  Eye,
  Heart,
  HelpCircle,
  MessageSquareText,
  PauseCircle,
  PlusCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { OwnerAnalyticsChart } from "@/components/owner/owner-analytics-chart";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatIndianPrice } from "@/lib/utils/format";
import type { OwnerDashboardOverviewDto } from "@/modules/owner/service";

export interface OwnerOverviewViewProps {
  initialOverview: OwnerDashboardOverviewDto;
}

export function OwnerOverviewView({ initialOverview }: OwnerOverviewViewProps) {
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
  } = initialOverview;

  const isEmptyInventory = summary.totalListings === 0;

  return (
    <div className="space-y-6">
      {/* Editorial Welcome Header */}
      <section className="overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-primary via-primary to-slate-900 p-6 text-primary-foreground shadow-card sm:p-8">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
              {cmsConfig.welcomeEyebrow}
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {cmsConfig.welcomeHeading}
            </h1>
            <p className="text-sm leading-6 text-slate-200">
              Welcome back, <span className="font-semibold text-white">{accountSummary.displayName || accountSummary.fullName}</span>.{" "}
              {cmsConfig.welcomeSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" variant="accent" className="gap-2 font-semibold shadow-subtle">
              <Link href="/post-property">
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>Post New Property</span>
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <Link href="/dashboard/owner/properties">
                <span>View My Properties</span>
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {isVerificationPending ? (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
            <div>
              <p className="font-semibold text-foreground">{cmsConfig.verificationNoticeTitle}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{cmsConfig.verificationNoticeBody}</p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="shrink-0">
            <Link href="/dashboard/owner/profile">Review Owner Profile</Link>
          </Button>
        </div>
      ) : null}

      {/* Real Database Portfolio Summary Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
        {[
          {
            label: "Total Properties",
            value: summary.totalListings,
            hint: `${summary.draftListings} draft${summary.draftListings === 1 ? "" : "s"}`,
            icon: Building2,
          },
          {
            label: "Active Published",
            value: summary.activeListings,
            hint: `${summary.pausedListings} paused`,
            icon: CheckCircle2,
          },
          {
            label: "Pending Review",
            value: summary.pendingModerationListings + summary.pendingRevisionListings,
            hint: `${summary.changesRequestedListings} action needed`,
            icon: Clock3,
          },
          {
            label: "Drafts & Closed",
            value: summary.draftListings + summary.soldOrRentedListings,
            hint: `${summary.soldOrRentedListings} sold / rented`,
            icon: PauseCircle,
          },
          {
            label: "Total Views",
            value: summary.totalViews,
            hint: `${summary.totalUniqueViews} unique`,
            icon: Eye,
          },
          {
            label: "Total Enquiries",
            value: summary.totalEnquiries,
            hint: `${summary.totalFavorites} saved`,
            icon: MessageSquareText,
          },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <Card key={metric.label} className="border-border bg-surface shadow-subtle">
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {metric.label}
                  </span>
                  <Icon className="h-4 w-4 text-accent" aria-hidden="true" />
                </div>
                <p className="mt-2 font-display text-2xl font-bold text-foreground">
                  {metric.value.toLocaleString("en-IN")}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{metric.hint}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Onboarding Empty State vs Rich Live Workspace */}
      {isEmptyInventory ? (
        <Card className="overflow-hidden border-border bg-surface shadow-card">
          <div className="grid items-center gap-6 md:grid-cols-[1.2fr_0.8fr]">
            <CardContent className="space-y-4 p-6 sm:p-8">
              <Badge variant="accent" className="w-fit gap-1">
                <Sparkles className="h-3.5 w-3.5" />
                Ready to List
              </Badge>
              <h3 className="font-display text-2xl font-bold text-foreground">
                {cmsConfig.onboardingTitle}
              </h3>
              <p className="text-sm leading-6 text-muted-foreground">
                {cmsConfig.onboardingDescription}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Button asChild variant="accent" size="lg" className="gap-2">
                  <Link href="/post-property">
                    <PlusCircle className="h-4 w-4" />
                    <span>{cmsConfig.onboardingCtaLabel}</span>
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/dashboard/owner/profile">Set Owner Profile Preferences</Link>
                </Button>
              </div>
            </CardContent>
            {cmsConfig.emptyInventoryImageUrl ? (
              <div className="relative h-64 w-full md:h-full md:min-h-[260px]">
                <Image
                  src={cmsConfig.emptyInventoryImageUrl}
                  alt={cmsConfig.emptyInventoryImageAlt || "Property interior showcase"}
                  fill
                  unoptimized
                  sizes="(max-width: 768px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
            ) : null}
          </div>
        </Card>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          {/* Left Column: My Properties Preview + Performance Chart */}
          <div className="space-y-6">
            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-border pb-4">
                <div>
                  <CardTitle className="font-display text-lg">My Properties Preview</CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Most recently updated residential, commercial, plot, or PG listings
                  </p>
                </div>
                <Button asChild variant="ghost" size="sm" className="gap-1 text-accent">
                  <Link href="/dashboard/owner/properties">
                    <span>Manage All</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="divide-y divide-border p-0">
                {recentProperties.map((prop) => {
                  const isRental = prop.purposeCode === "RENT" || prop.purposeCode === "LEASE";
                  return (
                    <div
                      key={prop.id}
                      className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-muted">
                          {prop.coverImageUrl ? (
                            <Image
                              src={prop.coverImageUrl}
                              alt={prop.title}
                              fill
                              unoptimized
                              sizes="96px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[10px] text-muted-foreground">
                              No Cover
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <PropertyStatusBadge status={prop.status} />
                            {prop.hasPendingRevision ? (
                              <Badge variant="warning" className="text-[10px]">
                                Revision Pending
                              </Badge>
                            ) : null}
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {prop.referenceCode}
                            </span>
                          </div>
                          <Link
                            href={`/dashboard/owner/properties/${prop.id}`}
                            className="block truncate font-semibold text-foreground hover:text-accent hover:underline"
                          >
                            {prop.title}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {prop.locality}, {prop.city} ·{" "}
                            <strong className="text-foreground">
                              {prop.price > 0
                                ? `${formatIndianPrice(prop.price).compactFormatted}${isRental ? " / mo" : ""}`
                                : "Price Pending"}
                            </strong>{" "}
                            · {prop.viewsTotal} views
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Button asChild size="sm" variant="outline" className="h-8 gap-1 px-2.5 text-xs">
                          <Link href={`/dashboard/owner/properties/${prop.id}`}>
                            <span>Inspect</span>
                          </Link>
                        </Button>
                        <Button asChild size="sm" variant="ghost" className="h-8 gap-1 px-2.5 text-xs">
                          <Link href={`/dashboard/properties/${prop.id}/edit`}>
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </Link>
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {showOwnerAnalytics && cmsConfig.showPerformanceWidget ? (
              <Card className="border-border bg-surface shadow-subtle">
                <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <CardTitle className="flex items-center gap-2 font-display text-lg">
                      <BarChart3 className="h-4 w-4 text-accent" />
                      <span>30-Day Listing Performance</span>
                    </CardTitle>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {cmsConfig.analyticsDisclaimer}
                    </p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="font-bold text-foreground">
                      {analyticsOverview.totals.periodViews.toLocaleString("en-IN")} views (30d)
                    </p>
                    <p className="text-muted-foreground">
                      {analyticsOverview.totals.periodUniqueViews.toLocaleString("en-IN")} unique
                    </p>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 p-5">
                  <OwnerAnalyticsChart series={analyticsOverview.series} />
                  {analyticsOverview.topProperties.length > 0 ? (
                    <div className="space-y-2 border-t border-border pt-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Top Performing Properties
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {analyticsOverview.topProperties.slice(0, 4).map((tp) => (
                          <Link
                            key={tp.id}
                            href={`/dashboard/owner/properties/${tp.id}/analytics`}
                            className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-3 py-2 text-xs transition hover:border-accent/50"
                          >
                            <span className="truncate font-medium text-foreground">{tp.title}</span>
                            <span className="ml-2 shrink-0 font-semibold text-accent">
                              {tp.viewsTotal} views
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ) : null}
          </div>

          {/* Right Column: Pending Actions + Recent Enquiries + Recent Notifications */}
          <div className="space-y-6">
            {cmsConfig.showPendingActions ? (
              <Card className="border-border bg-surface shadow-subtle">
                <CardHeader className="border-b border-border pb-4">
                  <CardTitle className="flex items-center gap-2 font-display text-lg">
                    <AlertTriangle className="h-4 w-4 text-warning" />
                    <span>Pending Actions &amp; Moderation</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  {pendingActionProperties.length === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">
                      No drafts, change requests, or pending reviews require immediate action.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {pendingActionProperties.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-border bg-background/60 p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <PropertyStatusBadge status={item.status} />
                            {item.hasPendingRevision ? (
                              <Badge variant="warning" className="text-[10px]">
                                Revision Queued
                              </Badge>
                            ) : null}
                          </div>
                          <p className="mt-1.5 font-semibold text-foreground">{item.title}</p>
                          {item.moderationReason ? (
                            <p className="mt-1 text-warning">{item.moderationReason}</p>
                          ) : item.mediaCount === 0 ? (
                            <p className="mt-1 text-muted-foreground">
                              Add at least 1 property photo before submitting for approval.
                            </p>
                          ) : null}
                          <div className="mt-2.5 flex gap-2">
                            <Link
                              href={`/dashboard/owner/properties/${item.id}`}
                              className="font-semibold text-accent hover:underline"
                            >
                              View Details
                            </Link>
                            <Link
                              href={`/dashboard/properties/${item.id}/edit`}
                              className="font-medium text-muted-foreground hover:text-foreground"
                            >
                              Resume Editing
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : null}

            {cmsConfig.showEnquiryPreview ? (
              <Card className="border-border bg-surface shadow-subtle">
                <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border pb-4">
                  <CardTitle className="flex items-center gap-2 font-display text-lg">
                    <MessageSquareText className="h-4 w-4 text-accent" />
                    <span>Recent Enquiries</span>
                  </CardTitle>
                  <Button asChild variant="ghost" size="sm" className="text-xs text-accent">
                    <Link href="/dashboard/owner/enquiries">Open Inbox</Link>
                  </Button>
                </CardHeader>
                <CardContent className="p-4">
                  {recentEnquiries.length === 0 ? (
                    <div className="space-y-2 rounded-xl border border-dashed border-border bg-background/40 p-4 text-xs">
                      <p className="font-semibold text-foreground">No enquiries received yet</p>
                      <p className="leading-5 text-muted-foreground">
                        {cmsConfig.enquiryFeatureNotice}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {recentEnquiries.map((enq) => (
                        <Link
                          key={enq.id}
                          href="/dashboard/owner/enquiries"
                          className="block rounded-xl border border-border bg-background/50 p-3 text-xs transition hover:border-accent/40"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-foreground">
                              {enq.senderDisplayName}
                            </span>
                            <Badge variant="outline" className="text-[10px]">
                              {enq.status}
                            </Badge>
                          </div>
                          {enq.propertyTitle ? (
                            <p className="mt-1 truncate text-accent">{enq.propertyTitle}</p>
                          ) : null}
                          <p className="mt-1 line-clamp-2 text-muted-foreground">{enq.message}</p>
                        </Link>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : null}

            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border pb-4">
                <CardTitle className="flex items-center gap-2 font-display text-lg">
                  <Bell className="h-4 w-4 text-accent" />
                  <span>Recent Notifications</span>
                </CardTitle>
                <Button asChild variant="ghost" size="sm" className="text-xs text-accent">
                  <Link href="/dashboard/owner/notifications">
                    View All ({summary.unreadNotifications} unread)
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="p-4">
                {recentNotifications.length === 0 ? (
                  <p className="py-3 text-center text-xs text-muted-foreground">
                    Moderation decisions, listing submissions, and system notices appear here.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {recentNotifications.slice(0, 4).map((n) => (
                      <div
                        key={n.id}
                        className="rounded-xl border border-border bg-background/50 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground">{n.title}</span>
                          {!n.readAt ? (
                            <Badge variant="accent" className="text-[9px]">
                              New
                            </Badge>
                          ) : null}
                        </div>
                        <p className="mt-1 text-muted-foreground">{n.body}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* CMS Quick Actions & Guidance */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="font-display text-lg">Owner Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 p-5 sm:grid-cols-2">
            {cmsConfig.quickActions.map((qa) => (
              <Link
                key={qa.id}
                href={qa.href}
                className="flex flex-col justify-between rounded-xl border border-border bg-background/50 p-4 transition hover:border-accent/50 hover:bg-surface-muted/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">{qa.label}</span>
                  {qa.badge ? (
                    <Badge variant="accent" className="text-[10px]">
                      {qa.badge}
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">{qa.description}</p>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg">
              <Heart className="h-4 w-4 text-accent" />
              <span>Owner Tips &amp; Policy Highlights</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-5">
            {cmsConfig.ownerTips.map((tip) => (
              <div
                key={tip.id}
                className="rounded-xl border border-border bg-background/50 p-3.5 text-xs"
              >
                <p className="font-semibold text-foreground">{tip.title}</p>
                <p className="mt-1 leading-5 text-muted-foreground">{tip.body}</p>
              </div>
            ))}
            {cmsFaqs.length > 0 ? (
              <div className="space-y-2 border-t border-border pt-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <HelpCircle className="h-3.5 w-3.5 text-accent" />
                  Frequently Asked Questions
                </p>
                {cmsFaqs.map((faq) => (
                  <details key={faq.question} className="rounded-lg border border-border bg-background/40 px-3 py-2 text-xs">
                    <summary className="cursor-pointer font-semibold text-foreground">
                      {faq.question}
                    </summary>
                    <p className="mt-1.5 leading-5 text-muted-foreground">{faq.answer}</p>
                  </details>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
