import { formatPaise, readableLabel } from "@/lib/owner/listing-state";
import { LISTING_DAYS, LISTING_FEES } from "@/modules/listing-payments/rules";
import type { ListingStatusValue } from "@/validations/property";

export type OwnerLifecycleAction =
  | "SUBMIT"
  | "RESUBMIT"
  | "PAUSE"
  | "RESUME"
  | "MARK_SOLD"
  | "MARK_RENTED"
  | "REOPEN_DRAFT"
  | "ARCHIVE";

export interface OwnerActionDescriptor {
  action: OwnerLifecycleAction;
  label: string;
  shortLabel: string;
  tone: "primary" | "secondary" | "destructive";
  requiresConfirmation: boolean;
  confirmTitle: string;
  confirmDescription: string;
  confirmButtonLabel: string;
}

export interface ApprovalStageItem {
  id: "draft" | "review" | "decision" | "live";
  label: string;
  state: "completed" | "current" | "attention" | "upcoming";
  caption: string;
}

export type ExpiryStateKind = "none" | "active" | "approaching" | "expired";

export interface ExpiryStatusSummary {
  kind: ExpiryStateKind;
  formattedDate: string | null;
  daysRemaining: number | null;
  label: string;
}

/**
 * Returns strictly the permitted lifecycle actions for an authorized owner
 * based on exact backend transitions in `executeOwnerPropertyStatusAction()`.
 */
export function getPermittedOwnerLifecycleActions(
  status: ListingStatusValue,
  purposeCode: string
): OwnerActionDescriptor[] {
  const isRental = purposeCode === "RENT" || purposeCode === "LEASE";
  const actions: OwnerActionDescriptor[] = [];

  if (status === "DRAFT") {
    actions.push({
      action: "SUBMIT",
      label: "Submit for Approval",
      shortLabel: "Submit",
      tone: "primary",
      requiresConfirmation: false,
      confirmTitle: "Submit listing for review?",
      confirmDescription:
        "Moderators will review your property details and photos before it becomes publicly visible.",
      confirmButtonLabel: "Submit for Review",
    });
  }

  if (status === "CHANGES_REQUESTED") {
    actions.push({
      action: "RESUBMIT",
      label: "Resubmit for Review",
      shortLabel: "Resubmit",
      tone: "primary",
      requiresConfirmation: false,
      confirmTitle: "Resubmit listing for review?",
      confirmDescription:
        "Ensure you have addressed the moderation feedback before submitting again.",
      confirmButtonLabel: "Resubmit Listing",
    });
    actions.push({
      action: "REOPEN_DRAFT",
      label: "Move Back to Draft",
      shortLabel: "Reopen Draft",
      tone: "secondary",
      requiresConfirmation: false,
      confirmTitle: "Move back to Draft?",
      confirmDescription:
        "Moves this listing into Draft state so you can edit it privately before resubmitting.",
      confirmButtonLabel: "Move to Draft",
    });
  }

  if (status === "REJECTED") {
    actions.push({
      action: "REOPEN_DRAFT",
      label: "Reopen as Draft",
      shortLabel: "Reopen Draft",
      tone: "secondary",
      requiresConfirmation: false,
      confirmTitle: "Reopen as Draft?",
      confirmDescription:
        "Allows you to revise your property details and photos before submitting again.",
      confirmButtonLabel: "Reopen Draft",
    });
  }

  if (status === "ACTIVE" || status === "UNDER_OFFER") {
    actions.push({
      action: "PAUSE",
      label: "Pause Listing",
      shortLabel: "Pause",
      tone: "secondary",
      requiresConfirmation: true,
      confirmTitle: "Pause public visibility?",
      confirmDescription:
        "Your property will be temporarily hidden from public search and discovery pages. Existing buyer enquiries and history remain preserved, and you can resume anytime during your active period.",
      confirmButtonLabel: "Pause Listing",
    });
  }

  if (status === "PAUSED") {
    actions.push({
      action: "RESUME",
      label: "Resume Public Listing",
      shortLabel: "Resume",
      tone: "primary",
      requiresConfirmation: true,
      confirmTitle: "Make this property visible again?",
      confirmDescription:
        "Restores your listing to public marketplace discovery immediately, subject to your active 30-day listing entitlement.",
      confirmButtonLabel: "Resume Listing",
    });
  }

  if (status === "ACTIVE" || status === "PAUSED" || status === "UNDER_OFFER") {
    actions.push({
      action: isRental ? "MARK_RENTED" : "MARK_SOLD",
      label: isRental ? "Mark as Rented" : "Mark as Sold",
      shortLabel: isRental ? "Mark Rented" : "Mark Sold",
      tone: "secondary",
      requiresConfirmation: true,
      confirmTitle: isRental ? "Mark property as Rented?" : "Mark property as Sold?",
      confirmDescription: isRental
        ? "Removes this listing from public search while preserving your enquiry history. Marking a property Rented also releases your active Self-Owner listing slot."
        : "Removes this listing from public search while preserving your enquiry history. Marking a property Sold also releases your active Self-Owner listing slot.",
      confirmButtonLabel: isRental ? "Confirm Rented" : "Confirm Sold",
    });
  }

  if (status !== "ARCHIVED") {
    actions.push({
      action: "ARCHIVE",
      label: "Archive Listing",
      shortLabel: "Archive",
      tone: "destructive",
      requiresConfirmation: true,
      confirmTitle: "Archive this property listing?",
      confirmDescription:
        "Archives this listing and hides it from public discovery. Existing enquiries, moderation history, and payment records stay preserved — archiving does not delete historical records and releases an active owner slot.",
      confirmButtonLabel: "Archive Listing",
    });
  }

  return actions;
}

/**
 * Honest 4-stage approval progression mapped strictly from actual listing status
 * (zero fabricated percentages, zero invented review ETAs).
 */
export function buildApprovalStages(status: ListingStatusValue): ApprovalStageItem[] {
  if (status === "DRAFT") {
    return [
      { id: "draft", label: "Draft Created", state: "current", caption: "Complete details & photos" },
      { id: "review", label: "Submitted", state: "upcoming", caption: "Pending submission" },
      { id: "decision", label: "Moderation Review", state: "upcoming", caption: "Checked before going live" },
      { id: "live", label: "Published", state: "upcoming", caption: "Visible on marketplace" },
    ];
  }

  if (status === "PENDING_MODERATION") {
    return [
      { id: "draft", label: "Draft Created", state: "completed", caption: "Details prepared" },
      { id: "review", label: "Submitted", state: "completed", caption: "Queued for review" },
      { id: "decision", label: "Under Review", state: "current", caption: "Moderation team reviewing" },
      { id: "live", label: "Published", state: "upcoming", caption: "Goes live upon approval" },
    ];
  }

  if (status === "CHANGES_REQUESTED" || status === "REJECTED") {
    return [
      { id: "draft", label: "Draft Created", state: "completed", caption: "Details prepared" },
      { id: "review", label: "Submitted", state: "completed", caption: "Reviewed by team" },
      {
        id: "decision",
        label: status === "CHANGES_REQUESTED" ? "Changes Required" : "Not Approved",
        state: "attention",
        caption: "Review moderator feedback",
      },
      { id: "live", label: "Published", state: "upcoming", caption: "Requires update & approval" },
    ];
  }

  if (status === "ACTIVE" || status === "UNDER_OFFER") {
    return [
      { id: "draft", label: "Draft Created", state: "completed", caption: "Details prepared" },
      { id: "review", label: "Submitted", state: "completed", caption: "Submitted" },
      { id: "decision", label: "Approved", state: "completed", caption: "Passed moderation" },
      {
        id: "live",
        label: status === "UNDER_OFFER" ? "Under Offer" : "Published Live",
        state: "current",
        caption: "Visible to seekers",
      },
    ];
  }

  return [
    { id: "draft", label: "Draft Created", state: "completed", caption: "Prepared" },
    { id: "review", label: "Submitted", state: "completed", caption: "Processed" },
    { id: "decision", label: "Lifecycle Updated", state: "completed", caption: "History preserved" },
    {
      id: "live",
      label: readableLabel(status),
      state: "current",
      caption: "Hidden from public search",
    },
  ];
}

export function evaluateListingExpiry(
  expiresAt?: string | null,
  status?: ListingStatusValue
): ExpiryStatusSummary {
  if (!expiresAt) {
    if (status === "EXPIRED") {
      return {
        kind: "expired",
        formattedDate: null,
        daysRemaining: 0,
        label: `Listing period ended. Renew for ${formatPaise(LISTING_FEES.OWNER.renewal)} (${LISTING_DAYS} days)`,
      };
    }
    return { kind: "none", formattedDate: null, daysRemaining: null, label: "" };
  }

  const expiryMs = new Date(expiresAt).getTime();
  if (Number.isNaN(expiryMs)) {
    return { kind: "none", formattedDate: null, daysRemaining: null, label: "" };
  }

  const formattedDate = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(expiryMs));

  const diffDays = Math.ceil((expiryMs - Date.now()) / (1000 * 60 * 60 * 24));
  if (status === "EXPIRED" || diffDays <= 0) {
    return {
      kind: "expired",
      formattedDate,
      daysRemaining: 0,
      label: `Expired on ${formattedDate}`,
    };
  }

  if (diffDays <= 7) {
    return {
      kind: "approaching",
      formattedDate,
      daysRemaining: diffDays,
      label: `Expires on ${formattedDate} (${diffDays}d left)`,
    };
  }

  return {
    kind: "active",
    formattedDate,
    daysRemaining: diffDays,
    label: `Visible until ${formattedDate}`,
  };
}
