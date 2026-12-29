"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarClock,
  Check,
  Circle,
  Clock3,
  PhoneCall,
  X,
} from "lucide-react";
import { BrokerStatusBadge } from "@/components/broker/broker-dashboard-primitives";
import { classifyPropertyExpiry } from "@/components/broker/broker-property-primitives";
import { Button } from "@/components/ui/button";
import { BROKER_OFFER } from "@/lib/broker/listing-offer";
import { formatIstShortDateTime, getIstDateKey } from "@/lib/crm/ist-calendar";
import { cn } from "@/lib/utils/cn";
import type { BrokerExpiringListing } from "@/modules/broker/service";
import type { BrokerCallbackItem, BrokerSiteVisitItem } from "@/modules/crm/broker-schedule-service";
import type { ManagedPropertyRowDto } from "@/modules/properties/posting-service";
import { needsOriginalPhoto } from "@/lib/media/media-utils";

export interface BrokerAgendaFollowUp {
  id: string;
  leadId: string;
  contactName: string;
  propertyTitle: string;
  dueAt: string;
  note: string | null;
  assignedToName: string;
}

/** Everything on the overview that needs the CRM. Absent when the CRM module is switched off. */
export interface BrokerOverviewAgenda {
  followUps: { overdue: BrokerAgendaFollowUp[]; today: BrokerAgendaFollowUp[]; upcomingCount: number };
  visits: BrokerSiteVisitItem[];
  callbacks: BrokerCallbackItem[];
  stageCounts: Record<string, number>;
}

/* ---------------------------------------------------------------- Section card */

export function OverviewSection({
  title,
  description,
  href,
  linkLabel,
  className,
  children,
}: {
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const headingId = React.useId();
  return (
    <section
      aria-labelledby={headingId}
      className={cn("min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle", className)}
    >
      <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <h2 id={headingId} className="font-display text-[15px] font-bold text-foreground">
            {title}
          </h2>
          {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
        </div>
        {href && linkLabel ? (
          <Link
            href={href}
            className="-my-1 inline-flex min-h-[32px] shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-primary hover:underline"
          >
            {linkLabel}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function EmptyRow({ children }: { children: React.ReactNode }) {
  return <p className="px-5 py-6 text-center text-xs leading-relaxed text-muted-foreground">{children}</p>;
}

/* ---------------------------------------------------------------- Today */

const OPEN_VISIT_REQUESTS = new Set(["REQUESTED", "PENDING_CONFIRMATION", "RESCHEDULE_REQUESTED"]);
const BOOKED_VISITS = new Set(["CONFIRMED", "RESCHEDULED"]);
const CLOSED_LEADS = new Set(["CLOSED_WON", "CLOSED_LOST", "NOT_INTERESTED", "SPAM"]);

export function isVisitAwaitingReply(status: string): boolean {
  return OPEN_VISIT_REQUESTS.has(status);
}

export function isVisitBooked(status: string): boolean {
  return BOOKED_VISITS.has(status);
}

/** A callback nobody has acted on yet: still a new lead and no follow-up planned. */
export function isCallbackWaiting(item: BrokerCallbackItem): boolean {
  return item.leadStatus === "NEW" && !item.nextFollowUpAt;
}

interface TodayRow {
  id: string;
  href: string;
  icon: React.ReactNode;
  tone: string;
  title: string;
  detail: string;
  when: string;
  tag: string;
  tagTone: string;
}

export function buildTodayRows(agenda: BrokerOverviewAgenda, now: Date): TodayRow[] {
  const todayKey = getIstDateKey(now);
  const lead = (id: string) => `/dashboard/broker/leads/${id}`;
  const overdue = agenda.followUps.overdue.map((item) => ({
    id: `o-${item.id}`,
    href: lead(item.leadId),
    icon: <Clock3 className="h-4 w-4" aria-hidden="true" />,
    tone: "bg-destructive/10 text-destructive",
    title: `Follow up with ${item.contactName}`,
    detail: item.note || item.propertyTitle,
    when: formatIstShortDateTime(item.dueAt),
    tag: "Overdue",
    tagTone: "text-destructive",
  }));
  const requests = agenda.visits
    .filter((visit) => isVisitAwaitingReply(visit.status))
    .map((visit) => ({
      id: `r-${visit.id}`,
      href: "/dashboard/broker/site-visits",
      icon: <CalendarClock className="h-4 w-4" aria-hidden="true" />,
      tone: "bg-warning/10 text-warning",
      title: `Reply to ${visit.contactName}'s visit request`,
      detail: visit.property?.title ?? "Property enquiry",
      when: formatIstShortDateTime(visit.scheduledAt),
      tag: "Not confirmed",
      tagTone: "text-warning",
    }));
  const visitsToday = agenda.visits
    .filter((visit) => isVisitBooked(visit.status) && getIstDateKey(visit.scheduledAt) === todayKey)
    .map((visit) => ({
      id: `v-${visit.id}`,
      href: "/dashboard/broker/site-visits",
      icon: <CalendarClock className="h-4 w-4" aria-hidden="true" />,
      tone: "bg-success/10 text-success",
      title: `Site visit with ${visit.contactName}`,
      detail: visit.property?.title ?? "Property enquiry",
      when: formatIstShortDateTime(visit.scheduledAt),
      tag: "Visit today",
      tagTone: "text-success",
    }));
  const callbacks = agenda.callbacks
    .filter((item) => isCallbackWaiting(item) && !CLOSED_LEADS.has(item.leadStatus))
    .map((item) => ({
      id: `c-${item.leadId}`,
      href: lead(item.leadId),
      icon: <PhoneCall className="h-4 w-4" aria-hidden="true" />,
      tone: "bg-primary-subtle text-primary",
      title: `Call back ${item.contactName}`,
      detail: item.propertyTitle ?? "Property enquiry",
      when: item.preferredTime ?? "Any time",
      tag: "Callback asked",
      tagTone: "text-primary",
    }));
  const today = agenda.followUps.today.map((item) => ({
    id: `t-${item.id}`,
    href: lead(item.leadId),
    icon: <Clock3 className="h-4 w-4" aria-hidden="true" />,
    tone: "bg-primary-subtle text-primary",
    title: `Follow up with ${item.contactName}`,
    detail: item.note || item.propertyTitle,
    when: formatIstShortDateTime(item.dueAt),
    tag: "Due today",
    tagTone: "text-primary",
  }));
  return [...overdue, ...requests, ...visitsToday, ...callbacks, ...today];
}

const TODAY_LIMIT = 6;

export function TodaySection({ rows }: { rows: TodayRow[] }) {
  return (
    <OverviewSection
      title={rows.length > 0 ? `To do today (${rows.length})` : "To do today"}
      description="Overdue and due follow-ups, visit requests and callbacks. Times are in IST."
      href="/dashboard/broker/follow-ups"
      linkLabel="All follow-ups"
    >
      {rows.length === 0 ? (
        <EmptyRow>Nothing is overdue or due today. New enquiries and visit requests will show up here.</EmptyRow>
      ) : (
        <ul className="divide-y divide-border">
          {rows.slice(0, TODAY_LIMIT).map((row) => (
            <li key={row.id}>
              <Link href={row.href} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-warm/50 sm:px-5">
                <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", row.tone)}>{row.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold leading-snug text-foreground">{row.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{row.detail}</span>
                </span>
                <span className="shrink-0 text-right text-[11px]">
                  <span className={cn("block font-semibold", row.tagTone)}>{row.tag}</span>
                  <span suppressHydrationWarning className="block max-w-[104px] text-muted-foreground sm:max-w-none">
                    {row.when}
                  </span>
                </span>
              </Link>
            </li>
          ))}
          {rows.length > TODAY_LIMIT ? (
            <li className="px-5 py-2.5 text-center text-xs text-muted-foreground">
              {rows.length - TODAY_LIMIT} more in{" "}
              <Link href="/dashboard/broker/follow-ups" className="font-semibold text-primary hover:underline">Follow-ups</Link>
              {" "}and{" "}
              <Link href="/dashboard/broker/site-visits" className="font-semibold text-primary hover:underline">Site Visits</Link>
            </li>
          ) : null}
        </ul>
      )}
    </OverviewSection>
  );
}

/* ---------------------------------------------------------------- Listings that need the broker */

function Thumb({ src, alt }: { src: string | null; alt: string }) {
  return (
    <span className="relative flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-muted">
      {src ? (
        <Image src={src} alt={alt} fill unoptimized={needsOriginalPhoto(src)} sizes="56px" className="object-cover" />
      ) : (
        <Building2 className="h-4 w-4 text-slate-blue-700/60" aria-hidden="true" />
      )}
    </span>
  );
}

export function ListingsAttentionSection({
  expiring,
  tasks,
  now,
}: {
  expiring: readonly BrokerExpiringListing[];
  tasks: readonly ManagedPropertyRowDto[];
  now: Date;
}) {
  const rows = [
    ...tasks
      .filter((task) => task.status === "CHANGES_REQUESTED")
      .map((task) => ({
        id: `c-${task.id}`,
        title: task.title,
        image: task.coverImageUrl,
        note: task.moderationReason || "The review team asked for changes.",
        tone: "text-warning",
        href: `/dashboard/broker/properties/${task.id}/edit`,
        action: "Fix",
      })),
    ...expiring.map((item) => {
      const info = classifyPropertyExpiry(item.expiresAt, now);
      const ended = info?.state === "EXPIRED";
      return {
        id: `e-${item.id}`,
        title: item.title,
        image: item.coverImageUrl,
        note: ended
          ? "Expired. Buyers can no longer see it."
          : `Expires in ${info?.daysRemaining ?? 0} day${info?.daysRemaining === 1 ? "" : "s"}`,
        tone: ended ? "text-destructive" : "text-warning",
        href: `/dashboard/broker/listing-checkout?renew=${item.id}`,
        action: `Renew ${BROKER_OFFER.renewalPrice}`,
      };
    }),
    ...tasks
      .filter((task) => task.status === "DRAFT")
      .map((task) => ({
        id: `d-${task.id}`,
        title: task.title,
        image: task.coverImageUrl,
        note: "Draft. Not visible to buyers yet.",
        tone: "text-muted-foreground",
        href: `/dashboard/broker/properties/${task.id}/edit`,
        action: "Continue",
      })),
  ];
  return (
    <OverviewSection title="Listings needing action" href="/dashboard/broker/properties" linkLabel="All listings">
      {rows.length === 0 ? (
        <EmptyRow>No changes requested, no drafts waiting and nothing expiring in the next 7 days.</EmptyRow>
      ) : (
        <ul className="divide-y divide-border">
          {rows.slice(0, 5).map((row) => (
            <li key={row.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
              <Thumb src={row.image} alt="" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-foreground" title={row.title}>{row.title}</p>
                <p suppressHydrationWarning className={cn("line-clamp-2 text-xs", row.tone)}>{row.note}</p>
              </div>
              <Button asChild size="compact" variant="outline" className="h-8 shrink-0 px-2.5 text-xs">
                <Link href={row.href} aria-label={`${row.action}: ${row.title}`}>{row.action}</Link>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </OverviewSection>
  );
}

/* ---------------------------------------------------------------- Upcoming visits */

export function UpcomingVisitsSection({ visits, now }: { visits: readonly BrokerSiteVisitItem[]; now: Date }) {
  const upcoming = visits
    .filter(
      (visit) =>
        (isVisitBooked(visit.status) || isVisitAwaitingReply(visit.status)) &&
        new Date(visit.scheduledAt).getTime() >= now.getTime()
    )
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  return (
    <OverviewSection title="Upcoming site visits" href="/dashboard/broker/site-visits" linkLabel="All visits">
      {upcoming.length === 0 ? (
        <EmptyRow>No upcoming visits. Requests from buyers appear here before you confirm them.</EmptyRow>
      ) : (
        <ul className="divide-y divide-border">
          {upcoming.slice(0, 4).map((visit) => (
            <li key={visit.id}>
              <Link href="/dashboard/broker/site-visits" className="block px-4 py-3 text-xs transition-colors hover:bg-warm/50 sm:px-5">
                <span className="flex items-center justify-between gap-2">
                  <span suppressHydrationWarning className="font-semibold text-foreground">{formatIstShortDateTime(visit.scheduledAt)}</span>
                  <BrokerStatusBadge
                    status={visit.status}
                    customLabel={isVisitBooked(visit.status) ? "Confirmed" : "Awaiting reply"}
                  />
                </span>
                <span className="mt-1 block truncate text-muted-foreground">
                  {visit.contactName}
                  {visit.property ? ` · ${visit.property.title}` : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </OverviewSection>
  );
}

/* ---------------------------------------------------------------- Pipeline */

const PIPELINE_STAGES: ReadonlyArray<{ status: string; label: string }> = [
  { status: "NEW", label: "New" },
  { status: "CONTACTED", label: "Contacted" },
  { status: "QUALIFIED", label: "Qualified" },
  { status: "INTERESTED", label: "Interested" },
  { status: "SITE_VISIT_SCHEDULED", label: "Visit scheduled" },
  { status: "SITE_VISIT_COMPLETED", label: "Visit done" },
  { status: "NEGOTIATION", label: "Negotiation" },
];

export function PipelineSection({ stageCounts }: { stageCounts: Record<string, number> }) {
  const open = PIPELINE_STAGES.reduce((sum, stage) => sum + (stageCounts[stage.status] ?? 0), 0);
  const largest = Math.max(1, ...PIPELINE_STAGES.map((stage) => stageCounts[stage.status] ?? 0));
  return (
    <OverviewSection
      title="Lead pipeline"
      description={`${open.toLocaleString("en-IN")} open lead${open === 1 ? "" : "s"} by stage`}
      href="/dashboard/broker/leads?view=board"
      linkLabel="Open board"
    >
      <ul className="space-y-0.5 p-2.5 sm:p-3">
        {PIPELINE_STAGES.map((stage) => {
          const count = stageCounts[stage.status] ?? 0;
          return (
            <li key={stage.status}>
              <Link
                href={`/dashboard/broker/leads?status=${stage.status}`}
                className="grid min-h-[32px] grid-cols-[104px_1fr_28px] items-center gap-2.5 rounded-lg px-2 text-xs transition-colors hover:bg-warm/60"
              >
                <span className="text-foreground">{stage.label}</span>
                <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-surface-muted">
                  {count > 0 ? (
                    <span className="block h-full rounded-full bg-primary/80" style={{ width: `${Math.max(6, (count / largest) * 100)}%` }} />
                  ) : null}
                </span>
                <span className="text-right font-semibold tabular-nums text-foreground">{count}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="border-t border-border px-5 py-2.5 text-[11px] text-muted-foreground">
        Closed: {stageCounts.CLOSED_WON ?? 0} won, {(stageCounts.CLOSED_LOST ?? 0) + (stageCounts.NOT_INTERESTED ?? 0)} lost or not interested
      </p>
    </OverviewSection>
  );
}

/* ---------------------------------------------------------------- Getting started */

const DISMISS_KEY = "p25.broker.gettingStartedDismissed";

export interface GettingStartedStep {
  id: string;
  label: string;
  detail: string;
  href: string;
  done: boolean;
}

export function GettingStarted({
  title,
  description,
  ctaLabel,
  ctaHref,
  steps,
}: {
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string | null;
  steps: readonly GettingStartedStep[];
}) {
  const [dismissed, setDismissed] = React.useState(false);
  React.useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      // Storage can be blocked; the guide then simply stays visible.
    }
  }, []);
  if (dismissed) return null;
  const doneCount = steps.filter((step) => step.done).length;
  return (
    <section aria-label="Getting started" className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 max-w-2xl">
          <h2 className="font-display text-lg font-bold tracking-tight text-foreground">{title}</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{description}</p>
        </div>
        <button
          type="button"
          aria-label="Hide getting started"
          onClick={() => {
            setDismissed(true);
            try {
              window.localStorage.setItem(DISMISS_KEY, "1");
            } catch {
              // Hidden for this visit only.
            }
          }}
          className="-mr-1.5 -mt-1.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-muted hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <ol className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((step) => (
          <li key={step.id}>
            <Link
              href={step.href}
              className="flex h-full items-start gap-2.5 rounded-xl border border-border bg-warm/35 p-3 text-xs transition-colors hover:border-primary/35"
            >
              {step.done ? (
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
              <span>
                <span className="block font-semibold text-foreground">
                  {step.label}
                  <span className="sr-only">{step.done ? " (done)" : " (not done)"}</span>
                </span>
                <span className="mt-0.5 block leading-relaxed text-muted-foreground">{step.detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {ctaHref ? (
          <Button asChild size="compact" className="h-9 px-4">
            <Link href={ctaHref}>{ctaLabel}</Link>
          </Button>
        ) : null}
        <span className="text-xs text-muted-foreground">
          {doneCount} of {steps.length} done
        </span>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Notices */

export function OverviewNotice({
  tone,
  title,
  children,
  actions,
}: {
  tone: "warning" | "destructive";
  title: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div
      role={tone === "destructive" ? "alert" : "status"}
      className={cn(
        "flex flex-col justify-between gap-3 rounded-2xl border p-4 text-sm sm:flex-row sm:items-center",
        tone === "destructive" ? "border-destructive/35 bg-destructive/10" : "border-warning/35 bg-warning/10"
      )}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className={cn("mt-0.5 h-5 w-5 shrink-0", tone === "destructive" ? "text-destructive" : "text-warning")}
          aria-hidden="true"
        />
        <div>
          <p className="font-semibold text-foreground">{title}</p>
          <div className="mt-0.5 text-xs leading-relaxed text-foreground/80">{children}</div>
        </div>
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
