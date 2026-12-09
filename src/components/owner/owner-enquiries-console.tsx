"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MessageSquareText,
  Phone,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DEFAULT_CRM_PORTALS_CMS_CONFIG,
  type CrmPortalsConfigPayload,
} from "@/validations/crm";

export interface OwnerEnquirySiteVisitDto {
  id: string;
  scheduledAt: string;
  requestedWindow?: string | null;
  timezone?: string;
  status: string;
  agentNotes?: string | null;
}

export interface OwnerEnquiryWorkspaceItem {
  id: string;
  leadId?: string | null;
  propertyId: string | null;
  propertyTitle: string | null;
  propertySlug: string | null;
  propertyReferenceCode: string | null;
  senderDisplayName: string;
  senderContactSummary?: string | null;
  senderEmail?: string | null;
  senderPhone?: string | null;
  preferredContactMethod?: string | null;
  preferredCallbackTime?: string | null;
  message: string;
  intent: string;
  status: string;
  source: string;
  nextFollowUpAt?: string | null;
  respondedAt: string | null;
  createdAt: string;
  siteVisits?: OwnerEnquirySiteVisitDto[];
}

export interface OwnerEnquiriesConsoleProps {
  initialData: {
    items: OwnerEnquiryWorkspaceItem[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  properties: Array<{ id: string; title: string; referenceCode: string }>;
  enquiryFeatureNotice: string;
  cms?: CrmPortalsConfigPayload;
  allowOwnerFollowUps?: boolean;
}

function formatIst(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function OwnerEnquiriesConsole({
  initialData,
  properties,
  enquiryFeatureNotice,
  cms = DEFAULT_CRM_PORTALS_CMS_CONFIG,
  allowOwnerFollowUps = true,
}: OwnerEnquiriesConsoleProps) {
  const [data, setData] = React.useState(initialData);
  const [propertyId, setPropertyId] = React.useState("ALL");
  const [status, setStatus] = React.useState("ALL");
  const [selectedId, setSelectedId] = React.useState<string | null>(
    initialData.items[0]?.id ?? null
  );
  const [loading, setLoading] = React.useState(false);

  const [nextLeadStatus, setNextLeadStatus] = React.useState("CONTACTED");
  const [closeReason, setCloseReason] = React.useState("");
  const [followUpDueLocal, setFollowUpDueLocal] = React.useState("");
  const [followUpNote, setFollowUpNote] = React.useState("");
  const [visitProposalLocal, setVisitProposalLocal] = React.useState("");
  const [actionBusy, setActionBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  async function load(nextPage = 1, nextPropId = propertyId, nextStatus = status) {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(nextPage),
        pageSize: "20",
      });
      if (nextPropId !== "ALL") params.set("propertyId", nextPropId);
      if (nextStatus !== "ALL") params.set("status", nextStatus);
      const res = await fetch(`/api/owner/enquiries?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const body = await res.json();
        setData(body);
        setSelectedId((prev) =>
          body.items.some((x: OwnerEnquiryWorkspaceItem) => x.id === prev)
            ? prev
            : (body.items[0]?.id ?? null)
        );
      }
    } finally {
      setLoading(false);
    }
  }

  const selectedItem = data.items.find((item) => item.id === selectedId) ?? data.items[0] ?? null;

  async function runOwnerAction(enquiryId: string, body: Record<string, unknown>, successText: string) {
    setActionBusy(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/owner/enquiries/${enquiryId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.error ?? json?.message ?? "Unable to complete action.");
        return;
      }
      setFeedback(successText);
      await load(data.page, propertyId, status);
    } catch {
      setErrorMsg("Network error saving owner enquiry update.");
    } finally {
      setActionBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
          Owner Lead &amp; Visit Inbox
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
          {cms.ownerHeading}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {cms.ownerIntro || enquiryFeatureNotice}
        </p>
      </div>

      {feedback ? (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-emerald-200">
          {feedback}
        </div>
      ) : null}

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
        >
          {errorMsg}
        </div>
      ) : null}

      <Card className="border-border bg-surface shadow-subtle">
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_220px_auto]">
          <Select
            value={propertyId}
            onValueChange={(val) => {
              setPropertyId(val);
              void load(1, val, status);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="All Properties" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Owned Properties</SelectItem>
              {properties.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.referenceCode} — {p.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={status}
            onValueChange={(val) => {
              setStatus(val);
              void load(1, propertyId, val);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Lead Statuses</SelectItem>
              {["NEW", "CONTACTED", "SITE_VISIT_SCHEDULED", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"].map((s) => (
                <SelectItem key={s} value={s}>
                  {s.replaceAll("_", " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button type="button" variant="outline" disabled={loading} onClick={() => void load(data.page)}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Refresh"}
          </Button>
        </CardContent>
      </Card>

      {data.items.length === 0 ? (
        <Card className="border-border bg-surface p-8 text-center shadow-subtle">
          <MessageSquareText className="mx-auto h-10 w-10 text-muted-foreground/60" />
          <h2 className="mt-3 font-display text-lg font-bold text-foreground">
            {cms.ownerEmptyTitle}
          </h2>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-muted-foreground">
            {cms.ownerEmptyDescription || enquiryFeatureNotice}
          </p>
          <div className="mt-5">
            <Button asChild variant="accent">
              <Link href="/dashboard/owner/properties">Review Active Listings</Link>
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <Card className="border-border bg-surface shadow-subtle">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="font-display text-base">
                Enquiries ({data.totalCount})
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {data.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setFeedback(null);
                    setErrorMsg(null);
                  }}
                  className={
                    selectedItem?.id === item.id
                      ? "block w-full bg-accent-subtle/60 p-4 text-left transition"
                      : "block w-full p-4 text-left transition hover:bg-surface-muted/40"
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{item.senderDisplayName}</span>
                    <Badge variant="outline" className="text-[10px]">
                      {item.status.replaceAll("_", " ")}
                    </Badge>
                  </div>
                  {item.propertyTitle ? (
                    <p className="mt-1 truncate text-xs font-medium text-accent">
                      {item.propertyTitle}
                    </p>
                  ) : null}
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.message}</p>
                  {item.siteVisits && item.siteVisits.length > 0 ? (
                    <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-primary dark:text-blue-300">
                      <CalendarClock className="h-3 w-3" />
                      Site visit: {item.siteVisits[0]!.status.replaceAll("_", " ")}
                    </p>
                  ) : null}
                </button>
              ))}
            </CardContent>
          </Card>

          {selectedItem ? (
            <Card className="h-fit border-border bg-surface shadow-card">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="font-display text-lg">
                    {selectedItem.senderDisplayName}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{selectedItem.intent.replaceAll("_", " ")}</Badge>
                    <Badge variant="outline">{selectedItem.status.replaceAll("_", " ")}</Badge>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Received {formatIst(selectedItem.createdAt)} IST
                  {selectedItem.nextFollowUpAt
                    ? ` · Next follow-up: ${formatIst(selectedItem.nextFollowUpAt)} IST`
                    : ""}
                </p>
              </CardHeader>

              <CardContent className="space-y-5 p-5 text-sm">
                <div className="rounded-xl border border-border bg-background/50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Enquiry Message
                  </p>
                  <p className="mt-1.5 whitespace-pre-wrap text-foreground">
                    {selectedItem.message}
                  </p>
                </div>

                {/* Authorized Contact Card */}
                <div className="space-y-2 rounded-xl border border-border bg-surface-subtle p-4 text-xs">
                  <p className="font-semibold text-foreground">Home-Seeker Contact Details</p>
                  <div className="flex flex-wrap gap-4">
                    {selectedItem.senderPhone ? (
                      <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-foreground">
                        <Phone className="h-3.5 w-3.5 text-accent" />
                        {selectedItem.senderPhone}
                      </span>
                    ) : null}
                    {selectedItem.senderEmail ? (
                      <span className="inline-flex items-center gap-1.5 text-foreground">
                        <Mail className="h-3.5 w-3.5 text-accent" />
                        {selectedItem.senderEmail}
                      </span>
                    ) : null}
                    {!selectedItem.senderPhone &&
                    !selectedItem.senderEmail &&
                    selectedItem.senderContactSummary ? (
                      <span className="text-foreground">{selectedItem.senderContactSummary}</span>
                    ) : null}
                  </div>
                  {selectedItem.preferredContactMethod ? (
                    <p className="text-muted-foreground">
                      Preferred Channel: <strong>{selectedItem.preferredContactMethod}</strong>
                      {selectedItem.preferredCallbackTime
                        ? ` · Callback Window: ${selectedItem.preferredCallbackTime}`
                        : ""}
                    </p>
                  ) : null}
                </div>

                {/* Owner Status Update */}
                <div className="space-y-2.5 rounded-xl border border-border bg-background/50 p-4 text-xs">
                  <p className="font-semibold text-foreground">Update Enquiry Stage</p>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <select
                      aria-label="Enquiry status update"
                      value={nextLeadStatus}
                      onChange={(e) => setNextLeadStatus(e.target.value)}
                      className="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
                    >
                      <option value="CONTACTED">Contacted Buyer</option>
                      <option value="NEGOTIATION">Negotiation</option>
                      <option value="CLOSED_WON">Closed Won</option>
                      <option value="CLOSED_LOST">Closed Lost</option>
                      <option value="NOT_INTERESTED">Not Interested</option>
                    </select>
                    {(nextLeadStatus === "CLOSED_LOST" || nextLeadStatus === "NOT_INTERESTED") ? (
                      <input
                        type="text"
                        value={closeReason}
                        onChange={(e) => setCloseReason(e.target.value)}
                        placeholder="Close reason (required)"
                        className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
                      />
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      disabled={actionBusy}
                      onClick={() =>
                        void runOwnerAction(
                          selectedItem.id,
                          {
                            action: "UPDATE_STATUS",
                            status: nextLeadStatus,
                            closeReason: closeReason.trim() || null,
                          },
                          "Enquiry status updated."
                        )
                      }
                    >
                      Save Status
                    </Button>
                  </div>
                </div>

                {/* Simplified Follow-up Reminder */}
                {allowOwnerFollowUps ? (
                  <div className="space-y-2.5 rounded-xl border border-border bg-background/50 p-4 text-xs">
                    <p className="flex items-center gap-1.5 font-semibold text-foreground">
                      <Clock className="h-3.5 w-3.5 text-accent" />
                      Schedule Follow-Up Reminder
                    </p>
                    <div className="grid gap-2 sm:grid-cols-[200px_minmax(0,1fr)_auto]">
                      <input
                        type="datetime-local"
                        value={followUpDueLocal}
                        onChange={(e) => setFollowUpDueLocal(e.target.value)}
                        className="rounded-lg border border-border bg-background px-2.5 py-2 text-xs text-foreground"
                      />
                      <input
                        type="text"
                        value={followUpNote}
                        onChange={(e) => setFollowUpNote(e.target.value)}
                        placeholder="Reminder note (e.g., Share society maintenance receipt)"
                        className="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={actionBusy || !followUpDueLocal}
                        onClick={() =>
                          void runOwnerAction(
                            selectedItem.id,
                            {
                              action: "SCHEDULE_FOLLOW_UP",
                              dueAt: new Date(followUpDueLocal).toISOString(),
                              note: followUpNote.trim() || null,
                            },
                            "Follow-up reminder scheduled."
                          )
                        }
                      >
                        Set Reminder
                      </Button>
                    </div>
                  </div>
                ) : null}

                {/* Site Visit Coordination */}
                {selectedItem.siteVisits && selectedItem.siteVisits.length > 0 ? (
                  <div className="space-y-3 rounded-xl border border-border bg-background/50 p-4 text-xs">
                    <p className="flex items-center gap-1.5 font-semibold text-foreground">
                      <CalendarClock className="h-4 w-4 text-accent" />
                      Site Visit Requests
                    </p>
                    {selectedItem.siteVisits.map((visit) => (
                      <div
                        key={visit.id}
                        className="space-y-2 rounded-lg border border-border bg-surface p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <Badge variant="outline" className="text-[10px]">
                              {visit.status.replaceAll("_", " ")}
                            </Badge>
                            <span className="ml-2 font-semibold text-foreground">
                              {formatIst(visit.scheduledAt)} IST
                            </span>
                            {visit.requestedWindow ? (
                              <span className="ml-1 text-muted-foreground">
                                ({visit.requestedWindow})
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {(visit.status === "REQUESTED" ||
                            visit.status === "PENDING_CONFIRMATION" ||
                            visit.status === "RESCHEDULE_REQUESTED") ? (
                            <Button
                              type="button"
                              size="sm"
                              disabled={actionBusy}
                              onClick={() =>
                                void runOwnerAction(
                                  selectedItem.id,
                                  {
                                    action: "RESPOND_VISIT",
                                    siteVisitId: visit.id,
                                    visitDecision: "CONFIRM",
                                  },
                                  "Site visit confirmed and buyer notified."
                                )
                              }
                              className="gap-1"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Confirm Visit
                            </Button>
                          ) : null}

                          {visit.status === "CONFIRMED" || visit.status === "RESCHEDULED" ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={actionBusy}
                              onClick={() =>
                                void runOwnerAction(
                                  selectedItem.id,
                                  {
                                    action: "RESPOND_VISIT",
                                    siteVisitId: visit.id,
                                    visitDecision: "COMPLETE",
                                  },
                                  "Site visit marked completed."
                                )
                              }
                            >
                              Mark Completed
                            </Button>
                          ) : null}

                          {visit.status !== "COMPLETED" &&
                          visit.status !== "CANCELLED" &&
                          visit.status !== "DECLINED" ? (
                            <>
                              <input
                                type="datetime-local"
                                value={visitProposalLocal}
                                onChange={(e) => setVisitProposalLocal(e.target.value)}
                                aria-label="Alternative visit time"
                                className="rounded-lg border border-border bg-background px-2 py-1 text-[11px]"
                              />
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={actionBusy || !visitProposalLocal}
                                onClick={() =>
                                  void runOwnerAction(
                                    selectedItem.id,
                                    {
                                      action: "RESPOND_VISIT",
                                      siteVisitId: visit.id,
                                      visitDecision: "RESCHEDULE_REQUEST",
                                      proposedAt: new Date(visitProposalLocal).toISOString(),
                                    },
                                    "Proposed new visit timing to buyer."
                                  )
                                }
                              >
                                Propose New Time
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                disabled={actionBusy}
                                onClick={() =>
                                  void runOwnerAction(
                                    selectedItem.id,
                                    {
                                      action: "RESPOND_VISIT",
                                      siteVisitId: visit.id,
                                      visitDecision: "DECLINE",
                                    },
                                    "Site visit request declined."
                                  )
                                }
                                className="text-destructive"
                              >
                                <XCircle className="mr-1 h-3.5 w-3.5" />
                                Decline
                              </Button>
                            </>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}

                {selectedItem.propertyId ? (
                  <div className="flex items-center justify-between rounded-xl border border-border bg-background/50 p-3.5 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <Building2 className="h-4 w-4 shrink-0 text-accent" />
                      <span className="truncate font-semibold text-foreground">
                        {selectedItem.propertyTitle}
                      </span>
                    </div>
                    <Link
                      href={`/dashboard/owner/properties/${selectedItem.propertyId}`}
                      className="ml-2 shrink-0 font-semibold text-accent hover:underline"
                    >
                      Inspect Listing
                    </Link>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}
    </div>
  );
}
