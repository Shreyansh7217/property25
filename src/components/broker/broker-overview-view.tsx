"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Edit3,
  Eye,
  Heart,
  MessageSquareText,
  PlusCircle,
  ShieldCheck,
  Users,
} from "lucide-react";
import { OwnerAnalyticsChart } from "@/components/owner/owner-analytics-chart";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatIndianPrice } from "@/lib/utils/format";
import type { BrokerDashboardOverview } from "@/types/broker-dashboard";

export function BrokerOverviewView({
  initialOverview,
}: {
  initialOverview: BrokerDashboardOverview;
}) {
  const {
    mode,
    summary,
    broker,
    agency,
    recentProperties,
    assignedProperties,
    pendingTasks,
    recentLeads,
    recentNotifications,
    analytics,
    agencyActivity,
    showBrokerAnalytics,
    cmsConfig,
    cmsFaqs,
  } = initialOverview;

  const verificationBadgeVariant =
    broker.verificationStatus === "VERIFIED"
      ? "success"
      : broker.verificationStatus === "REJECTED" ||
          broker.verificationStatus === "SUSPENDED"
        ? "destructive"
        : "warning";

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-[#6B1D2F] via-[#541524] to-[#110D10] p-6 text-primary-foreground shadow-card sm:p-8">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E6CC80]">
                {cmsConfig.welcomeEyebrow}
              </span>
              <Badge variant="outline" className="border-white/25 bg-white/10 text-[10px] text-white">
                {mode === "AGENCY" && agency
                  ? `${agency.name} · ${agency.callerMembership.roleLabel}`
                  : "Independent Broker"}
              </Badge>
              <Badge variant={verificationBadgeVariant} className="text-[10px]">
                Broker access: {broker.verificationStatus === "VERIFIED" ? "Approved" : broker.verificationStatus.replaceAll("_", " ")}
              </Badge>
            </div>

            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {cmsConfig.welcomeHeading}
            </h2>
            <p className="text-sm leading-6 text-slate-200">
              Welcome back,{" "}
              <span className="font-semibold text-white">
                {broker.displayName || broker.fullName}
              </span>
              . {cmsConfig.welcomeSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {(!agency || agency.callerMembership.canEditAssignedProperties) ? (
              <Button asChild size="lg" variant="accent" className="gap-2 font-semibold shadow-subtle">
                <Link href="/dashboard/broker/properties/new">
                  <PlusCircle className="h-4 w-4" />
                  <span>Add Property</span>
                </Link>
              </Button>
            ) : null}
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <Link href="/dashboard/broker/properties">
                <span>Manage Inventory</span>
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Verification Banner */}
      {cmsConfig.showVerificationBanner && broker.verificationStatus !== "VERIFIED" ? (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
            <div>
              <p className="font-semibold text-foreground">
                {cmsConfig.verificationNoticeTitle} ({broker.verificationStatus.replaceAll("_", " ")})
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {broker.verificationReason || cmsConfig.verificationNoticeBody}
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="shrink-0">
            <Link href="/dashboard/broker/profile">Review Broker Credentials</Link>
          </Button>
        </div>
      ) : null}

      {/* Agency Suspended Alert */}
      {agency && agency.status === "SUSPENDED" ? (
        <div className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
          <div>
            <p className="font-semibold text-destructive">
              Agency Organization Suspended ({agency.name})
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {agency.verificationReason || "Mutating agency team, profile, and assignment actions are paused until administrative review."}
            </p>
          </div>
        </div>
      ) : null}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
        {[
          {
            label: "Total Properties",
            value: summary.totalListings,
            hint: `${summary.draftListings} draft${summary.draftListings === 1 ? "" : "s"}`,
            icon: Building2,
          },
          {
            label: "Published Live",
            value: summary.publishedListings,
            hint: `${summary.pendingApprovalListings} awaiting review`,
            icon: CheckCircle2,
          },
          {
            label: "Pending Approvals",
            value: summary.pendingApprovalListings,
            hint: `${summary.changesRequestedListings} revision needed`,
            icon: Clock3,
          },
          {
            label: "Rejected Listings",
            value: summary.rejectedListings ?? 0,
            hint: "Review feedback and resubmit",
            icon: ClipboardList,
          },
          {
            label: "Public Views",
            value: summary.totalViews,
            hint: `${summary.totalFavorites} saved favorites`,
            icon: Eye,
          },
          {
            label: "Enquiries / Leads",
            value: summary.totalEnquiries,
            hint:
              typeof summary.openFollowUps === "number" ||
              typeof summary.scheduledSiteVisits === "number"
                ? `${summary.openFollowUps ?? 0} follow-ups · ${summary.scheduledSiteVisits ?? 0} visits`
                : `${summary.unreadNotifications} unread alert${summary.unreadNotifications === 1 ? "" : "s"}`,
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
                  <Icon className="h-4 w-4 text-accent" />
                </div>
                <p className="mt-2 font-display text-2xl font-bold text-foreground">
                  {metric.value.toLocaleString("en-IN")}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{metric.hint}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Onboarding vs Populated */}
      {summary.totalListings === 0 && !agency ? (
        <Card className="overflow-hidden border-border bg-surface shadow-card">
          <div className="grid items-center gap-6 md:grid-cols-[1.2fr_0.8fr]">
            <CardContent className="space-y-4 p-6 sm:p-8">
              <Badge variant="accent">Channel Partner Onboarding</Badge>
              <h3 className="font-display text-2xl font-bold text-foreground">
                {cmsConfig.onboardingTitle}
              </h3>
              <p className="text-sm leading-6 text-muted-foreground">
                {cmsConfig.onboardingDescription}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Button asChild variant="accent" size="lg" className="gap-2">
                  <Link href="/dashboard/broker/properties/new">
                    <PlusCircle className="h-4 w-4" />
                    <span>{cmsConfig.onboardingCtaLabel}</span>
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="gap-2">
                  <Link href="/dashboard/broker/agency">
                    <Briefcase className="h-4 w-4" />
                    <span>Create Real Estate Agency</span>
                  </Link>
                </Button>
              </div>
            </CardContent>
            {cmsConfig.bannerImageUrl ? (
              <div className="relative h-60 w-full md:h-full md:min-h-[240px]">
                <Image
                  src={cmsConfig.bannerImageUrl}
                  alt={cmsConfig.bannerImageAlt || "Brokerage workspace banner"}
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
          {/* Left: My Inventory + Assigned Properties + Analytics */}
          <div className="space-y-6">
            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border pb-4">
                <div>
                  <CardTitle className="font-display text-lg">My Brokerage Inventory</CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Recently updated listings in your brokerage or authorized agency scope
                  </p>
                </div>
                <Button asChild variant="ghost" size="sm" className="gap-1 text-accent">
                  <Link href="/dashboard/broker/properties">
                    <span>All Inventory</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="divide-y divide-border p-0">
                {recentProperties.length === 0 ? (
                  <p className="p-6 text-center text-xs text-muted-foreground">
                    {cmsConfig.inventoryEmptyDescription}
                  </p>
                ) : (
                  recentProperties.map((prop) => {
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
                              {prop.assignedToName ? (
                                <Badge variant="accent" className="text-[10px]">
                                  Agent: {prop.assignedToName}
                                </Badge>
                              ) : null}
                              <span className="font-mono text-[10px] text-muted-foreground">
                                {prop.referenceCode}
                              </span>
                            </div>
                            <Link
                              href={`/dashboard/broker/properties/${prop.id}`}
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
                          <Button asChild size="sm" variant="outline" className="h-8 px-2.5 text-xs">
                            <Link href={`/dashboard/broker/properties/${prop.id}`}>Inspect</Link>
                          </Button>
                          <Button asChild size="sm" variant="ghost" className="h-8 gap-1 px-2.5 text-xs">
                            <Link href={`/dashboard/properties/${prop.id}/edit`}>
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit
                            </Link>
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>

            {cmsConfig.showAssignedSection && assignedProperties.length > 0 ? (
              <Card className="border-border bg-surface shadow-subtle">
                <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
                  <CardTitle className="flex items-center gap-2 font-display text-lg">
                    <ClipboardList className="h-4 w-4 text-accent" />
                    <span>Properties Assigned to You</span>
                  </CardTitle>
                  <Button asChild size="sm" variant="ghost" className="text-xs text-accent">
                    <Link href="/dashboard/broker/agency/assignments">Open Assignments</Link>
                  </Button>
                </CardHeader>
                <CardContent className="divide-y divide-border p-0">
                  {assignedProperties.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 p-4 text-xs">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <PropertyStatusBadge status={item.status} />
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {item.referenceCode}
                          </span>
                        </div>
                        <Link
                          href={`/dashboard/broker/properties/${item.id}`}
                          className="mt-1 block truncate text-sm font-semibold text-foreground hover:text-accent hover:underline"
                        >
                          {item.title}
                        </Link>
                        <p className="text-muted-foreground">
                          {item.locality}, {item.city} · Owner: {item.ownerName ?? "Client"}
                        </p>
                      </div>
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/dashboard/broker/properties/${item.id}`}>Manage</Link>
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ) : null}

            {showBrokerAnalytics && cmsConfig.showAnalyticsWidget ? (
              <Card className="border-border bg-surface shadow-subtle">
                <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
                  <div>
                    <CardTitle className="flex items-center gap-2 font-display text-lg">
                      <BarChart3 className="h-4 w-4 text-accent" />
                      <span>30-Day Portfolio Views &amp; Engagement</span>
                    </CardTitle>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {cmsConfig.analyticsMetricsNote}
                    </p>
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/dashboard/broker/analytics">Full Report</Link>
                  </Button>
                </CardHeader>
                <CardContent className="p-5">
                  <OwnerAnalyticsChart series={analytics.series} />
                </CardContent>
              </Card>
            ) : null}
          </div>

          {/* Right: Pending Tasks + CRM Leads + Agency Activity + Notifications */}
          <div className="space-y-6">
            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader className="border-b border-border pb-4">
                <CardTitle className="flex items-center gap-2 font-display text-lg">
                  <Clock3 className="h-4 w-4 text-warning" />
                  <span>Pending Tasks &amp; Review Status</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                {pendingTasks.length === 0 ? (
                  <p className="py-3 text-center text-xs text-muted-foreground">
                    No pending drafts or requested moderation changes.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {pendingTasks.map((task) => (
                      <div key={task.id} className="rounded-xl border border-border bg-background/50 p-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <PropertyStatusBadge status={task.status} />
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {task.referenceCode}
                          </span>
                        </div>
                        <p className="mt-1.5 font-semibold text-foreground">{task.title}</p>
                        {task.moderationReason ? (
                          <p className="mt-1 text-warning">{task.moderationReason}</p>
                        ) : null}
                        <div className="mt-2 flex gap-3">
                          <Link
                            href={`/dashboard/broker/properties/${task.id}`}
                            className="font-semibold text-accent hover:underline"
                          >
                            Open Property
                          </Link>
                          <Link
                            href={`/dashboard/properties/${task.id}/edit`}
                            className="text-muted-foreground hover:text-foreground"
                          >
                            Edit
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {cmsConfig.showCrmSection ? (
              <Card className="border-border bg-surface shadow-subtle">
                <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
                  <CardTitle className="flex items-center gap-2 font-display text-lg">
                    <MessageSquareText className="h-4 w-4 text-accent" />
                    <span>Leads Inbox (CRM)</span>
                  </CardTitle>
                  <Button asChild size="sm" variant="ghost" className="text-xs text-accent">
                    <Link href="/dashboard/broker/leads">Open CRM</Link>
                  </Button>
                </CardHeader>
                <CardContent className="p-4">
                  {recentLeads.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border bg-background/50 p-4 text-xs">
                      <p className="font-semibold text-foreground">{cmsConfig.crmEmptyTitle}</p>
                      <p className="mt-1 leading-5 text-muted-foreground">
                        {cmsConfig.crmEmptyDescription}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {recentLeads.map((lead) => (
                        <Link
                          key={lead.id}
                          href="/dashboard/broker/leads"
                          className="block rounded-xl border border-border bg-background/50 p-3 text-xs hover:border-accent/40"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-foreground">
                              {lead.senderDisplayName}
                            </span>
                            <Badge variant="outline" className="text-[10px]">
                              {lead.status}
                            </Badge>
                          </div>
                          {lead.propertyTitle ? (
                            <p className="mt-1 truncate text-accent">{lead.propertyTitle}</p>
                          ) : null}
                          <p className="mt-1 line-clamp-2 text-muted-foreground">{lead.message}</p>
                        </Link>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : null}

            {cmsConfig.showAgencyActivity && agency ? (
              <Card className="border-border bg-surface shadow-subtle">
                <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
                  <CardTitle className="flex items-center gap-2 font-display text-lg">
                    <Activity className="h-4 w-4 text-accent" />
                    <span>Agency Activity</span>
                  </CardTitle>
                  {agency.callerMembership.canManageTeam ? (
                    <Button asChild size="sm" variant="ghost" className="text-xs text-accent">
                      <Link href="/dashboard/broker/agency/team">
                        <Users className="mr-1 h-3.5 w-3.5" />
                        Team ({agency.memberCount})
                      </Link>
                    </Button>
                  ) : null}
                </CardHeader>
                <CardContent className="p-4">
                  {agencyActivity.length === 0 ? (
                    <p className="py-3 text-center text-xs text-muted-foreground">
                      Membership changes, invitations, and assignment audit events appear here.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {agencyActivity.slice(0, 5).map((item) => (
                        <div key={item.id} className="rounded-lg border border-border bg-background/50 px-3 py-2 text-xs">
                          <p className="font-semibold text-foreground">{item.action}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {item.actorName} ·{" "}
                            {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(
                              new Date(item.createdAt)
                            )}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : null}

            <Card className="border-border bg-surface shadow-subtle">
              <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
                <CardTitle className="flex items-center gap-2 font-display text-lg">
                  <Bell className="h-4 w-4 text-accent" />
                  <span>Notifications</span>
                </CardTitle>
                <Button asChild size="sm" variant="ghost" className="text-xs text-accent">
                  <Link href="/dashboard/broker/notifications">
                    All ({summary.unreadNotifications} unread)
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="p-4">
                {recentNotifications.length === 0 ? (
                  <p className="py-2 text-center text-xs text-muted-foreground">
                    Property moderation, assignment, and agency updates appear here.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {recentNotifications.slice(0, 4).map((n) => (
                      <div key={n.id} className="rounded-lg border border-border bg-background/50 p-2.5 text-xs">
                        <p className="font-semibold text-foreground">{n.title}</p>
                        <p className="mt-0.5 text-muted-foreground">{n.body}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Quick Actions & FAQs */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="font-display text-lg">Brokerage Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 p-5 sm:grid-cols-2">
            {cmsConfig.quickActions.map((qa) => (
              <Link
                key={qa.id}
                href={qa.href}
                className="flex flex-col justify-between rounded-xl border border-border bg-background/50 p-4 transition hover:border-accent/50"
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
              <span>Brokerage &amp; Agency Policies</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-5 text-xs">
            <p className="leading-5 text-muted-foreground">{cmsConfig.roleExplanationCopy}</p>
            {cmsFaqs.map((faq) => (
              <details key={faq.question} className="rounded-lg border border-border bg-background/40 px-3 py-2">
                <summary className="cursor-pointer font-semibold text-foreground">
                  {faq.question}
                </summary>
                <p className="mt-1.5 leading-5 text-muted-foreground">{faq.answer}</p>
              </details>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
