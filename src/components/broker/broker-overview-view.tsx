"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Bell,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock3,
  MessageSquareText,
  PlusCircle,
  ShieldCheck,
  Timer,
} from "lucide-react";
import {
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
import {
  GettingStarted,
  ListingsAttentionSection,
  OverviewNotice,
  OverviewSection,
  PipelineSection,
  TodaySection,
  UpcomingVisitsSection,
  buildTodayRows,
  isVisitAwaitingReply,
  isVisitBooked,
  type BrokerOverviewAgenda,
} from "@/components/broker/broker-overview-sections";
import {
  classifyPropertyExpiry,
  formatPropertyPriceSummary,
} from "@/components/broker/broker-property-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatLeadIntentLabel } from "@/lib/broker/lead-labels";
import { BROKER_OFFER } from "@/lib/broker/listing-offer";
import { formatIstShortDateTime } from "@/lib/crm/ist-calendar";
import { cn } from "@/lib/utils/cn";
import type { BrokerExpiringListing } from "@/modules/broker/service";
import type { BrokerDashboardOverview } from "@/types/broker-dashboard";
import { needsOriginalPhoto } from "@/lib/media/media-utils";

export interface BrokerOverviewViewProps {
  initialOverview: BrokerDashboardOverview;
  /** Optional real payment history summaries loaded by the server page */
  recentPayments?: readonly BrokerRecentPaymentSummary[];
  /** Follow-ups, visits, callbacks and stage counts. Null when the CRM module is off. */
  agenda?: BrokerOverviewAgenda | null;
  /** Listings that have expired or expire within a week */
  expiring?: readonly BrokerExpiringListing[];
  /** Optional analytics fetcher override for isolated tests or preview */
  onAnalyticsRangeFetch?: (rangeDays: 7 | 30 | 90) => Promise<BrokerAnalyticsSnapshot>;
}

const AGENCY_EVENT_LABELS: Record<string, string> = {
  "agency.create": "Agency created",
  "agency.invitation.accept": "Invitation accepted",
  "agency.invitation.create": "Team member invited",
  "agency.invitation.revoke": "Invitation withdrawn",
  "agency.member.update": "Team member updated",
  "agency.profile.update": "Agency profile updated",
  "agency.enquiry.assign": "Lead assigned",
  "agency.enquiry.unassign": "Lead unassigned",
  "agency.property.assign": "Property assigned",
  "agency.property.unassign": "Property unassigned",
};

function agencyEventLabel(action: string): string {
  const known = AGENCY_EVENT_LABELS[action];
  if (known) return known;
  if (!/^[a-z_.]+$/.test(action)) return action;
  const words = action.split(".").slice(-2).join(" ").replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function sanitizeCustomerFacingCopy(text: string): string {
  if (!/prompt\s+\d+/i.test(text)) return text;
  const cleaned = text
    .replace(/[^.]*prompt\s+\d+[^.]*\.?/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || "Buyer and tenant enquiries on your properties appear here.";
}

function plural(count: number, one: string, many = `${one}s`): string {
  return `${count.toLocaleString("en-IN")} ${count === 1 ? one : many}`;
}

export function BrokerOverviewView({
  initialOverview,
  recentPayments = [],
  agenda = null,
  expiring = [],
  onAnalyticsRangeFetch,
}: BrokerOverviewViewProps) {
  const {
    mode,
    summary,
    statusCounts,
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

  const [now] = React.useState(() => new Date());
  const canCreateListings = !agency || agency.callerMembership.canEditAssignedProperties;
  const name = broker.displayName || broker.fullName;
  const workspaceBadgeLabel =
    mode === "AGENCY" && agency
      ? `${agency.name} · ${agency.callerMembership.roleLabel}`
      : "Independent Broker";

  const todayRows = React.useMemo(() => (agenda ? buildTodayRows(agenda, now) : []), [agenda, now]);
  const overdueCount = agenda?.followUps.overdue.length ?? 0;
  const dueTodayCount = agenda?.followUps.today.length ?? 0;
  const visitRequests = agenda?.visits.filter((visit) => isVisitAwaitingReply(visit.status)).length ?? 0;
  const bookedVisits =
    agenda?.visits.filter(
      (visit) => isVisitBooked(visit.status) && new Date(visit.scheduledAt).getTime() >= now.getTime()
    ).length ?? 0;
  const expiringSoon = expiring.filter(
    (item) => classifyPropertyExpiry(item.expiresAt, now)?.state === "EXPIRING_SOON"
  ).length;
  const expiredCount = expiring.length - expiringSoon;
  const newLeads = agenda?.stageCounts.NEW ?? 0;

  const isNewBroker = summary.totalListings === 0;
  const waiting = [
    overdueCount > 0 ? plural(overdueCount, "overdue follow-up") : null,
    visitRequests > 0 ? plural(visitRequests, "visit request") : null,
    summary.changesRequestedListings > 0
      ? `${plural(summary.changesRequestedListings, "listing")} to correct`
      : null,
    expiringSoon > 0 ? `${plural(expiringSoon, "listing")} expiring this week` : null,
  ].filter(Boolean);
  const situation = isNewBroker
    ? "Add your first property to start receiving enquiries."
    : waiting.length > 0
      ? `Waiting for you: ${waiting.join(", ")}.`
      : summary.publishedListings === 0
        ? "None of your listings are live yet. Finish a draft or check what is in review."
        : "You are up to date. Nothing is overdue right now.";

  const steps = [
    {
      id: "access",
      label: "Broker access approved",
      detail: "Our team checks your broker details.",
      href: "/dashboard/broker/verification",
      done: broker.verificationStatus === "VERIFIED",
    },
    {
      id: "profile",
      label: "Add your city and RERA number",
      detail: "Shown on your broker profile.",
      href: "/dashboard/broker/profile",
      done: Boolean(broker.city && broker.reraRegistrationNo),
    },
    {
      id: "listing",
      label: `Add ${BROKER_OFFER.minListings} properties`,
      detail: `New listings are paid for in groups of ${BROKER_OFFER.minListings} or more (${BROKER_OFFER.newPrice} each).`,
      href: "/dashboard/broker/properties/new",
      done: summary.totalListings >= BROKER_OFFER.minListings,
    },
    {
      id: "live",
      label: "Get a listing live",
      detail: "After payment, each listing is reviewed before buyers see it.",
      href: "/dashboard/broker/listing-checkout",
      done: summary.publishedListings > 0,
    },
  ];

  return (
    <div className="space-y-5">
      <DashboardPageHeader
        title={`Welcome back, ${name}`}
        badges={
          <>
            <Badge variant="outline" className="border-border bg-warm/70 text-[11px] font-semibold text-foreground">
              {workspaceBadgeLabel}
            </Badge>
            {broker.verificationStatus === "VERIFIED" ? (
              <BrokerStatusBadge status="VERIFIED" customLabel="Broker access approved" />
            ) : null}
          </>
        }
        description={<p>{situation}</p>}
        className="py-4 sm:py-5"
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
              <Link href="/dashboard/broker/leads">View Leads</Link>
            </Button>
          </>
        }
      />

      {cmsConfig.showVerificationBanner && broker.verificationStatus !== "VERIFIED" ? (
        <OverviewNotice
          tone="warning"
          title={
            broker.verificationStatus === "PENDING_REVIEW"
              ? "Your broker details are being reviewed"
              : broker.verificationStatus === "REJECTED"
                ? "Your broker details were not approved"
                : cmsConfig.verificationNoticeTitle
          }
          actions={
            <>
              <Button asChild variant="outline" size="compact" className="bg-surface">
                <Link href="/dashboard/broker/verification">Verification status</Link>
              </Button>
              <Button asChild variant="ghost" size="compact">
                <Link href="/dashboard/broker/profile">Check my details</Link>
              </Button>
            </>
          }
        >
          {broker.verificationReason || cmsConfig.verificationNoticeBody}
        </OverviewNotice>
      ) : null}

      {agency && agency.status === "SUSPENDED" ? (
        <OverviewNotice tone="destructive" title={`${agency.name} is suspended`}>
          {agency.verificationReason ||
            "Team, profile and assignment changes are paused until our team finishes its review."}
        </OverviewNotice>
      ) : null}

      {summary.publishedListings === 0 && canCreateListings ? (
        <GettingStarted
          title={isNewBroker ? cmsConfig.onboardingTitle : "Finish setting up"}
          description={
            isNewBroker ? cmsConfig.onboardingDescription : "These steps are left before your first listing is live."
          }
          ctaLabel={isNewBroker ? cmsConfig.onboardingCtaLabel : "Add another property"}
          ctaHref="/dashboard/broker/properties/new"
          steps={steps}
        />
      ) : null}

      <section aria-label="Brokerage key metrics" className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
        <BusinessMetricCard
          label="Published Live"
          value={summary.publishedListings}
          supportingText={`of ${plural(summary.totalListings, "listing")}`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="success"
          href="/dashboard/broker/properties?status=ACTIVE"
        />
        <BusinessMetricCard
          label={agenda ? "New leads" : "Enquiries"}
          value={agenda ? newLeads : summary.totalEnquiries}
          supportingText={agenda ? `${plural(summary.totalEnquiries, "enquiry", "enquiries")} in total` : "All time"}
          icon={<MessageSquareText className="h-4 w-4" />}
          tone="primary"
          href={agenda ? "/dashboard/broker/leads?status=NEW" : "/dashboard/broker/leads"}
        />
        <BusinessMetricCard
          label="Follow-ups due"
          value={agenda ? overdueCount + dueTodayCount : (summary.openFollowUps ?? 0)}
          supportingText={agenda ? `${overdueCount} overdue, ${dueTodayCount} later today` : "Open follow-ups"}
          icon={<Clock3 className="h-4 w-4" />}
          tone={overdueCount > 0 ? "destructive" : "slate"}
          href="/dashboard/broker/follow-ups"
        />
        <BusinessMetricCard
          label="Visits booked"
          value={agenda ? bookedVisits : (summary.scheduledSiteVisits ?? 0)}
          supportingText={agenda ? `${plural(visitRequests, "request")} to answer` : "Requested and confirmed"}
          icon={<CalendarClock className="h-4 w-4" />}
          tone={visitRequests > 0 ? "warning" : "slate"}
          href="/dashboard/broker/site-visits"
        />
        <BusinessMetricCard
          label="In review"
          value={summary.pendingApprovalListings}
          supportingText={`${summary.changesRequestedListings} to correct, ${summary.rejectedListings ?? 0} rejected`}
          icon={<ShieldCheck className="h-4 w-4" />}
          tone={summary.changesRequestedListings > 0 ? "warning" : "slate"}
          href="/dashboard/broker/pending-approvals"
        />
        <BusinessMetricCard
          label="Expiring in 7 days"
          value={expiringSoon}
          supportingText={`${expiredCount} already expired`}
          icon={<Timer className="h-4 w-4" />}
          tone={expiringSoon > 0 ? "warning" : "slate"}
          href="/dashboard/broker/properties?status=EXPIRED"
        />
      </section>

      {agenda ? (
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
          <div className="min-w-0 xl:col-span-7">
            <TodaySection rows={todayRows} />
          </div>
          <div className="min-w-0 xl:col-span-5">
            <ListingsAttentionSection expiring={expiring} tasks={pendingTasks} now={now} />
          </div>
        </div>
      ) : (
        <ListingsAttentionSection expiring={expiring} tasks={pendingTasks} now={now} />
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        <div className="min-w-0 space-y-5 xl:col-span-8">
          {cmsConfig.showCrmSection ? (
            <OverviewSection title="Recent leads" href="/dashboard/broker/leads" linkLabel="All leads">
              {recentLeads.length === 0 ? (
                <div className="px-5 py-6 text-center text-xs">
                  <p className="font-semibold text-foreground">{cmsConfig.crmEmptyTitle}</p>
                  <p className="mx-auto mt-1 max-w-md leading-relaxed text-muted-foreground">
                    {sanitizeCustomerFacingCopy(cmsConfig.crmEmptyDescription)}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {recentLeads.map((lead) => (
                    <li key={lead.id}>
                      <Link
                        href={lead.leadId ? `/dashboard/broker/leads/${lead.leadId}` : "/dashboard/broker/leads"}
                        className="group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-warm/50 sm:items-center sm:px-5"
                      >
                        <span
                          aria-hidden="true"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-subtle font-display text-[11px] font-bold text-primary"
                        >
                          {getBrokerInitials(lead.senderDisplayName)}
                        </span>
                        <span className="min-w-0 flex-1 text-xs">
                          <span className="flex flex-wrap items-center gap-x-2">
                            <span className="text-[13px] font-semibold text-foreground group-hover:text-primary">
                              {lead.senderDisplayName}
                            </span>
                            {lead.senderContactSummary ? (
                              <span className="text-muted-foreground">{lead.senderContactSummary}</span>
                            ) : null}
                          </span>
                          <span className="mt-0.5 block truncate text-muted-foreground">
                            {formatLeadIntentLabel(lead.intent)}
                            {lead.propertyTitle ? <> · <span>{lead.propertyTitle}</span></> : null}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-muted-foreground">
                            <span suppressHydrationWarning>{formatIstShortDateTime(lead.createdAt)}</span>
                            {" · "}
                            {lead.assignedToName ? `With ${lead.assignedToName}` : "Not assigned"}
                          </span>
                        </span>
                        <BrokerStatusBadge status={lead.status} showDot={false} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </OverviewSection>
          ) : null}

          <OverviewSection title="Recently updated listings" href="/dashboard/broker/properties" linkLabel="All listings">
            {recentProperties.length === 0 ? (
              <div className="px-5 py-7 text-center">
                <p className="text-sm font-semibold text-foreground">No listings yet</p>
                <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
                  {cmsConfig.inventoryEmptyDescription}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {recentProperties.slice(0, 5).map((prop) => {
                  const expiry =
                    prop.status === "ACTIVE" || prop.status === "PAUSED"
                      ? classifyPropertyExpiry(prop.expiresAt, now)
                      : null;
                  return (
                    <li key={prop.id}>
                      <Link
                        href={`/dashboard/broker/properties/${prop.id}`}
                        className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-warm/50 sm:px-5"
                      >
                        <span className="relative flex h-14 w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-muted">
                          {prop.coverImageUrl ? (
                            <Image src={prop.coverImageUrl} alt="" fill unoptimized={needsOriginalPhoto(prop.coverImageUrl)} sizes="72px" className="object-cover" />
                          ) : (
                            <Building2 className="h-4 w-4 text-slate-blue-700/60" aria-hidden="true" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1 text-xs">
                          <span className="line-clamp-2 text-[13px] font-semibold leading-snug text-foreground group-hover:text-primary sm:line-clamp-1">
                            {prop.title}
                          </span>
                          <span className="mt-0.5 block text-muted-foreground">
                            {[prop.locality, prop.city].filter(Boolean).join(", ")} ·{" "}
                            <strong className="font-semibold tabular-nums text-foreground">
                              {formatPropertyPriceSummary(prop.price, prop.priceFrequency, prop.purposeCode).primary}
                            </strong>
                          </span>
                          <span className="mt-0.5 block text-[11px] text-muted-foreground">
                            {plural(prop.enquiryCount, "enquiry", "enquiries")} · {plural(prop.viewsTotal, "view")}
                            {prop.assignedToName ? ` · With ${prop.assignedToName}` : ""}
                          </span>
                        </span>
                        <span className="flex shrink-0 flex-col items-end gap-1">
                          <BrokerStatusBadge status={prop.status} />
                          {expiry ? (
                            <span
                              suppressHydrationWarning
                              className={cn(
                                "text-[11px]",
                                expiry.state === "ACTIVE" ? "text-muted-foreground" : "font-semibold text-warning"
                              )}
                            >
                              {expiry.state === "EXPIRED" ? "Expired" : `${plural(expiry.daysRemaining, "day")} left`}
                            </span>
                          ) : null}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </OverviewSection>

          {showBrokerAnalytics && cmsConfig.showAnalyticsWidget && !isNewBroker ? (
            <BrokerPortfolioChart
              initialAnalytics={analytics}
              fullReportHref="/dashboard/broker/analytics"
              onRangeFetch={onAnalyticsRangeFetch}
            />
          ) : null}

          {cmsConfig.showAssignedSection && assignedProperties.length > 0 ? (
            <OverviewSection
              title="Properties assigned to you"
              href={
                agency?.callerMembership.canAssignProperties
                  ? "/dashboard/broker/agency/assignments"
                  : "/dashboard/broker/properties"
              }
              linkLabel="View all"
            >
              <ul className="divide-y divide-border">
                {assignedProperties.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/dashboard/broker/properties/${item.id}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-xs transition-colors hover:bg-warm/50 sm:px-5"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-semibold text-foreground">{item.title}</span>
                        <span className="block text-muted-foreground">
                          {item.locality}, {item.city} · {item.referenceCode}
                        </span>
                      </span>
                      <BrokerStatusBadge status={item.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            </OverviewSection>
          ) : null}
        </div>

        <div className="min-w-0 space-y-5 xl:col-span-4">
          {agenda ? <UpcomingVisitsSection visits={agenda.visits} now={now} /> : null}
          {agenda && cmsConfig.showCrmSection ? <PipelineSection stageCounts={agenda.stageCounts} /> : null}
          <PortfolioStatusDistribution
            totalListings={summary.totalListings}
            publishedListings={summary.publishedListings}
            pendingApprovalListings={summary.pendingApprovalListings}
            changesRequestedListings={summary.changesRequestedListings}
            draftListings={summary.draftListings}
            rejectedListings={summary.rejectedListings ?? 0}
            otherCounts={statusCounts}
          />
          <BrokerOfferSummaryCard draftCount={summary.draftListings} recentPayments={recentPayments} />

          <OverviewSection
            title="Latest updates"
            href="/dashboard/broker/notifications"
            linkLabel={summary.unreadNotifications > 0 ? `All (${summary.unreadNotifications} unread)` : "All"}
          >
            {recentNotifications.length === 0 ? (
              <p className="px-5 py-6 text-center text-xs text-muted-foreground">
                Listing reviews, new leads and payments are announced here.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {recentNotifications.slice(0, 4).map((item) => (
                  <li key={item.id}>
                    <Link
                      href={item.actionUrl || "/dashboard/broker/notifications"}
                      className="flex items-start gap-2.5 px-4 py-3 text-xs transition-colors hover:bg-warm/50 sm:px-5"
                    >
                      <Bell
                        className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", item.readAt ? "text-muted-foreground" : "text-primary")}
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <span className="block font-semibold text-foreground">{item.title}</span>
                        <span suppressHydrationWarning className="mt-0.5 block text-[11px] text-muted-foreground">
                          {formatIstShortDateTime(item.createdAt)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </OverviewSection>

          {cmsConfig.showAgencyActivity && agency && agencyActivity.length > 0 ? (
            <OverviewSection
              title="Agency activity"
              href={agency.callerMembership.canManageTeam ? "/dashboard/broker/agency/team" : undefined}
              linkLabel={`Team (${agency.memberCount})`}
            >
              <ul className="divide-y divide-border">
                {agencyActivity.slice(0, 5).map((item) => (
                  <li key={item.id} className="px-4 py-2.5 text-xs sm:px-5">
                    <p className="font-semibold text-foreground">{agencyEventLabel(item.action)}</p>
                    <p suppressHydrationWarning className="text-[11px] text-muted-foreground">
                      {item.actorName} · {formatIstShortDateTime(item.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            </OverviewSection>
          ) : null}
        </div>
      </div>

      <section aria-label="Quick actions" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cmsConfig.quickActions.map((action) => (
          <Link
            key={action.id}
            href={action.href}
            className="group rounded-xl border border-border bg-surface p-3.5 shadow-subtle transition-colors hover:border-primary/40"
          >
            <span className="text-[13px] font-semibold text-foreground group-hover:text-primary">{action.label}</span>
            <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{action.description}</span>
          </Link>
        ))}
      </section>

      <details className="rounded-xl border border-border bg-surface px-4 py-3 text-xs shadow-subtle">
        <summary className="cursor-pointer text-[13px] font-semibold text-foreground">
          {agency ? "How agency roles work" : "Good to know"}
        </summary>
        <p className="mt-2 leading-relaxed text-muted-foreground">{cmsConfig.roleExplanationCopy}</p>
        {cmsFaqs.map((faq) => (
          <div key={faq.question} className="mt-3 border-t border-border pt-3">
            <p className="font-semibold text-foreground">{faq.question}</p>
            <p className="mt-1 leading-relaxed text-muted-foreground">{faq.answer}</p>
          </div>
        ))}
      </details>
    </div>
  );
}
