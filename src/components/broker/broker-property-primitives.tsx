"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  Archive,
  BarChart3,
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  ExternalLink,
  Eye,
  Heart,
  Loader2,
  MapPin,
  MessageSquareText,
  MoreHorizontal,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Send,
  ShieldCheck,
} from "lucide-react";
import { BrokerStatusBadge } from "@/components/broker/broker-dashboard-primitives";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BROKER_OFFER } from "@/lib/broker/listing-offer";
import { formatCrmTimestampIst } from "@/lib/crm/ist-calendar";
import { formatListingWords, formatPurposeLabel } from "@/lib/property/listing-words";
import { cn } from "@/lib/utils/cn";
import { formatIndianPrice } from "@/lib/utils/format";
import type { ManagedPropertyRowDto } from "@/modules/properties/posting-service";
import { needsOriginalPhoto } from "@/lib/media/media-utils";

export type BrokerInventoryProperty = ManagedPropertyRowDto & {
  paymentStatus: string | null;
  paymentOrderId: string | null;
  createdAt: string | null;
};

export interface BrokerInventoryPayload {
  items: BrokerInventoryProperty[];
  totalCount: number;
  statusCounts?: Record<string, number>;
  page: number;
  pageSize?: number;
  totalPages: number;
}

export type BrokerPropertyStatusCommand =
  | "SUBMIT"
  | "RESUBMIT"
  | "PAUSE"
  | "RESUME"
  | "MARK_SOLD"
  | "MARK_RENTED"
  | "REOPEN_DRAFT"
  | "ARCHIVE";

/* ============================================================================
 * 1. Formatters & Strict Status / Payment / Expiry Separators
 * ============================================================================ */

export function formatPropertyPriceSummary(
  price: number,
  priceFrequency: string | null | undefined,
  purposeCode: string
): { primary: string; accessibleFull: string } {
  if (!price || price <= 0) {
    return { primary: "Price pending", accessibleFull: "Asking price not set yet" };
  }
  const formatted = formatIndianPrice(price);
  const isRecurring =
    priceFrequency === "MONTHLY" ||
    priceFrequency === "PER_MONTH" ||
    purposeCode === "RENT" ||
    purposeCode === "LEASE";
  return {
    primary: isRecurring ? `${formatted.compactFormatted} / mo` : formatted.compactFormatted,
    accessibleFull: `${formatted.fullFormatted}${isRecurring ? " per month" : ""}`,
  };
}

/** "PG_COLIVING" and similar codes are for the system; people read words. */
export { formatListingWords, formatPurposeLabel };

/** Category and type, without repeating the same word twice. */
export function formatListingKind(categoryName: string, propertyTypeName: string): string {
  const category = formatListingWords(categoryName);
  const type = formatListingWords(propertyTypeName);
  return category.toLowerCase() === type.toLowerCase() ? type : `${type} · ${category}`;
}

export function formatPropertyListingStatusLabel(status: string): string {
  switch (status.toUpperCase()) {
    case "ACTIVE":
      return "Published";
    case "PENDING_MODERATION":
      return "Pending Review";
    case "DRAFT":
      return "Draft";
    case "CHANGES_REQUESTED":
      return "Changes Requested";
    case "REJECTED":
      return "Rejected";
    case "PAUSED":
      return "Paused";
    case "EXPIRED":
      return "Expired";
    case "SOLD":
      return "Sold";
    case "RENTED":
      return "Rented";
    case "ARCHIVED":
      return "Archived";
    case "UNDER_OFFER":
      return "Under Offer";
    default:
      return status.replaceAll("_", " ");
  }
}

export function formatPaymentEntitlementLabel(paymentStatus: string | null): {
  label: string;
  tone: "success" | "warning" | "destructive" | "neutral";
} | null {
  if (!paymentStatus) return null;
  switch (paymentStatus.toUpperCase()) {
    case "PAYMENT_COMPLETED":
      return { label: "Paid", tone: "success" };
    case "PENDING_PAYMENT":
      return { label: "Payment Pending", tone: "warning" };
    case "PAYMENT_FAILED":
      return { label: "Payment Failed", tone: "destructive" };
    default:
      return { label: paymentStatus.replaceAll("_", " "), tone: "neutral" };
  }
}

export function classifyPropertyExpiry(
  expiresAt: string | null | undefined,
  reference: Date = new Date()
): { state: "EXPIRED" | "EXPIRING_SOON" | "ACTIVE"; label: string; daysRemaining: number } | null {
  if (!expiresAt) return null;
  const end = new Date(expiresAt);
  if (Number.isNaN(end.getTime())) return null;
  const diffMs = end.getTime() - reference.getTime();
  const daysRemaining = Math.ceil(diffMs / 86_400_000);
  if (diffMs <= 0) {
    return { state: "EXPIRED", label: "Expired", daysRemaining: 0 };
  }
  if (daysRemaining <= 7) {
    return {
      state: "EXPIRING_SOON",
      label: `Expires in ${daysRemaining}d`,
      daysRemaining,
    };
  }
  return {
    state: "ACTIVE",
    label: `Live (${daysRemaining}d left)`,
    daysRemaining,
  };
}

export function formatPropertyDateIst(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

/* ============================================================================
 * 2. PropertyIdentityCell — Bayut/Shopify-Grade Thumbnail + Meta Cell
 * ============================================================================ */

export function PropertyIdentityCell({
  property,
}: {
  property: BrokerInventoryProperty;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-border bg-warm">
        {property.coverImageUrl ? (
          <Image
            src={property.coverImageUrl}
            alt={property.title}
            fill
            unoptimized={needsOriginalPhoto(property.coverImageUrl)}
            sizes="80px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-blue-700/55">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
        <span
          title={`${property.mediaCount} uploaded media item${property.mediaCount === 1 ? "" : "s"}`}
          className="absolute bottom-1 right-1 inline-flex items-center gap-0.5 rounded bg-[#1E2936]/85 px-1.5 py-0.5 text-[9px] font-bold tabular-nums text-white"
        >
          <Camera className="h-2.5 w-2.5" aria-hidden="true" />
          {property.mediaCount}
        </span>
      </div>

      <div className="min-w-0 space-y-0.5">
        <div className="flex items-start gap-1.5">
          <Link
            href={`/dashboard/broker/properties/${property.id}`}
            onClick={(e) => e.stopPropagation()}
            title={property.title}
            className="line-clamp-2 text-[13px] font-semibold leading-snug text-foreground transition-colors hover:text-primary hover:underline"
          >
            {property.title}
          </Link>
          {property.isVerified ? (
            <span
              title="Verified listing"
              className="inline-flex shrink-0 items-center text-success"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only">Verified</span>
            </span>
          ) : null}
        </div>

        <p className="truncate text-[11px] font-medium text-slate-blue-700">
          {formatListingKind(property.categoryName, property.propertyTypeName)}
        </p>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-muted-foreground">
          <span className="shrink-0 font-mono font-medium">{property.referenceCode}</span>
          {property.assignedToName ? (
            <span className="truncate">Agent: {property.assignedToName}</span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. PropertyExpiryBadge & Payment Badge
 * ============================================================================ */

export function PropertyExpiryBadge({
  propertyId,
  expiresAt,
  status = "ACTIVE",
  showRenewLink = true,
}: {
  propertyId: string;
  status?: string;
  expiresAt: string | null | undefined;
  showRenewLink?: boolean;
}) {
  const info = classifyPropertyExpiry(expiresAt);
  if (!info || !expiresAt) return null;

  const days = `${info.daysRemaining} ${info.daysRemaining === 1 ? "day" : "days"} left`;
  // A paused listing still uses up its paid days, but it is not live.
  const label =
    info.state === "EXPIRED"
      ? `Ended ${formatPropertyDateIst(expiresAt)}`
      : status === "ACTIVE"
        ? days
        : `${days}, not live`;

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
      <span
        suppressHydrationWarning
        title={`Visibility ends ${formatCrmTimestampIst(expiresAt, true)} IST`}
        className={cn(
          "inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 font-semibold tabular-nums",
          info.state === "EXPIRED"
            ? "border-destructive/30 bg-destructive/10 text-destructive"
            : info.state === "EXPIRING_SOON"
              ? "border-warning/35 bg-warning/10 text-warning"
              : "border-border bg-warm/60 text-muted-foreground"
        )}
      >
        <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
      {showRenewLink ? (
        <Link
          href={`/dashboard/broker/listing-checkout?renew=${propertyId}`}
          onClick={(e) => e.stopPropagation()}
          className="whitespace-nowrap font-semibold text-primary underline-offset-2 hover:underline"
        >
          Renew {BROKER_OFFER.renewalPrice}
        </Link>
      ) : null}
    </div>
  );
}

/* ============================================================================
 * 4. PropertyStatusConfirmDialog — Safe Confirmation for Status Changes
 * ============================================================================ */

const ACTION_COPY: Record<
  BrokerPropertyStatusCommand,
  { title: string; confirmLabel: string; description: string; destructive?: boolean }
> = {
  SUBMIT: {
    title: "Submit listing for moderation review?",
    confirmLabel: "Submit for Review",
    description:
      "Property25 reviews the listing first. It goes live only after it is approved and its listing fee is paid.",
  },
  RESUBMIT: {
    title: "Resubmit listing for moderation review?",
    confirmLabel: "Resubmit Listing",
    description:
      "Send it again after you have made the changes the reviewer asked for. It goes live only after it is approved.",
  },
  PAUSE: {
    title: "Pause public visibility?",
    confirmLabel: "Pause Listing",
    description:
      "Buyers will not see this listing until you resume it. Photos, enquiries and view counts are kept. The paid days keep running while it is paused.",
  },
  RESUME: {
    title: "Resume live public visibility?",
    confirmLabel: "Resume Live",
    description:
      "Buyers can find this listing again for the paid days that are left.",
  },
  MARK_SOLD: {
    title: "Mark property as Sold?",
    confirmLabel: "Mark Sold",
    description:
      "Buyers will no longer see this listing. Its enquiries and leads stay in your CRM.",
  },
  MARK_RENTED: {
    title: "Mark property as Rented?",
    confirmLabel: "Mark Rented",
    description:
      "Tenants will no longer see this listing. Its enquiries and leads stay in your CRM.",
  },
  REOPEN_DRAFT: {
    title: "Reopen listing as Draft?",
    confirmLabel: "Reopen Draft",
    description: "Moves the property back to Draft state for further edits before submission.",
  },
  ARCHIVE: {
    title: "Archive this property listing?",
    confirmLabel: "Archive Listing",
    description:
      "The listing leaves your active inventory and buyers can no longer see it. Leads and payment receipts are kept.",
    destructive: true,
  },
};

export function PropertyStatusConfirmDialog({
  pendingAction,
  busy,
  onOpenChange,
  onConfirm,
}: {
  pendingAction: {
    propertyId: string;
    propertyTitle: string;
    currentStatus: string;
    command: BrokerPropertyStatusCommand;
  } | null;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void>;
}) {
  const copy = pendingAction ? ACTION_COPY[pendingAction.command] : null;

  return (
    <AlertDialog
      open={Boolean(pendingAction)}
      onOpenChange={(open) => !open && !busy && onOpenChange(false)}
    >
      <AlertDialogContent className="property25-theme property25-broker-shell sm:max-w-[460px]">
        <AlertDialogTitle>{copy?.title ?? "Confirm listing update"}</AlertDialogTitle>
        <AlertDialogDescription className="space-y-2 text-xs leading-relaxed">
          {pendingAction ? (
            <>
              <span className="block rounded-xl border border-border bg-warm/50 p-3 text-foreground">
                <strong className="block">{pendingAction.propertyTitle}</strong>
                <span className="mt-0.5 block text-[11px] text-muted-foreground">
                  Current status: {formatPropertyListingStatusLabel(pendingAction.currentStatus)}
                </span>
              </span>
              <span className="block">{copy?.description}</span>
            </>
          ) : null}
        </AlertDialogDescription>

        <div className="mt-4 flex justify-end gap-2">
          <AlertDialogCancel asChild>
            <Button type="button" variant="outline" disabled={busy}>
              Cancel
            </Button>
          </AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button
              type="button"
              variant={copy?.destructive ? "destructive" : "default"}
              disabled={busy}
              onClick={() => void onConfirm()}
            >
              {busy ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}
              {copy?.confirmLabel ?? "Confirm"}
            </Button>
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/* ============================================================================
 * 5. PropertyRowActionMenu — Tiered Operational Row & Card Context Menu
 * ============================================================================ */

export function PropertyRowActionMenu({
  property,
  busy,
  onRequestStatusAction,
  touchSized = false,
}: {
  property: BrokerInventoryProperty;
  busy: boolean;
  onRequestStatusAction: (
    property: BrokerInventoryProperty,
    command: BrokerPropertyStatusCommand
  ) => void;
  touchSized?: boolean;
}) {
  const isRental = property.purposeCode === "RENT" || property.purposeCode === "LEASE";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          disabled={busy}
          aria-label={`More actions for ${property.title}`}
          className={cn(
            "inline-flex items-center justify-center rounded-lg border border-border bg-surface text-slate-blue-700 transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
            touchSized ? "h-11 w-11" : "h-8 w-8"
          )}
        >
          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="property25-theme property25-broker-shell w-56 text-xs"
      >
        <DropdownMenuLabel className="truncate text-[11px] font-semibold">
          {property.referenceCode}
        </DropdownMenuLabel>
        <DropdownMenuItem asChild>
          <Link href={`/dashboard/broker/properties/${property.id}`}>
            <Building2 className="mr-2 h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
            Open property
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`/dashboard/broker/properties/${property.id}/edit`}>
            <Edit3 className="mr-2 h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
            Edit details and photos
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`/dashboard/broker/properties/${property.id}/preview`}>
            <Eye className="mr-2 h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
            Preview
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`/dashboard/broker/properties/${property.id}/analytics`}>
            <BarChart3 className="mr-2 h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
            Views and enquiries
          </Link>
        </DropdownMenuItem>
        {property.status === "ACTIVE" ? (
          <DropdownMenuItem asChild>
            <Link href={`/property/${property.slug}`} target="_blank">
              <ExternalLink className="mr-2 h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Open the public page
            </Link>
          </DropdownMenuItem>
        ) : null}

        {property.paymentOrderId || property.expiresAt ? <DropdownMenuSeparator /> : null}
        {property.paymentOrderId ? (
          <DropdownMenuItem asChild>
            <Link href={`/dashboard/broker/payments/${property.paymentOrderId}`}>
              <CreditCard className="mr-2 h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              View Payment Receipt
            </Link>
          </DropdownMenuItem>
        ) : null}
        {property.expiresAt ? (
          <DropdownMenuItem asChild>
            <Link href={`/dashboard/broker/listing-checkout?renew=${property.id}`}>
              <RefreshCw className="mr-2 h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Renew for {BROKER_OFFER.days} days ({BROKER_OFFER.renewalPrice})
            </Link>
          </DropdownMenuItem>
        ) : null}

        <DropdownMenuSeparator />
        {["REJECTED", "CHANGES_REQUESTED"].includes(property.status) ? (
          <DropdownMenuItem
            onSelect={() => onRequestStatusAction(property, "RESUBMIT")}
          >
            <Send className="mr-2 h-3.5 w-3.5 text-primary" aria-hidden="true" />
            Resubmit for Review
          </DropdownMenuItem>
        ) : null}
        {property.status === "ACTIVE" ? (
          <>
            <DropdownMenuItem onSelect={() => onRequestStatusAction(property, "PAUSE")}>
              <PauseCircle className="mr-2 h-3.5 w-3.5 text-warning" aria-hidden="true" />
              Pause Visibility
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() =>
                onRequestStatusAction(property, isRental ? "MARK_RENTED" : "MARK_SOLD")
              }
            >
              <CheckCircle2 className="mr-2 h-3.5 w-3.5 text-success" aria-hidden="true" />
              {isRental ? "Mark Rented" : "Mark Sold"}
            </DropdownMenuItem>
          </>
        ) : null}
        {property.status === "PAUSED" ? (
          <DropdownMenuItem onSelect={() => onRequestStatusAction(property, "RESUME")}>
            <PlayCircle className="mr-2 h-3.5 w-3.5 text-success" aria-hidden="true" />
            Resume Live Listing
          </DropdownMenuItem>
        ) : null}
        {property.status !== "ARCHIVED" ? (
          <DropdownMenuItem
            onSelect={() => onRequestStatusAction(property, "ARCHIVE")}
            className="text-destructive focus:text-destructive"
          >
            <Archive className="mr-2 h-3.5 w-3.5" aria-hidden="true" />
            Archive Listing
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ============================================================================
 * 6. ManagedPropertyGridCard — Operational Grid & Mobile Card
 * ============================================================================ */

export function ManagedPropertyGridCard({
  property,
  busy,
  isMobile = false,
  onRequestStatusAction,
}: {
  property: BrokerInventoryProperty;
  busy: boolean;
  isMobile?: boolean;
  onRequestStatusAction: (
    property: BrokerInventoryProperty,
    command: BrokerPropertyStatusCommand
  ) => void;
}) {
  const price = formatPropertyPriceSummary(
    property.price,
    property.priceFrequency,
    property.purposeCode
  );
  const paymentBadge = formatPaymentEntitlementLabel(property.paymentStatus);

  return (
    <article
      data-property-card-id={property.id}
      className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle transition-colors duration-150 hover:border-primary/35"
    >
      {/* 16:10 Architectural Media Header */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-warm">
        {property.coverImageUrl ? (
          <Image
            src={property.coverImageUrl}
            alt={property.title}
            fill
            unoptimized={needsOriginalPhoto(property.coverImageUrl)}
            sizes="(max-width: 768px) 100vw, 420px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-muted-foreground">
            <Building2 className="h-7 w-7" aria-hidden="true" />
            <span className="text-[11px] font-medium">No photo yet</span>
          </div>
        )}

        {/* Top-left Status & Payment Badges (Explicitly Separated) */}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-surface/95 px-2 py-0.5 shadow-subtle">
            <BrokerStatusBadge
              status={property.status}
              customLabel={formatPropertyListingStatusLabel(property.status)}
              className="border-0 bg-transparent p-0"
            />
          </span>
          {paymentBadge ? (
            <Badge
              variant="outline"
              className={cn(
                "bg-surface/95 text-[10px] font-semibold shadow-subtle",
                paymentBadge.tone === "success" && "border-success/35 text-success",
                paymentBadge.tone === "warning" && "border-warning/35 text-warning",
                paymentBadge.tone === "destructive" && "border-destructive/35 text-destructive"
              )}
            >
              {paymentBadge.label}
            </Badge>
          ) : null}
        </div>

        {/* Bottom-right Photo Count */}
        <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-[#1E2936]/85 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white shadow-subtle">
          <Camera className="h-3 w-3" aria-hidden="true" />
          <span>{property.mediaCount}</span>
        </span>
      </div>

      {/* Operational Card Body */}
      <div className="flex flex-1 flex-col justify-between gap-3.5 p-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="truncate font-semibold text-primary">
              {formatListingKind(property.categoryName, property.propertyTypeName)}
            </span>
            <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
              {property.referenceCode}
            </span>
          </div>

          <h2 className="line-clamp-2 font-display text-[15px] font-bold leading-snug text-foreground">
            <Link
              href={`/dashboard/broker/properties/${property.id}`}
              className="transition-colors hover:text-primary hover:underline"
            >
              {property.title}
            </Link>
          </h2>

          <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
            <span className="truncate">
              {property.locality}, {property.city}
            </span>
          </p>

          <p
            aria-label={price.accessibleFull}
            className="font-display text-xl font-bold tabular-nums text-foreground"
          >
            {price.primary}
            <span className="ml-2 align-middle font-sans text-xs font-medium text-muted-foreground">
              {formatPurposeLabel(property.purposeCode)}
            </span>
          </p>
        </div>

        <div className="space-y-3">
          {/* Real Performance Micro-Metrics */}
          <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 rounded-xl border border-border bg-warm/40 px-3 py-2 text-[11px]">
            <div className="flex items-center gap-1 text-muted-foreground">
              <Eye className="h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
              <span className="font-semibold tabular-nums text-foreground">
                {property.viewsTotal.toLocaleString("en-IN")}
              </span>
              <span className="hidden sm:inline">views</span>
            </div>
            <div className="flex items-center gap-1 text-muted-foreground">
              <MessageSquareText className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span className="font-semibold tabular-nums text-foreground">
                {property.enquiryCount.toLocaleString("en-IN")}
              </span>
              <span className="hidden sm:inline">enquiries</span>
            </div>
            <div className="flex items-center gap-1 text-muted-foreground">
              <Heart className="h-3.5 w-3.5 shrink-0 text-slate-blue-700" aria-hidden="true" />
              <span className="font-semibold tabular-nums text-foreground">
                {property.favoriteCount.toLocaleString("en-IN")}
              </span>
              <span className="hidden sm:inline">saves</span>
            </div>
          </div>

          {/* Expiry or Moderation Reason Callout */}
          {property.expiresAt ? (
            <PropertyExpiryBadge
              propertyId={property.id}
              expiresAt={property.expiresAt}
              status={property.status}
            />
          ) : null}

          {property.moderationReason ? (
            <div className="flex items-start gap-2 rounded-xl border border-warning/35 bg-warning/10 p-2.5 text-[11px] text-foreground">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" aria-hidden="true" />
              <p className="line-clamp-2 leading-relaxed">{property.moderationReason}</p>
            </div>
          ) : null}

          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span suppressHydrationWarning>Updated {formatPropertyDateIst(property.updatedAt)}</span>
            {property.assignedToName ? (
              <span className="truncate font-medium text-foreground">
                {property.assignedToName}
              </span>
            ) : null}
          </div>

          {/* Card Footer Actions */}
          <div className="flex items-center gap-2 border-t border-border pt-3">
            <Button
              asChild
              size="compact"
              variant="outline"
              className={cn("flex-1 gap-1.5 text-xs", isMobile ? "h-11" : "h-9")}
            >
              <Link href={`/dashboard/broker/properties/${property.id}/edit`}>
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit</span>
              </Link>
            </Button>
            <Button
              asChild
              size="compact"
              className={cn("flex-1 gap-1.5 text-xs", isMobile ? "h-11" : "h-9")}
            >
              <Link href={`/dashboard/broker/properties/${property.id}`}>
                <span>Manage</span>
              </Link>
            </Button>
            <PropertyRowActionMenu
              property={property}
              busy={busy}
              touchSized={isMobile}
              onRequestStatusAction={onRequestStatusAction}
            />
          </div>
        </div>
      </div>
    </article>
  );
}

/* ============================================================================
 * 7. Listing Completeness Checklist (Honest Required Fields — Zero Fake AI)
 * ============================================================================ */

export function PropertyCompletenessChecklist({
  title,
  price,
  description,
  carpetAreaSqft,
  mediaCount,
  locality,
  city,
}: {
  title: string;
  price: number;
  description: string | null | undefined;
  carpetAreaSqft: number | null | undefined;
  mediaCount: number;
  locality: string;
  city: string;
}) {
  const checks = [
    { label: "Cover photograph uploaded", met: mediaCount > 0, required: true },
    { label: "Listing title added", met: title.trim().length >= 8, required: true },
    { label: "Asking price added", met: price > 0, required: true },
    { label: "Locality and city added", met: Boolean(locality && city), required: true },
    {
      label: "Description of 30 characters or more",
      met: (description?.trim().length ?? 0) >= 30,
      required: true,
    },
    {
      label: "Carpet area added",
      met: Boolean(carpetAreaSqft && carpetAreaSqft > 0),
      required: false,
    },
  ];
  const metCount = checks.filter((c) => c.met).length;

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-warm/40 p-4 text-xs">
      <div className="flex items-center justify-between gap-2">
        <p className="font-display text-sm font-bold text-foreground">Listing Completeness</p>
        <Badge variant="outline" className="bg-surface text-[11px] font-bold tabular-nums">
          {metCount} / {checks.length} fields
        </Badge>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${Math.round((metCount / checks.length) * 100)}%` }}
        />
      </div>
      <ul className="space-y-1.5">
        {checks.map((check) => (
          <li key={check.label} className="flex items-center justify-between gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5",
                check.met ? "text-foreground" : "text-muted-foreground"
              )}
            >
              <CheckCircle2
                className={cn(
                  "h-3.5 w-3.5 shrink-0",
                  check.met ? "text-success" : "text-border"
                )}
                aria-hidden="true"
              />
              <span>{check.label}</span>
            </span>
            <span className="text-[10px] font-medium text-muted-foreground">
              {check.required ? "Required" : "Recommended"}
            </span>
          </li>
        ))}
      </ul>
      <p className="border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
        This only checks which fields are filled in. A listing goes live after payment and approval.
      </p>
    </div>
  );
}

/* ============================================================================
 * 8. Layout-Matched Loading Skeletons
 * ============================================================================ */

export function PropertyInventorySkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading broker property inventory"
      className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
    >
      <div className="grid grid-cols-12 gap-3 border-b border-border bg-warm/50 px-5 py-3">
        <div className="col-span-4 h-3 rounded bg-surface-muted motion-safe:animate-pulse" />
        <div className="col-span-2 h-3 rounded bg-surface-muted motion-safe:animate-pulse" />
        <div className="col-span-2 h-3 rounded bg-surface-muted motion-safe:animate-pulse" />
        <div className="col-span-2 h-3 rounded bg-surface-muted motion-safe:animate-pulse" />
        <div className="col-span-2 h-3 rounded bg-surface-muted motion-safe:animate-pulse" />
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="grid grid-cols-12 items-center gap-3 px-5 py-4">
            <div className="col-span-4 flex items-center gap-3">
              <div className="h-14 w-20 shrink-0 rounded-lg bg-surface-muted motion-safe:animate-pulse" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3.5 w-44 max-w-full rounded bg-surface-muted motion-safe:animate-pulse" />
                <div className="h-2.5 w-32 max-w-full rounded bg-surface-muted motion-safe:animate-pulse" />
                <div className="h-2.5 w-20 rounded bg-surface-muted motion-safe:animate-pulse" />
              </div>
            </div>
            <div className="col-span-2 space-y-1.5">
              <div className="h-3.5 w-28 max-w-full rounded bg-surface-muted motion-safe:animate-pulse" />
              <div className="h-2.5 w-20 rounded bg-surface-muted motion-safe:animate-pulse" />
            </div>
            <div className="col-span-2">
              <div className="h-4 w-20 rounded bg-surface-muted motion-safe:animate-pulse" />
            </div>
            <div className="col-span-2 flex gap-1.5">
              <div className="h-5 w-20 rounded-full bg-surface-muted motion-safe:animate-pulse" />
            </div>
            <div className="col-span-2 flex justify-end gap-1.5">
              <div className="h-8 w-16 rounded-lg bg-surface-muted motion-safe:animate-pulse" />
              <div className="h-8 w-8 rounded-lg bg-surface-muted motion-safe:animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PropertyCockpitSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading property management workspace" className="space-y-5">
      <div className="h-28 rounded-2xl border border-border bg-surface p-5 shadow-subtle">
        <div className="h-6 w-72 max-w-full rounded bg-surface-muted motion-safe:animate-pulse" />
        <div className="mt-2 h-4 w-48 rounded bg-surface-muted motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-24 rounded-2xl border border-border bg-surface p-4">
            <div className="h-3 w-20 rounded bg-surface-muted motion-safe:animate-pulse" />
            <div className="mt-3 h-7 w-16 rounded bg-surface-muted motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
      <div className="h-72 rounded-2xl border border-border bg-surface p-5" />
    </div>
  );
}
