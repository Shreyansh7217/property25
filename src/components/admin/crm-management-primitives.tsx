"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRightLeft,
  CalendarClock,
  Inbox,
  Lock,
  MessageSquareText,
  Settings2,
  Sparkles,
  Target,
  UserCheck,
  UsersRound,
} from "lucide-react";
import { AdminFamilyStatusBadge } from "@/components/admin/admin-enterprise-primitives";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { showActiveTab } from "@/components/admin/show-active-tab";
import { cn } from "@/lib/utils/cn";
import { formatSafeIndianPrice } from "@/components/admin/property-management-primitives";
import { LEAD_PIPELINE_STATUSES, type LeadStatusValue } from "@/validations/crm";
import { formatCodeWords } from "@/lib/property/listing-words";

export type CrmSubnavSection =
  | "leads"
  | "enquiries"
  | "visits"
  | "captured"
  | "early-access"
  | "settings";

const CRM_SUBNAV_ITEMS: Array<{
  id: CrmSubnavSection;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "leads", label: "Central CRM & Leads", href: "/admin/leads", icon: Target },
  { id: "enquiries", label: "Property Enquiries", href: "/admin/enquiries", icon: MessageSquareText },
  { id: "visits", label: "Site Visits", href: "/admin/site-visits", icon: CalendarClock },
  { id: "captured", label: "Potential Leads", href: "/admin/leads/captured", icon: UsersRound },
  { id: "early-access", label: "₹25 Campaign Leads", href: "/admin/leads/early-access", icon: Sparkles },
  { id: "settings", label: "CRM Settings", href: "/admin/crm/settings", icon: Settings2 },
];

export function AdminCrmSubnav({
  active,
  newBadgeCount,
}: {
  active?: CrmSubnavSection;
  newBadgeCount?: number;
}) {
  return (
    <nav
      ref={showActiveTab}
      aria-label="Central CRM operations navigation"
      className="flex items-center justify-between gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible rounded-xl border border-p25-neutral-200 bg-surface px-2.5 py-2 shadow-subtle"
    >
      <div className="flex items-center gap-1 sm:flex-wrap">
        {CRM_SUBNAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isCurrent = item.id === active;
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isCurrent ? "page" : undefined}
              className={cn(
                "inline-flex shrink-0 h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isCurrent
                  ? "bg-burgundy-700 text-white shadow-subtle"
                  : "text-slate-blue-700 hover:bg-ivory-100 hover:text-p25-neutral-900"
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
              {item.id === "enquiries" && typeof newBadgeCount === "number" && newBadgeCount > 0 ? (
                <span
                  className={cn(
                    "ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums",
                    isCurrent ? "bg-white/20 text-white" : "bg-amber-100 text-amber-900"
                  )}
                >
                  {newBadgeCount}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function getLeadInitials(name: string): string {
  const parts = (name || "L").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "L";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function formatCrmIstDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return String(iso).slice(0, 16);
  }
}

/**
 * A request shows the day and the time slot the buyer asked for. Once the advertiser has set the
 * time, that time comes first and the slot is named as what was asked for.
 */
export function formatCrmVisitTime(
  iso: string,
  requestedWindow: string | null | undefined,
  status: string
): string {
  const exact = `${formatCrmIstDateTime(iso)} IST`;
  if (!requestedWindow) return exact;
  if (status !== "REQUESTED") return `${exact} · Asked for ${requestedWindow}`;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return requestedWindow;
  const day = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
  return `${day}, ${requestedWindow}`;
}

export function formatResponseSpeed(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes)) {
    return "No data";
  }
  if (minutes < 60) return `${Math.max(1, Math.round(minutes))}m`;
  const hrs = Math.floor(minutes / 60);
  const rem = Math.round(minutes % 60);
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

export function LeadIdentityCell({
  buyerName,
  contactSubtitle,
  secondaryContact,
  priority,
  leadId,
}: {
  buyerName: string;
  contactSubtitle: string;
  secondaryContact?: string | null;
  priority?: string | null;
  leadId?: string | null;
}) {
  const prio = (priority ?? "").toUpperCase();
  const prioClasses =
    prio === "HOT"
      ? "border-rose-200 bg-rose-50 text-rose-800"
      : prio === "WARM"
        ? "border-amber-200 bg-amber-50 text-amber-900"
        : "border-p25-neutral-200 bg-ivory-50 text-slate-blue-700";

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-burgundy-200 bg-ivory-100 text-[11px] font-bold text-burgundy-700"
      >
        {getLeadInitials(buyerName)}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-xs font-semibold text-p25-neutral-900">{buyerName}</p>
          {prio ? (
            <span
              className={cn(
                "shrink-0 rounded border px-1.5 py-0.5 text-[9.5px] font-bold uppercase leading-none",
                prioClasses
              )}
            >
              {prio}
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 truncate font-mono text-[11px] text-slate-blue-700">
          {contactSubtitle}
        </p>
        {secondaryContact ? (
          <p className="truncate text-[11px] text-slate-blue-700">{secondaryContact}</p>
        ) : null}
        {leadId ? (
          <p className="mt-0.5 truncate font-mono text-[10px] text-slate-blue-600">
            ID: {leadId}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export interface EligibleAgentOption {
  id: string;
  fullName: string;
  role: string;
  assignedCount: number;
}

export function LeadAssignmentDialog({
  open,
  onOpenChange,
  leadSummary,
  eligibleAgents,
  busy = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadSummary: {
    enquiryId: string;
    buyerName: string;
    propertyTitle: string;
    currentAgentId: string | null;
    currentAgentName: string | null;
  } | null;
  eligibleAgents: EligibleAgentOption[];
  busy?: boolean;
  onConfirm: (assignedAgentId: string | null, note: string) => void;
}) {
  const [selectedAgentId, setSelectedAgentId] = React.useState<string>("");
  const [note, setNote] = React.useState("");

  React.useEffect(() => {
    if (open && leadSummary) {
      setSelectedAgentId(leadSummary.currentAgentId ?? "");
      setNote("");
    }
  }, [open, leadSummary]);

  if (!leadSummary) return null;

  const isReassignment = Boolean(
    leadSummary.currentAgentId && leadSummary.currentAgentId !== (selectedAgentId || null)
  );
  const needsReason = isReassignment && note.trim().length < 5;
  const unchanged = (selectedAgentId || null) === leadSummary.currentAgentId;
  const selectedAgent = eligibleAgents.find((a) => a.id === selectedAgentId) ?? null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="lead-assignment-dialog"
        className="max-w-lg border-p25-neutral-200 bg-surface"
      >
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-bold text-p25-neutral-900">
            {leadSummary.currentAgentName ? "Reassign Lead Representative" : "Assign Lead Representative"}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-slate-blue-700">
            Assign only to an active, authorized Property25 broker or operations representative. Previous assignment history is always preserved.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1 text-xs">
          <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/70 p-3.5">
            <p className="font-semibold text-p25-neutral-900">{leadSummary.buyerName}</p>
            <p className="mt-0.5 text-slate-blue-700">{leadSummary.propertyTitle}</p>
            <p className="mt-1.5 text-[11px] text-slate-blue-700">
              Current assignee:{" "}
              <strong className="text-p25-neutral-900">
                {leadSummary.currentAgentName ?? "Unassigned"}
              </strong>
            </p>
          </div>

          <label className="block space-y-1.5 font-semibold text-p25-neutral-900">
            <span>Select Eligible Representative</span>
            <select
              aria-label="Select eligible broker or staff representative"
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
              className="h-10 w-full rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs font-medium text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-ring/20"
            >
              <option value="">Unassigned (clear current assignee)</option>
              {eligibleAgents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.fullName} ({formatCodeWords(agent.role)}) — {agent.assignedCount} active leads
                </option>
              ))}
            </select>
            {eligibleAgents.length === 0 ? (
              <p className="font-normal text-amber-800">
                No active eligible brokers or staff representatives found in the directory.
              </p>
            ) : null}
          </label>

          <label className="block space-y-1.5 font-semibold text-p25-neutral-900">
            <span>
              Assignment Note{" "}
              <span className="font-normal text-slate-blue-700">
                {isReassignment ? "(required, min 5 chars for reassignment)" : "(optional)"}
              </span>
            </span>
            <textarea
              rows={2}
              maxLength={400}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Document locality match, capacity reason, or escalation context..."
              className="w-full rounded-xl border border-p25-neutral-200 bg-surface px-3 py-2 text-xs text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-ring/20"
            />
          </label>

          <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50 p-3 text-[11px] leading-relaxed text-slate-blue-700">
            {selectedAgent ? (
              <>
                <strong className="text-p25-neutral-900">Access Effect:</strong>{" "}
                {selectedAgent.fullName} will gain synchronized lead visibility inside their workspace according to Property25 multi-tenant rules, and this action will be logged in AuditLog.
              </>
            ) : (
              <>
                <strong className="text-p25-neutral-900">Access Effect:</strong> Clearing the assignee returns this lead to the Unassigned queue while preserving historical assignment records.
              </>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={busy || unchanged || needsReason}
            onClick={() => onConfirm(selectedAgentId || null, note.trim())}
            className="gap-1.5 bg-burgundy-700 text-white hover:bg-burgundy-800"
          >
            <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{busy ? "Assigning..." : isReassignment ? "Confirm Reassignment" : "Confirm Assignment"}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const PIPELINE_STAGE_GROUPS: Array<{
  id: string;
  label: string;
  statuses: LeadStatusValue[];
  targetStatus: LeadStatusValue;
  dotClass: string;
}> = [
  { id: "new", label: "New Leads", statuses: ["NEW"], targetStatus: "NEW", dotClass: "bg-amber-600" },
  {
    id: "contacted",
    label: "Contacted",
    statuses: ["CONTACTED"],
    targetStatus: "CONTACTED",
    dotClass: "bg-slate-blue-700",
  },
  {
    id: "qualified",
    label: "Qualified / Interested",
    statuses: ["QUALIFIED", "INTERESTED"],
    targetStatus: "QUALIFIED",
    dotClass: "bg-burgundy-700",
  },
  {
    id: "visit",
    label: "Site Visit",
    statuses: ["SITE_VISIT_SCHEDULED", "SITE_VISIT_COMPLETED"],
    targetStatus: "SITE_VISIT_SCHEDULED",
    dotClass: "bg-emerald-600",
  },
  {
    id: "negotiation",
    label: "Negotiation",
    statuses: ["NEGOTIATION"],
    targetStatus: "NEGOTIATION",
    dotClass: "bg-burgundy-800",
  },
  {
    id: "closed",
    label: "Closed (Won / Lost)",
    statuses: ["CLOSED_WON", "CLOSED_LOST", "NOT_INTERESTED", "SPAM"],
    targetStatus: "CLOSED_WON",
    dotClass: "bg-p25-neutral-600",
  },
];

export interface PipelineBoardLeadCard {
  id: string;
  leadId: string | null;
  buyerName: string;
  propertyTitle: string;
  propertyPrice?: number | null;
  preferredLocality?: string | null;
  budgetNote?: string | null;
  status: string;
  leadPriority: string;
  assignedAgentName: string | null;
  nextFollowUpAt?: string | null;
  createdAt: string;
}

export function LeadPipelineBoard({
  items,
  busyEnquiryId,
  onInspect,
  onMoveStage,
}: {
  items: PipelineBoardLeadCard[];
  busyEnquiryId?: string | null;
  onInspect: (enquiryId: string) => void;
  onMoveStage: (enquiryId: string, nextStatus: LeadStatusValue) => void;
}) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-p25-neutral-300 bg-ivory-50/50 px-6 py-12 text-center">
        <Inbox className="h-6 w-6 text-slate-blue-600" aria-hidden="true" />
        <p className="mt-2.5 text-sm font-bold text-p25-neutral-900">
          No leads in the current pipeline view
        </p>
        <p className="mt-1 max-w-md text-xs text-slate-blue-700">
          Adjust active filters or wait for new inbound buyer and tenant enquiries to populate pipeline stages.
        </p>
      </div>
    );
  }

  return (
    <div
      data-testid="admin-lead-pipeline-board"
      className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6"
    >
      {PIPELINE_STAGE_GROUPS.map((group) => {
        const cards = items.filter((item) =>
          group.statuses.includes(item.status as LeadStatusValue)
        );
        return (
          <section
            key={group.id}
            aria-label={`${group.label} pipeline column`}
            className="flex min-w-0 flex-col rounded-xl border border-p25-neutral-200 bg-ivory-50/60"
          >
            <header className="flex items-center justify-between gap-2 border-b border-p25-neutral-200 bg-surface px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <span className={cn("h-2 w-2 shrink-0 rounded-full", group.dotClass)} />
                <h3 className="truncate text-xs font-bold text-p25-neutral-900">{group.label}</h3>
              </div>
              <span className="rounded-full bg-ivory-100 px-2 py-0.5 text-[10.5px] font-bold text-burgundy-700 tabular-nums">
                {cards.length}
              </span>
            </header>

            <div className="flex-1 space-y-2.5 p-2.5">
              {cards.length === 0 ? (
                <p className="py-6 text-center text-[11px] text-slate-blue-600">No leads</p>
              ) : (
                cards.map((card) => (
                  <article
                    key={card.id}
                    className="space-y-2 rounded-xl border border-p25-neutral-200 bg-surface p-3 shadow-subtle transition hover:border-burgundy-300"
                  >
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => onInspect(card.id)}
                        className="block w-full text-left text-xs font-bold text-p25-neutral-900 hover:text-burgundy-700"
                      >
                        <span className="line-clamp-1">{card.buyerName}</span>
                      </button>
                      <AdminFamilyStatusBadge
                        status={card.status}
                        family="lead"
                        className="px-1.5 py-0 text-[9.5px]"
                      />
                    </div>

                    <p className="line-clamp-2 text-[11px] text-slate-blue-700">
                      {card.propertyTitle}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-1 text-[10.5px] text-slate-blue-700">
                      <span className="font-semibold text-p25-neutral-900">
                        {card.budgetNote ||
                          (card.propertyPrice ? formatSafeIndianPrice(card.propertyPrice) : "Budget open")}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <UserCheck className="h-3 w-3 text-slate-blue-600" aria-hidden="true" />
                        <span className="max-w-[96px] truncate">
                          {card.assignedAgentName ?? "Unassigned"}
                        </span>
                      </span>
                    </div>

                    <div className="border-t border-p25-neutral-100 pt-2">
                      <label className="sr-only" htmlFor={`move-stage-${card.id}`}>
                        Move {card.buyerName} to pipeline stage
                      </label>
                      <select
                        id={`move-stage-${card.id}`}
                        value={card.status}
                        disabled={busyEnquiryId === card.id}
                        onChange={(e) =>
                          onMoveStage(card.id, e.target.value as LeadStatusValue)
                        }
                        className="h-7 w-full rounded-md border border-p25-neutral-200 bg-ivory-50/70 px-2 text-[11px] font-medium text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
                      >
                        {LEAD_PIPELINE_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            Stage: {formatCodeWords(st)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function LeadStatusDistributionChart({
  distribution,
  totalLeads,
}: {
  distribution: Record<string, number>;
  totalLeads: number;
}) {
  const entries = LEAD_PIPELINE_STATUSES.map((st) => ({
    status: st,
    count: distribution[st] ?? 0,
  })).filter((e) => e.count > 0);

  if (entries.length === 0 || totalLeads <= 0) {
    return (
      <p className="rounded-xl border border-dashed border-p25-neutral-300 bg-ivory-50/50 p-6 text-center text-xs text-slate-blue-700">
        No lead status distribution records available for the selected time range.
      </p>
    );
  }

  return (
    <div data-testid="lead-status-distribution-chart" className="space-y-2.5">
      {entries.map((entry) => {
        const pct = Math.round((entry.count / totalLeads) * 100);
        const barColor =
          entry.status === "CLOSED_WON"
            ? "bg-emerald-600"
            : entry.status === "NEW"
              ? "bg-amber-500"
              : entry.status === "CLOSED_LOST" || entry.status === "SPAM"
                ? "bg-rose-500"
                : "bg-burgundy-700";

        return (
          <div key={entry.status} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-p25-neutral-900">
                {formatCodeWords(entry.status)}
              </span>
              <span className="font-mono text-[11px] text-slate-blue-700 tabular-nums">
                {entry.count.toLocaleString("en-IN")} ({pct}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-p25-neutral-100">
              <div
                className={cn("h-full rounded-full transition-all", barColor)}
                style={{ width: `${Math.max(4, pct)}%` }}
              />
            </div>
          </div>
        );
      })}
      <p className="pt-1 text-[10.5px] text-slate-blue-700">
        Shows current pipeline status distribution across {totalLeads.toLocaleString("en-IN")} recorded leads. It shows where leads are now, not how they moved.
      </p>
    </div>
  );
}

export function LeadSourceBreakdownTable({
  rows,
}: {
  rows: Array<{
    source: string;
    total: number;
    assigned: number;
    qualified: number;
    converted: number;
  }>;
}) {
  if (rows.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-p25-neutral-300 bg-ivory-50/50 p-6 text-center text-xs text-slate-blue-700">
        No acquisition source records available for this window.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-p25-neutral-200">
      <table role="table" className="p25-card-table w-full min-w-[420px] border-collapse text-left text-xs">
        <thead className="border-b border-p25-neutral-200 bg-ivory-50 text-[10px] uppercase tracking-wider text-slate-blue-700">
          <tr>
            <th className="px-2.5 py-2.5 font-semibold">Source</th>
            <th className="px-2 py-2.5 text-right font-semibold">Total</th>
            <th className="px-2 py-2.5 text-right font-semibold">Asgn.</th>
            <th className="px-2 py-2.5 text-right font-semibold">Qual.</th>
            <th className="px-2 py-2.5 text-right font-semibold">Won</th>
            <th className="px-2.5 py-2.5 text-right font-semibold">Conv. %</th>
          </tr>
        </thead>
        <tbody role="rowgroup" className="divide-y divide-p25-neutral-200 bg-surface">
          {rows.map((r) => {
            const convPct =
              r.total > 0 ? `${((r.converted / r.total) * 100).toFixed(1)}%` : "—";
            return (
              <tr role="row" key={r.source} className="hover:bg-ivory-50/60">
                <td role="cell" className="px-2.5 py-2.5 font-semibold text-p25-neutral-900">
                  {formatCodeWords(r.source)}
                </td>
                <td role="cell" data-label="Total" className="px-2 py-2.5 text-right tabular-nums text-p25-neutral-900">
                  {r.total.toLocaleString("en-IN")}
                </td>
                <td role="cell" data-label="Asgn." className="px-2 py-2.5 text-right tabular-nums text-slate-blue-700">
                  {r.assigned.toLocaleString("en-IN")}
                </td>
                <td role="cell" data-label="Qual." className="px-2 py-2.5 text-right tabular-nums text-slate-blue-700">
                  {r.qualified.toLocaleString("en-IN")}
                </td>
                <td role="cell" data-label="Won" className="px-2 py-2.5 text-right font-semibold tabular-nums text-emerald-800">
                  {r.converted.toLocaleString("en-IN")}
                </td>
                <td role="cell" data-label="Conv. %" className="px-2.5 py-2.5 text-right font-mono tabular-nums text-p25-neutral-900">
                  {convPct}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const LOCKED_CRM_CAPABILITIES = [
  "AI Lead Scoring & Intent Prediction",
  "Automated Round-Robin Broker Distribution",
  "WhatsApp & Email Drip Sequences",
  "Cloud Telephony & Call Transcription",
  "Automated Cross-Channel Deduplication",
  "Predictive Sales Forecasting & SLA Rules",
] as const;

export function LockedCrmCapabilitiesCard() {
  return (
    <div className="rounded-xl border border-dashed border-p25-neutral-300 bg-ivory-50/60 p-4">
      <div className="flex items-center gap-2 text-xs font-bold text-burgundy-700">
        <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Planned Advanced CRM Capabilities (Locked · Coming Soon)</span>
      </div>
      <p className="mt-1 text-[11.5px] leading-relaxed text-slate-blue-700">
        Managed centrally via the Property25 Super Admin Feature Registry. Unavailable automation modules remain intentionally locked and are never simulated.
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {LOCKED_CRM_CAPABILITIES.map((cap) => (
          <span
            key={cap}
            className="inline-flex items-center gap-1 rounded-full border border-p25-neutral-200 bg-surface px-2.5 py-0.5 text-[10.5px] font-semibold text-slate-blue-700"
          >
            <Lock className="h-2.5 w-2.5 text-burgundy-700" aria-hidden="true" />
            <span>{cap}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
