"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Building2, CalendarCheck, PhoneCall, Search, UserCheck, X } from "lucide-react";
import { BrokerStatusBadge } from "@/components/broker/broker-dashboard-primitives";
import {
  VisitActionButtons,
  type VisitRespondHandler,
} from "@/components/broker/broker-visit-actions";
import { Button } from "@/components/ui/button";
import { formatLeadStageLabel } from "@/lib/broker/lead-labels";
import { VISIT_STATUS_LABELS, visitGroup } from "@/lib/broker/visit-actions";
import {
  formatCrmTimestampIst,
  formatIstDateHeading,
  formatIstTimeOnly,
  getIstDateKey,
} from "@/lib/crm/ist-calendar";
import { cn } from "@/lib/utils/cn";
import type {
  BrokerCallbackItem,
  BrokerSiteVisitItem,
} from "@/modules/crm/broker-schedule-service";
import { needsOriginalPhoto } from "@/lib/media/media-utils";

type VisitTab = "OPEN" | "AWAITING" | "TODAY" | "UPCOMING" | "OVERDUE" | "COMPLETED" | "CLOSED" | "CALLBACKS";

const TABS: ReadonlyArray<{ id: VisitTab; label: string }> = [
  { id: "OPEN", label: "All open" },
  { id: "AWAITING", label: "Needs your reply" },
  { id: "TODAY", label: "Today" },
  { id: "UPCOMING", label: "Upcoming" },
  { id: "OVERDUE", label: "Not closed yet" },
  { id: "COMPLETED", label: "Completed" },
  { id: "CLOSED", label: "Cancelled" },
  { id: "CALLBACKS", label: "Callback requests" },
];

const EMPTY_COPY: Record<VisitTab, { title: string; body: string }> = {
  OPEN: {
    title: "No open visits",
    body: "Visit requests from buyers and the visits you confirm will show here.",
  },
  AWAITING: { title: "Nothing waiting for you", body: "Every visit request has been answered." },
  TODAY: { title: "No confirmed visits today", body: "Confirmed visits for today will show here." },
  UPCOMING: {
    title: "No confirmed visits ahead",
    body: "Confirm a request or record a visit from a lead to see it here.",
  },
  OVERDUE: {
    title: "All past visits are closed",
    body: "Visits whose time has passed show here until you record what happened.",
  },
  COMPLETED: { title: "No completed visits yet", body: "Visits you mark as completed will show here." },
  CLOSED: { title: "No cancelled visits", body: "Cancelled, declined and missed visits will show here." },
  CALLBACKS: {
    title: "No callback requests",
    body: "When a buyer asks for a call back, the request will show here.",
  },
};

function visitTabs(visit: BrokerSiteVisitItem, todayKey: string, now: number): VisitTab[] {
  const group = visitGroup(visit.status);
  if (group === "COMPLETED") return ["COMPLETED"];
  if (group === "CLOSED") return ["CLOSED"];
  if (group === "AWAITING") return ["OPEN", "AWAITING"];
  const tabs: VisitTab[] = ["OPEN"];
  if (getIstDateKey(visit.scheduledAt) === todayKey) tabs.push("TODAY");
  if (new Date(visit.scheduledAt).getTime() > now) tabs.push("UPCOMING");
  else tabs.push("OVERDUE");
  return tabs;
}

export function BrokerSiteVisitsWorkspace({
  visits,
  callbacks,
  isViewerStaff,
  isMobileViewport,
  busy,
  onRespond,
  onOpenLead,
  onScheduleCallback,
}: {
  visits: BrokerSiteVisitItem[];
  callbacks: BrokerCallbackItem[];
  isViewerStaff: boolean;
  isMobileViewport: boolean;
  busy: boolean;
  onRespond: VisitRespondHandler;
  onOpenLead: (leadId: string) => void;
  onScheduleCallback: (item: BrokerCallbackItem) => void;
}) {
  const [tab, setTab] = React.useState<VisitTab>("OPEN");
  const [query, setQuery] = React.useState("");
  const [agent, setAgent] = React.useState("ALL");
  const [now] = React.useState(() => new Date());
  const todayKey = getIstDateKey(now);

  const agents = React.useMemo(
    () =>
      Array.from(
        new Set([...visits, ...callbacks].map((row) => row.assignedToName ?? "Unassigned"))
      ).sort(),
    [visits, callbacks]
  );

  const matches = React.useCallback(
    (row: { contactName: string; assignedToName: string | null }, title: string, ref: string) => {
      if (agent !== "ALL" && (row.assignedToName ?? "Unassigned") !== agent) return false;
      const q = query.trim().toLowerCase();
      return !q || [row.contactName, title, ref].some((text) => text.toLowerCase().includes(q));
    },
    [agent, query]
  );

  const tagged = React.useMemo(
    () =>
      visits
        .filter((v) => matches(v, v.property?.title ?? "", v.property?.referenceCode ?? ""))
        .map((visit) => ({ visit, tabs: visitTabs(visit, todayKey, now.getTime()) })),
    [visits, matches, todayKey, now]
  );
  const shownCallbacks = React.useMemo(
    () => callbacks.filter((c) => matches(c, c.propertyTitle ?? "", c.propertyRef ?? "")),
    [callbacks, matches]
  );

  const countFor = (id: VisitTab) =>
    id === "CALLBACKS"
      ? shownCallbacks.length
      : tagged.filter((row) => row.tabs.includes(id)).length;

  const rows = tagged.filter((row) => row.tabs.includes(tab)).map((row) => row.visit);
  const newestFirst = tab === "COMPLETED" || tab === "CLOSED";
  rows.sort((a, b) => {
    const diff = new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
    return newestFirst ? -diff : diff;
  });

  const days: Array<{ key: string; items: BrokerSiteVisitItem[] }> = [];
  for (const visit of rows) {
    const key = getIstDateKey(visit.scheduledAt);
    const last = days[days.length - 1];
    if (last && last.key === key) last.items.push(visit);
    else days.push({ key, items: [visit] });
  }

  const filtered = query.trim().length > 0 || agent !== "ALL";
  const isEmpty = tab === "CALLBACKS" ? shownCallbacks.length === 0 : rows.length === 0;

  return (
    <div className="space-y-4" data-testid="broker-site-visits-workspace">
      <div className="rounded-2xl border border-border bg-surface shadow-subtle">
        <div
          role="tablist"
          aria-label="Filter visits"
          className="flex gap-1 overflow-x-auto border-b border-border px-2.5 pt-1"
        >
          {TABS.map((item) => {
            const count = countFor(item.id);
            const selected = tab === item.id;
            const urgent = count > 0 && (item.id === "AWAITING" || item.id === "OVERDUE");
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setTab(item.id)}
                className={cn(
                  "relative inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap px-3 text-xs font-semibold transition-colors",
                  selected ? "text-primary" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums",
                    urgent
                      ? "bg-warning/15 text-warning"
                      : selected
                        ? "bg-primary-subtle text-primary"
                        : "bg-surface-muted text-muted-foreground"
                  )}
                >
                  {count}
                </span>
                {selected ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 bottom-0 h-0.5 rounded-t-full bg-primary"
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-blue-700"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search buyer or property"
              aria-label="Search visits"
              className="h-10 w-full rounded-lg border border-border bg-warm/40 pl-9 pr-3 text-sm focus:border-primary focus:bg-surface focus:outline-none"
            />
          </div>
          {agents.length > 1 ? (
            <select
              aria-label="Filter visits by agent"
              value={agent}
              onChange={(e) => setAgent(e.target.value)}
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm"
            >
              <option value="ALL">All agents</option>
              {agents.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          ) : null}
          {filtered ? (
            <Button
              type="button"
              variant="ghost"
              size="compact"
              onClick={() => {
                setQuery("");
                setAgent("ALL");
              }}
              className="h-10 gap-1 text-xs"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </Button>
          ) : null}
        </div>
      </div>

      {isEmpty ? (
        <section className="rounded-2xl border border-border bg-surface px-6 py-12 text-center shadow-subtle">
          <CalendarCheck className="mx-auto h-8 w-8 text-slate-blue-700/60" aria-hidden="true" />
          <h2 className="mt-3 font-display text-base font-bold text-foreground">
            {filtered ? "Nothing matches this search" : EMPTY_COPY[tab].title}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            {filtered ? "Try another name, or clear the filters." : EMPTY_COPY[tab].body}
          </p>
        </section>
      ) : tab === "CALLBACKS" ? (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
          {shownCallbacks.map((item) => (
            <CallbackRow
              key={item.leadId}
              item={item}
              canEdit={!isViewerStaff}
              touch={isMobileViewport}
              busy={busy}
              onOpenLead={onOpenLead}
              onSchedule={onScheduleCallback}
            />
          ))}
        </ul>
      ) : (
        days.map((day) => (
          <section
            key={day.key}
            aria-label={formatIstDateHeading(day.key, now)}
            className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
          >
            <h2
              suppressHydrationWarning
              className="border-b border-border bg-warm/45 px-4 py-2.5 font-display text-sm font-bold text-foreground"
            >
              {formatIstDateHeading(day.key, now)}
            </h2>
            <ul className="divide-y divide-border">
              {day.items.map((visit) => (
                <VisitRow
                  key={visit.id}
                  visit={visit}
                  canEdit={!isViewerStaff}
                  touch={isMobileViewport}
                  busy={busy}
                  onRespond={onRespond}
                  onOpenLead={onOpenLead}
                />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

function VisitRow({
  visit,
  canEdit,
  touch,
  busy,
  onRespond,
  onOpenLead,
}: {
  visit: BrokerSiteVisitItem;
  canEdit: boolean;
  touch: boolean;
  busy: boolean;
  onRespond: VisitRespondHandler;
  onOpenLead: (leadId: string) => void;
}) {
  const awaiting = visitGroup(visit.status) === "AWAITING";
  return (
    <li className="flex flex-col gap-3.5 p-4 lg:flex-row lg:items-center">
      <div className="flex min-w-0 flex-1 gap-3.5">
        <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-muted">
          {visit.property?.coverImageUrl ? (
            <Image
              src={visit.property.coverImageUrl}
              alt=""
              fill
              unoptimized={needsOriginalPhoto(visit.property.coverImageUrl)}
              sizes="80px"
              className="object-cover"
            />
          ) : (
            <Building2
              className="absolute inset-0 m-auto h-5 w-5 text-slate-blue-700/60"
              aria-hidden="true"
            />
          )}
        </div>
        <div className="min-w-0 space-y-1 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span suppressHydrationWarning className="text-sm font-bold tabular-nums text-foreground">
              {formatIstTimeOnly(visit.scheduledAt)}
            </span>
            <BrokerStatusBadge
              status={visit.status}
              customLabel={VISIT_STATUS_LABELS[visit.status]}
            />
          </div>
          <Link
            href={`/dashboard/broker/leads/${visit.leadId}`}
            className="block truncate text-sm font-semibold text-foreground hover:text-primary hover:underline"
          >
            {visit.contactName}
          </Link>
          {visit.property ? (
            <p className="line-clamp-2 text-muted-foreground">
              {visit.property.title}
              {visit.property.locality ? `, ${visit.property.locality}` : ""}
            </p>
          ) : null}
          {awaiting && visit.requestedWindow ? (
            <p className="text-foreground">Buyer asked for: {visit.requestedWindow}</p>
          ) : null}
          {visit.visitorNotes ? <p className="text-foreground">Buyer said: {visit.visitorNotes}</p> : null}
          {visit.agentNotes ? (
            <p className="text-muted-foreground">Your note to the buyer: {visit.agentNotes}</p>
          ) : null}
          {visit.outcomeNote ? <p className="text-foreground">Outcome: {visit.outcomeNote}</p> : null}
          {visit.cancellationReason ? (
            <p className="text-foreground">Reason: {visit.cancellationReason}</p>
          ) : null}
          <p className="inline-flex items-center gap-1 text-muted-foreground">
            <UserCheck className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
            {visit.assignedToName ?? "Unassigned"}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {canEdit ? (
          <VisitActionButtons
            visit={visit}
            customerName={visit.contactName}
            propertyTitle={visit.property?.title ?? null}
            busy={busy}
            touch={touch}
            onRespond={onRespond}
          />
        ) : null}
        <Button
          type="button"
          size="compact"
          variant="ghost"
          onClick={() => onOpenLead(visit.leadId)}
          className={cn(touch ? "h-11" : "h-9", "px-3 text-xs")}
        >
          View lead
        </Button>
      </div>
    </li>
  );
}

function CallbackRow({
  item,
  canEdit,
  touch,
  busy,
  onOpenLead,
  onSchedule,
}: {
  item: BrokerCallbackItem;
  canEdit: boolean;
  touch: boolean;
  busy: boolean;
  onOpenLead: (leadId: string) => void;
  onSchedule: (item: BrokerCallbackItem) => void;
}) {
  const waiting = item.leadStatus === "NEW" && !item.nextFollowUpAt;
  return (
    <li className="flex flex-col gap-3.5 p-4 lg:flex-row lg:items-center">
      <div className="flex min-w-0 flex-1 gap-3.5">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-warm text-primary"
        >
          <PhoneCall className="h-4 w-4" />
        </span>
        <div className="min-w-0 space-y-1 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/dashboard/broker/leads/${item.leadId}`}
              className="text-sm font-semibold text-foreground hover:text-primary hover:underline"
            >
              {item.contactName}
            </Link>
            <BrokerStatusBadge
              status={waiting ? "REQUESTED" : item.leadStatus}
              customLabel={
                waiting
                  ? "Not called back yet"
                  : item.nextFollowUpAt
                    ? "Call scheduled"
                    : formatLeadStageLabel(item.leadStatus)
              }
            />
          </div>
          {item.propertyTitle ? <p className="text-muted-foreground">{item.propertyTitle}</p> : null}
          {item.preferredTime ? (
            <p className="text-foreground">Best time to call: {item.preferredTime}</p>
          ) : null}
          {item.message ? <p className="line-clamp-2 text-foreground">Buyer said: {item.message}</p> : null}
          <p suppressHydrationWarning className="text-muted-foreground">
            Asked {formatCrmTimestampIst(item.requestedAt)}
            {item.nextFollowUpAt
              ? ` · Next follow-up ${formatCrmTimestampIst(item.nextFollowUpAt)}`
              : ""}
            {` · ${item.assignedToName ?? "Unassigned"}`}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {canEdit ? (
          <Button
            type="button"
            size="compact"
            variant={waiting ? "default" : "outline"}
            disabled={busy}
            onClick={() => onSchedule(item)}
            className={cn(touch ? "h-11" : "h-9", "px-3.5 text-xs")}
          >
            Schedule the call
          </Button>
        ) : null}
        <Button
          type="button"
          size="compact"
          variant="ghost"
          onClick={() => onOpenLead(item.leadId)}
          className={cn(touch ? "h-11" : "h-9", "px-3 text-xs")}
        >
          View contact
        </Button>
      </div>
    </li>
  );
}
