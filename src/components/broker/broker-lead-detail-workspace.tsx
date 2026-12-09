"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit3,
  Flame,
  Loader2,
  Mail,
  MessageSquarePlus,
  Phone,
  ShieldAlert,
  UserCheck,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatIndianPrice } from "@/lib/utils/format";
import {
  ALLOWED_LEAD_STATUS_TRANSITIONS,
  DEFAULT_CRM_PORTALS_CMS_CONFIG,
  LEAD_PRIORITIES,
  isCloseReasonRequired,
  type CrmPortalsConfigPayload,
  type LeadPriorityValue,
  type LeadStatusValue,
} from "@/validations/crm";
import type { getBrokerLeadDetail } from "@/modules/crm/lead-crm-service";

export type BrokerLeadDetailData = Awaited<ReturnType<typeof getBrokerLeadDetail>>;

function formatIst(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function priorityTone(priority: string): string {
  if (priority === "HOT") return "border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300";
  if (priority === "WARM") return "border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300";
  return "border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300";
}

export function BrokerLeadDetailWorkspace({
  initialDetail,
  cms = DEFAULT_CRM_PORTALS_CMS_CONFIG,
}: {
  initialDetail: BrokerLeadDetailData;
  cms?: CrmPortalsConfigPayload;
}) {
  const router = useRouter();
  const [detail, setDetail] = React.useState(initialDetail);
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Status form
  const allowedNextStatuses = ALLOWED_LEAD_STATUS_TRANSITIONS[detail.status] ?? [];
  const [targetStatus, setTargetStatus] = React.useState<string>(allowedNextStatuses[0] ?? detail.status);
  const [statusReason, setStatusReason] = React.useState("");

  // Qualification form
  const [qualificationNote, setQualificationNote] = React.useState(detail.qualificationNote ?? "");
  const [budgetNote, setBudgetNote] = React.useState(detail.budgetNote ?? "");
  const [preferredLocality, setPreferredLocality] = React.useState(detail.preferredLocality ?? "");
  const [timelineNote, setTimelineNote] = React.useState(detail.timelineNote ?? "");
  const [financingStatus, setFinancingStatus] = React.useState(detail.financingStatus ?? "");

  // Assignment form
  const [assignUserId, setAssignUserId] = React.useState(detail.assignedAgent?.id ?? "");
  const [assignNote, setAssignNote] = React.useState("");

  // Notes form
  const [newNoteContent, setNewNoteContent] = React.useState("");
  const [editingNoteId, setEditingNoteId] = React.useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = React.useState("");

  // Follow-up form
  const [followUpDueLocal, setFollowUpDueLocal] = React.useState("");
  const [followUpNote, setFollowUpNote] = React.useState("");
  const [outcomeTexts, setOutcomeTexts] = React.useState<Record<string, string>>({});

  // Site visit response & scheduling state
  const [rescheduleInputs, setRescheduleInputs] = React.useState<Record<string, string>>({});
  const [visitActionNotes, setVisitActionNotes] = React.useState<Record<string, string>>({});
  const [newVisitDateLocal, setNewVisitDateLocal] = React.useState("");
  const [newVisitWindow, setNewVisitWindow] = React.useState("");
  const [newVisitNote, setNewVisitNote] = React.useState("");

  async function reloadDetail(successMsg?: string) {
    const res = await fetch(`/api/broker/leads/${detail.id}`, { cache: "no-store" });
    if (res.ok) {
      const fresh = (await res.json()) as BrokerLeadDetailData;
      setDetail(fresh);
      const nextList = ALLOWED_LEAD_STATUS_TRANSITIONS[fresh.status] ?? [];
      setTargetStatus(nextList[0] ?? fresh.status);
      if (successMsg) setFeedback({ type: "success", text: successMsg });
      router.refresh();
    }
  }

  async function patchLead(body: Record<string, unknown>, successMsg: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${detail.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.error ?? json?.message ?? "Update failed." });
        return;
      }
      await reloadDetail(successMsg);
    } catch {
      setFeedback({ type: "error", text: "Network error updating lead." });
    } finally {
      setBusy(false);
    }
  }

  async function submitNewNote(e: React.FormEvent) {
    e.preventDefault();
    if (newNoteContent.trim().length < 2) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${detail.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newNoteContent.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.error ?? "Unable to save note." });
        return;
      }
      setNewNoteContent("");
      await reloadDetail("Internal agency note saved.");
    } finally {
      setBusy(false);
    }
  }

  async function saveEditedNote(noteId: string) {
    if (editingNoteText.trim().length < 2) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${detail.id}/notes`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noteId, content: editingNoteText.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.error ?? "Unable to update note." });
        return;
      }
      setEditingNoteId(null);
      await reloadDetail("Note edited cleanly.");
    } finally {
      setBusy(false);
    }
  }

  async function submitFollowUp(e: React.FormEvent) {
    e.preventDefault();
    if (!followUpDueLocal) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${detail.id}/follow-ups`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dueAt: new Date(followUpDueLocal).toISOString(),
          note: followUpNote.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.error ?? "Unable to schedule follow-up." });
        return;
      }
      setFollowUpDueLocal("");
      setFollowUpNote("");
      await reloadDetail("Follow-up scheduled (IST stored in UTC).");
    } finally {
      setBusy(false);
    }
  }

  async function actFollowUp(
    followUpId: string,
    action: "COMPLETE" | "CANCEL" | "RESCHEDULE",
    dueIso?: string
  ) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${detail.id}/follow-ups/${followUpId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          ...(dueIso ? { dueAt: dueIso } : {}),
          outcome: outcomeTexts[followUpId]?.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.error ?? "Unable to update follow-up." });
        return;
      }
      await reloadDetail(`Follow-up updated (${action.toLowerCase()}).`);
    } finally {
      setBusy(false);
    }
  }

  async function scheduleNewSiteVisit(e: React.FormEvent) {
    e.preventDefault();
    if (!newVisitDateLocal) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${detail.id}/site-visits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheduledAt: new Date(newVisitDateLocal).toISOString(),
          requestedWindow: newVisitWindow.trim() || null,
          agentNotes: newVisitNote.trim() || null,
          buyerConfirmed: false,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.error ?? json?.message ?? "Unable to schedule site visit." });
        return;
      }
      setNewVisitDateLocal("");
      setNewVisitWindow("");
      setNewVisitNote("");
      await reloadDetail("Site visit proposed (awaiting confirmation).");
    } finally {
      setBusy(false);
    }
  }

  async function respondVisit(
    visitId: string,
    action: "CONFIRM" | "RESCHEDULE" | "DECLINE" | "COMPLETE" | "NO_SHOW"
  ) {
    setBusy(true);
    setFeedback(null);
    try {
      const proposed = rescheduleInputs[visitId];
      const res = await fetch(`/api/broker/site-visits/${visitId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          ...(proposed ? { scheduledAt: new Date(proposed).toISOString() } : {}),
          agentNotes: visitActionNotes[visitId]?.trim() || null,
          outcomeNote: visitActionNotes[visitId]?.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.error ?? "Site visit update failed." });
        return;
      }
      await reloadDetail(`Site visit updated (${action}).`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:flex-row sm:items-center sm:p-6">
        <div className="space-y-1.5">
          <Link
            href="/dashboard/broker/leads"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to CRM Lead Pipeline
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-foreground">
              {detail.contact.fullName}
            </h1>
            <Badge variant="outline" className="font-semibold">
              {detail.status.replaceAll("_", " ")}
            </Badge>
            <Badge className={`border ${priorityTone(detail.priority)}`}>
              <Flame className="mr-1 h-3 w-3" />
              {detail.priority}
            </Badge>
            <Badge variant="secondary">{detail.contact.intent.replaceAll("_", " ")}</Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Created {formatIst(detail.createdAt)} IST · Version v{detail.version} · Source: {detail.source}
            {detail.organization ? ` · ${detail.organization.name}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {detail.assignedAgent ? (
            <Badge variant="accent" className="gap-1.5 px-3 py-1">
              <UserCheck className="h-3.5 w-3.5" />
              Assigned: {detail.assignedAgent.fullName}
            </Badge>
          ) : (
            <Badge variant="outline">Unassigned</Badge>
          )}
        </div>
      </div>

      {!detail.canEdit ? (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-800 dark:text-amber-300">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>
            Read-only agency role: Buyer contact lines and CRM mutations are restricted.
          </span>
        </div>
      ) : null}

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={
            feedback.type === "error"
              ? "rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
              : "rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-emerald-200"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Main Workspace (7 cols) */}
        <div className="space-y-6 lg:col-span-7">
          {/* Contact & Requirement Summary */}
          <Card className="border-border bg-surface shadow-subtle">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="font-display text-base">
                Buyer Contact &amp; Enquiry Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-4 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-surface-subtle p-3">
                  <p className="text-[11px] font-semibold text-muted-foreground">Mobile Phone</p>
                  <p className="mt-1 flex items-center gap-1.5 font-mono text-sm font-bold text-foreground">
                    <Phone className="h-3.5 w-3.5 text-accent" />
                    {detail.contact.phone ?? "Hidden for Staff role"}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface-subtle p-3">
                  <p className="text-[11px] font-semibold text-muted-foreground">Email Address</p>
                  <p className="mt-1 flex items-center gap-1.5 font-medium text-foreground">
                    <Mail className="h-3.5 w-3.5 text-accent" />
                    {detail.contact.email ?? "Hidden for Staff role"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                <Badge variant="outline">
                  Prefers: {detail.contact.preferredContactMethod}
                </Badge>
                {detail.contact.preferredCallbackTime ? (
                  <Badge variant="outline">
                    Callback: {detail.contact.preferredCallbackTime}
                  </Badge>
                ) : null}
                <Badge variant="outline">
                  WhatsApp Opt-In: {detail.contact.whatsappOptIn ? "Yes" : "No"}
                </Badge>
                <Badge variant="outline">
                  Consent {detail.contact.consentVersion}: {detail.contact.consentAccepted ? "Accepted" : "No"}
                </Badge>
              </div>

              <div className="rounded-xl border border-border bg-background p-3.5">
                <p className="font-semibold text-foreground">Enquiry Message</p>
                <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                  {detail.contact.message}
                </p>
              </div>

              {detail.property ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-semibold text-foreground">
                      <Building2 className="h-4 w-4 shrink-0 text-accent" />
                      <span className="truncate">{detail.property.title}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {detail.property.referenceCode} · {detail.property.locality},{" "}
                      {detail.property.city} · {formatIndianPrice(detail.property.price).compactFormatted}
                    </p>
                  </div>
                  <Button asChild size="sm" variant="outline" className="shrink-0">
                    <Link href={`/property/${detail.property.slug}`}>View Listing</Link>
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Site Visits Coordination */}
          <Card className="border-border bg-surface shadow-subtle">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="flex items-center gap-2 font-display text-base">
                <CalendarClock className="h-4 w-4 text-accent" />
                Site Visits ({detail.siteVisits.length})
              </CardTitle>
              <p className="text-xs text-muted-foreground">{cms.siteVisitInstructions}</p>
            </CardHeader>
            <CardContent className="space-y-3 pt-4 text-xs">
              {detail.canEdit ? (
                <form
                  onSubmit={scheduleNewSiteVisit}
                  className="grid gap-2 rounded-xl border border-border bg-surface-subtle p-3 sm:grid-cols-[190px_minmax(0,1fr)_auto]"
                >
                  <input
                    type="datetime-local"
                    required
                    value={newVisitDateLocal}
                    onChange={(e) => setNewVisitDateLocal(e.target.value)}
                    aria-label="New site visit date and time"
                    className="rounded-lg border border-border bg-background px-2.5 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={newVisitNote}
                    onChange={(e) => setNewVisitNote(e.target.value)}
                    placeholder="Site visit slot note (creates Pending Confirmation)"
                    className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                  />
                  <Button type="submit" size="sm" disabled={busy}>
                    {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Propose Visit"}
                  </Button>
                </form>
              ) : null}

              {detail.siteVisits.length === 0 ? (
                <p className="text-muted-foreground">No site visits requested for this lead yet.</p>
              ) : (
                detail.siteVisits.map((visit) => (
                  <div
                    key={visit.id}
                    className="space-y-3 rounded-xl border border-border bg-surface-subtle p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{visit.status.replaceAll("_", " ")}</Badge>
                        <span className="font-semibold text-foreground">
                          {formatIst(visit.scheduledAt)} IST
                        </span>
                      </div>
                      {visit.requestedWindow ? (
                        <span className="text-[11px] text-muted-foreground">
                          {visit.requestedWindow}
                        </span>
                      ) : null}
                    </div>

                    {visit.visitorNotes ? (
                      <p className="text-muted-foreground">Buyer note: {visit.visitorNotes}</p>
                    ) : null}
                    {visit.agentNotes ? (
                      <p className="text-foreground">Agent note: {visit.agentNotes}</p>
                    ) : null}

                    {detail.canEdit &&
                    visit.status !== "CANCELLED" &&
                    visit.status !== "DECLINED" &&
                    visit.status !== "COMPLETED" ? (
                      <div className="space-y-2 border-t border-border pt-3">
                        <div className="grid gap-2 sm:grid-cols-2">
                          <input
                            type="text"
                            value={visitActionNotes[visit.id] ?? ""}
                            onChange={(e) =>
                              setVisitActionNotes((p) => ({ ...p, [visit.id]: e.target.value }))
                            }
                            placeholder="Visit coordination or completion note"
                            className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="datetime-local"
                            value={rescheduleInputs[visit.id] ?? ""}
                            onChange={(e) =>
                              setRescheduleInputs((p) => ({ ...p, [visit.id]: e.target.value }))
                            }
                            aria-label="Reschedule visit date and time"
                            className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {visit.status !== "CONFIRMED" ? (
                            <Button
                              type="button"
                              size="sm"
                              disabled={busy}
                              onClick={() => void respondVisit(visit.id, "CONFIRM")}
                              className="gap-1"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Confirm Visit
                            </Button>
                          ) : null}
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy || !rescheduleInputs[visit.id]}
                            onClick={() => void respondVisit(visit.id, "RESCHEDULE")}
                          >
                            Reschedule
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => void respondVisit(visit.id, "COMPLETE")}
                          >
                            Mark Completed
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => void respondVisit(visit.id, "NO_SHOW")}
                          >
                            No-Show
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={busy}
                            onClick={() => void respondVisit(visit.id, "DECLINE")}
                            className="text-destructive"
                          >
                            <XCircle className="mr-1 h-3.5 w-3.5" />
                            Decline
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Follow-Ups */}
          <Card className="border-border bg-surface shadow-subtle">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="flex items-center gap-2 font-display text-base">
                <Clock className="h-4 w-4 text-accent" />
                Follow-Up Schedule ({detail.followUps.length})
              </CardTitle>
              <p className="text-xs text-muted-foreground">{cms.followUpGuidance}</p>
            </CardHeader>
            <CardContent className="space-y-4 pt-4 text-xs">
              {detail.canEdit ? (
                <form
                  onSubmit={submitFollowUp}
                  className="grid gap-2 rounded-xl border border-border bg-surface-subtle p-3 sm:grid-cols-[195px_minmax(0,1fr)_auto]"
                >
                  <input
                    type="datetime-local"
                    required
                    value={followUpDueLocal}
                    onChange={(e) => setFollowUpDueLocal(e.target.value)}
                    aria-label="Follow-up due date and time"
                    className="rounded-lg border border-border bg-background px-2.5 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={followUpNote}
                    onChange={(e) => setFollowUpNote(e.target.value)}
                    placeholder="Call agenda or reminder note"
                    className="rounded-lg border border-border bg-background px-3 py-2 text-xs"
                  />
                  <Button type="submit" size="sm" disabled={busy}>
                    {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Schedule"}
                  </Button>
                </form>
              ) : null}

              {detail.followUps.length === 0 ? (
                <p className="text-muted-foreground">No follow-ups scheduled yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {detail.followUps.map((fu) => (
                    <div
                      key={fu.id}
                      className="rounded-xl border border-border bg-background p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{fu.status}</Badge>
                          <span className="font-semibold text-foreground">
                            {formatIst(fu.dueAt)} IST
                          </span>
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                          Owner: {fu.assignedToName}
                        </span>
                      </div>
                      {fu.note ? <p className="mt-1.5 text-muted-foreground">{fu.note}</p> : null}
                      {fu.outcome ? (
                        <p className="mt-1 text-emerald-700 dark:text-emerald-300">
                          Outcome: {fu.outcome}
                        </p>
                      ) : null}

                      {detail.canEdit && fu.status === "PENDING" ? (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-border pt-2.5">
                          <input
                            type="text"
                            value={outcomeTexts[fu.id] ?? ""}
                            onChange={(e) =>
                              setOutcomeTexts((p) => ({ ...p, [fu.id]: e.target.value }))
                            }
                            placeholder="Call outcome summary"
                            className="flex-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs"
                          />
                          <Button
                            type="button"
                            size="sm"
                            disabled={busy}
                            onClick={() => void actFollowUp(fu.id, "COMPLETE")}
                          >
                            Complete
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={busy}
                            onClick={() => void actFollowUp(fu.id, "CANCEL")}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Agency Internal Notes */}
          <Card className="border-border bg-surface shadow-subtle">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="flex items-center gap-2 font-display text-base">
                <MessageSquarePlus className="h-4 w-4 text-accent" />
                Internal Agency Notes ({detail.notes.length})
              </CardTitle>
              <p className="text-[11px] text-muted-foreground">
                Private CRM notes visible only to authorized brokerage team members, never shared with buyers.
              </p>
            </CardHeader>
            <CardContent className="space-y-4 pt-4 text-xs">
              {detail.canEdit ? (
                <form onSubmit={submitNewNote} className="space-y-2">
                  <textarea
                    rows={2}
                    required
                    value={newNoteContent}
                    onChange={(e) => setNewNoteContent(e.target.value)}
                    placeholder="Add qualification observation, pricing feedback, or call summary..."
                    className="w-full rounded-xl border border-border bg-background p-3 text-xs"
                  />
                  <Button type="submit" size="sm" disabled={busy}>
                    Save Internal Note
                  </Button>
                </form>
              ) : null}

              {detail.notes.map((n) => (
                <div key={n.id} className="rounded-xl border border-border bg-surface-subtle p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{n.authorName}</span>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span>{formatIst(n.createdAt)} IST</span>
                      {n.editedAt ? <span>(edited)</span> : null}
                      {n.canEdit && editingNoteId !== n.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(n.id);
                            setEditingNoteText(n.content);
                          }}
                          className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                        >
                          <Edit3 className="h-3 w-3" />
                          Edit
                        </button>
                      ) : null}
                    </div>
                  </div>
                  {editingNoteId === n.id ? (
                    <div className="mt-2 space-y-2">
                      <textarea
                        rows={2}
                        value={editingNoteText}
                        onChange={(e) => setEditingNoteText(e.target.value)}
                        className="w-full rounded-lg border border-border bg-background p-2 text-xs"
                      />
                      <div className="flex gap-2">
                        <Button type="button" size="sm" onClick={() => void saveEditedNote(n.id)}>
                          Save Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditingNoteId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-1.5 whitespace-pre-wrap text-foreground">{n.content}</p>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right Controls & Timeline Sidebar (5 cols) */}
        <div className="space-y-6 lg:col-span-5">
          {/* Status & Priority */}
          <Card className="border-border bg-surface shadow-subtle">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="font-display text-base">Pipeline Stage &amp; Priority</CardTitle>
              <p className="text-[11px] text-muted-foreground">{cms.statusExplanationCopy}</p>
            </CardHeader>
            <CardContent className="space-y-4 pt-4 text-xs">
              <div>
                <p className="mb-1.5 font-semibold text-foreground">Lead Priority</p>
                <div className="grid grid-cols-3 gap-2">
                  {LEAD_PRIORITIES.map((prio: LeadPriorityValue) => (
                    <Button
                      key={prio}
                      type="button"
                      size="sm"
                      disabled={busy || !detail.canEdit}
                      variant={detail.priority === prio ? "default" : "outline"}
                      onClick={() =>
                        void patchLead(
                          { action: "PRIORITY", priority: prio, expectedVersion: detail.version },
                          `Priority set to ${prio}.`
                        )
                      }
                    >
                      {prio}
                    </Button>
                  ))}
                </div>
              </div>

              {detail.canEdit ? (
                <div className="space-y-2 border-t border-border pt-3">
                  <label
                    htmlFor="crm-status-transition"
                    className="block font-semibold text-foreground"
                  >
                    Transition Lead Stage
                  </label>
                  {allowedNextStatuses.length === 0 ? (
                    <p className="text-muted-foreground">
                      This lead is in terminal stage ({detail.status.replaceAll("_", " ")}).
                    </p>
                  ) : (
                    <>
                      <select
                        id="crm-status-transition"
                        value={targetStatus}
                        onChange={(e) => setTargetStatus(e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
                      >
                        {allowedNextStatuses.map((st: LeadStatusValue) => (
                          <option key={st} value={st}>
                            {st.replaceAll("_", " ")}
                          </option>
                        ))}
                      </select>
                      {isCloseReasonRequired(targetStatus as LeadStatusValue) ? (
                        <input
                          type="text"
                          value={statusReason}
                          onChange={(e) => setStatusReason(e.target.value)}
                          placeholder="Close / Not Interested / Spam reason (required)"
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
                        />
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        className="w-full"
                        disabled={busy}
                        onClick={() =>
                          void patchLead(
                            {
                              action: "STATUS",
                              status: targetStatus,
                              reason: statusReason.trim() || null,
                              expectedVersion: detail.version,
                            },
                            `Lead moved to ${targetStatus.replaceAll("_", " ")}.`
                          )
                        }
                      >
                        Apply Stage Transition
                      </Button>
                    </>
                  )}
                </div>
              ) : null}

              {/* Assignment */}
              {detail.canAssign ? (
                <div className="space-y-2 border-t border-border pt-3">
                  <label htmlFor="crm-assign-agent" className="block font-semibold text-foreground">
                    Assign Agency Member
                  </label>
                  <select
                    id="crm-assign-agent"
                    value={assignUserId}
                    onChange={(e) => setAssignUserId(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
                  >
                    <option value="">Unassigned (Agency Queue)</option>
                    {detail.eligibleAgents.map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.fullName} ({m.role})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={assignNote}
                    onChange={(e) => setAssignNote(e.target.value)}
                    placeholder="Handover note (optional)"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="w-full"
                    disabled={busy}
                    onClick={() =>
                      void patchLead(
                        {
                          action: "ASSIGN",
                          assignedToUserId: assignUserId || null,
                          note: assignNote.trim() || null,
                        },
                        "Lead assignment updated."
                      )
                    }
                  >
                    Save Assignment
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Buyer Qualification Card */}
          <Card className="border-border bg-surface shadow-subtle">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="font-display text-base">Buyer Qualification</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-4 text-xs">
              <input
                type="text"
                disabled={!detail.canEdit}
                value={budgetNote}
                onChange={(e) => setBudgetNote(e.target.value)}
                placeholder="Budget range (e.g., ₹2.2 Cr – ₹2.5 Cr)"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
              />
              <input
                type="text"
                disabled={!detail.canEdit}
                value={preferredLocality}
                onChange={(e) => setPreferredLocality(e.target.value)}
                placeholder="Preferred localities"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
              />
              <input
                type="text"
                disabled={!detail.canEdit}
                value={timelineNote}
                onChange={(e) => setTimelineNote(e.target.value)}
                placeholder="Move-in / purchase timeline"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
              />
              <input
                type="text"
                disabled={!detail.canEdit}
                value={financingStatus}
                onChange={(e) => setFinancingStatus(e.target.value)}
                placeholder="Financing readiness (Self-funded / Home loan)"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                disabled={!detail.canEdit}
                value={qualificationNote}
                onChange={(e) => setQualificationNote(e.target.value)}
                placeholder="Qualification summary"
                className="w-full rounded-lg border border-border bg-background p-2.5 text-xs"
              />
              {detail.canEdit ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="w-full"
                  disabled={busy}
                  onClick={() =>
                    void patchLead(
                      {
                        action: "QUALIFICATION",
                        qualificationNote: qualificationNote.trim() || null,
                        budgetNote: budgetNote.trim() || null,
                        preferredLocality: preferredLocality.trim() || null,
                        timelineNote: timelineNote.trim() || null,
                        financingStatus: financingStatus.trim() || null,
                      },
                      "Qualification profile saved."
                    )
                  }
                >
                  Save Qualification
                </Button>
              ) : null}
            </CardContent>
          </Card>

          {/* Activity Timeline */}
          <Card className="border-border bg-surface shadow-subtle">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="flex items-center gap-2 font-display text-base">
                <Activity className="h-4 w-4 text-accent" />
                Lead Activity Log
              </CardTitle>
            </CardHeader>
            <CardContent className="max-h-[420px] space-y-3 overflow-y-auto pt-4 text-xs">
              {detail.activities.map((act) => (
                <div key={act.id} className="border-l-2 border-accent/40 pl-3">
                  <p className="font-medium text-foreground">{act.summary}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {act.actorName} · {formatIst(act.createdAt)} IST
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
