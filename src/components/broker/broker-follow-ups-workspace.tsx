"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bell,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  LayoutList,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Table2,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import {
  BrokerStatusBadge,
  BusinessMetricCard,
} from "@/components/broker/broker-dashboard-primitives";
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
  classifyFollowUpTemporalState,
  formatCrmTimestampIst,
  formatIstShortDateTime,
  getIstQuickFollowUpPresets,
  splitIsoToIstDateAndTime,
} from "@/lib/crm/ist-calendar";
import { cn } from "@/lib/utils/cn";

export interface BrokerFollowUpRecord {
  id: string;
  leadId: string;
  contactName: string;
  propertyTitle: string;
  propertyRef: string;
  assignedToName: string;
  dueAt: string;
  timezone: string;
  status: string;
  note: string | null;
  outcome: string | null;
  completedAt: string | null;
}

export interface BrokerFollowUpsWorkspaceData {
  overdue: BrokerFollowUpRecord[];
  today: BrokerFollowUpRecord[];
  upcoming: BrokerFollowUpRecord[];
  completed: BrokerFollowUpRecord[];
}

export interface FollowUpLeadOption {
  id: string;
  contactName: string;
  propertyTitle: string;
  propertyRef?: string;
}

const EMPTY_FOLLOW_UP_LIST: BrokerFollowUpRecord[] = [];

const AGENDA_QUICK_TAGS = [
  "Phone callback",
  "WhatsApp check-in",
  "Site visit confirmation",
  "Pricing & offer follow-up",
  "Document & loan readiness",
] as const;

/* ============================================================================
 * 1. FollowUpScheduleDialog — Accessible IST Follow-Up Creation Dialog
 * ============================================================================ */

export function FollowUpScheduleDialog({
  open,
  onOpenChange,
  leads,
  preselectedLeadId,
  eligibleAgents = [],
  onSubmitFollowUp,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leads: FollowUpLeadOption[];
  preselectedLeadId?: string | null;
  eligibleAgents?: Array<{ userId: string; fullName: string; roleLabel: string }>;
  onSubmitFollowUp: (payload: {
    leadId: string;
    dueAt: string;
    note: string | null;
    assignedToUserId?: string;
  }) => Promise<void>;
}) {
  const presets = React.useMemo(() => getIstQuickFollowUpPresets(), [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const defaultPreset = presets[0];

  const [leadId, setLeadId] = React.useState(preselectedLeadId || leads[0]?.id || "");
  const [dateKey, setDateKey] = React.useState(defaultPreset?.dateKey ?? "");
  const [timeVal, setTimeVal] = React.useState(defaultPreset?.time ?? "10:00");
  const [note, setNote] = React.useState("");
  const [assignedToUserId, setAssignedToUserId] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setLeadId(preselectedLeadId || leads[0]?.id || "");
    const freshPresets = getIstQuickFollowUpPresets();
    if (freshPresets[0]) {
      setDateKey(freshPresets[0].dateKey);
      setTimeVal(freshPresets[0].time);
    }
    setNote("");
    setAssignedToUserId("");
    setError(null);
  }, [open, preselectedLeadId, leads]);

  const computedIso = buildIstIsoTimestamp(dateKey, timeVal);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!leadId) {
      setError("Select an authorized lead for this follow-up.");
      return;
    }
    if (!computedIso) {
      setError("Select a valid date and time in IST.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmitFollowUp({
        leadId,
        dueAt: computedIso,
        note: note.trim() || null,
        ...(assignedToUserId ? { assignedToUserId } : {}),
      });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to schedule follow-up.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !submitting && onOpenChange(next)}>
      <DialogContent className="property25-theme property25-broker-shell sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-bold">
            Schedule Follow-Up
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            Create a scheduled broker follow-up persisted in UTC with Asia/Kolkata (IST) semantics.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 font-medium text-destructive"
            >
              {error}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="fu-schedule-lead" className="block font-semibold text-foreground">
              Associated Lead
            </label>
            <select
              id="fu-schedule-lead"
              required
              value={leadId}
              disabled={Boolean(preselectedLeadId) || submitting}
              onChange={(e) => setLeadId(e.target.value)}
              className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-xs text-foreground disabled:bg-surface-muted"
            >
              <option value="">Select a lead…</option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.contactName} — {l.propertyTitle}
                  {l.propertyRef ? ` (${l.propertyRef})` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Quick IST Date/Time Shortcuts */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-semibold text-muted-foreground">
              Quick IST Shortcuts (previewed below before saving)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {presets.map((preset) => {
                const isActive = dateKey === preset.dateKey && timeVal === preset.time;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setDateKey(preset.dateKey);
                      setTimeVal(preset.time);
                    }}
                    className={cn(
                      "rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors",
                      isActive
                        ? "border-primary bg-primary-subtle text-primary"
                        : "border-border bg-warm/60 text-foreground hover:border-primary/40"
                    )}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Explicit IST Date & Time Controls */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="fu-schedule-date" className="block font-semibold text-foreground">
                Date (IST)
              </label>
              <input
                id="fu-schedule-date"
                type="date"
                required
                value={dateKey}
                onChange={(e) => setDateKey(e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="fu-schedule-time" className="block font-semibold text-foreground">
                Time (IST)
              </label>
              <input
                id="fu-schedule-time"
                type="time"
                required
                value={timeVal}
                onChange={(e) => setTimeVal(e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          {/* Confirmed IST Preview & Reminder Info */}
          <div className="flex items-start gap-2.5 rounded-xl border border-border bg-warm/50 px-3.5 py-2.5 text-[11px] text-muted-foreground">
            <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="font-semibold text-foreground" suppressHydrationWarning>
                Scheduled slot:{" "}
                {computedIso ? `${formatIstShortDateTime(computedIso)} IST` : "Select valid date & time"}
              </p>
              <p className="mt-0.5">
                Property25 automatically schedules an in-app broker reminder at due time (IST).
                Scheduling never places a call or sends a message automatically.
              </p>
            </div>
          </div>

          {eligibleAgents.length > 0 ? (
            <div className="space-y-1.5">
              <label htmlFor="fu-schedule-agent" className="block font-semibold text-foreground">
                Assign Owner (optional)
              </label>
              <select
                id="fu-schedule-agent"
                value={assignedToUserId}
                onChange={(e) => setAssignedToUserId(e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-xs text-foreground"
              >
                <option value="">Default lead owner</option>
                {eligibleAgents.map((a) => (
                  <option key={a.userId} value={a.userId}>
                    {a.fullName} ({a.roleLabel})
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="fu-schedule-note" className="block font-semibold text-foreground">
              Agenda / Call Note
            </label>
            <div className="flex flex-wrap gap-1">
              {AGENDA_QUICK_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() =>
                    setNote((prev) => (prev.trim() ? `${prev.trim()} — ${tag}` : `${tag}: `))
                  }
                  className="rounded-md border border-border bg-surface px-2 py-0.5 text-[10px] font-medium text-slate-blue-700 hover:border-primary/40 hover:text-primary"
                >
                  + {tag}
                </button>
              ))}
            </div>
            <textarea
              id="fu-schedule-note"
              rows={2}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Confirm Saturday site visit timing and share floor plan PDF"
              className="w-full rounded-xl border border-border bg-surface p-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !leadId || !computedIso}>
              {submitting ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              Save Follow-Up
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ============================================================================
 * 2. FollowUpRescheduleDialog — Replaces Schedule & Reminder Without Duplication
 * ============================================================================ */

export function FollowUpRescheduleDialog({
  followUp,
  onOpenChange,
  onConfirmReschedule,
}: {
  followUp: BrokerFollowUpRecord | null;
  onOpenChange: (open: boolean) => void;
  onConfirmReschedule: (leadId: string, followUpId: string, newDueIso: string) => Promise<void>;
}) {
  const presets = React.useMemo(() => getIstQuickFollowUpPresets(), [followUp?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [dateKey, setDateKey] = React.useState("");
  const [timeVal, setTimeVal] = React.useState("10:00");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!followUp) return;
    const parts = splitIsoToIstDateAndTime(followUp.dueAt);
    setDateKey(parts.dateKey);
    setTimeVal(parts.time);
    setError(null);
  }, [followUp]);

  const computedIso = buildIstIsoTimestamp(dateKey, timeVal);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!followUp || !computedIso) return;
    setSubmitting(true);
    setError(null);
    try {
      await onConfirmReschedule(followUp.leadId, followUp.id, computedIso);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reschedule follow-up.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={Boolean(followUp)} onOpenChange={(next) => !submitting && onOpenChange(next)}>
      <DialogContent className="property25-theme property25-broker-shell sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-bold">
            Reschedule Follow-Up
          </DialogTitle>
          <DialogDescription className="text-xs">
            Updates this follow-up in place and replaces its pending IST reminder without creating
            duplicates.
          </DialogDescription>
        </DialogHeader>

        {followUp ? (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {error ? (
              <div
                role="alert"
                className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 font-medium text-destructive"
              >
                {error}
              </div>
            ) : null}

            <div className="rounded-xl border border-border bg-warm/50 p-3">
              <p className="font-semibold text-foreground">{followUp.contactName}</p>
              <p className="mt-0.5 text-muted-foreground">{followUp.propertyTitle}</p>
              <p suppressHydrationWarning className="mt-1.5 text-[11px] font-medium text-primary">
                Current time: {formatCrmTimestampIst(followUp.dueAt, true)} IST
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setDateKey(preset.dateKey);
                    setTimeVal(preset.time);
                  }}
                  className={cn(
                    "rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                    dateKey === preset.dateKey && timeVal === preset.time
                      ? "border-primary bg-primary-subtle text-primary"
                      : "border-border bg-surface text-foreground hover:border-primary/40"
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="fu-resched-date" className="block font-semibold text-foreground">
                  New Date (IST)
                </label>
                <input
                  id="fu-resched-date"
                  type="date"
                  required
                  value={dateKey}
                  onChange={(e) => setDateKey(e.target.value)}
                  className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-xs text-foreground"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="fu-resched-time" className="block font-semibold text-foreground">
                  New Time (IST)
                </label>
                <input
                  id="fu-resched-time"
                  type="time"
                  required
                  value={timeVal}
                  onChange={(e) => setTimeVal(e.target.value)}
                  className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-xs text-foreground"
                />
              </div>
            </div>

            <p suppressHydrationWarning className="text-[11px] font-semibold text-foreground">
              New scheduled time:{" "}
              <span className="text-primary">
                {computedIso ? `${formatIstShortDateTime(computedIso)} IST` : "Invalid date/time"}
              </span>
            </p>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting || !computedIso}>
                {submitting ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : null}
                Update Schedule
              </Button>
            </DialogFooter>
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

/* ============================================================================
 * 3. BrokerFollowUpsWorkspace — Grouped List & Operational Data Table
 * ============================================================================ */

export function BrokerFollowUpsWorkspace({
  followUps,
  leadsForSelection,
  eligibleAgents,
  isViewerStaff,
  isMobileViewport,
  busy,
  onOpenLead,
  onRefresh,
  onCreateFollowUp,
  onCompleteFollowUp,
  onRescheduleFollowUp,
  onCancelFollowUp,
}: {
  followUps: BrokerFollowUpsWorkspaceData | undefined;
  leadsForSelection: FollowUpLeadOption[];
  eligibleAgents: Array<{ userId: string; fullName: string; roleLabel: string }>;
  isViewerStaff: boolean;
  isMobileViewport: boolean;
  busy: boolean;
  onOpenLead: (leadId: string) => void;
  onRefresh: () => Promise<void>;
  onCreateFollowUp: (payload: {
    leadId: string;
    dueAt: string;
    note: string | null;
    assignedToUserId?: string;
  }) => Promise<void>;
  onCompleteFollowUp: (leadId: string, followUpId: string, outcome?: string) => Promise<void>;
  onRescheduleFollowUp: (leadId: string, followUpId: string, newDueIso: string) => Promise<void>;
  onCancelFollowUp: (leadId: string, followUpId: string) => Promise<void>;
}) {
  const [search, setSearch] = React.useState("");
  const [bucketFilter, setBucketFilter] = React.useState<
    "ALL" | "OVERDUE" | "TODAY" | "UPCOMING" | "COMPLETED"
  >("ALL");
  const [agentFilter, setAgentFilter] = React.useState("ALL");
  const [viewMode, setViewMode] = React.useState<"grouped" | "table">("grouped");

  const [scheduleOpen, setScheduleOpen] = React.useState(false);
  const [rescheduleTarget, setRescheduleTarget] = React.useState<BrokerFollowUpRecord | null>(null);
  const [cancelTarget, setCancelTarget] = React.useState<BrokerFollowUpRecord | null>(null);
  const [cancelling, setCancelling] = React.useState(false);

  const overdueRows = followUps?.overdue ?? EMPTY_FOLLOW_UP_LIST;
  const todayRows = followUps?.today ?? EMPTY_FOLLOW_UP_LIST;
  const upcomingRows = followUps?.upcoming ?? EMPTY_FOLLOW_UP_LIST;
  const completedRows = followUps?.completed ?? EMPTY_FOLLOW_UP_LIST;

  const uniqueAgents = React.useMemo(() => {
    const names = new Set<string>();
    [...overdueRows, ...todayRows, ...upcomingRows, ...completedRows].forEach((r) => {
      if (r.assignedToName) names.add(r.assignedToName);
    });
    return Array.from(names).sort();
  }, [overdueRows, todayRows, upcomingRows, completedRows]);

  const filterList = React.useCallback(
    (rows: BrokerFollowUpRecord[]) => {
      const q = search.trim().toLowerCase();
      return rows.filter((row) => {
        if (agentFilter !== "ALL" && row.assignedToName !== agentFilter) return false;
        if (!q) return true;
        return (
          row.contactName.toLowerCase().includes(q) ||
          row.propertyTitle.toLowerCase().includes(q) ||
          row.propertyRef.toLowerCase().includes(q) ||
          (row.note ?? "").toLowerCase().includes(q)
        );
      });
    },
    [search, agentFilter]
  );

  const filteredGroups = React.useMemo(
    () =>
      [
        {
          key: "OVERDUE" as const,
          label: "Overdue Follow-Ups",
          tone: "text-destructive",
          badgeTone: "border-destructive/30 bg-destructive/10 text-destructive",
          rows: filterList(overdueRows),
        },
        {
          key: "TODAY" as const,
          label: "Due Today (IST)",
          tone: "text-primary",
          badgeTone: "border-primary/25 bg-primary-subtle text-primary",
          rows: filterList(todayRows),
        },
        {
          key: "UPCOMING" as const,
          label: "Upcoming",
          tone: "text-foreground",
          badgeTone: "border-border bg-warm text-foreground",
          rows: filterList(upcomingRows),
        },
        {
          key: "COMPLETED" as const,
          label: "Recently Completed",
          tone: "text-success",
          badgeTone: "border-success/25 bg-success/10 text-success",
          rows: filterList(completedRows),
        },
      ].filter((g) => bucketFilter === "ALL" || bucketFilter === g.key),
    [overdueRows, todayRows, upcomingRows, completedRows, bucketFilter, filterList]
  );

  const flattenedTableRows = React.useMemo(
    () => filteredGroups.flatMap((g) => g.rows.map((row) => ({ ...row, bucket: g.key }))),
    [filteredGroups]
  );

  return (
    <div className="space-y-4" data-testid="broker-follow-ups-workspace">
      {/* 1. Compact Follow-Up Summary Strip (Real Server Buckets) */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => setBucketFilter(bucketFilter === "OVERDUE" ? "ALL" : "OVERDUE")}
          className="text-left focus-visible:rounded-2xl"
        >
          <BusinessMetricCard
            label="Overdue Follow-Ups"
            value={overdueRows.length}
            supportingText="Past due in IST"
            icon={<AlertCircle className="h-4 w-4" />}
            tone={overdueRows.length > 0 ? "destructive" : "slate"}
            className={cn(bucketFilter === "OVERDUE" && "border-destructive/50")}
          />
        </button>

        <button
          type="button"
          onClick={() => setBucketFilter(bucketFilter === "TODAY" ? "ALL" : "TODAY")}
          className="text-left focus-visible:rounded-2xl"
        >
          <BusinessMetricCard
            label="Due Today (IST)"
            value={todayRows.length}
            supportingText="Remaining today"
            icon={<Clock className="h-4 w-4" />}
            tone="primary"
            className={cn(bucketFilter === "TODAY" && "border-primary/50")}
          />
        </button>

        <button
          type="button"
          onClick={() => setBucketFilter(bucketFilter === "UPCOMING" ? "ALL" : "UPCOMING")}
          className="text-left focus-visible:rounded-2xl"
        >
          <BusinessMetricCard
            label="Upcoming"
            value={upcomingRows.length}
            supportingText="Scheduled ahead"
            icon={<CalendarClock className="h-4 w-4" />}
            tone="slate"
            className={cn(bucketFilter === "UPCOMING" && "border-primary/50")}
          />
        </button>

        <button
          type="button"
          onClick={() => setBucketFilter(bucketFilter === "COMPLETED" ? "ALL" : "COMPLETED")}
          className="text-left focus-visible:rounded-2xl"
        >
          <BusinessMetricCard
            label="Completed"
            value={completedRows.length}
            supportingText="Recent 20 completed"
            icon={<CheckCircle2 className="h-4 w-4" />}
            tone="success"
            className={cn(bucketFilter === "COMPLETED" && "border-success/50")}
          />
        </button>
      </div>

      {/* 2. Follow-Ups Action & Filter Toolbar */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-border bg-surface p-3.5 shadow-subtle md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1 sm:w-64 sm:flex-none">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-blue-700"
              aria-hidden="true"
            />
            <input
              type="text"
              role="searchbox"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer, property, note…"
              aria-label="Search follow-ups"
              className="h-9 w-full rounded-lg border border-border bg-warm/40 pl-8 pr-7 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-surface focus:outline-none"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear follow-up search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <select
            aria-label="Filter follow-ups by bucket"
            value={bucketFilter}
            onChange={(e) =>
              setBucketFilter(
                e.target.value as "ALL" | "OVERDUE" | "TODAY" | "UPCOMING" | "COMPLETED"
              )
            }
            className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground"
          >
            <option value="ALL">All Buckets</option>
            <option value="OVERDUE">Overdue ({overdueRows.length})</option>
            <option value="TODAY">Due Today ({todayRows.length})</option>
            <option value="UPCOMING">Upcoming ({upcomingRows.length})</option>
            <option value="COMPLETED">Completed ({completedRows.length})</option>
          </select>

          {uniqueAgents.length > 1 ? (
            <select
              aria-label="Filter follow-ups by owner"
              value={agentFilter}
              onChange={(e) => setAgentFilter(e.target.value)}
              className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground"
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

        <div className="flex flex-wrap items-center gap-2">
          {!isMobileViewport ? (
            <div className="inline-flex rounded-lg border border-border bg-warm/60 p-0.5">
              <button
                type="button"
                aria-pressed={viewMode === "grouped"}
                onClick={() => setViewMode("grouped")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                  viewMode === "grouped"
                    ? "bg-surface text-primary shadow-subtle"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <LayoutList className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Grouped</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "table"}
                onClick={() => setViewMode("table")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                  viewMode === "table"
                    ? "bg-surface text-primary shadow-subtle"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Table</span>
              </button>
            </div>
          ) : null}

          <Button
            type="button"
            size="compact"
            variant="outline"
            disabled={busy}
            onClick={() => void onRefresh()}
            aria-label="Refresh follow-ups"
            className="h-9 px-2.5 text-xs"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", busy && "animate-spin")} aria-hidden="true" />
          </Button>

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

      {/* 3. Grouped List View OR Desktop Operational Table */}
      {!isMobileViewport && viewMode === "table" ? (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="h-11 border-b border-border bg-warm/50 text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                  <th className="px-4 py-2.5">Customer &amp; Property</th>
                  <th className="px-4 py-2.5">Scheduled (IST)</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Owner</th>
                  <th className="px-4 py-2.5">Agenda / Outcome</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {flattenedTableRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">
                      No scheduled follow-ups match the selected filters.
                    </td>
                  </tr>
                ) : (
                  flattenedTableRows.map((item) => {
                    const temporal = classifyFollowUpTemporalState(item.dueAt, item.status);
                    return (
                      <tr key={item.id} className="transition-colors hover:bg-warm/40">
                        <td className="max-w-[240px] px-4 py-3 align-top">
                          <Link
                            href={`/dashboard/broker/leads/${item.leadId}`}
                            className="font-semibold text-foreground hover:text-primary hover:underline"
                          >
                            {item.contactName}
                          </Link>
                          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                            {item.propertyTitle}
                            {item.propertyRef ? ` (${item.propertyRef})` : ""}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 align-top">
                          <span
                            suppressHydrationWarning
                            className={cn(
                              "font-semibold tabular-nums",
                              temporal === "OVERDUE"
                                ? "text-destructive"
                                : temporal === "TODAY"
                                  ? "text-primary"
                                  : "text-foreground"
                            )}
                          >
                            {formatCrmTimestampIst(item.dueAt, true)} IST
                          </span>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <BrokerStatusBadge
                            status={temporal === "OVERDUE" ? "FAILED" : item.status}
                            customLabel={
                              temporal === "OVERDUE"
                                ? "Overdue"
                                : temporal === "TODAY"
                                  ? "Due Today"
                                  : item.status === "COMPLETED"
                                    ? "Completed"
                                    : "Scheduled"
                            }
                          />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 align-top text-foreground">
                          <span className="inline-flex items-center gap-1">
                            <UserCheck
                              className="h-3.5 w-3.5 text-slate-blue-700"
                              aria-hidden="true"
                            />
                            {item.assignedToName}
                          </span>
                        </td>
                        <td className="max-w-[260px] px-4 py-3 align-top">
                          {item.note ? (
                            <p className="line-clamp-2 text-foreground">{item.note}</p>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                          {item.outcome ? (
                            <p className="mt-1 text-[11px] font-medium text-success">
                              Outcome: {item.outcome}
                            </p>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right align-top">
                          <div className="inline-flex items-center gap-1.5">
                            {!isViewerStaff && item.status === "PENDING" ? (
                              <>
                                <Button
                                  type="button"
                                  size="compact"
                                  variant="outline"
                                  disabled={busy}
                                  onClick={() => void onCompleteFollowUp(item.leadId, item.id)}
                                  className="h-8 px-2.5 text-xs"
                                >
                                  Done
                                </Button>
                                <Button
                                  type="button"
                                  size="compact"
                                  variant="ghost"
                                  disabled={busy}
                                  onClick={() => setRescheduleTarget(item)}
                                  className="h-8 px-2 text-xs text-slate-blue-700"
                                >
                                  Reschedule
                                </Button>
                                <Button
                                  type="button"
                                  size="compact"
                                  variant="ghost"
                                  disabled={busy}
                                  onClick={() => setCancelTarget(item)}
                                  aria-label={`Cancel follow-up for ${item.contactName}`}
                                  className="h-8 px-2 text-xs text-destructive"
                                >
                                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                </Button>
                              </>
                            ) : null}
                            <Button
                              type="button"
                              size="compact"
                              variant="ghost"
                              onClick={() => onOpenLead(item.leadId)}
                              aria-label={`Inspect ${item.contactName}`}
                              className="h-8 px-2 text-xs text-slate-blue-700"
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {filteredGroups.map((group) => (
            <section
              key={group.key}
              className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
            >
              <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
                <h2 className={cn("font-display text-sm font-bold", group.tone)}>
                  {group.label} ({group.rows.length})
                </h2>
                <Badge variant="outline" className="bg-warm/60 text-[10px] font-semibold">
                  Asia/Kolkata (IST)
                </Badge>
              </div>
              <div className="divide-y divide-border text-xs">
                {group.rows.length === 0 ? (
                  <p className="px-5 py-7 text-center text-muted-foreground">
                    No follow-up tasks in this bucket.
                  </p>
                ) : (
                  group.rows.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-warm/40 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/dashboard/broker/leads/${item.leadId}`}
                            className="font-semibold text-foreground hover:text-primary hover:underline"
                          >
                            {item.contactName}
                          </Link>
                          <span
                            suppressHydrationWarning
                            className={cn(
                              "rounded-md border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                              group.badgeTone
                            )}
                          >
                            {formatCrmTimestampIst(item.dueAt)} IST
                          </span>
                        </div>
                        <p className="truncate text-muted-foreground">
                          {item.propertyTitle} {item.propertyRef ? `(${item.propertyRef})` : ""}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Owner: <span className="font-medium text-foreground">{item.assignedToName}</span>
                          {item.status === "PENDING" ? " · Reminder scheduled" : ""}
                        </p>
                        {item.note ? (
                          <p className="text-foreground">{item.note}</p>
                        ) : null}
                        {item.outcome ? (
                          <p className="font-medium text-success">Outcome: {item.outcome}</p>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        {!isViewerStaff && item.status === "PENDING" ? (
                          <>
                            <Button
                              type="button"
                              size="compact"
                              variant="outline"
                              disabled={busy}
                              onClick={() => void onCompleteFollowUp(item.leadId, item.id)}
                              className={cn(isMobileViewport ? "h-11 px-3.5" : "h-8 px-2.5")}
                            >
                              Done
                            </Button>
                            <Button
                              type="button"
                              size="compact"
                              variant="ghost"
                              disabled={busy}
                              onClick={() => setRescheduleTarget(item)}
                              className={cn(
                                "text-slate-blue-700",
                                isMobileViewport ? "h-11 px-3" : "h-8 px-2.5"
                              )}
                            >
                              Reschedule
                            </Button>
                            <Button
                              type="button"
                              size="compact"
                              variant="ghost"
                              disabled={busy}
                              onClick={() => setCancelTarget(item)}
                              className={cn(
                                "text-destructive",
                                isMobileViewport ? "h-11 px-3" : "h-8 px-2"
                              )}
                            >
                              Cancel
                            </Button>
                          </>
                        ) : null}
                        <Button
                          type="button"
                          size="compact"
                          variant="ghost"
                          onClick={() => onOpenLead(item.leadId)}
                          className={cn(isMobileViewport ? "h-11 px-3" : "h-8 px-2")}
                        >
                          Open
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Dialogs */}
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

      <AlertDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => !open && !cancelling && setCancelTarget(null)}
      >
        <AlertDialogContent className="property25-theme property25-broker-shell sm:max-w-[440px]">
          <AlertDialogTitle>Cancel scheduled follow-up?</AlertDialogTitle>
          <AlertDialogDescription className="text-xs leading-relaxed">
            {cancelTarget ? (
              <>
                This cancels the follow-up for{" "}
                <strong className="text-foreground">{cancelTarget.contactName}</strong> scheduled
                for{" "}
                <strong className="text-foreground">
                  {formatCrmTimestampIst(cancelTarget.dueAt, true)} IST
                </strong>{" "}
                and removes its pending reminder. The customer lead and activity log remain intact.
              </>
            ) : null}
          </AlertDialogDescription>
          <div className="mt-4 flex justify-end gap-2">
            <AlertDialogCancel asChild>
              <Button type="button" variant="outline" disabled={cancelling}>
                Keep Scheduled
              </Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button
                type="button"
                variant="destructive"
                disabled={cancelling}
                onClick={async () => {
                  if (!cancelTarget) return;
                  setCancelling(true);
                  try {
                    await onCancelFollowUp(cancelTarget.leadId, cancelTarget.id);
                    setCancelTarget(null);
                  } finally {
                    setCancelling(false);
                  }
                }}
              >
                {cancelling ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : null}
                Cancel Follow-Up
              </Button>
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
