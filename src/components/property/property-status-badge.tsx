import * as React from "react";
import { CheckCircle2, Clock, FileText, Sparkles } from "lucide-react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { ListingStatusValue } from "@/validations/property";
import type { PossessionStatusValue } from "@/validations/search";

export interface PropertyStatusBadgeProps extends Omit<BadgeProps, "variant"> {
  status?: ListingStatusValue;
  possessionStatus?: PossessionStatusValue;
  isVerified?: boolean;
  reraRegistrationNo?: string | null;
}

const POSSESSION_LABELS: Record<PossessionStatusValue, string> = {
  READY_TO_MOVE: "Ready to Move",
  UNDER_CONSTRUCTION: "Under Construction",
  NEW_LAUNCH: "New Launch",
};

const LISTING_STATUS_CONFIG: Record<
  ListingStatusValue,
  { label: string; variant: BadgeProps["variant"] }
> = {
  DRAFT: { label: "Draft", variant: "secondary" },
  PENDING_MODERATION: { label: "Under Review", variant: "warning" },
  CHANGES_REQUESTED: { label: "Changes Requested", variant: "warning" },
  ACTIVE: { label: "Published", variant: "success" },
  PAUSED: { label: "Paused", variant: "outline" },
  UNDER_OFFER: { label: "Under Offer", variant: "warning" },
  SOLD: { label: "Sold", variant: "secondary" },
  RENTED: { label: "Rented", variant: "secondary" },
  EXPIRED: { label: "Expired", variant: "outline" },
  REJECTED: { label: "Rejected", variant: "destructive" },
  ARCHIVED: { label: "Archived", variant: "outline" },
};

/**
 * Displays verification, RERA registration, possession, or lifecycle status badges
 * strictly from real property/project metadata.
 */
export function PropertyStatusBadge({
  status,
  possessionStatus,
  isVerified,
  reraRegistrationNo,
  className,
  ...props
}: PropertyStatusBadgeProps) {
  if (reraRegistrationNo) {
    return (
      <Badge
        variant="info"
        title={`RERA number disclosed by the advertiser: ${reraRegistrationNo}`}
        className={className}
        {...props}
      >
        <FileText className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>RERA No. Disclosed</span>
      </Badge>
    );
  }

  if (isVerified) {
    return (
      <Badge
        variant="secondary"
        className={
          className
            ? `border-slate-blue-200 bg-secondary-subtle text-slate-blue-800 ${className}`
            : "border-slate-blue-200 bg-secondary-subtle text-slate-blue-800"
        }
        {...props}
      >
        <CheckCircle2 className="h-3 w-3 shrink-0 text-slate-blue-700" aria-hidden="true" />
        <span>Verified Listing</span>
      </Badge>
    );
  }

  if (possessionStatus) {
    return (
      <Badge
        variant={
          possessionStatus === "READY_TO_MOVE"
            ? "outline"
            : possessionStatus === "NEW_LAUNCH"
              ? "warm"
              : "secondary"
        }
        className={className}
        {...props}
      >
        {possessionStatus === "NEW_LAUNCH" ? (
          <Sparkles className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
        ) : (
          <Clock className="h-3 w-3 shrink-0 text-slate-blue-700" aria-hidden="true" />
        )}
        <span>{POSSESSION_LABELS[possessionStatus]}</span>
      </Badge>
    );
  }

  if (status) {
    const config = LISTING_STATUS_CONFIG[status];
    return (
      <Badge variant={config.variant} className={className} {...props}>
        {config.label}
      </Badge>
    );
  }

  return null;
}
