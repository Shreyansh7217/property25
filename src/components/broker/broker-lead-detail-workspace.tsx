"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  CalendarClock,
  Clock,
  Loader2,
  MessageSquarePlus,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import {
  CustomerActivityTimeline,
  CustomerNotesSection,
  ProposeSiteVisitForm,
  SiteVisitCard,
} from "@/components/broker/broker-activity-and-visits";
import {
  AuthorizedContactActions,
  LeadAssociatedPropertyCard,
  LeadPriorityBadge,
  LeadSourceBadge,
  formatCrmTimestampIst,
  formatLeadIntentLabel,
  formatLeadStageLabel,
} from "@/components/broker/broker-crm-primitives";
import { BrokerStatusBadge } from "@/components/broker/broker-dashboard-primitives";
import {
  FollowUpRescheduleDialog,
  type BrokerFollowUpRecord,
} from "@/components/broker/broker-follow-ups-workspace";
import { getBrokerInitials } from "@/components/broker/broker-navigation-config";
import { Badge } from "@/components/ui/badge";
import type { VisitRespondHandler } from "@/components/broker/broker-visit-actions";
import { Button } from "@/components/ui/button";
import {
  buildIstIsoTimestamp,
  getIstQuickFollowUpPresets,
} from "@/lib/crm/ist-calendar";
import { VISIT_ACTION_COPY, submitVisitResponse } from "@/lib/broker/visit-actions";
import { formatListingWords } from "@/components/broker/broker-property-primitives";
import { formatAgencyRoleLabel, formatLeadPriorityLabel } from "@/lib/broker/lead-labels";
import { cn } from "@/lib/utils/cn";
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
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Status form
  const allowedNextStatuses = ALLOWED_LEAD_STATUS_TRANSITIONS[detail.status] ?? [];
  const [targetStatus, setTargetStatus] = React.useState<string>(
    allowedNextStatuses[0] ?? detail.status
  );
  const [statusReason, setStatusReason] = React.useState("");

  // Qualification form
  const [qualificationNote, setQualificationNote] = React.useState(
    detail.qualificationNote ?? ""
  );
  const [budgetNote, setBudgetNote] = React.useState(detail.budgetNote ?? "");
  const [preferredLocality, setPreferredLocality] = React.useState(
    detail.preferredLocality ?? ""
  );
  const [timelineNote, setTimelineNote] = React.useState(detail.timelineNote ?? "");
  const [financingStatus, setFinancingStatus] = React.useState(
    formatListingWords(detail.financingStatus ?? "")
  );

  // Assignment form
  const [assignUserId, setAssignUserId] = React.useState(detail.assignedAgent?.id ?? "");
  const [assignNote, setAssignNote] = React.useState("");

  // Follow-up form (explicit IST date & time + quick presets + reschedule dialog)
  const istPresets = React.useMemo(() => getIstQuickFollowUpPresets(), []);
  const [followUpDateKey, setFollowUpDateKey] = React.useState(istPresets[0]?.dateKey ?? "");
  const [followUpTimeVal, setFollowUpTimeVal] = React.useState(istPresets[0]?.time ?? "10:00");
  const [followUpNote, setFollowUpNote] = React.useState("");
  const [outcomeTexts, setOutcomeTexts] = React.useState<Record<string, string>>({});
  const [rescheduleTarget, setRescheduleTarget] = React.useState<BrokerFollowUpRecord | null>(null);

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
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.message ?? json?.error ?? "Update failed.",
        });
        return;
      }
      await reloadDetail(successMsg);
    } catch {
      setFeedback({ type: "error", text: "Network error updating lead." });
    } finally {
      setBusy(false);
    }
  }

  async function createLeadNote(content: string): Promise<boolean> {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${detail.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.message ?? json?.error ?? "Unable to save note." });
        return false;
      }
      await reloadDetail("Internal agency note saved.");
      return true;
    } catch {
      setFeedback({ type: "error", text: "Network error saving internal note." });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function saveEditedNote(noteId: string, content: string): Promise<boolean> {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${detail.id}/notes`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noteId, content }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.message ?? json?.error ?? "Unable to update note." });
        return false;
      }
      await reloadDetail("Note edited.");
      return true;
    } catch {
      setFeedback({ type: "error", text: "Network error editing internal note." });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submitFollowUp(e: React.FormEvent) {
    e.preventDefault();
    const dueIso = buildIstIsoTimestamp(followUpDateKey, followUpTimeVal);
    if (!dueIso) {
      setFeedback({ type: "error", text: "Select a valid follow-up date and time (IST)." });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${detail.id}/follow-ups`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dueAt: dueIso,
          note: followUpNote.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.message ?? json?.error ?? "Unable to schedule follow-up.",
        });
        return;
      }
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
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = json?.message ?? json?.error ?? "Unable to update follow-up.";
        setFeedback({ type: "error", text: msg });
        if (action === "RESCHEDULE") throw new Error(msg);
        return;
      }
      await reloadDetail(action === "COMPLETE"
          ? "Follow-up marked as done."
          : action === "CANCEL"
            ? "Follow-up cancelled."
            : "Follow-up moved to the new time.");
    } finally {
      setBusy(false);
    }
  }

  async function proposeNewSiteVisit(payload: {
    scheduledAt: string;
    requestedWindow: string | null;
    agentNotes: string | null;
    buyerConfirmed: boolean;
    confirmationNote: string | null;
  }): Promise<boolean> {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${detail.id}/site-visits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: json?.message ?? json?.error ?? "Unable to schedule site visit.",
        });
        return false;
      }
      await reloadDetail(
        payload.buyerConfirmed
          ? "Site visit saved as confirmed. Reminders are set for 24 hours and 2 hours before."
          : "Site visit proposed. It is not confirmed until the buyer agrees."
      );
      return true;
    } catch {
      setFeedback({ type: "error", text: "Network error proposing site visit." });
      return false;
    } finally {
      setBusy(false);
    }
  }

  const respondVisit: VisitRespondHandler = async (visitId, action, extra) => {
    setBusy(true);
    setFeedback(null);
    try {
      await submitVisitResponse(visitId, action, extra);
      await reloadDetail(VISIT_ACTION_COPY[action].done);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Light Architectural Customer Header */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-start gap-3.5">
            <span
              aria-hidden="true"
              className="mt-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary-subtle font-display text-sm font-bold text-primary"
            >
              {getBrokerInitials(detail.contact.fullName)}
            </span>
            <div className="min-w-0 space-y-1.5">
              <Link
                href="/dashboard/broker/leads"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>All leads</span>
              </Link>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground">
                  {detail.contact.fullName}
                </h1>
                <BrokerStatusBadge
                  status={detail.status}
                  customLabel={formatLeadStageLabel(detail.status)}
                />
                <LeadPriorityBadge priority={detail.priority} />
                <Badge variant="outline" className="bg-warm/60 text-[11px] font-semibold">
                  {formatLeadIntentLabel(detail.contact.intent)}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span suppressHydrationWarning>
                  Received {formatCrmTimestampIst(detail.createdAt, true)} IST
                </span>
                <span aria-hidden="true">·</span>
                <LeadSourceBadge source={detail.source} />
                {detail.organization ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{detail.organization.name}</span>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs">
            {detail.assignedAgent ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary-subtle px-3 py-1 font-semibold text-primary">
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Assigned: {detail.assignedAgent.fullName}</span>
              </span>
            ) : (
              <Badge variant="outline">Unassigned</Badge>
            )}
          </div>
        </div>
      </section>

      {!detail.canEdit ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-warning/35 bg-warning/10 px-4 py-3 text-xs font-medium text-foreground"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <span>
            You can read this lead but not change it. Contact details are hidden for your agency role.
          </span>
        </div>
      ) : null}

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "rounded-xl border px-4 py-3 text-xs font-medium",
            feedback.type === "error"
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : "border-success/30 bg-success/10 text-success"
          )}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="grid items-start gap-5 lg:grid-cols-12">
        {/* Left Main Workspace (7 cols) */}
        <div className="contents lg:col-span-7 lg:block lg:space-y-5">
          {/* Contact & Requirement Summary */}
          <section className="order-1 min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle lg:order-none">
            <div className="border-b border-border px-5 py-4">
              <h2 className="font-display text-base font-bold text-foreground">
                Contact and enquiry
              </h2>
            </div>
            <div className="space-y-4 p-5 text-xs">
              <AuthorizedContactActions
                phone={detail.contact.phone}
                email={detail.contact.email}
                preferredContactMethod={detail.contact.preferredContactMethod}
                preferredCallbackTime={detail.contact.preferredCallbackTime}
                whatsappOptIn={detail.contact.whatsappOptIn}
                consentAccepted={detail.contact.consentAccepted}
                consentVersion={detail.contact.consentVersion}
              />

              <div className="rounded-xl border border-border bg-warm/40 p-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                  Enquiry Message
                </p>
                <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-foreground">
                  {detail.contact.message}
                </p>
              </div>

              {detail.property ? (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                    Associated Property
                  </p>
                  <LeadAssociatedPropertyCard property={detail.property} />
                </div>
              ) : null}
            </div>
          </section>

          {/* Site Visits Coordination */}
          <section className="order-4 min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle lg:order-none">
            <div className="border-b border-border px-5 py-4">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                <CalendarClock className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Site visits ({detail.siteVisits.length})</span>
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">{cms.siteVisitInstructions}</p>
            </div>
            <div className="space-y-3 p-5 text-xs">
              {detail.canEdit ? (
                <ProposeSiteVisitForm busy={busy} onPropose={proposeNewSiteVisit} />
              ) : null}

              {detail.siteVisits.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border bg-warm/30 px-4 py-5 text-center text-muted-foreground">
                  No site visits requested for this lead yet.
                </p>
              ) : (
                detail.siteVisits.map((visit) => (
                  <SiteVisitCard
                    key={visit.id}
                    visit={visit}
                    customerName={detail.contact.fullName}
                    property={detail.property}
                    canEdit={detail.canEdit}
                    busy={busy}
                    onRespond={respondVisit}
                  />
                ))
              )}
            </div>
          </section>

          {/* Follow-Ups */}
          <section className="order-3 min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle lg:order-none">
            <div className="border-b border-border px-5 py-4">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Follow-ups ({detail.followUps.length})</span>
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">{cms.followUpGuidance}</p>
            </div>
            <div className="space-y-4 p-5 text-xs">
              {detail.canEdit ? (
                <form
                  onSubmit={submitFollowUp}
                  className="space-y-2.5 rounded-xl border border-border bg-warm/40 p-3.5"
                >
                  <div className="flex flex-wrap gap-1.5">
                    {istPresets.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setFollowUpDateKey(preset.dateKey);
                          setFollowUpTimeVal(preset.time);
                        }}
                        className={cn(
                          "rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors",
                          followUpDateKey === preset.dateKey && followUpTimeVal === preset.time
                            ? "border-primary bg-primary-subtle text-primary"
                            : "border-border bg-surface text-foreground hover:border-primary/40"
                        )}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-[150px_115px_minmax(0,1fr)_auto]">
                    <input
                      type="date"
                      required
                      value={followUpDateKey}
                      onChange={(e) => setFollowUpDateKey(e.target.value)}
                      aria-label="Follow-up due date (IST)"
                      className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs"
                    />
                    <input
                      type="time"
                      required
                      value={followUpTimeVal}
                      onChange={(e) => setFollowUpTimeVal(e.target.value)}
                      aria-label="Follow-up due time (IST)"
                      className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs"
                    />
                    <input
                      type="text"
                      value={followUpNote}
                      onChange={(e) => setFollowUpNote(e.target.value)}
                      placeholder="Call agenda or reminder note"
                      className="h-9 rounded-lg border border-border bg-surface px-3 text-xs"
                    />
                    <Button type="submit" size="compact" disabled={busy} className="h-9 px-3.5">
                      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Schedule"}
                    </Button>
                  </div>
                </form>
              ) : null}

              {detail.followUps.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border bg-warm/30 px-4 py-5 text-center text-muted-foreground">
                  No follow-ups scheduled yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {detail.followUps.map((fu) => (
                    <div
                      key={fu.id}
                      className="rounded-xl border border-border bg-warm/35 p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <BrokerStatusBadge status={fu.status} />
                          <span suppressHydrationWarning className="font-semibold text-foreground">
                            {formatCrmTimestampIst(fu.dueAt, true)} IST
                          </span>
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                          With {fu.assignedToName}
                        </span>
                      </div>
                      {fu.note ? <p className="mt-1.5 text-muted-foreground">{fu.note}</p> : null}
                      {fu.outcome ? (
                        <p className="mt-1 font-medium text-success">Outcome: {fu.outcome}</p>
                      ) : null}

                      {detail.canEdit && fu.status === "PENDING" ? (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-border pt-2.5">
                          <input
                            type="text"
                            value={outcomeTexts[fu.id] ?? ""}
                            onChange={(e) =>
                              setOutcomeTexts((p) => ({ ...p, [fu.id]: e.target.value }))
                            }
                            aria-label="What happened (optional)"
                            placeholder="What happened? (optional)"
                            className="h-8 flex-1 rounded-lg border border-border bg-surface px-2.5 text-xs"
                          />
                          <Button
                            type="button"
                            size="compact"
                            disabled={busy}
                            onClick={() => void actFollowUp(fu.id, "COMPLETE")}
                            className="h-8"
                          >
                            Complete
                          </Button>
                          <Button
                            type="button"
                            size="compact"
                            variant="outline"
                            disabled={busy}
                            onClick={() =>
                              setRescheduleTarget({
                                id: fu.id,
                                leadId: detail.id,
                                contactName: detail.contact.fullName,
                                propertyTitle: detail.property?.title ?? "Property Enquiry",
                                propertyRef: detail.property?.referenceCode ?? "",
                                assignedToName: fu.assignedToName,
                                dueAt: fu.dueAt,
                                timezone: fu.timezone,
                                status: fu.status,
                                note: fu.note,
                                outcome: fu.outcome,
                                completedAt: fu.completedAt,
                              })
                            }
                            className="h-8"
                          >
                            Reschedule
                          </Button>
                          <Button
                            type="button"
                            size="compact"
                            variant="ghost"
                            disabled={busy}
                            onClick={() => void actFollowUp(fu.id, "CANCEL")}
                            className="h-8 text-destructive"
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Agency Internal Notes */}
          <section className="order-5 min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle lg:order-none">
            <div className="border-b border-border px-5 py-4">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                <MessageSquarePlus className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Private notes ({detail.notes.length})</span>
              </h2>
            </div>
            <div className="p-5">
              <CustomerNotesSection
                notes={detail.notes}
                canEdit={detail.canEdit}
                busy={busy}
                onCreateNote={createLeadNote}
                onEditNote={saveEditedNote}
              />
            </div>
          </section>
        </div>

        {/* Right Controls & Timeline Sidebar (5 cols) */}
        <div className="contents lg:col-span-5 lg:block lg:space-y-5">
          {/* Status & Priority */}
          <section className="order-2 min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle lg:order-none">
            <div className="border-b border-border px-5 py-4">
              <h2 className="font-display text-base font-bold text-foreground">
                Stage and priority
              </h2>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {cms.statusExplanationCopy}
              </p>
            </div>
            <div className="space-y-4 p-5 text-xs">
              <div>
                <p className="mb-1.5 font-semibold text-foreground">Priority</p>
                <div className="grid grid-cols-3 gap-2">
                  {LEAD_PRIORITIES.map((prio: LeadPriorityValue) => (
                    <Button
                      key={prio}
                      type="button"
                      size="compact"
                      disabled={busy || !detail.canEdit}
                      variant={detail.priority === prio ? "default" : "outline"}
                      onClick={() =>
                        void patchLead(
                          { action: "PRIORITY", priority: prio, expectedVersion: detail.version },
                          `Priority set to ${formatLeadPriorityLabel(prio)}.`
                        )
                      }
                    >
                      {formatLeadPriorityLabel(prio)}
                    </Button>
                  ))}
                </div>
              </div>

              {detail.canEdit ? (
                <div className="space-y-2 border-t border-border pt-3.5">
                  <label
                    htmlFor="crm-status-transition"
                    className="block font-semibold text-foreground"
                  >
                    Move to stage
                  </label>
                  {allowedNextStatuses.length === 0 ? (
                    <p className="text-muted-foreground">
                      This lead is closed ({formatLeadStageLabel(detail.status)}). Its stage can no longer change.
                    </p>
                  ) : (
                    <>
                      <select
                        id="crm-status-transition"
                        value={targetStatus}
                        onChange={(e) => setTargetStatus(e.target.value)}
                        className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground"
                      >
                        {allowedNextStatuses.map((st: LeadStatusValue) => (
                          <option key={st} value={st}>
                            {formatLeadStageLabel(st)}
                          </option>
                        ))}
                      </select>
                      {isCloseReasonRequired(targetStatus as LeadStatusValue) ? (
                        <input
                          type="text"
                          value={statusReason}
                          onChange={(e) => setStatusReason(e.target.value)}
                          aria-label="Reason for closing (required)"
                          placeholder="Reason (required)"
                          className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground"
                        />
                      ) : null}
                      <Button
                        type="button"
                        size="compact"
                        className="h-9 w-full"
                        disabled={busy}
                        onClick={() =>
                          void patchLead(
                            {
                              action: "STATUS",
                              status: targetStatus,
                              reason: statusReason.trim() || null,
                              expectedVersion: detail.version,
                            },
                            `Lead moved to ${formatLeadStageLabel(targetStatus)}.`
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
                <div className="space-y-2 border-t border-border pt-3.5">
                  <label htmlFor="crm-assign-agent" className="block font-semibold text-foreground">
                    Assigned to
                  </label>
                  <select
                    id="crm-assign-agent"
                    value={assignUserId}
                    onChange={(e) => setAssignUserId(e.target.value)}
                    className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground"
                  >
                    <option value="">Nobody yet</option>
                    {detail.eligibleAgents.map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.fullName} ({formatAgencyRoleLabel(m.role)})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={assignNote}
                    onChange={(e) => setAssignNote(e.target.value)}
                    placeholder="Handover note (optional)"
                    className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground"
                  />
                  <Button
                    type="button"
                    size="compact"
                    variant="outline"
                    className="h-9 w-full"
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
            </div>
          </section>

          {/* Buyer Qualification Card */}
          <section className="order-6 min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle lg:order-none">
            <div className="border-b border-border px-5 py-4">
              <h2 className="font-display text-base font-bold text-foreground">
                Customer Requirement Profile
              </h2>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                What the customer told you they are looking for
              </p>
            </div>
            <div className="space-y-3 p-5 text-xs">
              <div className="space-y-1">
                <label htmlFor="qual-budget" className="text-[11px] font-semibold text-muted-foreground">
                  Budget Range
                </label>
                <input
                  id="qual-budget"
                  type="text"
                  disabled={!detail.canEdit}
                  value={budgetNote}
                  onChange={(e) => setBudgetNote(e.target.value)}
                  placeholder="e.g., ₹2.2 Cr – ₹2.5 Cr"
                  className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground disabled:bg-surface-muted"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="qual-locality" className="text-[11px] font-semibold text-muted-foreground">
                  Preferred Localities
                </label>
                <input
                  id="qual-locality"
                  type="text"
                  disabled={!detail.canEdit}
                  value={preferredLocality}
                  onChange={(e) => setPreferredLocality(e.target.value)}
                  placeholder="Preferred sectors or micro-markets"
                  className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground disabled:bg-surface-muted"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="qual-timeline" className="text-[11px] font-semibold text-muted-foreground">
                  Purchase / Move-In Timeline
                </label>
                <input
                  id="qual-timeline"
                  type="text"
                  disabled={!detail.canEdit}
                  value={timelineNote}
                  onChange={(e) => setTimelineNote(e.target.value)}
                  placeholder="e.g., Within 60 days"
                  className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground disabled:bg-surface-muted"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="qual-finance" className="text-[11px] font-semibold text-muted-foreground">
                  Financing Readiness
                </label>
                <input
                  id="qual-finance"
                  type="text"
                  disabled={!detail.canEdit}
                  value={financingStatus}
                  onChange={(e) => setFinancingStatus(e.target.value)}
                  placeholder="Self-funded / Home loan pre-approved"
                  className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground disabled:bg-surface-muted"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="qual-summary" className="text-[11px] font-semibold text-muted-foreground">
                  Qualification Notes
                </label>
                <textarea
                  id="qual-summary"
                  rows={2}
                  disabled={!detail.canEdit}
                  value={qualificationNote}
                  onChange={(e) => setQualificationNote(e.target.value)}
                  placeholder="Configuration preferences, floor preference, or buyer context"
                  className="w-full rounded-lg border border-border bg-surface p-2.5 text-xs text-foreground disabled:bg-surface-muted"
                />
              </div>

              {detail.canEdit ? (
                <Button
                  type="button"
                  size="compact"
                  variant="outline"
                  className="h-9 w-full"
                  disabled={busy}
                  onClick={() =>
                    void patchLead(
                      {
                        action: "QUALIFICATION",
                        qualificationNote: qualificationNote.trim() || null,
                        budgetNote: budgetNote.trim() || null,
                        preferredLocality: preferredLocality.trim() || null,
                        timelineNote: timelineNote.trim() || null,
                        // An untouched code such as SELF_FUNDED goes back exactly as it was stored.
                        financingStatus:
                          financingStatus === formatListingWords(detail.financingStatus ?? "")
                            ? detail.financingStatus
                            : financingStatus.trim() || null,
                      },
                      "Customer requirements saved."
                    )
                  }
                >
                  Save requirements
                </Button>
              ) : null}
            </div>
          </section>

          {/* Activity Timeline */}
          <section className="order-7 min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle lg:order-none">
            <div className="border-b border-border px-5 py-4">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>History ({detail.activities.length})</span>
              </h2>
            </div>
            <div className="p-5">
              <CustomerActivityTimeline activities={detail.activities} />
            </div>
          </section>
        </div>
      </div>

      <FollowUpRescheduleDialog
        followUp={rescheduleTarget}
        onOpenChange={(open) => !open && setRescheduleTarget(null)}
        onConfirmReschedule={async (_leadId, followUpId, newDueIso) => {
          await actFollowUp(followUpId, "RESCHEDULE", newDueIso);
        }}
      />
    </div>
  );
}
