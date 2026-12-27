"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  Bell,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Loader2,
  Plus,
  UserCheck,
} from "lucide-react";
import { BrokerStatusBadge } from "@/components/broker/broker-dashboard-primitives";
import {
  FollowUpRescheduleDialog,
  FollowUpScheduleDialog,
  type BrokerFollowUpRecord,
  type BrokerFollowUpsWorkspaceData,
  type FollowUpLeadOption,
} from "@/components/broker/broker-follow-ups-workspace";
import {
  VisitActionButtons,
  type VisitRespondHandler,
} from "@/components/broker/broker-visit-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  addDaysToDateKey,
  buildIstMonthGrid,
  buildIstWeekDays,
  classifyFollowUpTemporalState,
  formatCrmTimestampIst,
  formatIstDateHeading,
  formatIstMonthTitle,
  formatIstTimeOnly,
  getIstDateKey,
  getIstDateParts,
} from "@/lib/crm/ist-calendar";
import { VISIT_STATUS_LABELS, visitGroup } from "@/lib/broker/visit-actions";
import { cn } from "@/lib/utils/cn";
import type { BrokerSiteVisitItem } from "@/modules/crm/broker-schedule-service";

export interface SalesCalendarEvent {
  id: string;
  kind: "FOLLOW_UP" | "SITE_VISIT";
  leadId: string;
  title: string;
  customerName: string;
  propertyTitle: string;
  scheduledAt: string;
  dateKey: string;
  status: string;
  temporalState: "OVERDUE" | "TODAY" | "UPCOMING" | "COMPLETED" | "CANCELLED";
  assignedToName: string;
  note: string | null;
  followUpRecord?: BrokerFollowUpRecord;
  visitId?: string;
}

const WEEKDAY_HEADERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/** A visit nobody has confirmed is drawn differently from a booked one. */
function isRequest(ev: SalesCalendarEvent): boolean {
  return ev.kind === "SITE_VISIT" && visitGroup(ev.status) === "AWAITING";
}

function eventKindLabel(ev: SalesCalendarEvent): string {
  if (ev.kind === "FOLLOW_UP") return "Follow-up";
  return isRequest(ev) ? "Visit request" : "Site visit";
}

function eventStatusLabel(ev: SalesCalendarEvent): string {
  if (ev.kind === "SITE_VISIT") return VISIT_STATUS_LABELS[ev.status] ?? ev.status;
  if (ev.status !== "PENDING") return ev.status.charAt(0) + ev.status.slice(1).toLowerCase();
  return ev.temporalState === "OVERDUE"
    ? "Overdue"
    : ev.temporalState === "TODAY"
      ? "Due today"
      : "Planned";
}

export function BrokerSalesCalendar({
  followUps,
  visits,
  onRespondVisit,
  leadsWithVisits,
  leadsForSelection,
  eligibleAgents,
  isViewerStaff,
  isMobileViewport,
  isRefreshing = false,
  onOpenLead,
  onCreateFollowUp,
  onCompleteFollowUp,
  onRescheduleFollowUp,
  onCancelFollowUp,
}: {
  followUps: BrokerFollowUpsWorkspaceData | undefined;
  /** Every visit of the account. Without it, the first visit of each loaded lead is used. */
  visits?: BrokerSiteVisitItem[];
  onRespondVisit?: VisitRespondHandler;
  leadsWithVisits: Array<{
    id: string;
    contactName: string;
    property: { title: string } | null;
    assignedAgent: { fullName: string } | null;
    nextVisit: { id: string; status: string; scheduledAt: string } | null;
  }>;
  leadsForSelection: FollowUpLeadOption[];
  eligibleAgents: Array<{ userId: string; fullName: string; roleLabel: string }>;
  isViewerStaff: boolean;
  isMobileViewport: boolean;
  isRefreshing?: boolean;
  onOpenLead: (leadId: string) => void;
  onCreateFollowUp: (payload: {
    leadId: string;
    dueAt: string;
    note: string | null;
    assignedToUserId?: string;
  }) => Promise<void>;
  onCompleteFollowUp: (leadId: string, followUpId: string) => Promise<void>;
  onRescheduleFollowUp: (leadId: string, followUpId: string, newDueIso: string) => Promise<void>;
  onCancelFollowUp: (leadId: string, followUpId: string) => Promise<void>;
}) {
  const initialNow = React.useMemo(() => new Date(), []);
  const initialParts = React.useMemo(
    () => getIstDateParts(initialNow) ?? { year: 2026, month: 12, day: 16, hours: 10, minutes: 0, weekday: 3 },
    [initialNow]
  );
  const todayKey = React.useMemo(() => getIstDateKey(initialNow), [initialNow]);

  const [viewMode, setViewMode] = React.useState<"month" | "week" | "agenda">(
    isMobileViewport ? "agenda" : "month"
  );
  const [viewYear, setViewYear] = React.useState(initialParts.year);
  const [viewMonth, setViewMonth] = React.useState(initialParts.month);
  const [selectedDateKey, setSelectedDateKey] = React.useState(todayKey);

  // Filters
  const [kindFilter, setKindFilter] = React.useState<"ALL" | "FOLLOW_UP" | "SITE_VISIT">("ALL");
  const [statusFilter, setStatusFilter] = React.useState<"ALL" | "ACTIVE" | "OVERDUE" | "COMPLETED">(
    "ALL"
  );
  const [agentFilter, setAgentFilter] = React.useState("ALL");

  // Event Inspection & Scheduling Modals
  const [activeEvent, setActiveEvent] = React.useState<SalesCalendarEvent | null>(null);
  const [scheduleOpen, setScheduleOpen] = React.useState(false);
  const [rescheduleTarget, setRescheduleTarget] = React.useState<BrokerFollowUpRecord | null>(null);
  const [actionBusy, setActionBusy] = React.useState(false);

  // Switch automatically to Agenda on narrow phones when entering mobile viewport
  const mobileAutoAppliedRef = React.useRef(false);
  React.useEffect(() => {
    if (isMobileViewport && !mobileAutoAppliedRef.current) {
      mobileAutoAppliedRef.current = true;
      setViewMode("agenda");
    } else if (isMobileViewport && viewMode === "week") {
      setViewMode("agenda");
    }
  }, [isMobileViewport, viewMode]);

  // Project real authorized Follow-Ups + Site Visits (NEVER fabricates events or exposes phone/email)
  const allEvents = React.useMemo<SalesCalendarEvent[]>(() => {
    const projected: SalesCalendarEvent[] = [];

    const allFollowUps = [
      ...(followUps?.overdue ?? []),
      ...(followUps?.today ?? []),
      ...(followUps?.upcoming ?? []),
      ...(followUps?.completed ?? []),
    ];

    for (const fu of allFollowUps) {
      const dateKey = getIstDateKey(fu.dueAt);
      if (!dateKey) continue;
      const state = classifyFollowUpTemporalState(fu.dueAt, fu.status);
      projected.push({
        id: `fu:${fu.id}`,
        kind: "FOLLOW_UP",
        leadId: fu.leadId,
        title: fu.note ? fu.note.slice(0, 64) : `Follow-up · ${fu.contactName}`,
        customerName: fu.contactName,
        propertyTitle: fu.propertyTitle,
        scheduledAt: fu.dueAt,
        dateKey,
        status: fu.status,
        temporalState: state === "NONE" ? "UPCOMING" : state,
        assignedToName: fu.assignedToName,
        note: fu.note,
        followUpRecord: fu,
      });
    }

    const visitRows = visits
      ? visits.map((visit) => ({
          id: visit.id,
          leadId: visit.leadId,
          contactName: visit.contactName,
          propertyTitle: visit.property?.title ?? "Property enquiry",
          assignedToName: visit.assignedToName ?? "Unassigned",
          status: visit.status,
          scheduledAt: visit.scheduledAt,
          note: visit.visitorNotes ? `Buyer said: ${visit.visitorNotes}` : null,
        }))
      : leadsWithVisits.flatMap((lead) =>
          lead.nextVisit
            ? [
                {
                  id: lead.nextVisit.id,
                  leadId: lead.id,
                  contactName: lead.contactName,
                  propertyTitle: lead.property?.title ?? "Property enquiry",
                  assignedToName: lead.assignedAgent?.fullName ?? "Unassigned",
                  status: lead.nextVisit.status,
                  scheduledAt: lead.nextVisit.scheduledAt,
                  note: null,
                },
              ]
            : []
        );

    for (const visit of visitRows) {
      const dateKey = getIstDateKey(visit.scheduledAt);
      if (!dateKey) continue;
      const group = visitGroup(visit.status);
      const timing = classifyFollowUpTemporalState(visit.scheduledAt, "PENDING");
      projected.push({
        id: `visit:${visit.id}`,
        visitId: visit.id,
        kind: "SITE_VISIT",
        leadId: visit.leadId,
        title: `Site visit · ${visit.contactName}`,
        customerName: visit.contactName,
        propertyTitle: visit.propertyTitle,
        scheduledAt: visit.scheduledAt,
        dateKey,
        status: visit.status,
        temporalState:
          group === "COMPLETED"
            ? "COMPLETED"
            : group === "CLOSED"
              ? "CANCELLED"
              : timing === "OVERDUE" || timing === "TODAY"
                ? timing
                : "UPCOMING",
        assignedToName: visit.assignedToName,
        note: visit.note,
      });
    }

    return projected.sort(
      (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
    );
  }, [followUps, leadsWithVisits, visits]);

  const uniqueAgents = React.useMemo(() => {
    const set = new Set<string>();
    allEvents.forEach((ev) => {
      if (ev.assignedToName) set.add(ev.assignedToName);
    });
    return Array.from(set).sort();
  }, [allEvents]);

  const filteredEvents = React.useMemo(
    () =>
      allEvents.filter((ev) => {
        if (kindFilter !== "ALL" && ev.kind !== kindFilter) return false;
        if (agentFilter !== "ALL" && ev.assignedToName !== agentFilter) return false;
        if (statusFilter === "ACTIVE") {
          return ev.temporalState !== "COMPLETED" && ev.temporalState !== "CANCELLED";
        }
        if (statusFilter === "OVERDUE") return ev.temporalState === "OVERDUE";
        if (statusFilter === "COMPLETED") return ev.temporalState === "COMPLETED";
        return true;
      }),
    [allEvents, kindFilter, statusFilter, agentFilter]
  );

  const eventsByDate = React.useMemo(() => {
    const map = new Map<string, SalesCalendarEvent[]>();
    for (const ev of filteredEvents) {
      const bucket = map.get(ev.dateKey) ?? [];
      bucket.push(ev);
      map.set(ev.dateKey, bucket);
    }
    return map;
  }, [filteredEvents]);

  const monthGrid = React.useMemo(
    () => buildIstMonthGrid(viewYear, viewMonth, initialNow),
    [viewYear, viewMonth, initialNow]
  );

  const weekDays = React.useMemo(
    () => buildIstWeekDays(selectedDateKey || todayKey, initialNow),
    [selectedDateKey, todayKey, initialNow]
  );

  const goToday = () => {
    setViewYear(initialParts.year);
    setViewMonth(initialParts.month);
    setSelectedDateKey(todayKey);
  };

  const navigatePeriod = (dir: -1 | 1) => {
    if (viewMode === "week") {
      const nextKey = addDaysToDateKey(selectedDateKey || todayKey, dir * 7);
      setSelectedDateKey(nextKey);
      const [y, m] = nextKey.split("-").map(Number);
      if (y && m) {
        setViewYear(y);
        setViewMonth(m);
      }
      return;
    }
    let nextMonth = viewMonth + dir;
    let nextYear = viewYear;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    setViewYear(nextYear);
    setViewMonth(nextMonth);
  };

  const selectedDayEvents = eventsByDate.get(selectedDateKey) ?? [];

  const getEventPillClass = (ev: SalesCalendarEvent) => {
    if (ev.temporalState === "COMPLETED") {
      return "border-success/30 bg-success/10 text-success";
    }
    if (ev.temporalState === "CANCELLED") {
      return "border-border bg-surface-muted text-muted-foreground line-through";
    }
    if (isRequest(ev)) {
      return "border-dashed border-warning/60 bg-warning/10 text-warning";
    }
    if (ev.temporalState === "OVERDUE") {
      return "border-destructive/30 bg-destructive/10 text-destructive";
    }
    if (ev.kind === "SITE_VISIT") {
      return "border-slate-blue-700/30 bg-secondary-subtle text-slate-blue-700";
    }
    return "border-primary/25 bg-primary-subtle text-primary";
  };

  // Grouped agenda entries across all filtered events
  const agendaGroups = React.useMemo(() => {
    const keys = Array.from(eventsByDate.keys()).sort();
    return keys.map((dateKey) => ({
      dateKey,
      heading: formatIstDateHeading(dateKey, initialNow),
      events: eventsByDate.get(dateKey) ?? [],
    }));
  }, [eventsByDate, initialNow]);

  return (
    <div className="space-y-4" data-testid="broker-sales-calendar">
      {/* 1. Calendar Toolbar & Filters */}
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-3.5 shadow-subtle sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-border bg-warm/50 p-0.5">
              <button
                type="button"
                aria-label="Previous period"
                onClick={() => navigatePeriod(-1)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-foreground hover:bg-surface"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goToday}
                className="h-8 rounded-md px-2.5 text-xs font-semibold text-foreground hover:bg-surface"
              >
                Today
              </button>
              <button
                type="button"
                aria-label="Next period"
                onClick={() => navigatePeriod(1)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-foreground hover:bg-surface"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <h2 className="font-display text-base font-bold text-foreground sm:text-lg">
              {viewMode === "week" && weekDays.length === 7
                ? `${weekDays[0]!.dayNumber} ${weekDays[0]!.monthShort} – ${weekDays[6]!.dayNumber} ${weekDays[6]!.monthShort} ${viewYear}`
                : formatIstMonthTitle(viewYear, viewMonth)}
            </h2>

            <Badge variant="outline" className="bg-warm/60 text-[10px] font-semibold">
              Asia/Kolkata (IST)
            </Badge>
            {isRefreshing ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Updating…
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Month | Week | Agenda Switcher */}
            <div
              role="group"
              aria-label="Calendar view mode"
              className="inline-flex rounded-lg border border-border bg-warm/60 p-0.5"
            >
              {(
                [
                  { id: "month", label: "Month" },
                  { id: "week", label: "Week", desktopOnly: true },
                  { id: "agenda", label: "Agenda" },
                ] as const
              )
                .filter((opt) => !("desktopOnly" in opt && opt.desktopOnly && isMobileViewport))
                .map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={viewMode === opt.id}
                    onClick={() => setViewMode(opt.id)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                      viewMode === opt.id
                        ? "bg-surface text-primary shadow-subtle"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
            </div>

            {!isViewerStaff && leadsForSelection.length > 0 ? (
              <Button
                type="button"
                size="compact"
                onClick={() => setScheduleOpen(true)}
                className="h-9 gap-1.5 px-3 text-xs"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Schedule Follow-Up</span>
              </Button>
            ) : null}
          </div>
        </div>

        {/* Calendar Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter calendar by event type"
              value={kindFilter}
              onChange={(e) =>
                setKindFilter(e.target.value as "ALL" | "FOLLOW_UP" | "SITE_VISIT")
              }
              className="h-8 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground"
            >
              <option value="ALL">All Event Types ({allEvents.length})</option>
              <option value="FOLLOW_UP">Follow-Ups Only</option>
              <option value="SITE_VISIT">Site Visits Only</option>
            </select>

            <select
              aria-label="Filter calendar by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "ALL" | "ACTIVE" | "OVERDUE" | "COMPLETED")
              }
              className="h-8 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Scheduled / Pending</option>
              <option value="OVERDUE">Overdue Only</option>
              <option value="COMPLETED">Completed Only</option>
            </select>

            {uniqueAgents.length > 1 ? (
              <select
                aria-label="Filter calendar by agent"
                value={agentFilter}
                onChange={(e) => setAgentFilter(e.target.value)}
                className="h-8 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground"
              >
                <option value="ALL">All Agents</option>
                {uniqueAgents.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" aria-hidden="true" />
              Follow-up
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-blue-700" aria-hidden="true" />
              Site visit
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full border border-dashed border-warning bg-warning/20"
                aria-hidden="true"
              />
              Visit request
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-destructive" aria-hidden="true" />
              Overdue
            </span>
          </div>
        </div>
      </div>

      {/* 2. Calendar Views: Month / Week / Agenda */}
      {viewMode === "month" ? (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
            <div className="grid grid-cols-7 border-b border-border bg-warm/50 text-center text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
              {WEEKDAY_HEADERS.map((day) => (
                <div key={day} className="py-2.5">
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 divide-x divide-y divide-border">
              {monthGrid.map((cell) => {
                const dayEvents = eventsByDate.get(cell.dateKey) ?? [];
                const isSelected = selectedDateKey === cell.dateKey;
                const maxVisible = isMobileViewport ? 1 : 3;
                const hiddenCount = Math.max(0, dayEvents.length - maxVisible);

                return (
                  <div
                    key={cell.dateKey}
                    data-calendar-day={cell.dateKey}
                    onClick={() => setSelectedDateKey(cell.dateKey)}
                    className={cn(
                      "cursor-pointer p-1.5 transition-colors sm:min-h-[108px] sm:p-2",
                      !cell.isCurrentMonth && "bg-surface-muted/45 text-muted-foreground",
                      isSelected && "bg-warm/70 ring-1 ring-inset ring-primary/35",
                      !isSelected && cell.isCurrentMonth && "hover:bg-warm/30"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={cn(
                          "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                          cell.isToday
                            ? "bg-primary text-primary-foreground"
                            : cell.isCurrentMonth
                              ? "text-foreground"
                              : "text-muted-foreground"
                        )}
                      >
                        {cell.dayNumber}
                      </span>
                      {dayEvents.length > 0 && isMobileViewport ? (
                        <span className="inline-flex items-center gap-0.5 sm:hidden" aria-label={`${dayEvents.length} scheduled`}>
                          {dayEvents.slice(0, 3).map((ev) => (
                            <span
                              key={ev.id}
                              aria-hidden="true"
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                ev.temporalState === "OVERDUE"
                                  ? "bg-destructive"
                                  : ev.kind === "SITE_VISIT"
                                    ? "bg-slate-blue-700"
                                    : "bg-primary"
                              )}
                            />
                          ))}
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-1.5 hidden space-y-1 sm:block">
                      {dayEvents.slice(0, maxVisible).map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDateKey(cell.dateKey);
                            setActiveEvent(ev);
                          }}
                          className={cn(
                            "flex w-full items-center gap-1 truncate rounded-md border px-1.5 py-0.5 text-left text-[11px] font-medium transition-opacity hover:opacity-85",
                            getEventPillClass(ev)
                          )}
                        >
                          <span suppressHydrationWarning className="shrink-0 font-bold tabular-nums">
                            {formatIstTimeOnly(ev.scheduledAt)}
                          </span>
                          <span className="truncate">{ev.customerName}</span>
                        </button>
                      ))}
                      {hiddenCount > 0 ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDateKey(cell.dateKey);
                          }}
                          className="w-full rounded px-1 text-left text-[10px] font-semibold text-primary hover:underline"
                        >
                          +{hiddenCount} more
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Date Detail Drawer / Agenda Strip */}
          <section
            aria-label="Selected day schedule"
            className="rounded-2xl border border-border bg-surface p-4 shadow-subtle"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
              <h3 className="font-display text-sm font-bold text-foreground">
                {formatIstDateHeading(selectedDateKey, initialNow)}
              </h3>
              <Badge variant="outline" className="text-[11px] tabular-nums">
                {selectedDayEvents.length} scheduled
              </Badge>
            </div>

            {selectedDayEvents.length === 0 ? (
              <p className="py-5 text-center text-xs text-muted-foreground">
                No follow-ups or site visits scheduled for this date.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {selectedDayEvents.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setActiveEvent(ev)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-warm/35 p-3 text-left text-xs transition-colors hover:border-primary/40 hover:bg-warm/60"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          suppressHydrationWarning
                          className="text-xs font-bold tabular-nums text-foreground"
                        >
                          {formatIstTimeOnly(ev.scheduledAt)} IST
                        </span>
                        <span className="font-semibold text-foreground">{ev.customerName}</span>
                        <Badge variant="outline" className="text-[10px]">
                          {eventKindLabel(ev)}
                        </Badge>
                      </div>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {ev.propertyTitle}
                        {ev.note ? ` · ${ev.note}` : ""}
                      </p>
                    </div>
                    <BrokerStatusBadge status={ev.status} customLabel={eventStatusLabel(ev)} />
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : viewMode === "week" ? (
        /* Desktop 7-Day Point-in-Time Week View (Never fabricates unstored durations) */
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface shadow-subtle">
          <div className="grid min-w-[780px] grid-cols-7 divide-x divide-border">
            {weekDays.map((day) => {
              const dayEvents = eventsByDate.get(day.dateKey) ?? [];
              return (
                <div
                  key={day.dateKey}
                  className={cn(
                    "flex min-h-[340px] flex-col",
                    day.isToday && "bg-primary-subtle/20"
                  )}
                >
                  <div className="border-b border-border bg-warm/50 px-3 py-2.5 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                      {day.weekdayShort}
                    </p>
                    <p
                      className={cn(
                        "mt-0.5 font-display text-sm font-bold tabular-nums",
                        day.isToday ? "text-primary" : "text-foreground"
                      )}
                    >
                      {day.dayNumber} {day.monthShort}
                    </p>
                  </div>
                  <div className="flex-1 space-y-2 p-2">
                    {dayEvents.length === 0 ? (
                      <p className="py-8 text-center text-[11px] text-muted-foreground">—</p>
                    ) : (
                      dayEvents.map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => setActiveEvent(ev)}
                          className={cn(
                            "w-full rounded-lg border p-2 text-left text-[11px] transition-opacity hover:opacity-90",
                            getEventPillClass(ev)
                          )}
                        >
                          <p suppressHydrationWarning className="font-bold tabular-nums">
                            {formatIstTimeOnly(ev.scheduledAt)} IST
                          </p>
                          <p className="mt-0.5 truncate font-semibold">{ev.customerName}</p>
                          <p className="truncate text-[10px] opacity-85">
                            {eventKindLabel(ev)} ·{" "}
                            {ev.propertyTitle}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Mobile-First Chronological Agenda View */
        <div className="space-y-3" data-testid="calendar-agenda-view">
          {agendaGroups.length === 0 ? (
            <section className="rounded-2xl border border-border bg-surface px-6 py-10 text-center shadow-subtle">
              <Calendar className="mx-auto h-8 w-8 text-slate-blue-700/60" aria-hidden="true" />
              <h3 className="mt-3 font-display text-base font-bold text-foreground">
                No scheduled events in this filter
              </h3>
              <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
                Your follow-ups and site visits appear here in date order.
              </p>
            </section>
          ) : (
            agendaGroups.map((group) => (
              <section
                key={group.dateKey}
                className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
              >
                <div className="flex items-center justify-between border-b border-border bg-warm/45 px-4 py-2.5">
                  <h3 className="font-display text-xs font-bold text-foreground">
                    {group.heading}
                  </h3>
                  <Badge variant="outline" className="text-[10px] tabular-nums">
                    {group.events.length}
                  </Badge>
                </div>
                <div className="divide-y divide-border">
                  {group.events.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setActiveEvent(ev)}
                      className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left text-xs transition-colors hover:bg-warm/40"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            suppressHydrationWarning
                            className="text-xs font-bold tabular-nums text-foreground"
                          >
                            {formatIstTimeOnly(ev.scheduledAt)} IST
                          </span>
                          <Badge
                            variant="outline"
                            className={cn("text-[10px] font-semibold", getEventPillClass(ev))}
                          >
                            {eventKindLabel(ev)}
                          </Badge>
                          {ev.temporalState === "OVERDUE" ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-destructive">
                              <AlertCircle className="h-3 w-3" aria-hidden="true" />
                              Overdue
                            </span>
                          ) : null}
                        </div>
                        <p className="font-semibold text-foreground">{ev.customerName}</p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {ev.propertyTitle} · {ev.assignedToName}
                        </p>
                        {ev.note ? <p className="text-[11px] text-foreground">{ev.note}</p> : null}
                      </div>
                      <BrokerStatusBadge status={ev.status} customLabel={eventStatusLabel(ev)} />
                    </button>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      )}

      {/* 3. Calendar Event Details Dialog (Authorized Info Only — Never Triggers Comms) */}
      <Dialog
        open={Boolean(activeEvent)}
        onOpenChange={(open) => !open && !actionBusy && setActiveEvent(null)}
      >
        <DialogContent className="property25-theme property25-broker-shell sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-lg font-bold">
              {activeEvent?.kind === "SITE_VISIT" ? (
                <CalendarClock className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
              ) : (
                <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
              )}
              <span>
                {activeEvent?.kind === "SITE_VISIT" ? "Site Visit Details" : "Follow-Up Details"}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              Times are Indian Standard Time. Phone and email are on the lead page.
            </DialogDescription>
          </DialogHeader>

          {activeEvent ? (
            <div className="space-y-4 text-xs">
              <div className="space-y-2 rounded-xl border border-border bg-warm/45 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-sm font-bold text-foreground">
                    {activeEvent.customerName}
                  </p>
                  <BrokerStatusBadge
                    status={activeEvent.status}
                    customLabel={eventStatusLabel(activeEvent)}
                  />
                </div>
                <p className="text-muted-foreground">{activeEvent.propertyTitle}</p>
                <p suppressHydrationWarning className="font-semibold text-primary">
                  {formatCrmTimestampIst(activeEvent.scheduledAt, true)} IST
                </p>
                <p className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <UserCheck className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  <span>{activeEvent.assignedToName}</span>
                </p>
                {activeEvent.note ? (
                  <p className="border-t border-border/70 pt-2 text-foreground">
                    {activeEvent.note}
                  </p>
                ) : null}
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-border bg-surface px-3 py-2.5 text-[11px] text-muted-foreground">
                <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  {activeEvent.kind === "SITE_VISIT"
                    ? isRequest(activeEvent)
                      ? "This is a request. It becomes an appointment only when you confirm it."
                      : "Confirmed visits get in-app reminders 24 hours and 2 hours before."
                    : "You get an in-app reminder when an open follow-up is due."}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                {!isViewerStaff && onRespondVisit && activeEvent.visitId ? (
                  <VisitActionButtons
                    visit={{
                      id: activeEvent.visitId,
                      status: activeEvent.status,
                      scheduledAt: activeEvent.scheduledAt,
                    }}
                    customerName={activeEvent.customerName}
                    propertyTitle={activeEvent.propertyTitle}
                    onRespond={async (visitId, action, extra) => {
                      await onRespondVisit(visitId, action, extra);
                      setActiveEvent(null);
                    }}
                  />
                ) : null}
                {!isViewerStaff &&
                activeEvent.kind === "FOLLOW_UP" &&
                activeEvent.followUpRecord &&
                activeEvent.status === "PENDING" ? (
                  <>
                    <Button
                      type="button"
                      size="compact"
                      disabled={actionBusy}
                      onClick={async () => {
                        setActionBusy(true);
                        try {
                          await onCompleteFollowUp(
                            activeEvent.leadId,
                            activeEvent.followUpRecord!.id
                          );
                          setActiveEvent(null);
                        } finally {
                          setActionBusy(false);
                        }
                      }}
                    >
                      <CheckCircle2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                      Mark Complete
                    </Button>
                    <Button
                      type="button"
                      size="compact"
                      variant="outline"
                      disabled={actionBusy}
                      onClick={() => {
                        const rec = activeEvent.followUpRecord!;
                        setActiveEvent(null);
                        setRescheduleTarget(rec);
                      }}
                    >
                      Reschedule
                    </Button>
                    <Button
                      type="button"
                      size="compact"
                      variant="ghost"
                      disabled={actionBusy}
                      className="text-destructive"
                      onClick={async () => {
                        setActionBusy(true);
                        try {
                          await onCancelFollowUp(
                            activeEvent.leadId,
                            activeEvent.followUpRecord!.id
                          );
                          setActiveEvent(null);
                        } finally {
                          setActionBusy(false);
                        }
                      }}
                    >
                      Cancel
                    </Button>
                  </>
                ) : null}

                <Button
                  type="button"
                  size="compact"
                  variant="outline"
                  onClick={() => {
                    const id = activeEvent.leadId;
                    setActiveEvent(null);
                    onOpenLead(id);
                  }}
                >
                  <Eye className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                  Quick view
                </Button>
                <Button asChild size="compact" variant="ghost">
                  <Link href={`/dashboard/broker/leads/${activeEvent.leadId}`}>
                    Open lead
                    <ArrowUpRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <FollowUpScheduleDialog
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        leads={leadsForSelection}
        eligibleAgents={eligibleAgents}
        onSubmitFollowUp={onCreateFollowUp}
      />

      <FollowUpRescheduleDialog
        followUp={rescheduleTarget}
        onOpenChange={(open) => !open && setRescheduleTarget(null)}
        onConfirmReschedule={onRescheduleFollowUp}
      />
    </div>
  );
}
