"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  BarChart3,
  Building2,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Edit3,
  ExternalLink,
  Eye,
  Heart,
  History,
  Layers,
  Loader2,
  MapPin,
  Maximize2,
  MessageSquareText,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Send,
  ShieldCheck,
} from "lucide-react";
import {
  buildApprovalStages,
  getPermittedOwnerLifecycleActions,
  type OwnerActionDescriptor,
  type OwnerLifecycleAction,
} from "@/components/owner/owner-property-lifecycle";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatIstDate, formatPaise, listingEventTitle, readableLabel } from "@/lib/owner/listing-state";
import { cn } from "@/lib/utils/cn";
import { formatAreaSqft, formatIndianPrice } from "@/lib/utils/format";
import type { OwnerPropertyDetailDto } from "@/modules/owner/service";
import { resolveRateBasisLabel } from "@/lib/property/rate-basis";
import { LISTING_DAYS, LISTING_FEES } from "@/modules/listing-payments/rules";
import { needsOriginalPhoto } from "@/lib/media/media-utils";

const RENEWABLE_STATUSES = ["ACTIVE", "PAUSED", "UNDER_OFFER", "EXPIRED"];
const TIMELINE_PREVIEW = 6;

export interface OwnerPropertyCockpitProps {
  initialDetail: OwnerPropertyDetailDto;
}

function formatEnumLabel(value?: string | null): string | null {
  if (!value) return null;
  return value
    .toLowerCase()
    .split("_")
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ""))
    .join(" ");
}

function formatIstDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function ActionButtonIcon({ action }: { action: OwnerLifecycleAction }) {
  switch (action) {
    case "SUBMIT":
    case "RESUBMIT":
      return <Send className="h-4 w-4" aria-hidden="true" />;
    case "PAUSE":
      return <PauseCircle className="h-4 w-4" aria-hidden="true" />;
    case "RESUME":
      return <PlayCircle className="h-4 w-4" aria-hidden="true" />;
    case "MARK_SOLD":
    case "MARK_RENTED":
      return <CheckCircle2 className="h-4 w-4" aria-hidden="true" />;
    case "ARCHIVE":
      return <Archive className="h-4 w-4" aria-hidden="true" />;
    default:
      return <RefreshCw className="h-4 w-4" aria-hidden="true" />;
  }
}

export function OwnerPropertyCockpit({ initialDetail }: OwnerPropertyCockpitProps) {
  const router = useRouter();
  const [detail, setDetail] = React.useState(initialDetail);
  const [busyAction, setBusyAction] = React.useState<string | null>(null);
  const [refreshing, setRefreshing] = React.useState(false);
  const [hasConcurrencyConflict, setHasConcurrencyConflict] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [pendingConfirm, setPendingConfirm] =
    React.useState<OwnerActionDescriptor | null>(null);
  const [showFullTimeline, setShowFullTimeline] = React.useState(false);
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  const isRental = detail.purposeCode === "RENT" || detail.purposeCode === "LEASE";
  const isPlot =
    detail.categoryName.toLowerCase().includes("plot") ||
    detail.propertyTypeName.toLowerCase().includes("plot") ||
    detail.propertyTypeName.toLowerCase().includes("land");

  const visualMedia = React.useMemo(
    () =>
      detail.media.filter(
        (m) =>
          m.mediaType === "IMAGE" ||
          m.mediaType === "SITE_PLAN" ||
          m.mediaType === "FLOOR_PLAN"
      ),
    [detail.media]
  );

  const photos = React.useMemo(
    () =>
      detail.media.filter(
        (m) => m.mediaType === "IMAGE" || m.mediaType === "SITE_PLAN"
      ),
    [detail.media]
  );

  const floorPlans = React.useMemo(
    () => detail.media.filter((m) => m.mediaType === "FLOOR_PLAN"),
    [detail.media]
  );

  const primaryImage =
    photos.find((m) => m.isPrimary) ?? photos[0] ?? visualMedia[0] ?? null;

  const approvalStages = React.useMemo(
    () => buildApprovalStages(detail.status),
    [detail.status]
  );

  const permittedActions = React.useMemo(
    () => getPermittedOwnerLifecycleActions(detail.status, detail.purposeCode),
    [detail.status, detail.purposeCode]
  );

  // Keyboard navigation inside Fullscreen Lightbox
  React.useEffect(() => {
    if (lightboxIndex === null || visualMedia.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % visualMedia.length
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + visualMedia.length) % visualMedia.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, visualMedia.length]);

  async function refreshDetail() {
    setRefreshing(true);
    try {
      const res = await fetch(
        `/api/owner/properties/${encodeURIComponent(detail.id)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const fresh = (await res.json()) as OwnerPropertyDetailDto;
        setDetail(fresh);
        setHasConcurrencyConflict(false);
      }
      router.refresh();
    } finally {
      setRefreshing(false);
    }
  }

  async function runAction(action: OwnerLifecycleAction) {
    setBusyAction(action);
    setFeedback(null);
    setHasConcurrencyConflict(false);
    try {
      const res = await fetch(
        `/api/account/properties/${encodeURIComponent(detail.id)}/status`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action,
            expectedVersion: detail.version,
          }),
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 409) {
          setHasConcurrencyConflict(true);
        }
        setFeedback({
          type: "error",
          text: body.message ?? "Could not execute status action.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: `Listing status updated to ${readableLabel(String(body.status)).toLowerCase()}.`,
      });
      await refreshDetail();
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while updating listing status. Please try again.",
      });
    } finally {
      setBusyAction(null);
    }
  }

  function handleActionClick(descriptor: OwnerActionDescriptor) {
    if (descriptor.requiresConfirmation) {
      setPendingConfirm(descriptor);
      return;
    }
    void runAction(descriptor.action);
  }

  const carpetAreaText = detail.carpetAreaSqft
    ? formatAreaSqft(detail.carpetAreaSqft)
    : null;
  const plotAreaText = detail.plotAreaSqft
    ? formatAreaSqft(detail.plotAreaSqft)
    : null;

  const rateBasisLabel = resolveRateBasisLabel(detail);

  const specRows: Array<{ label: string; value: string }> = [
    ...(detail.bedrooms !== null && !isPlot
      ? [{ label: "Bedrooms", value: `${detail.bedrooms} BHK` }]
      : []),
    ...(detail.bathrooms !== null && !isPlot
      ? [{ label: "Bathrooms", value: String(detail.bathrooms) }]
      : []),
    ...(carpetAreaText
      ? [{ label: "Carpet Area", value: carpetAreaText }]
      : []),
    ...(plotAreaText
      ? [{ label: "Plot Area", value: plotAreaText }]
      : []),
    ...(detail.pricePerSqft
      ? [
          {
            label: rateBasisLabel ? `Price / sq.ft. (${rateBasisLabel})` : "Price / sq.ft.",
            value: `₹${detail.pricePerSqft.toLocaleString("en-IN")}`,
          },
        ]
      : []),
    ...(formatEnumLabel(detail.furnishingStatus) && !isPlot
      ? [
          {
            label: "Furnishing",
            value: formatEnumLabel(detail.furnishingStatus)!,
          },
        ]
      : []),
    ...(formatEnumLabel(detail.possessionStatus)
      ? [
          {
            label: "Possession",
            value: formatEnumLabel(detail.possessionStatus)!,
          },
        ]
      : []),
  ];

  const activeLightboxMedia =
    lightboxIndex !== null ? visualMedia[lightboxIndex] ?? null : null;

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* 1. TOP ACTION BAR */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="h-9 w-fit gap-1.5 px-2 text-xs font-semibold text-slate-blue-700 hover:bg-surface hover:text-primary"
        >
          <Link href="/dashboard/owner/properties">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to My Properties</span>
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            asChild
            size="sm"
            className="h-10 gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover sm:h-9"
          >
            <Link href={`/dashboard/owner/properties/${detail.id}/edit`}>
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit Property &amp; Media</span>
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            variant="outline"
            className="h-10 gap-1.5 rounded-xl border-border bg-surface px-3 text-xs font-medium sm:h-9"
          >
            <Link href={`/dashboard/owner/properties/${detail.id}/preview`}>
              <Eye className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              <span>Preview</span>
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            variant="outline"
            className="h-10 gap-1.5 rounded-xl border-border bg-surface px-3 text-xs font-medium sm:h-9"
          >
            <Link href={`/dashboard/owner/properties/${detail.id}/analytics`}>
              <BarChart3 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
              <span>Performance</span>
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            variant="outline"
            className="h-10 gap-1.5 rounded-xl border-border bg-surface px-3 text-xs font-medium sm:h-9"
          >
            <Link href={`/dashboard/owner/enquiries?propertyId=${encodeURIComponent(detail.id)}`}>
              <MessageSquareText className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Enquiries ({detail.analytics.enquiryCount})</span>
            </Link>
          </Button>
          {detail.status === "ACTIVE" ? (
            <Button
              asChild
              size="sm"
              variant="outline"
              className="h-10 gap-1.5 rounded-xl border-primary/25 bg-primary/5 px-3 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground sm:h-9"
            >
              <Link href={`/property/${detail.slug}`} target="_blank">
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>View Public Page</span>
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      {/* 2. PROPERTY HERO SUMMARY CARD */}
      <Card className="overflow-hidden rounded-2xl border-border bg-surface shadow-card">
        <CardContent className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          {/* Cover Photography Trigger */}
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border bg-background lg:aspect-auto lg:min-h-[250px]">
            {primaryImage ? (
              <>
                <Image
                  src={primaryImage.url}
                  alt={primaryImage.altText || detail.title}
                  fill
                  unoptimized={needsOriginalPhoto(primaryImage.url)}
                  sizes="(max-width: 1024px) 100vw, 320px"
                  className="object-cover"
                />
                <button
                  type="button"
                  onClick={() => setLightboxIndex(0)}
                  className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-foreground/80 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-sm transition hover:bg-foreground"
                >
                  <Maximize2 className="h-3 w-3" aria-hidden="true" />
                  <span className="sr-only">Open full-screen photo viewer, </span>
                  <span>
                    {visualMedia.length}{" "}
                    {visualMedia.length === 1 ? "media item" : "media items"}
                  </span>
                </button>
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-slate-blue-700">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="text-xs font-medium text-muted-foreground">
                  No cover photo uploaded yet
                </p>
                <Button asChild size="sm" variant="outline" className="mt-1 h-8 text-xs">
                  <Link href={`/dashboard/owner/properties/${detail.id}/edit`}>
                    Add Photos
                  </Link>
                </Button>
              </div>
            )}
          </div>

          {/* Identity, Price, Specs & Permitted Lifecycle Actions */}
          <div className="flex min-w-0 flex-col justify-between gap-5">
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <PropertyStatusBadge status={detail.status} />
                <Badge variant="outline" className="font-mono text-[11px]">
                  {detail.referenceCode}
                </Badge>
                <Badge
                  variant="secondary"
                  className="border-slate-blue-200 bg-slate-blue-50 text-[11px] font-semibold text-slate-blue-700"
                >
                  {[detail.purposeCode, detail.categoryName, detail.propertyTypeName].map(readableLabel).join(" · ")}
                </Badge>
                {detail.isVerified ? (
                  <Badge variant="success" className="gap-1 text-[11px]">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    Verified
                  </Badge>
                ) : null}
                {detail.pendingRevision ? (
                  <Badge variant="warning" className="gap-1 text-[11px]">
                    <Clock3 className="h-3 w-3" aria-hidden="true" />
                    Pending Revision Under Review
                  </Badge>
                ) : null}
              </div>

              <div>
                <h1 className="font-display text-2xl font-bold leading-snug text-foreground sm:text-[28px]">
                  {detail.title}
                </h1>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4 shrink-0 text-slate-blue-700" aria-hidden="true" />
                  <span>
                    {detail.locality}, {detail.city}, {detail.state}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 border-y border-border/80 py-3.5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {isRental ? "Monthly Rent" : "Asking Price"}
                  </p>
                  <p className="font-display text-2xl font-bold text-foreground tabular-nums">
                    {detail.price > 0
                      ? `${formatIndianPrice(detail.price).compactFormatted}${isRental ? " / mo" : ""}`
                      : "Price Not Set"}
                  </p>
                </div>
                {specRows.slice(0, 3).map((spec) => (
                  <div key={spec.label}>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {spec.label}
                    </p>
                    <p className="text-sm font-semibold text-foreground tabular-nums">
                      {spec.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Permitted Lifecycle Actions (Confirmed Safely via AlertDialog) */}
            <div className="flex flex-wrap items-center gap-2.5">
              {permittedActions.map((desc) => (
                <Button
                  key={desc.action}
                  type="button"
                  size="sm"
                  variant={
                    desc.tone === "primary"
                      ? "default"
                      : desc.tone === "destructive"
                        ? "ghost"
                        : "outline"
                  }
                  disabled={busyAction !== null}
                  onClick={() => handleActionClick(desc)}
                  className={cn(
                    "h-10 gap-1.5 rounded-xl px-4 text-xs font-semibold sm:h-9",
                    desc.tone === "primary" &&
                      "bg-primary text-primary-foreground hover:bg-primary-hover",
                    desc.tone === "secondary" &&
                      "border-border bg-surface text-foreground hover:bg-background",
                    desc.tone === "destructive" &&
                      "text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  )}
                >
                  {busyAction === desc.action ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ActionButtonIcon action={desc.action} />
                  )}
                  <span>{desc.label}</span>
                </Button>
              ))}

              {RENEWABLE_STATUSES.includes(detail.status) ? (
                <Button
                  asChild
                  size="sm"
                  variant="ghost"
                  className="h-10 gap-1.5 rounded-xl px-3 text-xs font-semibold text-primary hover:bg-primary/5 sm:h-9"
                >
                  <Link
                    href={`/dashboard/owner/listing-checkout?renew=${encodeURIComponent(detail.id)}`}
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Renew {LISTING_DAYS} Days ({formatPaise(LISTING_FEES.OWNER.renewal)})</span>
                  </Link>
                </Button>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Mutation Feedback / Concurrency Conflict Banner */}
      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "flex flex-col justify-between gap-3 rounded-2xl border p-4 text-sm font-medium sm:flex-row sm:items-center",
            feedback.type === "success"
              ? "border-emerald-300 bg-emerald-50/80 text-emerald-900"
              : "border-destructive/30 bg-destructive/5 text-destructive"
          )}
        >
          <span className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </span>
          {hasConcurrencyConflict ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={refreshing}
              onClick={() => void refreshDetail()}
              className="h-9 shrink-0 gap-1.5 border-border bg-surface text-xs font-semibold text-foreground"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", refreshing && "animate-spin")}
                aria-hidden="true"
              />
              <span>Refresh Latest Version</span>
            </Button>
          ) : null}
        </div>
      ) : null}

      {RENEWABLE_STATUSES.includes(detail.status) && detail.expiresAt ? (
        <p className="rounded-2xl border border-border bg-surface px-5 py-4 text-sm text-muted-foreground shadow-subtle">
          {detail.publishedAt ? `Published ${formatIstDate(detail.publishedAt)}. ` : ""}
          <span className="font-medium text-foreground">
            {new Date(detail.expiresAt).getTime() > Date.now() ? "Listing period runs until" : "Listing period ended on"}{" "}
            {formatIstDate(detail.expiresAt)}.
          </span>
        </p>
      ) : null}

      {/* 3. TRANSPARENT APPROVAL PROGRESS TRACKER */}
      <Card className="rounded-2xl border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border/80 px-5 py-4">
          <CardTitle className="font-display text-base font-bold text-foreground">
            Approval &amp; Visibility Progress
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5">
          <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {approvalStages.map((stage, idx) => (
              <li
                key={stage.id}
                className={cn(
                  "rounded-xl border p-3.5",
                  stage.state === "completed"
                    ? "border-emerald-200 bg-emerald-50/50"
                    : stage.state === "current"
                      ? "border-primary/35 bg-primary/5"
                      : stage.state === "attention"
                        ? "border-amber-300 bg-amber-50/70"
                        : "border-border/80 bg-background/40"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground tabular-nums">
                    Step 0{idx + 1}
                  </span>
                  {stage.state === "completed" ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  ) : stage.state === "attention" ? (
                    <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden="true" />
                  ) : stage.state === "current" && stage.id === "live" && detail.status === "ACTIVE" ? (
                    <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
                  ) : stage.state === "current" ? (
                    <Clock3 className="h-4 w-4 text-primary" aria-hidden="true" />
                  ) : null}
                </div>
                <p className="mt-1.5 text-sm font-semibold text-foreground">
                  {stage.label}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{stage.caption}</p>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      {/* Moderator Feedback Callout (Changes Required / Rejected) */}
      {detail.moderationReason &&
      (detail.status === "CHANGES_REQUESTED" || detail.status === "REJECTED") ? (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50/75 p-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="flex items-center gap-2 text-sm font-bold text-foreground">
              <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden="true" />
              <span>
                {detail.status === "CHANGES_REQUESTED"
                  ? "Changes Requested by Moderation Team"
                  : "Moderator Feedback"}
              </span>
            </p>
            <p className="text-sm leading-relaxed text-amber-950">
              {detail.moderationReason}
            </p>
          </div>
          <Button
            asChild
            size="sm"
            className="h-10 shrink-0 gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            <Link href={`/dashboard/owner/properties/${detail.id}/edit`}>
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit &amp; Update Listing</span>
            </Link>
          </Button>
        </div>
      ) : null}

      {/* Pending Revision Diff Card (Preserves live listing while revision is under review) */}
      {detail.pendingRevision ? (
        <Card className="rounded-2xl border-amber-300/80 bg-amber-50/40 shadow-subtle">
          <CardHeader className="border-b border-amber-200/80 px-5 py-4">
            <CardTitle className="flex items-center gap-2 font-display text-base font-bold text-foreground">
              <Clock3 className="h-4 w-4 text-amber-700" aria-hidden="true" />
              <span>Pending Revision Queued for Moderation</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-5 text-xs">
            <p className="leading-relaxed text-muted-foreground">
              Submitted {formatIstDateTime(detail.pendingRevision.submittedAt)}. {detail.status === "ACTIVE" || detail.status === "UNDER_OFFER"
                ? "Your published listing stays visible as it is until moderators approve or decline these updates."
                : "Your listing keeps its last approved details until moderators approve or decline these updates."}
            </p>
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2">
              {typeof detail.pendingRevision.candidate.title === "string" ? (
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Proposed Title
                  </span>
                  <p className="mt-0.5 text-sm font-semibold text-foreground">
                    {detail.pendingRevision.candidate.title}
                  </p>
                </div>
              ) : null}
              {typeof detail.pendingRevision.candidate.price === "number" ? (
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Proposed Price
                  </span>
                  <p className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
                    {formatIndianPrice(detail.pendingRevision.candidate.price).compactFormatted}
                  </p>
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* 4. REAL ENGAGEMENT SNAPSHOT */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        {[
          { label: "Total Views", value: detail.analytics.viewsTotal, icon: Eye, tone: "text-slate-blue-700 bg-slate-blue-50" },
          { label: "Unique Visitors", value: detail.analytics.uniqueViewsTotal, icon: Eye, tone: "text-slate-blue-700 bg-slate-blue-50" },
          { label: "Buyer Enquiries", value: detail.analytics.enquiryCount, icon: MessageSquareText, tone: "text-primary bg-primary/10" },
          { label: "Shortlisted", value: detail.analytics.favoriteCount, icon: Heart, tone: "text-slate-blue-700 bg-slate-blue-50" },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="rounded-2xl border-border bg-surface shadow-subtle">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
                  <span>{stat.label}</span>
                  <span className={cn("flex h-7 w-7 items-center justify-center rounded-lg", stat.tone)}>
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2 font-display text-2xl font-bold text-foreground tabular-nums">
                  {stat.value.toLocaleString("en-IN")}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 5. SPECIFICATIONS & DESCRIPTION */}
      <Card className="rounded-2xl border-border bg-surface shadow-subtle">
        <CardHeader className="border-b border-border/80 px-5 py-4">
          <CardTitle className="font-display text-lg text-foreground">
            Property Details &amp; Specifications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 p-5">
          {specRows.length > 0 ? (
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {specRows.map((row) => (
                <div
                  key={row.label}
                  className="rounded-xl border border-border/70 bg-background/50 p-3"
                >
                  <dt className="text-[11px] font-medium text-muted-foreground">
                    {row.label}
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}

          {detail.description ? (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Listing Description
              </p>
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                {detail.description}
              </p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* 6. MEDIA ASSETS (PHOTOS + SEPARATE FLOOR PLANS) & APPROVAL TIMELINE */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Card className="rounded-2xl border-border bg-surface shadow-subtle">
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/80 px-5 py-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg text-foreground">
              <Camera className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Photos &amp; Media ({detail.media.length})</span>
            </CardTitle>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="h-9 rounded-xl border-border bg-surface text-xs font-semibold"
            >
              <Link href={`/dashboard/owner/properties/${detail.id}/edit`}>
                Manage Media
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-5 p-5">
            {detail.media.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-background/50 px-4 py-8 text-center">
                <p className="text-sm font-semibold text-foreground">
                  No property media uploaded yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Upload clear interior, exterior, or floor plan images before submitting for review.
                </p>
              </div>
            ) : (
              <>
                {photos.length > 0 ? (
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Property Photos ({photos.length})
                    </p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {photos.map((m) => {
                        const idx = visualMedia.findIndex((v) => v.id === m.id);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => idx >= 0 && setLightboxIndex(idx)}
                            className="group overflow-hidden rounded-xl border border-border bg-background text-left transition hover:border-primary/40"
                          >
                            <div className="relative aspect-[4/3] w-full bg-surface-muted">
                              <Image
                                src={m.url}
                                alt={m.altText || detail.title}
                                fill
                                unoptimized={needsOriginalPhoto(m.url)}
                                sizes="180px"
                                className="object-cover transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:transform-none"
                              />
                              {m.isPrimary ? (
                                <span className="absolute left-2 top-2 rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground shadow-subtle">
                                  Cover
                                </span>
                              ) : null}
                            </div>
                            <div className="flex items-center justify-between gap-1 px-2.5 py-1.5 text-[10px]">
                              <span className="truncate font-medium text-foreground">
                                {m.altText || "Photo"}
                              </span>
                              <span className="shrink-0 text-muted-foreground">
                                {readableLabel(m.moderationStatus)}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {floorPlans.length > 0 ? (
                  <div className="space-y-2.5 border-t border-border/80 pt-4">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <Layers className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                      <span>Floor Plans ({floorPlans.length})</span>
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      {floorPlans.map((m) => {
                        const idx = visualMedia.findIndex((v) => v.id === m.id);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => idx >= 0 && setLightboxIndex(idx)}
                            className="overflow-hidden rounded-xl border border-border bg-surface text-left transition hover:border-primary/40"
                          >
                            <div className="relative aspect-[4/3] w-full bg-background/60 p-2">
                              <Image
                                src={m.url}
                                alt={m.floorPlanTitle || m.altText || "Floor plan"}
                                fill
                                unoptimized={needsOriginalPhoto(m.url)}
                                sizes="220px"
                                className="object-contain p-1"
                              />
                            </div>
                            <div className="border-t border-border/70 px-2.5 py-1.5 text-[11px] font-medium text-foreground">
                              {m.floorPlanTitle || "Floor Plan"}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </CardContent>
        </Card>

        {/* Chronological Approval & Status Timeline */}
        <Card className="rounded-2xl border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border/80 px-5 py-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg text-foreground">
              <History className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Approval &amp; Status Timeline</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            {detail.moderationHistory.length === 0 &&
            detail.statusHistory.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                Status updates and moderation decisions record here automatically as your listing progresses.
              </p>
            ) : (
              <ol className="space-y-3">
                {(detail.moderationHistory.length > 0
                  ? detail.moderationHistory.map((h) => ({
                      id: h.id,
                      title: listingEventTitle(h.toStatus, h.action),
                      // For the owner's own edit the stored reason is only a system note.
                      reason: h.action === "REVISION_SUBMITTED" ? null : h.reason,
                      actor: h.actorName,
                      createdAt: h.createdAt,
                    }))
                  : detail.statusHistory.map((s) => ({
                      id: s.id,
                      title: listingEventTitle(s.toStatus),
                      reason: s.reason,
                      actor: s.changedByName,
                      createdAt: s.createdAt,
                    }))
                ).slice(0, showFullTimeline ? undefined : TIMELINE_PREVIEW).map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-xl border border-border/80 bg-background/60 p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">{entry.title}</span>
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {formatIstDateTime(entry.createdAt)}
                      </span>
                    </div>
                    {entry.reason ? (
                      <p className="mt-1.5 leading-relaxed text-foreground/85">
                        {entry.reason}
                      </p>
                    ) : null}
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      By: {entry.actor}
                    </p>
                  </li>
                ))}
              </ol>
            )}
            {!showFullTimeline &&
            (detail.moderationHistory.length || detail.statusHistory.length) > TIMELINE_PREVIEW ? (
              <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => setShowFullTimeline(true)}>
                Show earlier updates
              </Button>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {/* ACCESSIBLE LIFECYCLE CONFIRMATION DIALOG */}
      <AlertDialog
        open={Boolean(pendingConfirm)}
        onOpenChange={(open) => {
          if (!open) setPendingConfirm(null);
        }}
      >
        <AlertDialogContent className="property25-theme property25-owner-shell rounded-2xl border border-border bg-surface p-6 sm:max-w-[460px]">
          <div className="space-y-2">
            <AlertDialogTitle className="font-display text-lg font-bold text-foreground">
              {pendingConfirm?.confirmTitle}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm leading-relaxed text-muted-foreground">
              {pendingConfirm?.confirmDescription}
            </AlertDialogDescription>
          </div>
          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertDialogCancel className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-foreground hover:bg-background">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!pendingConfirm) return;
                const action = pendingConfirm.action;
                setPendingConfirm(null);
                void runAction(action);
              }}
              className={cn(
                "inline-flex h-10 items-center justify-center rounded-xl px-4 text-xs font-semibold",
                pendingConfirm?.tone === "destructive"
                  ? "bg-destructive text-white hover:bg-destructive/90"
                  : "bg-primary text-primary-foreground hover:bg-primary-hover"
              )}
            >
              {pendingConfirm?.confirmButtonLabel}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      {/* FULLSCREEN ACCESSIBLE MEDIA LIGHTBOX */}
      <Dialog
        open={lightboxIndex !== null && Boolean(activeLightboxMedia)}
        onOpenChange={(open) => {
          if (!open) setLightboxIndex(null);
        }}
      >
        <DialogContent className="property25-theme property25-owner-shell max-w-4xl overflow-hidden rounded-2xl border border-border bg-surface p-4 sm:p-6">
          <DialogTitle className="font-display text-base font-bold text-foreground">
            {activeLightboxMedia?.floorPlanTitle ||
              activeLightboxMedia?.altText ||
              detail.title}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground tabular-nums">
            {lightboxIndex !== null
              ? `Item ${lightboxIndex + 1} of ${visualMedia.length} · Use arrow keys or buttons to browse`
              : ""}
          </DialogDescription>

          {activeLightboxMedia ? (
            <div className="space-y-4">
              <div className="relative h-[56vh] min-h-[280px] w-full overflow-hidden rounded-xl border border-border bg-background">
                <Image
                  src={activeLightboxMedia.url}
                  alt={activeLightboxMedia.altText || detail.title}
                  fill
                  unoptimized
                  sizes="(max-width: 1024px) 100vw, 880px"
                  className="object-contain p-2"
                />
              </div>

              {visualMedia.length > 1 ? (
                <div className="flex items-center justify-between gap-3">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setLightboxIndex((prev) =>
                        prev === null
                          ? 0
                          : (prev - 1 + visualMedia.length) % visualMedia.length
                      )
                    }
                    className="h-9 gap-1.5 rounded-xl text-xs font-semibold"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Previous</span>
                  </Button>
                  <span className="text-xs font-medium text-muted-foreground tabular-nums">
                    {(lightboxIndex ?? 0) + 1} / {visualMedia.length}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setLightboxIndex((prev) =>
                        prev === null ? 0 : (prev + 1) % visualMedia.length
                      )
                    }
                    className="h-9 gap-1.5 rounded-xl text-xs font-semibold"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
