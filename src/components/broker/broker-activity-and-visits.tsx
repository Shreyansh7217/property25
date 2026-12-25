"use client";

import * as React from "react";
import Image from "next/image";
import {
  Activity,
  ArrowRightLeft,
  Bell,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit3,
  Flame,
  Loader2,
  Lock,
  MessageSquarePlus,
  StickyNote,
  UserCheck,
  XCircle,
} from "lucide-react";
import { BrokerStatusBadge } from "@/components/broker/broker-dashboard-primitives";
import { Button } from "@/components/ui/button";
import {
  buildIstIsoTimestamp,
  formatCrmTimestampIst,
  formatIstDateHeading,
  formatIstTimeOnly,
  getIstDateKey,
  parseIstDatetimeLocalToIso,
} from "@/lib/crm/ist-calendar";
import { cn } from "@/lib/utils/cn";
import { VISIT_TIME_WINDOWS } from "@/validations/crm";

/* ============================================================================
 * 1. CustomerActivityTimeline — Filterable, IST Date-Grouped Activity Feed
 * ============================================================================ */

export interface LeadActivityRecord {
  id: string;
  activityType: string;
  summary: string;
  actorName: string;
  createdAt: string;
}

type ActivityCategory = "ALL" | "STATUS" | "NOTES" | "FOLLOW_UPS" | "VISITS" | "ASSIGNMENTS";

function classifyActivityType(activityType: string): Exclude<ActivityCategory, "ALL"> {
  const key = activityType.toUpperCase();
  if (key.includes("NOTE")) return "NOTES";
  if (key.includes("FOLLOW_UP")) return "FOLLOW_UPS";
  if (key.includes("SITE_VISIT") || key.includes("VISIT")) return "VISITS";
  if (key.includes("AGENT_") || key.includes("ASSIGN")) return "ASSIGNMENTS";
  return "STATUS";
}

function getActivityVisual(activityType: string): {
  icon: React.ComponentType<{ className?: string }>;
  toneClass: string;
  label: string;
} {
  const key = activityType.toUpperCase();
  if (key.includes("NOTE")) {
    return {
      icon: StickyNote,
      toneClass: "border-slate-blue-700/25 bg-secondary-subtle text-slate-blue-700",
      label: "Note",
    };
  }
  if (key.includes("FOLLOW_UP")) {
    return {
      icon: Clock,
      toneClass: "border-primary/25 bg-primary-subtle text-primary",
      label: "Follow-Up",
    };
  }
  if (key.includes("SITE_VISIT") || key.includes("VISIT")) {
    return {
      icon: CalendarClock,
      toneClass: "border-success/30 bg-success/10 text-success",
      label: "Site Visit",
    };
  }
  if (key.includes("PRIORITY")) {
    return {
      icon: Flame,
      toneClass: "border-warning/35 bg-warning/10 text-warning",
      label: "Priority",
    };
  }
  if (key.includes("AGENT_") || key.includes("ASSIGN")) {
    return {
      icon: UserCheck,
      toneClass: "border-slate-blue-700/25 bg-warm text-slate-blue-700",
      label: "Assignment",
    };
  }
  return {
    icon: ArrowRightLeft,
    toneClass: "border-primary/25 bg-primary-subtle text-primary",
    label: "Stage",
  };
}

const ACTIVITY_FILTER_TABS: Array<{ id: ActivityCategory; label: string }> = [
  { id: "ALL", label: "All" },
  { id: "STATUS", label: "Stage" },
  { id: "NOTES", label: "Notes" },
  { id: "FOLLOW_UPS", label: "Follow-Ups" },
  { id: "VISITS", label: "Visits" },
  { id: "ASSIGNMENTS", label: "Team" },
];

export function CustomerActivityTimeline({
  activities,
  maxHeightClass = "max-h-[440px]",
}: {
  activities: LeadActivityRecord[];
  maxHeightClass?: string;
}) {
  const [category, setCategory] = React.useState<ActivityCategory>("ALL");

  const filtered = React.useMemo(() => {
    if (category === "ALL") return activities;
    return activities.filter((act) => classifyActivityType(act.activityType) === category);
  }, [activities, category]);

  const dateGroups = React.useMemo(() => {
    const groups: Array<{ dateKey: string; heading: string; items: LeadActivityRecord[] }> = [];
    const map = new Map<string, LeadActivityRecord[]>();
    for (const act of filtered) {
      const key = getIstDateKey(act.createdAt) || "unknown";
      const list = map.get(key) ?? [];
      list.push(act);
      map.set(key, list);
    }
    for (const [dateKey, items] of map.entries()) {
      groups.push({
        dateKey,
        heading: dateKey === "unknown" ? "Earlier" : formatIstDateHeading(dateKey),
        items,
      });
    }
    return groups;
  }, [filtered]);

  return (
    <div className="space-y-3" data-testid="customer-activity-timeline">
      {/* Compact Activity Filter Bar */}
      <div
        role="tablist"
        aria-label="Filter customer activity"
        className="flex flex-wrap items-center gap-1"
      >
        {ACTIVITY_FILTER_TABS.map((tab) => {
          const count =
            tab.id === "ALL"
              ? activities.length
              : activities.filter((a) => classifyActivityType(a.activityType) === tab.id).length;
          if (tab.id !== "ALL" && count === 0) return null;
          const active = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(tab.id)}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                active
                  ? "border-primary bg-primary-subtle text-primary"
                  : "border-border bg-warm/50 text-muted-foreground hover:text-foreground"
              )}
            >
              <span>{tab.label}</span>
              <span className="text-[10px] tabular-nums opacity-80">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Date-Grouped Chronological Feed */}
      {dateGroups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-warm/30 px-4 py-7 text-center text-xs text-muted-foreground">
          <Activity className="mx-auto h-5 w-5 text-muted-foreground/60" aria-hidden="true" />
          <p className="mt-2">
            {activities.length === 0
              ? "No recorded customer activity yet."
              : "No activity events match the selected filter."}
          </p>
        </div>
      ) : (
        <div className={cn("space-y-4 overflow-y-auto pr-1", maxHeightClass)}>
          {dateGroups.map((group) => (
            <div key={group.dateKey} className="space-y-2">
              <p className="sticky top-0 z-10 bg-surface/95 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                {group.heading}
              </p>
              <ol className="relative space-y-3 pl-5 before:absolute before:bottom-2 before:left-[11px] before:top-2 before:w-px before:bg-border">
                {group.items.map((act) => {
                  const visual = getActivityVisual(act.activityType);
                  const Icon = visual.icon;
                  return (
                    <li key={act.id} className="relative flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute -left-5 mt-0.5 flex h-[22px] w-[22px] items-center justify-center rounded-full border",
                          visual.toneClass
                        )}
                      >
                        <Icon className="h-3 w-3" />
                      </span>
                      <div className="min-w-0 flex-1 rounded-xl border border-border/75 bg-warm/30 px-3 py-2 text-xs">
                        <p className="font-medium leading-relaxed text-foreground">{act.summary}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span className="font-semibold text-slate-blue-700">{act.actorName}</span>
                          <span aria-hidden="true">·</span>
                          <span suppressHydrationWarning className="tabular-nums">
                            {formatIstTimeOnly(act.createdAt)} IST
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. CustomerNotesSection — Internal Agency Note Composer & Author-Only Edit
 * ============================================================================ */

export interface LeadNoteRecord {
  id: string;
  content: string;
  authorId: string;
  authorName: string;
  canEdit: boolean;
  editedAt: string | null;
  createdAt: string;
}

export function CustomerNotesSection({
  notes,
  canEdit,
  busy = false,
  onCreateNote,
  onEditNote,
}: {
  notes: LeadNoteRecord[];
  canEdit: boolean;
  busy?: boolean;
  onCreateNote: (content: string) => Promise<boolean>;
  onEditNote?: (noteId: string, content: string) => Promise<boolean>;
}) {
  const [draft, setDraft] = React.useState("");
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editDraft, setEditDraft] = React.useState("");
  const [localBusy, setLocalBusy] = React.useState(false);

  const isDisabled = busy || localBusy;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = draft.trim();
    if (cleaned.length < 2) return;
    setLocalBusy(true);
    try {
      const ok = await onCreateNote(cleaned);
      // Preserve draft automatically when API update fails
      if (ok) setDraft("");
    } finally {
      setLocalBusy(false);
    }
  }

  async function handleSaveEdit(noteId: string) {
    if (!onEditNote) return;
    const cleaned = editDraft.trim();
    if (cleaned.length < 2) return;
    setLocalBusy(true);
    try {
      const ok = await onEditNote(noteId, cleaned);
      if (ok) {
        setEditingId(null);
        setEditDraft("");
      }
    } finally {
      setLocalBusy(false);
    }
  }

  return (
    <div className="space-y-4 text-xs" data-testid="customer-notes-section">
      <div className="flex items-center gap-2 rounded-lg border border-border bg-warm/45 px-3 py-2 text-[11px] text-muted-foreground">
        <Lock className="h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
        <span>Internal brokerage notes only — never visible to buyers or other agencies.</span>
      </div>

      {canEdit ? (
        <form onSubmit={handleSubmit} className="space-y-2">
          <label htmlFor="lead-note-composer" className="sr-only">
            Add internal brokerage note
          </label>
          <textarea
            id="lead-note-composer"
            rows={4}
            maxLength={2000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Record call observations, buyer budget context, floor preferences, or negotiation feedback…"
            className="min-h-[104px] w-full rounded-xl border border-border bg-surface p-3 text-xs leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] tabular-nums text-muted-foreground">
              {draft.length} / 2,000 characters
            </span>
            <div className="flex items-center gap-2">
              {draft.length > 0 ? (
                <Button
                  type="button"
                  size="compact"
                  variant="ghost"
                  disabled={isDisabled}
                  onClick={() => setDraft("")}
                >
                  Clear
                </Button>
              ) : null}
              <Button
                type="submit"
                size="compact"
                disabled={isDisabled || draft.trim().length < 2}
                className="gap-1.5"
              >
                {isDisabled ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Save Internal Note</span>
              </Button>
            </div>
          </div>
        </form>
      ) : null}

      {notes.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-warm/30 px-4 py-6 text-center text-muted-foreground">
          No internal notes recorded for this lead yet.
        </p>
      ) : (
        <div className="space-y-2.5">
          {notes.map((n) => (
            <article key={n.id} className="rounded-xl border border-border bg-warm/35 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-foreground">{n.authorName}</span>
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span suppressHydrationWarning>
                    {formatCrmTimestampIst(n.createdAt, true)} IST
                  </span>
                  {n.editedAt ? <span className="italic">(edited)</span> : null}
                  {n.canEdit && onEditNote && editingId !== n.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(n.id);
                        setEditDraft(n.content);
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                    >
                      <Edit3 className="h-3 w-3" aria-hidden="true" />
                      Edit
                    </button>
                  ) : null}
                </div>
              </div>

              {editingId === n.id ? (
                <div className="mt-2.5 space-y-2">
                  <textarea
                    rows={3}
                    maxLength={2000}
                    value={editDraft}
                    onChange={(e) => setEditDraft(e.target.value)}
                    className="w-full rounded-lg border border-border bg-surface p-2.5 text-xs text-foreground focus:border-primary focus:outline-none"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      type="button"
                      size="compact"
                      variant="ghost"
                      disabled={isDisabled}
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="compact"
                      disabled={isDisabled || editDraft.trim().length < 2}
                      onClick={() => void handleSaveEdit(n.id)}
                    >
                      Save Edit
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-foreground">
                  {n.content}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 3. SiteVisitCard & ProposeSiteVisitForm — Operational Site Visit Coordination
 * ============================================================================ */

export interface SiteVisitRecord {
  id: string;
  scheduledAt: string;
  scheduledEndAt: string | null;
  requestedWindow: string | null;
  timezone: string;
  status: string;
  visitorNotes: string | null;
  agentNotes: string | null;
  outcomeNote: string | null;
  cancellationReason: string | null;
  assignedAgentId: string | null;
  assignedAgentName: string | null;
  respondedByName: string | null;
  respondedAt: string | null;
}

export function ProposeSiteVisitForm({
  busy = false,
  onPropose,
}: {
  busy?: boolean;
  onPropose: (payload: {
    scheduledAt: string;
    requestedWindow: string | null;
    agentNotes: string | null;
    buyerConfirmed: boolean;
    confirmationNote: string | null;
  }) => Promise<boolean>;
}) {
  const [dateKey, setDateKey] = React.useState("");
  const [timeVal, setTimeVal] = React.useState("11:00");
  const [requestedWindow, setRequestedWindow] = React.useState("");
  const [agentNotes, setAgentNotes] = React.useState("");
  const [buyerConfirmed, setBuyerConfirmed] = React.useState(false);
  const [confirmationNote, setConfirmationNote] = React.useState("");
  const [localBusy, setLocalBusy] = React.useState(false);

  const iso = buildIstIsoTimestamp(dateKey, timeVal);
  const isDisabled = busy || localBusy;
  const confirmValid = !buyerConfirmed || confirmationNote.trim().length >= 5;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!iso || !confirmValid) return;
    setLocalBusy(true);
    try {
      const ok = await onPropose({
        scheduledAt: iso,
        requestedWindow: requestedWindow || null,
        agentNotes: agentNotes.trim() || null,
        buyerConfirmed,
        confirmationNote: buyerConfirmed ? confirmationNote.trim() : null,
      });
      if (ok) {
        setDateKey("");
        setRequestedWindow("");
        setAgentNotes("");
        setBuyerConfirmed(false);
        setConfirmationNote("");
      }
    } finally {
      setLocalBusy(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-xl border border-border bg-warm/40 p-3.5 text-xs"
    >
      <div className="grid gap-2 sm:grid-cols-3">
        <input
          type="date"
          required
          value={dateKey}
          onChange={(e) => setDateKey(e.target.value)}
          aria-label="New site visit date (IST)"
          className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
        />
        <input
          type="time"
          required
          value={timeVal}
          onChange={(e) => setTimeVal(e.target.value)}
          aria-label="New site visit time (IST)"
          className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
        />
        <select
          aria-label="Preferred visit window"
          value={requestedWindow}
          onChange={(e) => setRequestedWindow(e.target.value)}
          className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
        >
          <option value="">Optional IST window</option>
          {VISIT_TIME_WINDOWS.map((win) => (
            <option key={win} value={win}>
              {win}
            </option>
          ))}
        </select>
      </div>

      <input
        type="text"
        maxLength={500}
        value={agentNotes}
        onChange={(e) => setAgentNotes(e.target.value)}
        placeholder="Site visit notes (defaults to Pending Confirmation unless buyer confirmed)"
        className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground"
      />

      <div className="space-y-2">
        <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] font-medium text-foreground">
          <input
            type="checkbox"
            checked={buyerConfirmed}
            onChange={(e) => setBuyerConfirmed(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-border accent-primary"
          />
          <span>Buyer has already explicitly confirmed this slot</span>
        </label>

        {buyerConfirmed ? (
          <input
            type="text"
            required
            minLength={5}
            maxLength={300}
            value={confirmationNote}
            onChange={(e) => setConfirmationNote(e.target.value)}
            placeholder="Buyer confirmation reference (min 5 chars, e.g. Confirmed on call 11:15 AM)"
            className="h-9 w-full rounded-lg border border-primary/40 bg-surface px-3 text-xs text-foreground"
          />
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-muted-foreground">
          {buyerConfirmed
            ? "Creates CONFIRMED visit + 24h/2h IST reminders."
            : "Creates PENDING CONFIRMATION proposal (never auto-confirmed)."}
        </span>
        <Button
          type="submit"
          size="compact"
          disabled={isDisabled || !iso || !confirmValid}
          className="h-9 px-3.5"
        >
          {isDisabled ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : buyerConfirmed ? (
            "Record Confirmed Visit"
          ) : (
            "Propose Visit"
          )}
        </Button>
      </div>
    </form>
  );
}

export function SiteVisitCard({
  visit,
  customerName,
  property,
  canEdit,
  busy = false,
  onRespond,
}: {
  visit: SiteVisitRecord;
  customerName: string;
  property: {
    title: string;
    referenceCode?: string;
    coverImageUrl?: string | null;
  } | null;
  canEdit: boolean;
  busy?: boolean;
  onRespond: (
    visitId: string,
    action: "CONFIRM" | "RESCHEDULE" | "DECLINE" | "COMPLETE" | "CANCEL" | "NO_SHOW",
    extra?: { scheduledAt?: string; note?: string }
  ) => Promise<void>;
}) {
  const [note, setNote] = React.useState("");
  const [rescheduleLocal, setRescheduleLocal] = React.useState("");

  const isTerminal =
    visit.status === "CANCELLED" ||
    visit.status === "DECLINED" ||
    visit.status === "COMPLETED" ||
    visit.status === "NO_SHOW";

  return (
    <article
      data-testid="site-visit-card"
      className="space-y-3 rounded-xl border border-border bg-warm/35 p-4 text-xs"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-muted">
            {property?.coverImageUrl ? (
              <Image
                src={property.coverImageUrl}
                alt={property.title}
                fill
                unoptimized
                sizes="64px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-slate-blue-700/60">
                <Building2 className="h-4 w-4" aria-hidden="true" />
              </div>
            )}
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <BrokerStatusBadge status={visit.status} />
              <span suppressHydrationWarning className="font-semibold text-foreground">
                {formatCrmTimestampIst(visit.scheduledAt, true)} IST
              </span>
            </div>
            <p className="truncate font-medium text-foreground">
              {customerName}
              {property ? ` · ${property.title}` : ""}
            </p>
            {visit.requestedWindow ? (
              <p className="text-[11px] text-muted-foreground">{visit.requestedWindow}</p>
            ) : null}
          </div>
        </div>
      </div>

      {visit.status === "CONFIRMED" || visit.status === "RESCHEDULED" ? (
        <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-blue-700">
          <Bell className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
          <span>24h &amp; 2h IST reminders scheduled automatically</span>
        </p>
      ) : null}

      {visit.visitorNotes ? (
        <p className="text-muted-foreground">Buyer note: {visit.visitorNotes}</p>
      ) : null}
      {visit.agentNotes ? (
        <p className="text-foreground">Agent note: {visit.agentNotes}</p>
      ) : null}
      {visit.outcomeNote ? (
        <p className="font-medium text-success">Outcome: {visit.outcomeNote}</p>
      ) : null}
      {visit.cancellationReason ? (
        <p className="font-medium text-destructive">Reason: {visit.cancellationReason}</p>
      ) : null}

      {canEdit && !isTerminal ? (
        <div className="space-y-2.5 border-t border-border pt-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Coordination, outcome, or reschedule note"
              className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
            />
            <input
              type="datetime-local"
              value={rescheduleLocal}
              onChange={(e) => setRescheduleLocal(e.target.value)}
              aria-label="Reschedule visit date and time (IST)"
              className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {visit.status !== "CONFIRMED" ? (
              <Button
                type="button"
                size="compact"
                disabled={busy}
                onClick={() => void onRespond(visit.id, "CONFIRM", { note })}
                className="h-8 gap-1"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Confirm Visit
              </Button>
            ) : null}
            <Button
              type="button"
              size="compact"
              variant="outline"
              disabled={busy || !rescheduleLocal}
              onClick={() => {
                const parsedIso = parseIstDatetimeLocalToIso(rescheduleLocal);
                if (!parsedIso) return;
                void onRespond(visit.id, "RESCHEDULE", { scheduledAt: parsedIso, note });
              }}
              className="h-8"
            >
              Reschedule
            </Button>
            <Button
              type="button"
              size="compact"
              variant="outline"
              disabled={busy}
              onClick={() => void onRespond(visit.id, "COMPLETE", { note })}
              className="h-8"
            >
              Mark Completed
            </Button>
            <Button
              type="button"
              size="compact"
              variant="outline"
              disabled={busy}
              onClick={() => void onRespond(visit.id, "NO_SHOW", { note })}
              className="h-8"
            >
              No-Show
            </Button>
            <Button
              type="button"
              size="compact"
              variant="ghost"
              disabled={busy}
              onClick={() => void onRespond(visit.id, "DECLINE", { note })}
              className="h-8 text-destructive"
            >
              <XCircle className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
              Decline
            </Button>
          </div>
        </div>
      ) : null}
    </article>
  );
}
