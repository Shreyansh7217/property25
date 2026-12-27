"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  ArrowRightLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  GripVertical,
  Loader2,
  Lock,
  MapPin,
  MoreHorizontal,
  ShieldAlert,
  UserCheck,
  XCircle,
} from "lucide-react";
import {
  LeadPriorityBadge,
  LeadSourceBadge,
  formatCrmTimestampIst,
  formatLeadStageLabel,
  formatPropertyAskingPrice,
} from "@/components/broker/broker-crm-primitives";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { classifyFollowUpTemporalState } from "@/lib/crm/ist-calendar";
import { VISIT_STATUS_LABELS, visitGroup } from "@/lib/broker/visit-actions";
import { cn } from "@/lib/utils/cn";
import {
  ALLOWED_LEAD_STATUS_TRANSITIONS,
  isCloseReasonRequired,
  type LeadStatusValue,
} from "@/validations/crm";

export interface KanbanLeadItem {
  id: string;
  enquiryId: string;
  contactName: string;
  contactEmail: string | null;
  contactPhone: string | null;
  intent: string;
  preferredContactMethod: string;
  preferredCallbackTime: string | null;
  messagePreview: string;
  status: LeadStatusValue;
  priority: string;
  source: string;
  version: number;
  nextFollowUpAt: string | null;
  lastActivityAt: string;
  createdAt: string;
  assignedAgent: { id: string; fullName: string } | null;
  property: {
    id: string;
    slug: string;
    referenceCode: string;
    title: string;
    price: number;
    priceFrequency: string | null;
    city: string;
    locality: string;
  } | null;
  nextVisit: {
    id: string;
    status: string;
    scheduledAt: string;
  } | null;
  counts: {
    notes: number;
    followUps: number;
    siteVisits: number;
  };
}

export const KANBAN_PRIMARY_STAGES: readonly LeadStatusValue[] = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "INTERESTED",
  "SITE_VISIT_SCHEDULED",
  "SITE_VISIT_COMPLETED",
  "NEGOTIATION",
  "CLOSED_WON",
] as const;

export const KANBAN_CLOSED_STAGES: readonly LeadStatusValue[] = [
  "CLOSED_LOST",
  "NOT_INTERESTED",
  "SPAM",
] as const;

function getStageAccentDot(stage: LeadStatusValue): string {
  switch (stage) {
    case "NEW":
      return "bg-primary";
    case "CONTACTED":
    case "QUALIFIED":
      return "bg-slate-blue-700";
    case "INTERESTED":
      return "bg-accent";
    case "SITE_VISIT_SCHEDULED":
    case "SITE_VISIT_COMPLETED":
      return "bg-warning";
    case "NEGOTIATION":
      return "bg-primary/80";
    case "CLOSED_WON":
      return "bg-success";
    case "CLOSED_LOST":
    case "NOT_INTERESTED":
    case "SPAM":
      return "bg-muted-foreground";
  }
}

export function LeadFollowUpIndicator({
  nextFollowUpAt,
  nextVisit,
}: {
  nextFollowUpAt: string | null;
  nextVisit: { status: string; scheduledAt: string } | null;
}) {
  const state = classifyFollowUpTemporalState(nextFollowUpAt, "PENDING");

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
      {state === "OVERDUE" && nextFollowUpAt ? (
        <span
          suppressHydrationWarning
          className="inline-flex items-center gap-1 rounded-md border border-destructive/30 bg-destructive/10 px-2 py-0.5 font-semibold tabular-nums text-destructive"
        >
          <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>Overdue · {formatCrmTimestampIst(nextFollowUpAt)}</span>
        </span>
      ) : state === "TODAY" && nextFollowUpAt ? (
        <span
          suppressHydrationWarning
          className="inline-flex items-center gap-1 rounded-md border border-primary/25 bg-primary-subtle px-2 py-0.5 font-semibold tabular-nums text-primary"
        >
          <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>Today · {formatCrmTimestampIst(nextFollowUpAt)}</span>
        </span>
      ) : state === "UPCOMING" && nextFollowUpAt ? (
        <span
          suppressHydrationWarning
          className="inline-flex items-center gap-1 rounded-md border border-border bg-warm/70 px-2 py-0.5 font-medium tabular-nums text-foreground"
        >
          <Clock className="h-3 w-3 shrink-0 text-slate-blue-700" aria-hidden="true" />
          <span>{formatCrmTimestampIst(nextFollowUpAt)}</span>
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-md border border-dashed border-border px-2 py-0.5 font-medium text-muted-foreground">
          <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>No follow-up</span>
        </span>
      )}

      {nextVisit ? (
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium",
            visitGroup(nextVisit.status) === "AWAITING"
              ? "border-warning/30 bg-warning/10 text-warning"
              : visitGroup(nextVisit.status) === "CLOSED"
                ? "border-border bg-surface-muted text-muted-foreground"
                : "border-success/25 bg-success/10 text-success"
          )}
        >
          <CalendarClock className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>Visit: {VISIT_STATUS_LABELS[nextVisit.status] ?? nextVisit.status.replaceAll("_", " ").toLowerCase()}</span>
        </span>
      ) : null}
    </div>
  );
}

export function PipelineSkeleton({ columns = 5 }: { columns?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading sales pipeline board"
      className="flex gap-3.5 overflow-x-auto pb-4"
    >
      {Array.from({ length: columns }, (_, colIdx) => (
        <div
          key={colIdx}
          className="flex w-[296px] shrink-0 flex-col rounded-xl border border-border bg-warm/50 p-2.5"
        >
          <div className="mb-2.5 flex items-center justify-between px-1.5 py-1">
            <div className="h-3.5 w-28 rounded bg-surface-muted motion-safe:animate-pulse" />
            <div className="h-5 w-8 rounded-full bg-surface-muted motion-safe:animate-pulse" />
          </div>
          <div className="space-y-2.5">
            {Array.from({ length: colIdx % 2 === 0 ? 3 : 2 }, (_, cardIdx) => (
              <div
                key={cardIdx}
                className="space-y-2.5 rounded-[10px] border border-border bg-surface p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="h-4 w-32 rounded bg-surface-muted motion-safe:animate-pulse" />
                  <div className="h-4 w-10 rounded-full bg-surface-muted motion-safe:animate-pulse" />
                </div>
                <div className="h-3.5 w-44 rounded bg-surface-muted motion-safe:animate-pulse" />
                <div className="h-3 w-28 rounded bg-surface-muted motion-safe:animate-pulse" />
                <div className="h-5 w-32 rounded bg-surface-muted motion-safe:animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export interface BrokerKanbanBoardProps {
  items: KanbanLeadItem[];
  statusCounts: Record<string, number>;
  isViewerStaff: boolean;
  isMobileViewport: boolean;
  pendingLeadIds: ReadonlySet<string>;
  onOpenLead: (leadId: string) => void;
  onRequestStageMove: (
    lead: KanbanLeadItem,
    targetStage: LeadStatusValue,
    reason?: string | null
  ) => Promise<void>;
  onScheduleFollowUp?: (lead: KanbanLeadItem) => void;
}

export function BrokerKanbanBoard({
  items,
  statusCounts,
  isViewerStaff,
  isMobileViewport,
  pendingLeadIds,
  onOpenLead,
  onRequestStageMove,
  onScheduleFollowUp,
}: BrokerKanbanBoardProps) {
  const [showClosedStages, setShowClosedStages] = React.useState(false);
  const [draggedLeadId, setDraggedLeadId] = React.useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = React.useState<LeadStatusValue | null>(null);
  const [invalidDropNotice, setInvalidDropNotice] = React.useState<string | null>(null);

  // Close-reason dialog state (required for CLOSED_LOST, NOT_INTERESTED, SPAM)
  const [reasonPrompt, setReasonPrompt] = React.useState<{
    lead: KanbanLeadItem;
    targetStage: LeadStatusValue;
  } | null>(null);
  const [reasonText, setReasonText] = React.useState("");
  const [reasonSubmitting, setReasonSubmitting] = React.useState(false);

  // Mobile selected stage tab
  const [mobileStage, setMobileStage] = React.useState<LeadStatusValue>("NEW");

  const draggedLead = React.useMemo(
    () => items.find((item) => item.id === draggedLeadId) ?? null,
    [items, draggedLeadId]
  );

  // Allow Escape key to cancel active drag cleanly
  React.useEffect(() => {
    if (!draggedLeadId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDraggedLeadId(null);
        setDragOverStage(null);
        setInvalidDropNotice(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [draggedLeadId]);

  const visibleStages = React.useMemo<readonly LeadStatusValue[]>(
    () =>
      showClosedStages
        ? [...KANBAN_PRIMARY_STAGES, ...KANBAN_CLOSED_STAGES]
        : KANBAN_PRIMARY_STAGES,
    [showClosedStages]
  );

  const closedTotalCount = KANBAN_CLOSED_STAGES.reduce(
    (sum, st) => sum + Number(statusCounts[st] ?? 0),
    0
  );

  const initiateStageTransition = React.useCallback(
    async (lead: KanbanLeadItem, targetStage: LeadStatusValue) => {
      if (isViewerStaff) return;
      if (lead.status === targetStage) return;
      const allowed = ALLOWED_LEAD_STATUS_TRANSITIONS[lead.status] ?? [];
      if (!allowed.includes(targetStage)) {
        setInvalidDropNotice(
          `Cannot move "${lead.contactName}" directly from ${formatLeadStageLabel(lead.status)} to ${formatLeadStageLabel(targetStage)}. Allowed next stages: ${
            allowed.length > 0 ? allowed.map(formatLeadStageLabel).join(", ") : "None (terminal stage)"
          }.`
        );
        return;
      }

      setInvalidDropNotice(null);
      if (isCloseReasonRequired(targetStage)) {
        setReasonText("");
        setReasonPrompt({ lead, targetStage });
        return;
      }
      await onRequestStageMove(lead, targetStage, null);
    },
    [isViewerStaff, onRequestStageMove]
  );

  const confirmReasonTransition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reasonPrompt || reasonText.trim().length < 3) return;
    setReasonSubmitting(true);
    try {
      await onRequestStageMove(reasonPrompt.lead, reasonPrompt.targetStage, reasonText.trim());
      setReasonPrompt(null);
      setReasonText("");
    } finally {
      setReasonSubmitting(false);
    }
  };

  const renderLeadCard = (lead: KanbanLeadItem, mobile = false) => {
    const allowedTransitions = ALLOWED_LEAD_STATUS_TRANSITIONS[lead.status] ?? [];
    const isPending = pendingLeadIds.has(lead.id);
    const canDrag = !mobile && !isViewerStaff && allowedTransitions.length > 0 && !isPending;
    const isBeingDragged = draggedLeadId === lead.id;

    return (
      <article
        key={lead.id}
        data-lead-card-id={lead.id}
        data-lead-stage={lead.status}
        draggable={canDrag}
        onDragStart={(e) => {
          if (!canDrag) {
            e.preventDefault();
            return;
          }
          setDraggedLeadId(lead.id);
          setInvalidDropNotice(null);
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", lead.id);
        }}
        onDragEnd={() => {
          setDraggedLeadId(null);
          setDragOverStage(null);
        }}
        onClick={() => onOpenLead(lead.id)}
        className={cn(
          "group relative rounded-[10px] border bg-surface p-3.5 text-xs transition-all duration-150",
          isBeingDragged
            ? "border-primary opacity-45 shadow-md"
            : "border-border shadow-subtle hover:border-primary/40",
          isPending && "pointer-events-none opacity-75",
          canDrag ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"
        )}
      >
        {/* Pending persistence badge */}
        {isPending ? (
          <div
            role="status"
            className="mb-2 inline-flex items-center gap-1.5 rounded-md bg-primary-subtle px-2 py-0.5 text-[10px] font-semibold text-primary"
          >
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            <span>Updating stage…</span>
          </div>
        ) : null}

        {/* Row 1: Customer Identity + Priority + Drag Handle & Context Menu */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-1.5">
            {canDrag ? (
              <GripVertical
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground/60 transition-colors group-hover:text-slate-blue-700"
                aria-hidden="true"
              />
            ) : null}
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <Link
                  href={`/dashboard/broker/leads/${lead.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="truncate text-[14px] font-semibold leading-snug text-foreground transition-colors hover:text-primary hover:underline"
                >
                  {lead.contactName}
                </Link>
                {isViewerStaff || (!lead.contactPhone && !lead.contactEmail) ? (
                  <Lock
                    className="h-3 w-3 shrink-0 text-muted-foreground"
                    aria-label="Contact protected"
                  />
                ) : null}
              </div>
            </div>
          </div>

          <div
            className="flex shrink-0 items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <LeadPriorityBadge priority={lead.priority} />

            {/* Accessible Keyboard & Non-Drag Context Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`Actions for ${lead.contactName}`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-warm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="property25-theme property25-broker-shell w-56 text-xs"
              >
                <DropdownMenuLabel className="text-[11px] font-semibold">
                  {lead.contactName}
                </DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => onOpenLead(lead.id)}>
                  <Eye className="mr-2 h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                  Quick look
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={`/dashboard/broker/leads/${lead.id}`}>
                    <ArrowRight className="mr-2 h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                    Open Full Lead Page
                  </Link>
                </DropdownMenuItem>
                {!isViewerStaff && onScheduleFollowUp ? (
                  <DropdownMenuItem onSelect={() => onScheduleFollowUp(lead)}>
                    <Clock className="mr-2 h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    Schedule Follow-Up
                  </DropdownMenuItem>
                ) : null}

                {!isViewerStaff && allowedTransitions.length > 0 ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                      <ArrowRightLeft className="h-3 w-3" aria-hidden="true" />
                      Move to Stage
                    </DropdownMenuLabel>
                    {allowedTransitions.map((nextStage) => (
                      <DropdownMenuItem
                        key={nextStage}
                        onSelect={() => void initiateStageTransition(lead, nextStage)}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "mr-2 h-2 w-2 rounded-full",
                            getStageAccentDot(nextStage)
                          )}
                        />
                        <span>{formatLeadStageLabel(nextStage)}</span>
                      </DropdownMenuItem>
                    ))}
                  </>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Row 2: Property Requirement, Locality & Asking Price */}
        {lead.property ? (
          <div className="mt-2 space-y-1">
            <p
              className="truncate text-[13px] font-medium text-foreground"
              title={lead.property.title}
            >
              {lead.property.title}
            </p>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex min-w-0 items-center gap-1 truncate text-[12px] text-muted-foreground">
                <MapPin className="h-3 w-3 shrink-0 text-slate-blue-700" aria-hidden="true" />
                <span className="truncate">
                  {lead.property.locality}, {lead.property.city}
                </span>
              </span>
              <span className="shrink-0 font-display text-[14px] font-bold tabular-nums text-primary">
                {formatPropertyAskingPrice(lead.property.price, lead.property.priceFrequency)}
              </span>
            </div>
          </div>
        ) : (
          <p className="mt-2 line-clamp-2 text-[12px] text-muted-foreground">
            {lead.messagePreview || "General property enquiry"}
          </p>
        )}

        {/* Row 3: Real Follow-Up & Site Visit Status */}
        <div className="mt-2.5">
          <LeadFollowUpIndicator
            nextFollowUpAt={lead.nextFollowUpAt}
            nextVisit={lead.nextVisit}
          />
        </div>

        {/* Row 4: Supporting Metadata Footer */}
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-[11px] text-muted-foreground">
          <span className="inline-flex min-w-0 items-center gap-1 truncate font-medium text-foreground">
            <UserCheck className="h-3 w-3 shrink-0 text-slate-blue-700" aria-hidden="true" />
            <span className="truncate">{lead.assignedAgent?.fullName ?? "Unassigned"}</span>
          </span>
          <div className="flex shrink-0 items-center gap-1.5">
            <LeadSourceBadge source={lead.source} className="px-1.5 py-0 text-[10px]" />
          </div>
        </div>

        {/* Mobile Quick Stage Transition Action Bar (44px touch targets, no drag required) */}
        {mobile ? (
          <div
            className="mt-3 flex items-center gap-2 border-t border-border/70 pt-3"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              type="button"
              size="compact"
              variant="outline"
              onClick={() => onOpenLead(lead.id)}
              className="h-11 flex-1 gap-1.5 text-xs"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Quick look
            </Button>
            {!isViewerStaff && allowedTransitions.length > 0 ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" size="compact" className="h-11 flex-1 gap-1.5 text-xs">
                    <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Move Stage
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="property25-theme property25-broker-shell w-52 text-xs"
                >
                  <DropdownMenuLabel className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Allowed Transitions
                  </DropdownMenuLabel>
                  {allowedTransitions.map((nextStage) => (
                    <DropdownMenuItem
                      key={nextStage}
                      onSelect={() => void initiateStageTransition(lead, nextStage)}
                    >
                      <span
                        aria-hidden="true"
                        className={cn("mr-2 h-2 w-2 rounded-full", getStageAccentDot(nextStage))}
                      />
                      {formatLeadStageLabel(nextStage)}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
        ) : null}
      </article>
    );
  };

  return (
    <div className="space-y-3" data-testid="broker-kanban-board">
      {/* Compact Board Utility Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
          <span className="font-semibold text-foreground">Pipeline Stages</span>
          <span aria-hidden="true">·</span>
          <span>
            {isViewerStaff
              ? "Read-only Staff view (stage moves restricted)"
              : "Drag a card to its next stage, or use the ⋯ menu on the card"}
          </span>
        </div>

        <button
          type="button"
          aria-pressed={showClosedStages}
          onClick={() => setShowClosedStages((v) => !v)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors",
            showClosedStages
              ? "border-primary/35 bg-primary-subtle text-primary"
              : "border-border bg-warm/60 text-foreground hover:border-primary/30"
          )}
        >
          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {showClosedStages ? "Hide" : "Show"} Closed / Lost ({closedTotalCount})
          </span>
        </button>
      </div>

      {/* Invalid Transition Guard Alert */}
      {invalidDropNotice ? (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-xs text-foreground"
        >
          <span className="inline-flex items-start gap-2">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            <span>{invalidDropNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setInvalidDropNotice(null)}
            className="text-[11px] font-semibold text-primary hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Mobile Stage Selector + Vertical Cards (< 768px) */}
      {isMobileViewport ? (
        <div className="space-y-3" data-testid="mobile-kanban-pipeline">
          <div
            role="tablist"
            aria-label="Select pipeline stage"
            className="flex gap-1.5 overflow-x-auto pb-1"
          >
            {visibleStages.map((stage) => {
              const serverCount = Number(statusCounts[stage] ?? 0);
              const isSelected = mobileStage === stage;
              return (
                <button
                  key={stage}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setMobileStage(stage)}
                  className={cn(
                    "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors",
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                      : "border-border bg-surface text-foreground"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-2 w-2 rounded-full",
                      isSelected ? "bg-primary-foreground" : getStageAccentDot(stage)
                    )}
                  />
                  <span>{formatLeadStageLabel(stage)}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                      isSelected
                        ? "bg-white/20 text-primary-foreground"
                        : "bg-warm text-muted-foreground"
                    )}
                  >
                    {serverCount}
                  </span>
                </button>
              );
            })}
          </div>

          {(() => {
            const stageItems = items.filter((item) => item.status === mobileStage);
            return stageItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-surface px-5 py-8 text-center text-xs text-muted-foreground">
                No leads loaded in <strong>{formatLeadStageLabel(mobileStage)}</strong> on the
                current page.
              </div>
            ) : (
              <div className="space-y-2.5">
                {stageItems.map((lead) => renderLeadCard(lead, true))}
              </div>
            );
          })()}
        </div>
      ) : (
        /* Desktop & Tablet Horizontal Scrollable Kanban Board */
        <div
          role="region"
          aria-label="Sales pipeline Kanban board"
          className="flex gap-3.5 overflow-x-auto pb-4"
        >
          {visibleStages.map((stage) => {
            const colItems = items.filter((item) => item.status === stage);
            const serverTotal = Number(statusCounts[stage] ?? colItems.length);
            const isDraggingActive = Boolean(draggedLead);
            const isSourceStage = draggedLead?.status === stage;
            const isValidDropTarget =
              Boolean(draggedLead) &&
              !isSourceStage &&
              (ALLOWED_LEAD_STATUS_TRANSITIONS[draggedLead!.status] ?? []).includes(stage);
            const isInvalidDropTarget =
              Boolean(draggedLead) && !isSourceStage && !isValidDropTarget;
            const isHovered = dragOverStage === stage;

            return (
              <section
                key={stage}
                data-kanban-column={stage}
                data-drop-validity={
                  !isDraggingActive
                    ? "idle"
                    : isValidDropTarget
                      ? "valid"
                      : isSourceStage
                        ? "source"
                        : "invalid"
                }
                aria-label={`${formatLeadStageLabel(stage)} stage column (${serverTotal} total)`}
                onDragOver={(e) => {
                  if (!draggedLead) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = isValidDropTarget ? "move" : "none";
                  if (dragOverStage !== stage) setDragOverStage(stage);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    if (dragOverStage === stage) setDragOverStage(null);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const droppedLeadId =
                    e.dataTransfer.getData("text/plain") || draggedLeadId;
                  setDraggedLeadId(null);
                  setDragOverStage(null);
                  const targetLead = items.find((item) => item.id === droppedLeadId);
                  if (targetLead) {
                    void initiateStageTransition(targetLead, stage);
                  }
                }}
                className={cn(
                  "flex w-[296px] shrink-0 flex-col rounded-xl border transition-all duration-150",
                  isValidDropTarget && isHovered
                    ? "border-primary bg-primary-subtle/40 ring-2 ring-primary/35"
                    : isValidDropTarget
                      ? "border-primary/40 border-dashed bg-primary-subtle/20"
                      : isInvalidDropTarget && isHovered
                        ? "border-destructive/40 bg-destructive/5 opacity-75"
                        : isInvalidDropTarget
                          ? "border-border bg-surface-muted/60 opacity-60"
                          : "border-border bg-warm/55"
                )}
              >
                {/* Sticky Column Header */}
                <header className="flex min-h-[48px] items-center justify-between gap-2 rounded-t-xl border-b border-border bg-surface px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={cn("h-2.5 w-2.5 shrink-0 rounded-full", getStageAccentDot(stage))}
                    />
                    <span className="truncate text-[11px] font-bold tracking-[0.06em] text-foreground">
                      {stage.replaceAll("_", " ")}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {serverTotal > colItems.length ? (
                      <span
                        title={`Showing ${colItems.length} of ${serverTotal} total leads in this stage`}
                        className="text-[10px] font-medium tabular-nums text-muted-foreground"
                      >
                        {colItems.length}/{serverTotal}
                      </span>
                    ) : null}
                    <Badge
                      variant="outline"
                      className="h-5 min-w-6 justify-center bg-warm/70 px-1.5 text-[11px] font-bold tabular-nums"
                    >
                      {serverTotal}
                    </Badge>
                  </div>
                </header>

                {/* Drop Hint Banner During Drag */}
                {isValidDropTarget ? (
                  <div className="mx-2.5 mt-2 flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-primary/45 bg-surface/90 px-2.5 py-1.5 text-[11px] font-semibold text-primary">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Drop to move to {formatLeadStageLabel(stage)}</span>
                  </div>
                ) : isInvalidDropTarget && isHovered ? (
                  <div className="mx-2.5 mt-2 flex items-center justify-center gap-1.5 rounded-lg border border-destructive/30 bg-surface px-2.5 py-1.5 text-[11px] font-medium text-destructive">
                    <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Transition not allowed</span>
                  </div>
                ) : null}

                {/* Scrollable Card List */}
                <div className="max-h-[640px] flex-1 space-y-2.5 overflow-y-auto p-2.5">
                  {colItems.length === 0 ? (
                    <div
                      className={cn(
                        "rounded-lg border border-dashed px-3 py-7 text-center text-[11px]",
                        isValidDropTarget
                          ? "border-primary/40 bg-surface/70 font-medium text-primary"
                          : "border-border/80 bg-surface/40 text-muted-foreground"
                      )}
                    >
                      No leads in this stage.
                    </div>
                  ) : (
                    colItems.map((lead) => renderLeadCard(lead, false))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Mandatory Close / Loss / Spam Reason Modal */}
      <Dialog
        open={Boolean(reasonPrompt)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !reasonSubmitting) {
            setReasonPrompt(null);
            setReasonText("");
          }
        }}
      >
        <DialogContent className="property25-theme property25-broker-shell sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold">
              Confirm Stage Change:{" "}
              {reasonPrompt ? formatLeadStageLabel(reasonPrompt.targetStage) : ""}
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed">
              Property25 records an audit reason whenever a lead is marked{" "}
              <strong>Closed Lost</strong>, <strong>Not Interested</strong>, or{" "}
              <strong>Spam</strong>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={confirmReasonTransition} className="space-y-4 text-xs">
            {reasonPrompt ? (
              <div className="rounded-xl border border-border bg-warm/50 p-3">
                <p className="font-semibold text-foreground">{reasonPrompt.lead.contactName}</p>
                {reasonPrompt.lead.property ? (
                  <p className="mt-0.5 text-muted-foreground">
                    {reasonPrompt.lead.property.title} ({reasonPrompt.lead.property.referenceCode})
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <label
                htmlFor="kanban-close-reason"
                className="block text-xs font-semibold text-foreground"
              >
                Reason (minimum 3 characters)
              </label>
              <textarea
                id="kanban-close-reason"
                rows={3}
                required
                minLength={3}
                maxLength={400}
                value={reasonText}
                onChange={(e) => setReasonText(e.target.value)}
                placeholder="e.g., Buyer finalized a different sector or budget mismatch"
                className="w-full rounded-xl border border-border bg-surface p-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={reasonSubmitting}
                onClick={() => {
                  setReasonPrompt(null);
                  setReasonText("");
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={reasonSubmitting || reasonText.trim().length < 3}
              >
                {reasonSubmitting ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : null}
                Confirm Move
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
