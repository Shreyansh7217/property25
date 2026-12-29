"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  List,
  MapPin,
  MessageSquareText,
  XCircle,
} from "lucide-react";
import {
  formatIstCompact,
  formatIstDateBlock,
  getBuyerInitials,
  groupVisitsChronologically,
  type FlattenedOwnerSiteVisit,
  type OwnerEnquiryPropertyOption,
} from "@/components/owner/owner-enquiry-helpers";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  buildIstIsoTimestamp,
  buildIstMonthGrid,
  formatIstDateHeading,
  formatIstMonthTitle,
  formatIstTimeOnly,
  getIstDateKey,
  getIstDateParts,
  splitIsoToIstDateAndTime,
} from "@/lib/crm/ist-calendar";
import { ownerVisitDecisionProblem } from "@/lib/crm/visit-transitions";
import { cn } from "@/lib/utils/cn";
import { needsOriginalPhoto } from "@/lib/media/media-utils";

export interface OwnerSiteVisitsWorkspaceProps {
  visits: FlattenedOwnerSiteVisit[];
  properties: OwnerEnquiryPropertyOption[];
  selectedPropertyId: string;
  onSelectPropertyId: (propertyId: string) => void;
  actionBusy: boolean;
  onRunAction: (
    enquiryId: string,
    payload: Record<string, unknown>,
    successMessage: string
  ) => Promise<boolean>;
  onOpenEnquiry: (enquiryId: string) => void;
  initialViewMode?: "agenda" | "calendar";
  isPartialPageData?: boolean;
  /** Why the last action failed. Shown inside the open dialog, where the owner is looking. */
  actionError?: string | null;
}

type VisitFilterTab = "all" | "pending" | "upcoming" | "completed" | "cancelled";

export function OwnerSiteVisitsWorkspace({
  visits,
  properties,
  selectedPropertyId,
  onSelectPropertyId,
  actionBusy,
  onRunAction,
  onOpenEnquiry,
  initialViewMode = "agenda",
  isPartialPageData = false,
  actionError = null,
}: OwnerSiteVisitsWorkspaceProps) {
  const [visitTab, setVisitTab] = React.useState<VisitFilterTab>("all");
  const [viewMode, setViewMode] = React.useState<"agenda" | "calendar">(initialViewMode);

  // Determine initial month anchor from first upcoming/pending visit or today in IST
  const initialFocusVisit = React.useMemo(
    () =>
      visits.find((v) => v.meta.bucket === "pending" || v.meta.bucket === "upcoming") ??
      visits[0] ??
      null,
    [visits]
  );

  const initialAnchor = React.useMemo(() => {
    const focusAt = initialFocusVisit?.visit.scheduledAt;
    const parts = getIstDateParts(focusAt ?? new Date());
    return {
      year: parts?.year ?? 2026,
      month: parts?.month ?? 12,
    };
  }, [initialFocusVisit]);

  const [calYear, setCalYear] = React.useState(initialAnchor.year);
  const [calMonth, setCalMonth] = React.useState(initialAnchor.month);
  const [selectedDayKey, setSelectedDayKey] = React.useState<string>(
    () => initialFocusVisit?.dateKey || getIstDateKey(new Date())
  );

  // Dialog states
  const [confirmEntry, setConfirmEntry] =
    React.useState<FlattenedOwnerSiteVisit | null>(null);
  const [rescheduleEntry, setRescheduleEntry] =
    React.useState<FlattenedOwnerSiteVisit | null>(null);
  const [rescheduleDate, setRescheduleDate] = React.useState("");
  const [rescheduleTime, setRescheduleTime] = React.useState("11:00");
  const [rescheduleNote, setRescheduleNote] = React.useState("");
  const [declineEntry, setDeclineEntry] =
    React.useState<FlattenedOwnerSiteVisit | null>(null);
  const [declineNote, setDeclineNote] = React.useState("");
  const [completeEntry, setCompleteEntry] =
    React.useState<FlattenedOwnerSiteVisit | null>(null);

  const todayKey = React.useMemo(() => getIstDateKey(new Date()), []);

  const scopedVisits = React.useMemo(() => {
    if (selectedPropertyId === "ALL") return visits;
    return visits.filter((v) => v.enquiry.propertyId === selectedPropertyId);
  }, [visits, selectedPropertyId]);

  const counts = React.useMemo(() => {
    const now = Date.now();
    let pending = 0;
    let todayConfirmed = 0;
    let confirmed = 0;
    let upcomingConfirmed = 0;
    let completed = 0;
    let cancelled = 0;

    for (const item of scopedVisits) {
      if (item.meta.bucket === "pending") {
        pending += 1;
      } else if (item.meta.bucket === "upcoming") {
        if (item.meta.isConfirmed) {
          confirmed += 1;
          if (new Date(item.visit.scheduledAt).getTime() > now) upcomingConfirmed += 1;
          if (item.dateKey === todayKey) {
            todayConfirmed += 1;
          }
        }
      } else if (item.meta.bucket === "completed") {
        completed += 1;
      } else if (item.meta.bucket === "cancelled") {
        cancelled += 1;
      }
    }
    return {
      all: scopedVisits.length,
      pending,
      todayConfirmed,
      confirmed,
      upcomingConfirmed,
      completed,
      cancelled,
    };
  }, [scopedVisits, todayKey]);

  const visibleVisits = React.useMemo(() => {
    if (visitTab === "all") return scopedVisits;
    return scopedVisits.filter((v) => v.meta.bucket === visitTab);
  }, [scopedVisits, visitTab]);

  // What is still ahead comes first, soonest at the top. Past days follow, most recent first.
  const agendaGroups = React.useMemo(() => {
    const groups = groupVisitsChronologically(visibleVisits);
    return [...groups.filter((group) => group.key >= todayKey), ...groups.filter((group) => group.key < todayKey).reverse()];
  }, [todayKey, visibleVisits]);

  const monthCells = React.useMemo(
    () => buildIstMonthGrid(calYear, calMonth),
    [calYear, calMonth]
  );

  const visitsByDateKey = React.useMemo(() => {
    const map = new Map<string, FlattenedOwnerSiteVisit[]>();
    for (const entry of visibleVisits) {
      const existing = map.get(entry.dateKey) ?? [];
      existing.push(entry);
      map.set(entry.dateKey, existing);
    }
    return map;
  }, [visibleVisits]);

  const selectedDayVisits = visitsByDateKey.get(selectedDayKey) ?? [];

  const rescheduleIso = React.useMemo(
    () =>
      rescheduleDate && rescheduleTime
        ? buildIstIsoTimestamp(rescheduleDate, rescheduleTime)
        : null,
    [rescheduleDate, rescheduleTime]
  );

  const rescheduleInPast = Boolean(rescheduleIso) && new Date(rescheduleIso!).getTime() <= Date.now();
  const dialogError = actionError ? (
    <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">{actionError}</p>
  ) : null;

  function openReschedule(entry: FlattenedOwnerSiteVisit) {
    const parts = splitIsoToIstDateAndTime(entry.visit.scheduledAt);
    setRescheduleEntry(entry);
    setRescheduleDate(parts.dateKey);
    setRescheduleTime(parts.time);
    setRescheduleNote(entry.visit.agentNotes ?? "");
  }

  function shiftMonth(delta: number) {
    let nextMonth = calMonth + delta;
    let nextYear = calYear;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    setCalYear(nextYear);
    setCalMonth(nextMonth);
  }

  function renderVisitCard(entry: FlattenedOwnerSiteVisit) {
    const { visit, meta, enquiry, property } = entry;
    const dateBlock = formatIstDateBlock(visit.scheduledAt);
    const canConfirm = !ownerVisitDecisionProblem("CONFIRM", visit);
    const canComplete = !ownerVisitDecisionProblem("COMPLETE", visit);
    const canModify = !ownerVisitDecisionProblem("DECLINE", visit);

    return (
      <article
        key={visit.id}
        className="rounded-2xl border border-border bg-surface p-4 shadow-subtle transition-colors hover:border-primary/30 sm:p-5"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-3.5">
            {/* IST Date Block (64px) */}
            <div
              className={cn(
                "flex w-16 shrink-0 flex-col items-center justify-center rounded-xl border py-2.5 text-center",
                meta.isPendingRequest
                  ? "border-amber-300 bg-amber-50/80"
                  : meta.isConfirmed
                    ? "border-primary/25 bg-primary/5"
                    : "border-border bg-background"
              )}
            >
              <span className="text-[10px] font-bold tracking-wider text-primary">
                {dateBlock.monthShort}
              </span>
              <span className="font-display text-xl font-bold leading-tight text-foreground tabular-nums">
                {dateBlock.dayNumber}
              </span>
              <span className="text-[10px] font-medium text-muted-foreground">
                {dateBlock.weekdayShort}
              </span>
            </div>

            {/* Thumbnail (desktop/tablet) */}
            <div className="relative hidden h-[72px] w-[92px] shrink-0 overflow-hidden rounded-xl border border-border bg-background sm:block">
              {property?.coverImageUrl ? (
                <Image
                  src={property.coverImageUrl}
                  alt={property.title}
                  fill
                  unoptimized={needsOriginalPhoto(property.coverImageUrl)}
                  sizes="92px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-slate-blue-700">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </div>
              )}
            </div>

            {/* Visit Core Info */}
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className={cn("text-[11px] font-semibold", meta.badgeClass)}
                >
                  {meta.label}
                </Badge>
                <span className="text-sm font-bold text-foreground tabular-nums">
                  {dateBlock.timeIst} IST
                </span>
                {visit.requestedWindow ? (
                  <span className="text-xs text-muted-foreground">
                    · {visit.requestedWindow}
                  </span>
                ) : null}
              </div>

              <p className="truncate font-display text-sm font-semibold text-foreground sm:text-[15px]">
                {enquiry.propertyTitle ?? property?.title ?? "Listed Property"}
              </p>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-slate-blue-200 bg-slate-blue-50 text-[10px] font-bold text-slate-blue-700"
                  >
                    {getBuyerInitials(enquiry.senderDisplayName)}
                  </span>
                  {enquiry.senderDisplayName}
                </span>
                {(property?.locality || property?.city) ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
                    {[property?.locality, property?.city].filter(Boolean).join(", ")}
                  </span>
                ) : null}
              </div>

              {visit.agentNotes ? (
                <p className="text-xs text-muted-foreground">
                  <span className="font-semibold text-slate-blue-700">Note: </span>
                  {visit.agentNotes}
                </p>
              ) : null}
            </div>
          </div>

          {/* Explicit Visit Actions */}
          <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3 lg:shrink-0 lg:border-t-0 lg:pt-0">
            {canConfirm ? (
              <Button
                type="button"
                size="sm"
                disabled={actionBusy}
                onClick={() => setConfirmEntry(entry)}
                className="h-10 gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover sm:h-9"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Review &amp; Confirm</span>
              </Button>
            ) : null}

            {canComplete ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={actionBusy}
                onClick={() => setCompleteEntry(entry)}
                className="h-10 gap-1.5 rounded-xl border-emerald-300 bg-emerald-50/70 px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 sm:h-9"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mark Completed</span>
              </Button>
            ) : null}

            {canModify ? (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={actionBusy}
                  onClick={() => openReschedule(entry)}
                  className="h-10 gap-1.5 rounded-xl border-border bg-surface px-3 text-xs font-medium text-foreground hover:bg-background sm:h-9"
                >
                  <Clock3 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  <span>Reschedule</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={actionBusy}
                  onClick={() => {
                    setDeclineEntry(entry);
                    setDeclineNote("");
                  }}
                  className="h-10 gap-1 rounded-xl px-2.5 text-xs font-medium text-destructive hover:bg-destructive/10 sm:h-9"
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{visit.status === "CONFIRMED" ? "Cancel visit" : "Decline"}</span>
                </Button>
              </>
            ) : null}

            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => onOpenEnquiry(enquiry.id)}
              className="h-10 gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-slate-blue-700 hover:bg-background hover:text-primary sm:h-9"
            >
              <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open Enquiry</span>
            </Button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-5">
      {/* 1. SITE VISIT SUMMARY METRICS (STRICTLY DISTINGUISHING REQUESTS VS CONFIRMED) */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          {
            label: "Pending Requests",
            value: counts.pending,
            note: "Awaiting confirmation",
            accentClass: "text-amber-700 bg-amber-50",
          },
          {
            label: "Today's Visits",
            value: counts.todayConfirmed,
            note: "Confirmed for today (IST)",
            accentClass: "text-primary bg-primary/10",
          },
          {
            label: "Upcoming Confirmed",
            value: counts.upcomingConfirmed,
            note: "Confirmed appointments",
            accentClass: "text-emerald-700 bg-emerald-50",
          },
          {
            label: "Completed Visits",
            value: counts.completed,
            note: "Marked completed",
            accentClass: "text-slate-blue-700 bg-slate-blue-50",
          },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground sm:text-[13px]">
                {metric.label}
              </p>
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                  metric.accentClass
                )}
              >
                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 font-display text-[26px] font-bold leading-none text-foreground tabular-nums sm:text-[30px]">
              {metric.value.toLocaleString("en-IN")}
            </p>
            <p className="mt-1.5 text-[11px] text-muted-foreground">{metric.note}</p>
          </div>
        ))}
      </div>

      {isPartialPageData ? (
        <p className="text-xs text-muted-foreground">
          Showing site visits attached to the currently loaded enquiry page. Filter by property or browse enquiry pages for earlier records.
        </p>
      ) : null}

      {/* 2. VISIT FILTER TABS, PROPERTY FILTER & AGENDA/CALENDAR TOGGLE */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-subtle sm:p-4">
        <div
          role="tablist"
          aria-label="Filter site visits by status"
          className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5"
        >
          {(
            [
              { id: "all", label: "All Visits", count: counts.all },
              { id: "pending", label: "Pending Requests", count: counts.pending },
              { id: "upcoming", label: "Confirmed", count: counts.confirmed },
              { id: "completed", label: "Completed", count: counts.completed },
              { id: "cancelled", label: "Cancelled & Declined", count: counts.cancelled },
            ] as const
          ).map((tab) => {
            const active = visitTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setVisitTab(tab.id)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-subtle"
                    : "bg-background text-muted-foreground hover:text-foreground"
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                    active
                      ? "bg-white/20 text-white"
                      : "bg-surface text-foreground"
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border/70 pt-3">
          <select
            aria-label="Filter visits by property"
            value={selectedPropertyId}
            onChange={(e) => onSelectPropertyId(e.target.value)}
            className="h-9 min-w-[200px] max-w-full flex-1 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground sm:max-w-sm"
          >
            <option value="ALL">All Properties</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label="Site visits view mode"
            className="hidden items-center rounded-xl border border-border bg-background p-0.5 md:inline-flex"
          >
            <button
              type="button"
              onClick={() => setViewMode("agenda")}
              aria-pressed={viewMode === "agenda"}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors",
                viewMode === "agenda"
                  ? "bg-surface text-primary shadow-subtle"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Agenda</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("calendar")}
              aria-pressed={viewMode === "calendar"}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors",
                viewMode === "calendar"
                  ? "bg-surface text-primary shadow-subtle"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Calendar</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. EMPTY STATE VS AGENDA OR CALENDAR PROJECTION */}
      {visibleVisits.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface px-6 py-12 text-center shadow-subtle">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background text-slate-blue-700">
            <CalendarClock className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-foreground">
            {scopedVisits.length === 0
              ? "No upcoming site visits"
              : visitTab === "upcoming"
                ? "No confirmed appointments yet"
                : "No visits match your current filter"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
            {scopedVisits.length === 0
              ? "Property visit requests and confirmed appointments will appear here when buyers request a walkthrough on your Property25 listings."
              : visitTab === "upcoming"
                ? "Pending buyer visit requests must be explicitly confirmed by you before they appear as scheduled appointments."
                : "Try switching status tabs or selecting All Properties to review your visit history."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {visitTab !== "all" || selectedPropertyId !== "ALL" ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setVisitTab("all");
                  onSelectPropertyId("ALL");
                }}
                className="rounded-xl"
              >
                Show All Visits
              </Button>
            ) : (
              <Button asChild variant="outline" className="rounded-xl">
                <Link href="/dashboard/owner/properties">View My Properties</Link>
              </Button>
            )}
          </div>
        </div>
      ) : viewMode === "calendar" ? (
        /* DESKTOP IST MONTH CALENDAR + ACCESSIBLE DAY AGENDA LIST EQUIVALENT */
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.85fr)]">
          <div className="rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-5">
            <div className="flex items-center justify-between gap-2 pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-foreground">
                  {formatIstMonthTitle(calYear, calMonth)}
                </h2>
                <p className="text-xs text-muted-foreground">
                  All appointment dates and times are shown in Asia/Kolkata (IST).
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  aria-label="Previous month"
                  onClick={() => shiftMonth(-1)}
                  className="h-9 w-9 rounded-xl"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const parts = getIstDateParts(new Date());
                    if (parts) {
                      setCalYear(parts.year);
                      setCalMonth(parts.month);
                      setSelectedDayKey(todayKey);
                    }
                  }}
                  className="h-9 rounded-xl px-3 text-xs font-semibold"
                >
                  Today
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  aria-label="Next month"
                  onClick={() => shiftMonth(1)}
                  className="h-9 w-9 rounded-xl"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 border-b border-border pb-2 text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                <div key={day}>{day}</div>
              ))}
            </div>

            <div className="mt-1.5 grid grid-cols-7 gap-1">
              {monthCells.map((cell) => {
                const dayEvents = visitsByDateKey.get(cell.dateKey) ?? [];
                const isSelected = cell.dateKey === selectedDayKey;
                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => setSelectedDayKey(cell.dateKey)}
                    aria-label={`${cell.dateKey}, ${dayEvents.length} site ${dayEvents.length === 1 ? "visit" : "visits"}`}
                    aria-pressed={isSelected}
                    className={cn(
                      "flex min-h-[78px] flex-col items-start rounded-xl border p-1.5 text-left transition-colors",
                      isSelected
                        ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                        : cell.isCurrentMonth
                          ? "border-border/70 bg-surface hover:border-primary/30 hover:bg-background/60"
                          : "border-transparent bg-background/40 text-muted-foreground/60"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                        cell.isToday
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground"
                      )}
                    >
                      {cell.dayNumber}
                    </span>

                    <div className="mt-1 w-full space-y-1">
                      {dayEvents.slice(0, 2).map((ev) => (
                        <div
                          key={ev.visit.id}
                          className={cn(
                            "truncate rounded px-1.5 py-0.5 text-[10px] font-semibold",
                            ev.meta.isPendingRequest
                              ? "bg-amber-100 text-amber-950"
                              : ev.meta.isConfirmed
                                ? "bg-primary/15 text-primary"
                                : "bg-slate-blue-50 text-slate-blue-700"
                          )}
                        >
                          {formatIstTimeOnly(ev.visit.scheduledAt)} · {ev.enquiry.senderDisplayName.split(" ")[0]}
                        </div>
                      ))}
                      {dayEvents.length > 2 ? (
                        <span className="block px-1 text-[10px] font-medium text-slate-blue-700">
                          +{dayEvents.length - 2} more
                        </span>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accessible Selected Day Agenda Panel */}
          <div className="rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-5">
            <h3 className="font-display text-base font-bold text-foreground">
              {formatIstDateHeading(selectedDayKey)}
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {selectedDayVisits.length === 0
                ? "No site visits recorded for this date."
                : `${selectedDayVisits.length} ${selectedDayVisits.length === 1 ? "appointment" : "appointments"} on this day`}
            </p>

            <div className="mt-4 space-y-3">
              {selectedDayVisits.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-background/60 p-5 text-center text-xs text-muted-foreground">
                  Select a highlighted date on the calendar or switch to Agenda view to browse all scheduled visits chronologically.
                </div>
              ) : (
                selectedDayVisits.map((entry) => (
                  <div
                    key={entry.visit.id}
                    className="space-y-2.5 rounded-xl border border-border bg-background/60 p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-foreground tabular-nums">
                        {formatIstTimeOnly(entry.visit.scheduledAt)} IST
                      </span>
                      <Badge
                        variant="outline"
                        className={cn("text-[10px] font-semibold", entry.meta.badgeClass)}
                      >
                        {entry.meta.label}
                      </Badge>
                    </div>
                    <p className="font-semibold text-foreground">
                      {entry.enquiry.senderDisplayName}
                    </p>
                    <p className="truncate text-slate-blue-700">
                      {entry.enquiry.propertyTitle ?? entry.property?.title}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {entry.meta.isPendingRequest ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={actionBusy}
                          onClick={() => setConfirmEntry(entry)}
                          className="h-8 rounded-lg bg-primary px-2.5 text-[11px] font-semibold text-primary-foreground hover:bg-primary-hover"
                        >
                          Review &amp; Confirm
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onOpenEnquiry(entry.enquiry.id)}
                        className="h-8 rounded-lg px-2.5 text-[11px] font-medium"
                      >
                        Open Enquiry
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        /* CHRONOLOGICAL AGENDA VIEW (DEFAULT ON MOBILE & CLEAN ON DESKTOP) */
        <div className="space-y-6">
          {agendaGroups.map((group) => (
            <section key={group.key} className="space-y-3">
              <div className="flex items-center gap-3">
                <h2 className="font-display text-sm font-bold text-foreground sm:text-base">
                  {group.heading}
                </h2>
                <div className="h-px flex-1 bg-border/80" aria-hidden="true" />
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  {group.items.length} {group.items.length === 1 ? "visit" : "visits"}
                </span>
              </div>
              <div className="space-y-3">{group.items.map(renderVisitCard)}</div>
            </section>
          ))}
        </div>
      )}

      {/* DIALOG A — APPOINTMENT CONFIRMATION DIALOG */}
      <Dialog
        open={Boolean(confirmEntry)}
        onOpenChange={(open) => {
          if (!open) setConfirmEntry(null);
        }}
      >
        <DialogContent className="property25-theme property25-owner-shell max-w-[480px] rounded-2xl border border-border bg-surface p-6">
          <DialogHeader>
            <DialogTitle className="font-display text-lg text-foreground">
              Confirm site visit appointment
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
              Review the requested schedule below before confirming. Confirming updates the status to Confirmed and sends an in-app update to the buyer&apos;s Property25 account.
            </DialogDescription>
          </DialogHeader>

          {confirmEntry ? (
            <div className="space-y-3 rounded-xl border border-border bg-background/70 p-4 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Property</span>
                <span className="text-right font-semibold text-foreground">
                  {confirmEntry.enquiry.propertyTitle ?? confirmEntry.property?.title}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Buyer</span>
                <span className="font-semibold text-foreground">
                  {confirmEntry.enquiry.senderDisplayName}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Date &amp; time</span>
                <span className="font-semibold text-foreground tabular-nums">
                  {formatIstCompact(confirmEntry.visit.scheduledAt)} IST
                </span>
              </div>
              {confirmEntry.visit.requestedWindow ? (
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Requested window</span>
                  <span className="font-medium text-foreground">
                    {confirmEntry.visit.requestedWindow}
                  </span>
                </div>
              ) : null}
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Timezone</span>
                <span className="font-medium text-slate-blue-700">Asia/Kolkata (IST)</span>
              </div>
            </div>
          ) : null}
          {dialogError}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmEntry(null)}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={actionBusy || !confirmEntry}
              onClick={async () => {
                if (!confirmEntry) return;
                const ok = await onRunAction(
                  confirmEntry.enquiry.id,
                  {
                    action: "RESPOND_VISIT",
                    siteVisitId: confirmEntry.visit.id,
                    visitDecision: "CONFIRM",
                  },
                  "Site visit confirmed. The buyer's Property25 enquiry tracker has been updated."
                );
                if (ok) setConfirmEntry(null);
              }}
              className="gap-1.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary-hover"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{actionBusy ? "Confirming..." : "Confirm Visit"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG B — RESCHEDULE DIALOG */}
      <Dialog
        open={Boolean(rescheduleEntry)}
        onOpenChange={(open) => {
          if (!open) setRescheduleEntry(null);
        }}
      >
        <DialogContent className="property25-theme property25-owner-shell max-w-[480px] rounded-2xl border border-border bg-surface p-6">
          <DialogHeader>
            <DialogTitle className="font-display text-lg text-foreground">
              Propose a new visit time
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
              {rescheduleEntry
                ? `Original slot: ${formatIstCompact(rescheduleEntry.visit.scheduledAt)} IST with ${rescheduleEntry.enquiry.senderDisplayName}. Proposing a new time does not assume buyer acceptance until coordinated directly.`
                : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs">
                <span className="font-medium text-foreground">New date (IST)</span>
                <input
                  type="date"
                  min={todayKey}
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-medium text-foreground">New time (IST)</span>
                <input
                  type="time"
                  value={rescheduleTime}
                  onChange={(e) => setRescheduleTime(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground"
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-foreground">Optional note</span>
              <input
                type="text"
                value={rescheduleNote}
                onChange={(e) => setRescheduleNote(e.target.value)}
                placeholder="e.g., Available after 5:00 PM IST"
                maxLength={600}
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground"
              />
            </label>
            {rescheduleInPast ? (
              <p role="alert" className="text-xs text-destructive">That time has already passed. Choose a later one.</p>
            ) : null}
            {dialogError}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRescheduleEntry(null)}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={actionBusy || !rescheduleIso || rescheduleInPast || !rescheduleEntry}
              onClick={async () => {
                if (!rescheduleEntry || !rescheduleIso) return;
                const ok = await onRunAction(
                  rescheduleEntry.enquiry.id,
                  {
                    action: "RESPOND_VISIT",
                    siteVisitId: rescheduleEntry.visit.id,
                    visitDecision: "RESCHEDULE_REQUEST",
                    proposedAt: rescheduleIso,
                    note: rescheduleNote.trim() || null,
                  },
                  "Proposed new visit timing to the buyer."
                );
                if (ok) setRescheduleEntry(null);
              }}
              className="rounded-xl bg-primary text-primary-foreground hover:bg-primary-hover"
            >
              {actionBusy ? "Saving..." : "Propose New Time"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG C — DECLINE VISIT CONFIRMATION */}
      <AlertDialog
        open={Boolean(declineEntry)}
        onOpenChange={(open) => {
          if (!open) setDeclineEntry(null);
        }}
      >
        <AlertDialogContent className="property25-theme property25-owner-shell max-w-[460px] rounded-2xl border border-border bg-surface p-6">
          <div className="space-y-2">
            <AlertDialogTitle className="font-display text-lg font-bold text-foreground">
              {declineEntry?.visit.status === "CONFIRMED" ? "Cancel this confirmed visit?" : "Decline this site visit request?"}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs leading-relaxed text-muted-foreground">
              {declineEntry
                ? `This marks the ${formatIstCompact(declineEntry.visit.scheduledAt)} IST visit with ${declineEntry.enquiry.senderDisplayName} as Declined. The underlying buyer enquiry and history remain intact.`
                : ""}
            </AlertDialogDescription>
          </div>
          <label className="mt-3 block space-y-1 text-xs">
            <span className="font-medium text-foreground">Optional note</span>
            <input
              type="text"
              value={declineNote}
              onChange={(e) => setDeclineNote(e.target.value)}
              placeholder="e.g., Unavailable on requested date"
              maxLength={600}
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground"
            />
          </label>
          {actionError ? <div className="mt-3">{dialogError}</div> : null}
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertDialogCancel className="rounded-xl">Keep Visit</AlertDialogCancel>
            <AlertDialogAction
              disabled={actionBusy || !declineEntry}
              onClick={async (e) => {
                e.preventDefault();
                if (!declineEntry) return;
                const ok = await onRunAction(
                  declineEntry.enquiry.id,
                  {
                    action: "RESPOND_VISIT",
                    siteVisitId: declineEntry.visit.id,
                    visitDecision: "DECLINE",
                    note: declineNote.trim() || null,
                  },
                  "Site visit request declined."
                );
                if (ok) setDeclineEntry(null);
              }}
              className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {declineEntry?.visit.status === "CONFIRMED" ? "Cancel visit" : "Confirm Decline"}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {/* DIALOG D — COMPLETE VISIT CONFIRMATION */}
      <AlertDialog
        open={Boolean(completeEntry)}
        onOpenChange={(open) => {
          if (!open) setCompleteEntry(null);
        }}
      >
        <AlertDialogContent className="property25-theme property25-owner-shell max-w-[460px] rounded-2xl border border-border bg-surface p-6">
          <div className="space-y-2">
            <AlertDialogTitle className="font-display text-lg font-bold text-foreground">
              Mark site visit as completed?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs leading-relaxed text-muted-foreground">
              {completeEntry
                ? `This records that the ${formatIstCompact(completeEntry.visit.scheduledAt)} IST walkthrough with ${completeEntry.enquiry.senderDisplayName} took place. Your property listing remains unchanged.`
                : ""}
            </AlertDialogDescription>
          </div>
          {actionError ? <div className="mt-3">{dialogError}</div> : null}
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={actionBusy || !completeEntry}
              onClick={async (e) => {
                e.preventDefault();
                if (!completeEntry) return;
                const ok = await onRunAction(
                  completeEntry.enquiry.id,
                  {
                    action: "RESPOND_VISIT",
                    siteVisitId: completeEntry.visit.id,
                    visitDecision: "COMPLETE",
                  },
                  "Site visit recorded as completed."
                );
                if (ok) setCompleteEntry(null);
              }}
              className="rounded-xl bg-primary text-primary-foreground hover:bg-primary-hover"
            >
              Mark Completed
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
