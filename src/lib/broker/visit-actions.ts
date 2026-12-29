/** Presentation rules for site visits. The server owns every status change; this only decides what to offer. */

export type VisitAction = "CONFIRM" | "RESCHEDULE" | "DECLINE" | "COMPLETE" | "CANCEL" | "NO_SHOW";

const AWAITING = new Set(["REQUESTED", "PENDING_CONFIRMATION", "RESCHEDULE_REQUESTED"]);
const BOOKED = new Set(["CONFIRMED", "RESCHEDULED"]);
const CANCELLED = new Set(["CANCELLED", "DECLINED", "NO_SHOW"]);

export type VisitGroup = "AWAITING" | "BOOKED" | "COMPLETED" | "CLOSED";

export function visitGroup(status: string): VisitGroup {
  if (AWAITING.has(status)) return "AWAITING";
  if (BOOKED.has(status)) return "BOOKED";
  if (CANCELLED.has(status)) return "CLOSED";
  return "COMPLETED";
}

export const VISIT_STATUS_LABELS: Record<string, string> = {
  REQUESTED: "Requested by buyer",
  PENDING_CONFIRMATION: "Not confirmed yet",
  RESCHEDULE_REQUESTED: "New time requested",
  CONFIRMED: "Confirmed",
  RESCHEDULED: "Rescheduled",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  DECLINED: "Declined",
  NO_SHOW: "No-show",
};

/**
 * A visit can only be marked as done or missed once it is booked or its time has passed, so an
 * unanswered request is never presented as an appointment.
 */
export function visitActionsFor(
  status: string,
  scheduledAt: string,
  now: Date = new Date()
): { primary: VisitAction[]; more: VisitAction[] } {
  const group = visitGroup(status);
  const isPast = new Date(scheduledAt).getTime() <= now.getTime();
  if (group === "AWAITING") {
    return {
      primary: ["CONFIRM", "RESCHEDULE"],
      more: isPast ? ["DECLINE", "COMPLETE", "NO_SHOW"] : ["DECLINE"],
    };
  }
  if (group === "BOOKED") {
    const confirm: VisitAction[] = status === "RESCHEDULED" ? ["CONFIRM"] : [];
    return isPast
      ? { primary: ["COMPLETE", "NO_SHOW"], more: ["RESCHEDULE", ...confirm, "CANCEL"] }
      : { primary: [...confirm, "RESCHEDULE"], more: ["COMPLETE", "NO_SHOW", "CANCEL"] };
  }
  return { primary: [], more: [] };
}

export const VISIT_ACTION_COPY: Record<
  VisitAction,
  { button: string; title: string; effect: string; noteLabel: string; submit: string; done: string }
> = {
  CONFIRM: {
    button: "Confirm visit",
    title: "Confirm this visit?",
    effect: "The buyer sees the visit as confirmed, and the lead moves to the Site Visit stage.",
    noteLabel: "Note for the buyer (optional)",
    submit: "Confirm visit",
    done: "Visit confirmed.",
  },
  RESCHEDULE: {
    button: "Reschedule",
    title: "Choose a new time",
    effect: "The buyer sees the new date and time in their account.",
    noteLabel: "Note for the buyer (optional)",
    submit: "Save new time",
    done: "Visit moved to the new time.",
  },
  DECLINE: {
    button: "Decline request",
    title: "Decline this visit request?",
    effect: "The request is closed. The lead stays open, so you can still talk to the buyer.",
    noteLabel: "Reason the buyer will see (optional)",
    submit: "Decline request",
    done: "Visit request declined.",
  },
  CANCEL: {
    button: "Cancel visit",
    title: "Cancel this visit?",
    effect: "The visit is called off and its reminders are removed. The lead stays open.",
    noteLabel: "Reason the buyer will see (optional)",
    submit: "Cancel visit",
    done: "Visit cancelled.",
  },
  COMPLETE: {
    button: "Mark completed",
    title: "Did this visit take place?",
    effect: "The visit is marked as completed and the lead moves to the Visit Done stage.",
    noteLabel: "How did it go? (optional, for your team)",
    submit: "Mark completed",
    done: "Visit marked as completed.",
  },
  NO_SHOW: {
    button: "Buyer did not come",
    title: "Record a no-show?",
    effect: "The visit is closed as a no-show. The lead stage does not change.",
    noteLabel: "Note for your team (optional)",
    submit: "Record no-show",
    done: "No-show recorded.",
  },
};

/** Each note goes to the one field it belongs to, so a message to the buyer is never saved as an outcome. */
export function buildVisitResponsePayload(
  action: VisitAction,
  extra?: { scheduledAt?: string; note?: string }
): Record<string, string> {
  const note = extra?.note?.trim();
  const field =
    action === "CONFIRM" || action === "RESCHEDULE"
      ? "agentNotes"
      : action === "DECLINE" || action === "CANCEL"
        ? "cancellationReason"
        : "outcomeNote";
  return {
    action,
    ...(extra?.scheduledAt ? { scheduledAt: extra.scheduledAt } : {}),
    ...(note ? { [field]: note } : {}),
  };
}

export async function submitVisitResponse(
  visitId: string,
  action: VisitAction,
  extra?: { scheduledAt?: string; note?: string }
): Promise<void> {
  const res = await fetch(`/api/broker/site-visits/${encodeURIComponent(visitId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(buildVisitResponsePayload(action, extra)),
  });
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error(json?.message ?? json?.error ?? "The visit could not be updated. Please try again.");
  }
}
