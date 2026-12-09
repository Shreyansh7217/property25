"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Columns3,
  Flame,
  Loader2,
  Mail,
  MessageSquareText,
  Phone,
  Search,
  ShieldAlert,
  Table2,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { BrokerLeadItemDto } from "@/modules/broker/service";
import type {
  listBrokerCrmLeads,
  listBrokerFollowUpsWorkspace,
} from "@/modules/crm/lead-crm-service";
import {
  DEFAULT_CRM_PORTALS_CMS_CONFIG,
  LEAD_PIPELINE_STATUSES,
  LEAD_PRIORITIES,
  type CrmPortalsConfigPayload,
} from "@/validations/crm";

export type BrokerCrmLeadsPayload = Awaited<ReturnType<typeof listBrokerCrmLeads>>;
export type BrokerFollowUpsPayload = Awaited<ReturnType<typeof listBrokerFollowUpsWorkspace>>;

const KANBAN_COLUMNS = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "INTERESTED",
  "SITE_VISIT_SCHEDULED",
  "NEGOTIATION",
  "CLOSED_WON",
] as const;

const LEGACY_PIPELINE = [
  "NEW",
  "CONTACTED",
  "SITE_VISIT_SCHEDULED",
  "NEGOTIATION",
  "CLOSED_WON",
  "CLOSED_LOST",
] as const;

function formatIst(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function priorityBadgeCls(priority: string): string {
  if (priority === "HOT") return "border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300";
  if (priority === "WARM") return "border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300";
  return "border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300";
}

export function BrokerLeadsConsole({
  initialData,
  crmInitialData,
  initialFollowUps,
  eligibleAgents,
  crmHeading,
  crmIntro,
  crmEmptyTitle,
  crmEmptyDescription,
  crmPortalsCms = DEFAULT_CRM_PORTALS_CMS_CONFIG,
}: {
  initialData?: {
    items: BrokerLeadItemDto[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
    canAssignLeads: boolean;
  };
  crmInitialData?: BrokerCrmLeadsPayload;
  initialFollowUps?: BrokerFollowUpsPayload;
  eligibleAgents: Array<{ userId: string; fullName: string; roleLabel: string }>;
  crmHeading: string;
  crmIntro: string;
  crmEmptyTitle: string;
  crmEmptyDescription: string;
  crmPortalsCms?: CrmPortalsConfigPayload;
}) {
  if (crmInitialData) {
    return (
      <FullBrokerCrmConsole
        crmInitialData={crmInitialData}
        initialFollowUps={initialFollowUps}
        eligibleAgents={eligibleAgents}
        crmHeading={crmHeading}
        crmIntro={crmIntro}
        crmEmptyTitle={crmEmptyTitle}
        crmEmptyDescription={crmEmptyDescription}
        crmPortalsCms={crmPortalsCms}
      />
    );
  }

  return (
    <LegacyBrokerLeadsConsole
      initialData={
        initialData ?? {
          items: [],
          totalCount: 0,
          page: 1,
          pageSize: 20,
          totalPages: 0,
          canAssignLeads: false,
        }
      }
      eligibleAgents={eligibleAgents}
      crmHeading={crmHeading}
      crmIntro={crmIntro}
      crmEmptyTitle={crmEmptyTitle}
      crmEmptyDescription={crmEmptyDescription}
    />
  );
}

function FullBrokerCrmConsole({
  crmInitialData,
  initialFollowUps,
  eligibleAgents,
  crmHeading,
  crmIntro,
  crmEmptyTitle,
  crmEmptyDescription,
  crmPortalsCms,
}: {
  crmInitialData: BrokerCrmLeadsPayload;
  initialFollowUps?: BrokerFollowUpsPayload;
  eligibleAgents: Array<{ userId: string; fullName: string; roleLabel: string }>;
  crmHeading: string;
  crmIntro: string;
  crmEmptyTitle: string;
  crmEmptyDescription: string;
  crmPortalsCms: CrmPortalsConfigPayload;
}) {
  const router = useRouter();
  const [crmData, setCrmData] = React.useState(crmInitialData);
  const [followUps, setFollowUps] = React.useState<BrokerFollowUpsPayload | undefined>(
    initialFollowUps
  );
  const [workspaceTab, setWorkspaceTab] = React.useState<"pipeline" | "followups">("pipeline");
  const [viewMode, setViewMode] = React.useState<"table" | "kanban">("table");

  const [q, setQ] = React.useState("");
  const [status, setStatus] = React.useState("ALL");
  const [priority, setPriority] = React.useState("ALL");
  const [assignedToUserId, setAssignedToUserId] = React.useState("ALL");
  const [followUpFilter, setFollowUpFilter] = React.useState("ALL");
  const [city, setCity] = React.useState("");
  const [page, setPage] = React.useState(1);

  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  async function fetchLeads(overrides?: {
    q?: string;
    status?: string;
    priority?: string;
    assignedToUserId?: string;
    followUpFilter?: string;
    city?: string;
    page?: number;
  }) {
    const nextQ = overrides?.q ?? q;
    const nextStatus = overrides?.status ?? status;
    const nextPriority = overrides?.priority ?? priority;
    const nextAssigned = overrides?.assignedToUserId ?? assignedToUserId;
    const nextFu = overrides?.followUpFilter ?? followUpFilter;
    const nextCity = overrides?.city ?? city;
    const nextPage = overrides?.page ?? page;

    setBusy(true);
    try {
      const params = new URLSearchParams({
        view: "crm",
        page: String(nextPage),
        pageSize: "20",
      });
      if (nextQ.trim()) params.set("q", nextQ.trim());
      if (nextStatus !== "ALL") params.set("status", nextStatus);
      if (nextPriority !== "ALL") params.set("priority", nextPriority);
      if (nextAssigned !== "ALL") params.set("assignedToUserId", nextAssigned);
      if (nextFu !== "ALL") params.set("followUpFilter", nextFu);
      if (nextCity.trim()) params.set("city", nextCity.trim());

      const res = await fetch(`/api/broker/leads?${params.toString()}`, { cache: "no-store" });
      if (res.ok) {
        setCrmData(await res.json());
        setPage(nextPage);
      }
    } finally {
      setBusy(false);
    }
  }

  async function completeFollowUpFromQueue(leadId: string, followUpId: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/broker/leads/${leadId}/follow-ups/${followUpId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "COMPLETE", outcome: "Completed from Follow-Up Queue" }),
      });
      if (!res.ok) {
        const json = await res.json();
        setFeedback({ type: "error", text: json?.error ?? "Unable to complete follow-up." });
        return;
      }
      const freshFu = await fetch("/api/broker/follow-ups", { cache: "no-store" });
      if (freshFu.ok) setFollowUps(await freshFu.json());
      await fetchLeads();
      setFeedback({ type: "success", text: "Follow-up marked completed." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const totalFollowUpsOpen =
    (followUps?.overdue.length ?? 0) +
    (followUps?.today.length ?? 0) +
    (followUps?.upcoming.length ?? 0);

  return (
    <div className="space-y-6">
      {/* Header & Workspace Switcher */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6 lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            {crmData.agencyName ? `${crmData.agencyName} • Lead CRM` : "Broker CRM Workspace"}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-foreground">
            {crmPortalsCms.brokerWelcomeHeading || crmHeading}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {crmPortalsCms.brokerCrmInstructions || crmIntro}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-border bg-surface-muted p-1">
            <button
              type="button"
              onClick={() => setWorkspaceTab("pipeline")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                workspaceTab === "pipeline"
                  ? "bg-primary text-primary-foreground shadow-subtle"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Lead Pipeline ({crmData.totalCount})
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceTab("followups")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                workspaceTab === "followups"
                  ? "bg-primary text-primary-foreground shadow-subtle"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Follow-Ups ({totalFollowUpsOpen})
            </button>
          </div>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="border-border bg-surface shadow-subtle">
          <CardContent className="p-4">
            <p className="text-[11px] font-medium text-muted-foreground">Total Active Scope</p>
            <p className="mt-1 font-display text-2xl font-bold text-foreground">
              {crmData.totalCount}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border bg-surface shadow-subtle">
          <CardContent className="p-4">
            <p className="text-[11px] font-medium text-muted-foreground">Due Today (IST)</p>
            <p className="mt-1 font-display text-2xl font-bold text-accent">
              {crmData.dueSummary.dueToday}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border bg-surface shadow-subtle">
          <CardContent className="p-4">
            <p className="text-[11px] font-medium text-muted-foreground">Overdue Follow-Ups</p>
            <p className="mt-1 font-display text-2xl font-bold text-rose-600 dark:text-rose-400">
              {crmData.dueSummary.overdue}
            </p>
          </CardContent>
        </Card>
        <Card className="border-border bg-surface shadow-subtle">
          <CardContent className="p-4">
            <p className="text-[11px] font-medium text-muted-foreground">Unassigned Queue</p>
            <p className="mt-1 font-display text-2xl font-bold text-foreground">
              {crmData.dueSummary.unassigned}
            </p>
          </CardContent>
        </Card>
      </div>

      {crmData.isViewerStaff ? (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-800 dark:text-amber-300">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>
            Agency Staff View: Personal buyer phone numbers and emails are redacted; lead status changes require Broker/Manager/Agent permissions.
          </span>
        </div>
      ) : null}

      {feedback ? (
        <div
          className={
            feedback.type === "error"
              ? "rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
              : "rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-emerald-200"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      {workspaceTab === "followups" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {(
            [
              { key: "overdue", label: "Overdue Follow-Ups", tone: "text-rose-600 dark:text-rose-400", rows: followUps?.overdue ?? [] },
              { key: "today", label: "Due Today (IST)", tone: "text-accent", rows: followUps?.today ?? [] },
              { key: "upcoming", label: "Upcoming", tone: "text-foreground", rows: followUps?.upcoming ?? [] },
              { key: "completed", label: "Recently Completed", tone: "text-emerald-700 dark:text-emerald-300", rows: followUps?.completed ?? [] },
            ] as const
          ).map((group) => (
            <Card key={group.key} className="border-border bg-surface shadow-subtle">
              <CardHeader className="border-b border-border pb-3">
                <CardTitle className={`font-display text-base ${group.tone}`}>
                  {group.label} ({group.rows.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-border p-0 text-xs">
                {group.rows.length === 0 ? (
                  <p className="p-5 text-muted-foreground">No tasks in this bucket.</p>
                ) : (
                  group.rows.map((item) => (
                    <div key={item.id} className="flex items-start justify-between gap-3 p-4">
                      <div className="min-w-0 space-y-1">
                        <Link
                          href={`/dashboard/broker/leads/${item.leadId}`}
                          className="font-semibold text-foreground hover:text-accent hover:underline"
                        >
                          {item.contactName}
                        </Link>
                        <p className="truncate text-muted-foreground">
                          {item.propertyTitle} {item.propertyRef ? `(${item.propertyRef})` : ""}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Due {formatIst(item.dueAt)} IST · Agent: {item.assignedToName}
                        </p>
                        {item.note ? <p className="text-foreground">{item.note}</p> : null}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {item.status === "PENDING" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => void completeFollowUpFromQueue(item.leadId, item.id)}
                          >
                            Done
                          </Button>
                        ) : null}
                        <Button asChild size="sm" variant="ghost">
                          <Link href={`/dashboard/broker/leads/${item.leadId}`}>Open</Link>
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <>
          {/* Filters Bar */}
          <Card className="border-border bg-surface shadow-subtle">
            <CardContent className="space-y-3 p-4">
              <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
                <div className="relative md:col-span-2">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <input
                    type="search"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void fetchLeads({ q: e.currentTarget.value, page: 1 });
                    }}
                    placeholder="Search buyer, phone, property or ref code..."
                    className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-xs"
                  />
                </div>

                <select
                  aria-label="Filter by lead status"
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    void fetchLeads({ status: e.target.value, page: 1 });
                  }}
                  className="rounded-lg border border-border bg-background px-2.5 py-2 text-xs"
                >
                  <option value="ALL">All Stages</option>
                  {LEAD_PIPELINE_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st.replaceAll("_", " ")} ({crmData.statusCounts[st] ?? 0})
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by priority"
                  value={priority}
                  onChange={(e) => {
                    setPriority(e.target.value);
                    void fetchLeads({ priority: e.target.value, page: 1 });
                  }}
                  className="rounded-lg border border-border bg-background px-2.5 py-2 text-xs"
                >
                  <option value="ALL">All Priorities</option>
                  {LEAD_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by assigned agent"
                  value={assignedToUserId}
                  onChange={(e) => {
                    setAssignedToUserId(e.target.value);
                    void fetchLeads({ assignedToUserId: e.target.value, page: 1 });
                  }}
                  className="rounded-lg border border-border bg-background px-2.5 py-2 text-xs"
                >
                  <option value="ALL">All Agents</option>
                  <option value="__UNASSIGNED__">Unassigned Only</option>
                  {eligibleAgents.map((a) => (
                    <option key={a.userId} value={a.userId}>
                      {a.fullName}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by follow-up window"
                  value={followUpFilter}
                  onChange={(e) => {
                    setFollowUpFilter(e.target.value);
                    void fetchLeads({ followUpFilter: e.target.value, page: 1 });
                  }}
                  className="rounded-lg border border-border bg-background px-2.5 py-2 text-xs"
                >
                  <option value="ALL">Any Follow-Up</option>
                  <option value="OVERDUE">Overdue Follow-Up</option>
                  <option value="DUE_TODAY">Due Today (IST)</option>
                  <option value="UPCOMING">Upcoming Follow-Up</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Filter by city..."
                    className="w-40 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void fetchLeads({ page: 1 })}
                  >
                    {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Apply Filters"}
                  </Button>
                </div>

                {/* Table vs Kanban View Toggle */}
                <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode("table")}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${
                      viewMode === "table"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Table2 className="h-3.5 w-3.5" />
                    Table
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("kanban")}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold ${
                      viewMode === "kanban"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Columns3 className="h-3.5 w-3.5" />
                    Kanban Pipeline
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>

          {crmData.items.length === 0 ? (
            <Card className="border-border bg-surface p-8 text-center shadow-subtle">
              <MessageSquareText className="mx-auto h-10 w-10 text-muted-foreground/60" />
              <h2 className="mt-3 font-display text-lg font-bold text-foreground">
                {crmEmptyTitle}
              </h2>
              <p className="mx-auto mt-1.5 max-w-lg text-sm text-muted-foreground">
                {crmPortalsCms.brokerEmptyDescription || crmEmptyDescription}
              </p>
              <Button asChild size="sm" className="mt-5">
                <Link href="/dashboard/broker/properties">Manage Shared Inventory</Link>
              </Button>
            </Card>
          ) : viewMode === "kanban" ? (
            /* Kanban Pipeline View */
            <div className="flex gap-4 overflow-x-auto pb-4">
              {KANBAN_COLUMNS.map((stage) => {
                const colItems = crmData.items.filter((item) => item.status === stage);
                return (
                  <div
                    key={stage}
                    className="flex min-w-[275px] max-w-[300px] shrink-0 flex-col rounded-2xl border border-border bg-surface-muted/50"
                  >
                    <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
                      <span className="text-xs font-bold uppercase tracking-wide text-foreground">
                        {stage.replaceAll("_", " ")}
                      </span>
                      <Badge variant="outline" className="text-[11px]">
                        {colItems.length}
                      </Badge>
                    </div>
                    <div className="space-y-2.5 p-2.5">
                      {colItems.length === 0 ? (
                        <p className="py-6 text-center text-[11px] text-muted-foreground">
                          No leads in stage
                        </p>
                      ) : (
                        colItems.map((lead) => (
                          <Link
                            key={lead.id}
                            href={`/dashboard/broker/leads/${lead.id}`}
                            className="block rounded-xl border border-border bg-surface p-3 text-xs shadow-subtle transition hover:border-accent"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-semibold text-foreground">{lead.contactName}</p>
                              <Badge className={`border text-[10px] ${priorityBadgeCls(lead.priority)}`}>
                                {lead.priority}
                              </Badge>
                            </div>
                            {lead.property ? (
                              <p className="mt-1 truncate text-[11px] font-medium text-accent">
                                {lead.property.title}
                              </p>
                            ) : null}
                            <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
                              {lead.messagePreview}
                            </p>
                            <div className="mt-2 flex items-center justify-between border-t border-border/60 pt-2 text-[10px] text-muted-foreground">
                              <span>{lead.assignedAgent?.fullName ?? "Unassigned"}</span>
                              {lead.nextFollowUpAt ? (
                                <span className="font-medium text-foreground">
                                  FU: {formatIst(lead.nextFollowUpAt)}
                                </span>
                              ) : null}
                            </div>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Structured Table / Card List View */
            <Card className="overflow-hidden border-border bg-surface shadow-subtle">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border bg-surface-subtle text-[11px] uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Lead / Contact</th>
                      <th className="px-4 py-3">Property</th>
                      <th className="px-4 py-3">Stage &amp; Priority</th>
                      <th className="px-4 py-3">Assigned Agent</th>
                      <th className="px-4 py-3">Next Follow-Up / Visit</th>
                      <th className="px-4 py-3 text-right">CRM Workspace</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {crmData.items.map((lead) => (
                      <tr key={lead.id} className="hover:bg-surface-muted/40">
                        <td className="px-4 py-3.5 align-top">
                          <Link
                            href={`/dashboard/broker/leads/${lead.id}`}
                            className="font-semibold text-foreground hover:text-accent hover:underline"
                          >
                            {lead.contactName}
                          </Link>
                          <div className="mt-1 space-y-0.5 text-[11px] text-muted-foreground">
                            {lead.contactPhone ? (
                              <p className="font-mono text-foreground">{lead.contactPhone}</p>
                            ) : null}
                            {lead.contactEmail ? <p>{lead.contactEmail}</p> : null}
                            <p className="uppercase tracking-wide">
                              {lead.intent.replaceAll("_", " ")} · {lead.preferredContactMethod}
                            </p>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          {lead.property ? (
                            <div>
                              <p className="max-w-[220px] truncate font-medium text-foreground">
                                {lead.property.title}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {lead.property.referenceCode} · {lead.property.city}
                              </p>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <div className="flex flex-wrap gap-1.5">
                            <Badge variant="outline" className="text-[10px]">
                              {lead.status.replaceAll("_", " ")}
                            </Badge>
                            <Badge className={`border text-[10px] ${priorityBadgeCls(lead.priority)}`}>
                              <Flame className="mr-0.5 h-2.5 w-2.5" />
                              {lead.priority}
                            </Badge>
                          </div>
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {lead.counts.notes} notes · {lead.counts.followUps} follow-ups
                          </p>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          {lead.assignedAgent ? (
                            <span className="inline-flex items-center gap-1 font-medium text-foreground">
                              <Users className="h-3.5 w-3.5 text-accent" />
                              {lead.assignedAgent.fullName}
                            </span>
                          ) : (
                            <Badge variant="outline" className="text-[10px]">
                              Unassigned
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <div className="space-y-1 text-[11px]">
                            {lead.nextFollowUpAt ? (
                              <p className="inline-flex items-center gap-1 font-medium text-foreground">
                                <Clock className="h-3 w-3 text-accent" />
                                {formatIst(lead.nextFollowUpAt)} IST
                              </p>
                            ) : (
                              <p className="text-muted-foreground">No pending follow-up</p>
                            )}
                            {lead.nextVisit ? (
                              <p className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                                <CalendarClock className="h-3 w-3" />
                                Visit {lead.nextVisit.status.replaceAll("_", " ")}
                              </p>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right align-top">
                          <Button asChild size="sm" variant="outline" className="gap-1">
                            <Link href={`/dashboard/broker/leads/${lead.id}`}>
                              Open CRM
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {crmData.totalPages > 1 ? (
                <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs">
                  <span className="text-muted-foreground">
                    Page {crmData.page} of {crmData.totalPages} ({crmData.totalCount} total leads)
                  </span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy || crmData.page <= 1}
                      onClick={() => void fetchLeads({ page: crmData.page - 1 })}
                    >
                      Previous
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy || crmData.page >= crmData.totalPages}
                      onClick={() => void fetchLeads({ page: crmData.page + 1 })}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              ) : null}
            </Card>
          )}
        </>
      )}
    </div>
  );
}

/* Preserved lightweight adapter for Prompt 12 isolated unit/UI test calls */
function LegacyBrokerLeadsConsole({
  initialData,
  eligibleAgents,
  crmHeading,
  crmIntro,
  crmEmptyTitle,
  crmEmptyDescription,
}: {
  initialData: {
    items: BrokerLeadItemDto[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
    canAssignLeads: boolean;
  };
  eligibleAgents: Array<{ userId: string; fullName: string; roleLabel: string }>;
  crmHeading: string;
  crmIntro: string;
  crmEmptyTitle: string;
  crmEmptyDescription: string;
}) {
  const router = useRouter();
  const [data, setData] = React.useState(initialData);
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [selectedId, setSelectedId] = React.useState<string | null>(
    initialData.items[0]?.id ?? null
  );
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function reload(nextStatus = statusFilter) {
    setBusy(true);
    try {
      const res = await fetch(
        `/api/broker/leads?status=${encodeURIComponent(nextStatus)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const body = await res.json();
        setData(body);
        setSelectedId(body.items[0]?.id ?? null);
      }
    } finally {
      setBusy(false);
    }
  }

  async function assignSelectedLead(enquiryId: string, assignedToUserId: string | null) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/broker/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enquiryId, assignedToUserId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: json?.error ?? "Unable to assign lead." });
        return;
      }
      setFeedback({ type: "success", text: "Lead assignment updated." });
      await reload(statusFilter);
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Network error assigning lead." });
    } finally {
      setBusy(false);
    }
  }

  const selected = data.items.find((item) => item.id === selectedId) ?? data.items[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
          Agency CRM &amp; Pipeline
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-foreground">{crmHeading}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{crmIntro}</p>
      </div>

      {!data.canAssignLeads ? (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-800 dark:text-amber-300">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>
            Showing enquiries scoped cleanly to your personal listings and assigned leads.
          </span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-3 shadow-subtle">
        <button
          type="button"
          onClick={() => {
            setStatusFilter("ALL");
            void reload("ALL");
          }}
          className={
            statusFilter === "ALL"
              ? "rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground"
              : "rounded-lg px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
          }
        >
          All Leads
        </button>
        {LEGACY_PIPELINE.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => {
              setStatusFilter(st);
              void reload(st);
            }}
            className={
              statusFilter === st
                ? "rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground"
                : "rounded-lg px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
            }
          >
            {st.replaceAll("_", " ")}
          </button>
        ))}
        {busy ? <Loader2 className="ml-auto h-4 w-4 animate-spin text-muted-foreground" /> : null}
      </div>

      {feedback ? (
        <div
          className={
            feedback.type === "error"
              ? "rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive"
              : "flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-300"
          }
        >
          {feedback.type === "success" ? <CheckCircle2 className="h-4 w-4" /> : null}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {data.items.length === 0 ? (
        <Card className="border-border bg-surface p-8 text-center shadow-subtle">
          <MessageSquareText className="mx-auto h-10 w-10 text-muted-foreground/60" />
          <h2 className="mt-3 font-display text-lg font-bold text-foreground">{crmEmptyTitle}</h2>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-muted-foreground">
            {crmEmptyDescription}
          </p>
          <div className="mt-5">
            <Button asChild variant="accent">
              <Link href="/dashboard/broker/properties">Manage Shared Inventory</Link>
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Card className="border-border bg-surface shadow-subtle">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="font-display text-base">
                Scoped Enquiries ({data.totalCount})
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {data.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={
                    selected?.id === item.id
                      ? "block w-full bg-accent-subtle/60 p-4 text-left"
                      : "block w-full p-4 text-left hover:bg-surface-muted/40"
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{item.senderDisplayName}</span>
                    <div className="flex items-center gap-1.5">
                      {item.assignedToName ? (
                        <Badge variant="accent" className="text-[10px]">
                          {item.assignedToName}
                        </Badge>
                      ) : null}
                      <Badge variant="outline" className="text-[10px]">
                        {item.status.replaceAll("_", " ")}
                      </Badge>
                    </div>
                  </div>
                  {item.propertyTitle ? (
                    <p className="mt-1 truncate text-xs font-medium text-accent">
                      {item.propertyTitle}
                    </p>
                  ) : null}
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.message}</p>
                </button>
              ))}
            </CardContent>
          </Card>

          {selected ? (
            <Card className="h-fit border-border bg-surface shadow-card">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="font-display text-lg">{selected.senderDisplayName}</CardTitle>
                  <Badge variant="secondary">{selected.intent}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Source: {selected.source} · {formatIst(selected.createdAt)} IST
                </p>
              </CardHeader>
              <CardContent className="space-y-4 p-5 text-sm">
                <div className="rounded-xl border border-border bg-background/50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Requirement Summary
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-foreground">{selected.message}</p>
                </div>

                {selected.senderContactSummary ? (
                  <div className="flex items-center gap-2 rounded-xl border border-border bg-background/50 px-4 py-3 text-xs">
                    {selected.senderContactSummary.includes("@") ? (
                      <Mail className="h-4 w-4 text-accent" />
                    ) : (
                      <Phone className="h-4 w-4 text-accent" />
                    )}
                    <span className="font-medium text-foreground">{selected.senderContactSummary}</span>
                  </div>
                ) : null}

                {data.canAssignLeads ? (
                  <div className="rounded-xl border border-border bg-background/50 p-4 text-xs">
                    <p className="font-semibold text-foreground">Lead Owner Assignment</p>
                    <select
                      value={selected.assignedToUserId ?? ""}
                      disabled={busy}
                      onChange={(e) =>
                        void assignSelectedLead(selected.id, e.target.value || null)
                      }
                      className="mt-2 h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs"
                    >
                      <option value="">Unassigned (Agency Queue)</option>
                      {eligibleAgents.map((agent) => (
                        <option key={agent.userId} value={agent.userId}>
                          {agent.fullName} ({agent.roleLabel})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                {selected.propertyId ? (
                  <div className="flex items-center justify-between rounded-xl border border-border bg-background/50 p-3.5 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <Building2 className="h-4 w-4 shrink-0 text-accent" />
                      <span className="truncate font-semibold text-foreground">
                        {selected.propertyTitle}
                      </span>
                    </div>
                    <Link
                      href={`/dashboard/broker/properties/${selected.propertyId}`}
                      className="ml-2 shrink-0 font-semibold text-accent hover:underline"
                    >
                      Open Listing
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
