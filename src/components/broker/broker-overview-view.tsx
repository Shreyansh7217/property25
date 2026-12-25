"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Edit3,
  Eye,
  HelpCircle,
  MessageSquareText,
  PlusCircle,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  BrokerDataTableShell,
  BrokerOfferSummaryCard,
  BrokerPortfolioChart,
  BrokerStatusBadge,
  BusinessMetricCard,
  DashboardPageHeader,
  PortfolioStatusDistribution,
  type BrokerAnalyticsSnapshot,
  type BrokerRecentPaymentSummary,
} from "@/components/broker/broker-dashboard-primitives";
import { getBrokerInitials } from "@/components/broker/broker-navigation-config";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatIndianPrice } from "@/lib/utils/format";
import type { BrokerDashboardOverview } from "@/types/broker-dashboard";

export interface BrokerOverviewViewProps {
  initialOverview: BrokerDashboardOverview;
  /** Optional real payment history summaries loaded by the server page */
  recentPayments?: readonly BrokerRecentPaymentSummary[];
  /** Optional analytics fetcher override for isolated tests or preview */
  onAnalyticsRangeFetch?: (rangeDays: 7 | 30 | 90) => Promise<BrokerAnalyticsSnapshot>;
}

function formatDeterministicTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function sanitizeCustomerFacingCopy(text: string): string {
  if (!/prompt\s+\d+/i.test(text)) return text;
  const cleaned = text
    .replace(/[^.]*prompt\s+\d+[^.]*\.?/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return (
    cleaned ||
    "Genuine buyer and tenant enquiries linked to your brokerage or agency properties appear automatically here."
  );
}

export function BrokerOverviewView({
  initialOverview,
  recentPayments = [],
  onAnalyticsRangeFetch,
}: BrokerOverviewViewProps) {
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

  const canCreateListings =
    !agency || agency.callerMembership.canEditAssignedProperties;

  const enquiriesSupporting =
    typeof summary.openFollowUps === "number" ||
    typeof summary.scheduledSiteVisits === "number"
      ? `${summary.openFollowUps ?? 0} follow-ups · ${summary.scheduledSiteVisits ?? 0} visits`
      : `${summary.unreadNotifications} unread alert${summary.unreadNotifications === 1 ? "" : "s"}`;

  const workspaceBadgeLabel =
    mode === "AGENCY" && agency
      ? `${agency.name} · ${agency.callerMembership.roleLabel}`
      : "Independent Broker";

  return (
    <div className="space-y-6">
      {/* 1. Light Architectural SaaS Header */}
      <DashboardPageHeader
        eyebrow={cmsConfig.welcomeEyebrow}
        title={cmsConfig.welcomeHeading}
        badges={
          <>
            <Badge
              variant="outline"
              className="border-border bg-warm/70 text-[11px] font-semibold text-foreground"
            >
              {workspaceBadgeLabel}
            </Badge>
            <BrokerStatusBadge
              status={broker.verificationStatus}
              customLabel={`Broker access: ${
                broker.verificationStatus === "VERIFIED"
                  ? "Approved"
                  : broker.verificationStatus.replaceAll("_", " ")
              }`}
            />
          </>
        }
        description={
          <p>
            Welcome back,{" "}
            <strong className="font-semibold text-foreground">
              {broker.displayName || broker.fullName}
            </strong>
            . {cmsConfig.welcomeSubtitle}
          </p>
        }
        actions={
          <>
            {canCreateListings ? (
              <Button asChild size="default" className="gap-2 font-semibold">
                <Link href="/dashboard/broker/properties/new">
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Add Property</span>
                </Link>
              </Button>
            ) : null}
            <Button asChild size="default" variant="outline">
              <Link href="/dashboard/broker/properties">Manage Inventory</Link>
            </Button>
          </>
        }
      />

      {/* 2. Contextual Verification & Agency Status Banners */}
      {cmsConfig.showVerificationBanner &&
      broker.verificationStatus !== "VERIFIED" ? (
        <div
          role="status"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-warning/35 bg-warning/10 p-4 text-sm sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-warning"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-foreground">
                {cmsConfig.verificationNoticeTitle} (
                {broker.verificationStatus.replaceAll("_", " ")})
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {broker.verificationReason || cmsConfig.verificationNoticeBody}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button asChild variant="outline" size="compact">
              <Link href="/dashboard/broker/verification">
                Verification Status
              </Link>
            </Button>
            <Button asChild variant="ghost" size="compact">
              <Link href="/dashboard/broker/profile">
                Review Broker Credentials
              </Link>
            </Button>
          </div>
        </div>
      ) : null}

      {agency && agency.status === "SUSPENDED" ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-destructive/35 bg-destructive/10 p-4 text-sm"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-destructive"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold text-destructive">
              Agency Organization Suspended ({agency.name})
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              {agency.verificationReason ||
                "Mutating agency team, profile, and assignment actions are paused until administrative review."}
            </p>
          </div>
        </div>
      ) : null}

      {/* 3. Executive KPI Row (4 Verified Business Metrics) */}
      <section aria-label="Brokerage key metrics">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <BusinessMetricCard
            label="Published Live"
            value={summary.publishedListings}
            supportingText={`${summary.totalListings} total · ${summary.draftListings} draft${summary.draftListings === 1 ? "" : "s"}`}
            icon={<CheckCircle2 className="h-4 w-4" />}
            tone="success"
            href="/dashboard/broker/properties"
            actionLabel="Inventory"
          />
          <BusinessMetricCard
            label="Enquiries & Leads"
            value={summary.totalEnquiries}
            supportingText={enquiriesSupporting}
            icon={<MessageSquareText className="h-4 w-4" />}
            tone="primary"
            href="/dashboard/broker/leads"
            actionLabel="CRM"
          />
          <BusinessMetricCard
            label="Public Views"
            value={summary.totalViews}
            supportingText={`${summary.totalFavorites.toLocaleString("en-IN")} saved favorites`}
            icon={<Eye className="h-4 w-4" />}
            tone="slate"
            href="/dashboard/broker/analytics"
            actionLabel="Report"
          />
          <BusinessMetricCard
            label="Pending Approvals"
            value={summary.pendingApprovalListings}
            supportingText={`${summary.changesRequestedListings} revision · ${summary.rejectedListings ?? 0} rejected`}
            icon={<Clock3 className="h-4 w-4" />}
            tone={
              summary.pendingApprovalListings > 0 ||
              summary.changesRequestedListings > 0
                ? "warning"
                : "slate"
            }
            href="/dashboard/broker/pending-approvals"
            actionLabel="Queue"
          />
        </div>
      </section>

      {/* 4. New Broker Empty Onboarding OR Operational Workspace */}
      {summary.totalListings === 0 && !agency ? (
        <div className="grid gap-6 xl:grid-cols-12">
          <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle xl:col-span-8">
            <div className="grid h-full items-center gap-6 md:grid-cols-[1.25fr_0.75fr]">
              <div className="space-y-4 p-6 sm:p-7">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary-subtle px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em] text-primary">
                  Channel Partner Onboarding
                </span>
                <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
                  {cmsConfig.onboardingTitle}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {cmsConfig.onboardingDescription}
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Button asChild size="default" className="gap-2 font-semibold">
                    <Link href="/dashboard/broker/properties/new">
                      <PlusCircle className="h-4 w-4" aria-hidden="true" />
                      <span>{cmsConfig.onboardingCtaLabel}</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="default" className="gap-2">
                    <Link href="/dashboard/broker/agency">
                      <Briefcase className="h-4 w-4" aria-hidden="true" />
                      <span>Create Real Estate Agency</span>
                    </Link>
                  </Button>
                </div>
              </div>
              {cmsConfig.bannerImageUrl ? (
                <div className="relative h-56 w-full md:h-full md:min-h-[250px]">
                  <Image
                    src={cmsConfig.bannerImageUrl}
                    alt={cmsConfig.bannerImageAlt || "Brokerage workspace banner"}
                    fill
                    unoptimized
                    sizes="(max-width: 768px) 100vw, 35vw"
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="hidden h-full min-h-[240px] flex-col justify-center border-l border-border bg-warm/60 p-6 md:flex">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-blue-700">
                    Getting Started
                  </p>
                  <ol className="mt-3 space-y-2.5 text-xs text-foreground">
                    <li className="flex items-start gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-subtle font-bold text-primary">
                        1
                      </span>
                      <span>Create property drafts with clear photography and pricing.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-subtle font-bold text-primary">
                        2
                      </span>
                      <span>Submit 5+ drafts via ₹25/listing checkout for 30 days.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-subtle font-bold text-primary">
                        3
                      </span>
                      <span>Track buyer leads and site visits from your CRM inbox.</span>
                    </li>
                  </ol>
                </div>
              )}
            </div>
          </section>

          <div className="xl:col-span-4">
            <BrokerOfferSummaryCard
              draftCount={summary.draftListings}
              recentPayments={recentPayments}
              className="h-full"
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Primary Column (8/12): Analytics Chart + Brokerage Inventory + Assigned Properties */}
          <div className="min-w-0 space-y-6 xl:col-span-8">
            {showBrokerAnalytics && cmsConfig.showAnalyticsWidget ? (
              <BrokerPortfolioChart
                initialAnalytics={analytics}
                subtitle={cmsConfig.analyticsMetricsNote}
                fullReportHref="/dashboard/broker/analytics"
                onRangeFetch={onAnalyticsRangeFetch}
              />
            ) : null}

            {/* My Brokerage Inventory Table */}
            <BrokerDataTableShell
              title="My Brokerage Inventory"
              description="Recently updated listings in your brokerage or authorized agency scope"
              headerActions={
                <Button asChild variant="ghost" size="compact" className="gap-1 text-primary">
                  <Link href="/dashboard/broker/properties">
                    <span>All Inventory</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              }
              isEmpty={recentProperties.length === 0}
              emptyTitle="No brokerage listings yet"
              emptyDescription={cmsConfig.inventoryEmptyDescription}
              emptyAction={
                canCreateListings ? (
                  <Button asChild size="compact" className="gap-1.5">
                    <Link href="/dashboard/broker/properties/new">
                      <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add New Property</span>
                    </Link>
                  </Button>
                ) : null
              }
            >
              <div className="divide-y divide-border">
                {recentProperties.map((prop) => {
                  const isRental =
                    prop.purposeCode === "RENT" || prop.purposeCode === "LEASE";
                  return (
                    <div
                      key={prop.id}
                      className="flex flex-col justify-between gap-3.5 px-5 py-4 transition-colors hover:bg-warm/40 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-muted sm:h-16 sm:w-24">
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
                            <div className="flex h-full items-center justify-center text-[10px] font-medium text-muted-foreground">
                              <Building2 className="h-4 w-4 text-slate-blue-700/60" aria-hidden="true" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <BrokerStatusBadge status={prop.status} />
                            {prop.assignedToName ? (
                              <span className="inline-flex items-center rounded-full border border-border bg-secondary-subtle px-2 py-0.5 text-[10px] font-semibold text-slate-blue-700">
                                Agent: {prop.assignedToName}
                              </span>
                            ) : null}
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {prop.referenceCode}
                            </span>
                          </div>
                          <Link
                            href={`/dashboard/broker/properties/${prop.id}`}
                            className="block truncate text-sm font-semibold text-foreground transition-colors hover:text-primary hover:underline"
                          >
                            {prop.title}
                          </Link>
                          <p className="truncate text-xs text-muted-foreground">
                            {prop.locality}, {prop.city} ·{" "}
                            <strong className="font-semibold tabular-nums text-foreground">
                              {prop.price > 0
                                ? `${formatIndianPrice(prop.price).compactFormatted}${isRental ? " / mo" : ""}`
                                : "Price Pending"}
                            </strong>{" "}
                            ·{" "}
                            <span className="tabular-nums">
                              {prop.viewsTotal.toLocaleString("en-IN")} views
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          asChild
                          size="compact"
                          variant="outline"
                          className="h-8 px-2.5 text-xs"
                        >
                          <Link href={`/dashboard/broker/properties/${prop.id}`}>
                            Inspect
                          </Link>
                        </Button>
                        <Button
                          asChild
                          size="compact"
                          variant="ghost"
                          className="h-8 gap-1 px-2.5 text-xs text-slate-blue-700 hover:text-foreground"
                        >
                          <Link href={`/dashboard/broker/properties/${prop.id}/edit`}>
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </Link>
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </BrokerDataTableShell>

            {/* Assigned Properties Section (Agency Mode) */}
            {cmsConfig.showAssignedSection && assignedProperties.length > 0 ? (
              <BrokerDataTableShell
                title="Properties Assigned to You"
                description="Agency listings assigned for your client coordination and updates"
                headerActions={
                  <Button
                    asChild
                    size="compact"
                    variant="ghost"
                    className="gap-1 text-xs text-primary"
                  >
                    <Link href="/dashboard/broker/agency/assignments">
                      <span>Open Assignments</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                }
              >
                <div className="divide-y divide-border">
                  {assignedProperties.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-3 px-5 py-3.5 text-xs transition-colors hover:bg-warm/40 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <BrokerStatusBadge status={item.status} />
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {item.referenceCode}
                          </span>
                        </div>
                        <Link
                          href={`/dashboard/broker/properties/${item.id}`}
                          className="mt-1 block truncate text-sm font-semibold text-foreground hover:text-primary hover:underline"
                        >
                          {item.title}
                        </Link>
                        <p className="text-muted-foreground">
                          {item.locality}, {item.city} · Owner:{" "}
                          {item.ownerName ?? "Client"}
                        </p>
                      </div>
                      <Button asChild size="compact" variant="outline" className="shrink-0">
                        <Link href={`/dashboard/broker/properties/${item.id}`}>
                          Manage
                        </Link>
                      </Button>
                    </div>
                  ))}
                </div>
              </BrokerDataTableShell>
            ) : null}

            {/* Pending Tasks & Moderation Queue (Balanced in Primary Column) */}
            <section
              aria-label="Pending moderation tasks"
              className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
            >
              <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-4">
                <div className="flex items-center gap-2">
                  <ClipboardList
                    className="h-4 w-4 text-warning"
                    aria-hidden="true"
                  />
                  <h2 className="font-display text-base font-bold text-foreground">
                    Pending Tasks &amp; Review Status
                  </h2>
                </div>
                <Link
                  href="/dashboard/broker/pending-approvals"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  <span>View Queue</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
              <div className="p-4 sm:p-5">
                {pendingTasks.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border bg-warm/40 px-3.5 py-5 text-center text-xs text-muted-foreground">
                    No pending drafts or requested moderation changes.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {pendingTasks.map((task) => (
                      <div
                        key={task.id}
                        className="flex flex-col justify-between rounded-xl border border-border bg-warm/35 p-3.5 text-xs"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <BrokerStatusBadge status={task.status} />
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {task.referenceCode}
                            </span>
                          </div>
                          <p className="mt-2 font-semibold text-foreground">
                            {task.title}
                          </p>
                          {task.moderationReason ? (
                            <p className="mt-1 leading-relaxed text-warning">
                              {task.moderationReason}
                            </p>
                          ) : null}
                        </div>
                        <div className="mt-3 flex items-center gap-3 border-t border-border/70 pt-2.5">
                          <Link
                            href={`/dashboard/broker/properties/${task.id}`}
                            className="font-semibold text-primary hover:underline"
                          >
                            Open Property
                          </Link>
                          <Link
                            href={`/dashboard/broker/properties/${task.id}/edit`}
                            className="font-medium text-slate-blue-700 hover:text-foreground"
                          >
                            Edit
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Secondary Column (4/12): Status Mix + Recent Leads + ₹25 Offer/Payments + Activity + Notifications */}
          <div className="min-w-0 space-y-6 xl:col-span-4">
            <PortfolioStatusDistribution
              totalListings={summary.totalListings}
              publishedListings={summary.publishedListings}
              pendingApprovalListings={summary.pendingApprovalListings}
              changesRequestedListings={summary.changesRequestedListings}
              draftListings={summary.draftListings}
              rejectedListings={summary.rejectedListings ?? 0}
            />

            {/* Recent Leads Preview */}
            {cmsConfig.showCrmSection ? (
              <section
                aria-label="Recent buyer leads"
                className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
              >
                <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-4">
                  <div className="flex items-center gap-2">
                    <MessageSquareText
                      className="h-4 w-4 text-primary"
                      aria-hidden="true"
                    />
                    <h2 className="font-display text-sm font-bold text-foreground">
                      Leads Inbox (CRM)
                    </h2>
                  </div>
                  <Link
                    href="/dashboard/broker/leads"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <span>Open CRM</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>

                <div className="p-4">
                  {recentLeads.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border bg-warm/40 p-4 text-xs">
                      <p className="font-semibold text-foreground">
                        {cmsConfig.crmEmptyTitle}
                      </p>
                      <p className="mt-1 leading-relaxed text-muted-foreground">
                        {sanitizeCustomerFacingCopy(cmsConfig.crmEmptyDescription)}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {recentLeads.map((lead) => (
                        <Link
                          key={lead.id}
                          href={`/dashboard/broker/leads/${lead.id}`}
                          className="group block rounded-xl border border-border bg-warm/35 p-3 text-xs transition-colors hover:border-primary/35 hover:bg-warm/65"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <span
                                aria-hidden="true"
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-subtle font-display text-[11px] font-bold text-primary"
                              >
                                {getBrokerInitials(lead.senderDisplayName)}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-foreground group-hover:text-primary">
                                  {lead.senderDisplayName}
                                </p>
                                {lead.senderContactSummary ? (
                                  <p className="truncate text-[11px] text-muted-foreground">
                                    {lead.senderContactSummary}
                                  </p>
                                ) : null}
                              </div>
                            </div>
                            <BrokerStatusBadge status={lead.status} showDot={false} />
                          </div>
                          {lead.propertyTitle ? (
                            <p className="mt-2 truncate font-medium text-slate-blue-700">
                              {lead.propertyTitle}
                            </p>
                          ) : null}
                          <p className="mt-1 line-clamp-2 leading-relaxed text-muted-foreground">
                            {lead.message}
                          </p>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            ) : null}

            {/* ₹25 Listing Pack & Real Payments Summary */}
            <BrokerOfferSummaryCard
              draftCount={summary.draftListings}
              recentPayments={recentPayments}
            />

            {/* Agency Activity (Agency Mode Only) */}
            {cmsConfig.showAgencyActivity && agency ? (
              <section
                aria-label="Agency activity audit trail"
                className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
              >
                <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-4">
                  <div className="flex items-center gap-2">
                    <Activity
                      className="h-4 w-4 text-primary"
                      aria-hidden="true"
                    />
                    <h2 className="font-display text-sm font-bold text-foreground">
                      Agency Activity
                    </h2>
                  </div>
                  {agency.callerMembership.canManageTeam ? (
                    <Link
                      href="/dashboard/broker/agency/team"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Team ({agency.memberCount})</span>
                    </Link>
                  ) : null}
                </div>
                <div className="p-4">
                  {agencyActivity.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-border bg-warm/40 px-3.5 py-4 text-center text-xs text-muted-foreground">
                      Membership changes, invitations, and assignment audit events appear here.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {agencyActivity.slice(0, 5).map((item) => (
                        <div
                          key={item.id}
                          className="rounded-lg border border-border bg-warm/35 px-3 py-2 text-xs"
                        >
                          <p className="font-semibold text-foreground">
                            {item.action}
                          </p>
                          <p
                            suppressHydrationWarning
                            className="mt-0.5 text-[11px] text-muted-foreground"
                          >
                            {item.actorName} ·{" "}
                            {formatDeterministicTimestamp(item.createdAt)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            ) : null}

            {/* Recent Notifications Preview */}
            <section
              aria-label="Recent notifications"
              className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
            >
              <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-4">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-primary" aria-hidden="true" />
                  <h2 className="font-display text-sm font-bold text-foreground">
                    Notifications
                  </h2>
                </div>
                <Link
                  href="/dashboard/broker/notifications"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  All ({summary.unreadNotifications} unread)
                </Link>
              </div>
              <div className="p-4">
                {recentNotifications.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border bg-warm/40 px-3.5 py-4 text-center text-xs text-muted-foreground">
                    Property moderation, assignment, and agency updates appear here.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {recentNotifications.slice(0, 4).map((n) => (
                      <div
                        key={n.id}
                        className="rounded-xl border border-border bg-warm/35 p-3 text-xs"
                      >
                        <p className="font-semibold text-foreground">{n.title}</p>
                        <p className="mt-0.5 leading-relaxed text-muted-foreground">
                          {n.body}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* 5. Bottom Row: Brokerage Quick Actions & Policies */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section
          aria-label="Brokerage quick actions"
          className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
        >
          <div className="border-b border-border px-5 py-4">
            <h2 className="font-display text-base font-bold text-foreground">
              Brokerage Quick Actions
            </h2>
          </div>
          <div className="grid gap-3 p-5 sm:grid-cols-2">
            {cmsConfig.quickActions.map((qa) => (
              <Link
                key={qa.id}
                href={qa.href}
                className="group flex flex-col justify-between rounded-xl border border-border bg-warm/35 p-4 transition-colors hover:border-primary/40 hover:bg-warm/65"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground group-hover:text-primary">
                    {qa.label}
                  </span>
                  {qa.badge ? (
                    <span className="rounded-md border border-primary/20 bg-primary-subtle px-1.5 py-0.5 text-[10px] font-bold text-primary">
                      {qa.badge}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {qa.description}
                </p>
              </Link>
            ))}
          </div>
        </section>

        <section
          aria-label="Brokerage and agency policies"
          className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
        >
          <div className="flex items-center gap-2 border-b border-border px-5 py-4">
            <HelpCircle className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-foreground">
              Brokerage &amp; Agency Policies
            </h2>
          </div>
          <div className="space-y-3 p-5 text-xs">
            <p className="leading-relaxed text-muted-foreground">
              {cmsConfig.roleExplanationCopy}
            </p>
            {cmsFaqs.map((faq) => (
              <details
                key={faq.question}
                className="rounded-xl border border-border bg-warm/35 px-3.5 py-2.5"
              >
                <summary className="cursor-pointer font-semibold text-foreground">
                  {faq.question}
                </summary>
                <p className="mt-2 leading-relaxed text-muted-foreground">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
