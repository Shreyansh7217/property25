import type { SiteVisitStatusValue } from "@/validations/crm";

export type OwnerVisitDecision = "CONFIRM" | "RESCHEDULE_REQUEST" | "DECLINE" | "COMPLETE";

const OPEN: readonly string[] = ["REQUESTED", "PENDING_CONFIRMATION", "RESCHEDULE_REQUESTED", "RESCHEDULED"];

/**
 * Why an owner may not take this step on a visit now, or null when it is allowed. The screens use it
 * to decide which buttons to show and the server uses it to refuse, so the two cannot drift apart.
 */
export function ownerVisitDecisionProblem(
  decision: OwnerVisitDecision,
  visit: { status: SiteVisitStatusValue | string; scheduledAt: string | Date },
  now = new Date()
): string | null {
  const isOpen = OPEN.includes(visit.status);
  const isConfirmed = visit.status === "CONFIRMED";
  if (!isOpen && !isConfirmed) return "This visit is already closed. Ask the buyer to request a new one.";
  const hasPassed = new Date(visit.scheduledAt).getTime() <= now.getTime();
  switch (decision) {
    case "CONFIRM":
      if (isConfirmed) return "This visit is already confirmed.";
      return hasPassed ? "This date has passed. Propose a new time instead." : null;
    case "COMPLETE":
      if (!isConfirmed && visit.status !== "RESCHEDULED") return "Confirm the visit before marking it completed.";
      return hasPassed ? null : "A visit can be marked completed after its scheduled time.";
    default:
      return null;
  }
}

/** The proposed time as a date. Throws nothing: an unusable or past time gives null. */
export function parseProposedVisitTime(value: string | null | undefined, now = new Date()): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) || date <= now ? null : date;
}
