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
  CheckCircle2,
  Clock3,
  Edit3,
  ExternalLink,
  Eye,
  Heart,
  History,
  Loader2,
  MapPin,
  MessageSquareText,
  PauseCircle,
  PlayCircle,
  Send,
  ShieldCheck,
} from "lucide-react";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatAreaSqft, formatIndianPrice } from "@/lib/utils/format";
import type { OwnerPropertyDetailDto } from "@/modules/owner/service";

export interface OwnerPropertyCockpitProps {
  initialDetail: OwnerPropertyDetailDto;
}

export function OwnerPropertyCockpit({ initialDetail }: OwnerPropertyCockpitProps) {
  const router = useRouter();
  const [detail, setDetail] = React.useState(initialDetail);
  const [busyAction, setBusyAction] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const isRental = detail.purposeCode === "RENT" || detail.purposeCode === "LEASE";

  async function refreshDetail() {
    const res = await fetch(
      `/api/owner/properties/${encodeURIComponent(detail.id)}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const fresh = (await res.json()) as OwnerPropertyDetailDto;
      setDetail(fresh);
    }
    router.refresh();
  }

  async function runAction(
    action:
      | "SUBMIT"
      | "RESUBMIT"
      | "PAUSE"
      | "RESUME"
      | "MARK_SOLD"
      | "MARK_RENTED"
      | "REOPEN_DRAFT"
      | "ARCHIVE"
  ) {
    setBusyAction(action);
    setFeedback(null);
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
        setFeedback({
          type: "error",
          text: body.message ?? "Could not execute status action.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: `Listing status updated to ${String(body.status).replaceAll("_", " ")}.`,
      });
      await refreshDetail();
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while updating listing status.",
      });
    } finally {
      setBusyAction(null);
    }
  }

  const primaryImage = detail.media[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="gap-1.5">
          <Link href="/dashboard/owner/properties">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to My Properties</span>
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild size="sm" variant="outline" className="gap-1.5">
            <Link href={`/dashboard/properties/${detail.id}/edit`}>
              <Edit3 className="h-3.5 w-3.5" />
              <span>Edit Property &amp; Media</span>
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="gap-1.5">
            <Link href={`/dashboard/owner/properties/${detail.id}/analytics`}>
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Analytics</span>
            </Link>
          </Button>
          <Button asChild size="sm" variant="ghost" className="gap-1.5">
            <Link href={`/dashboard/properties/${detail.id}/preview`}>
              <Eye className="h-3.5 w-3.5" />
              <span>Preview</span>
            </Link>
          </Button>
          {detail.status === "ACTIVE" ? (
            <Button asChild size="sm" variant="accent" className="gap-1.5">
              <Link href={`/property/${detail.slug}`} target="_blank">
                <ExternalLink className="h-3.5 w-3.5" />
                <span>View Public Page</span>
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      {/* Hero Summary Card */}
      <Card className="overflow-hidden border-border bg-surface shadow-card">
        <CardContent className="grid gap-6 p-6 md:grid-cols-[280px_minmax(0,1fr)]">
          <div className="relative h-52 w-full overflow-hidden rounded-xl border border-border bg-surface-muted md:h-full">
            {primaryImage ? (
              <Image
                src={primaryImage.url}
                alt={primaryImage.altText || detail.title}
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 280px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No cover photo uploaded
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <PropertyStatusBadge status={detail.status} />
              <Badge variant="outline" className="font-mono text-xs">
                {detail.referenceCode}
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {detail.purposeCode} · {detail.categoryName} · {detail.propertyTypeName}
              </Badge>
              {detail.isVerified ? (
                <Badge variant="success" className="gap-1 text-xs">
                  <ShieldCheck className="h-3.5 w-3.5" /> Verified
                </Badge>
              ) : null}
              {detail.pendingRevision ? (
                <Badge variant="warning" className="gap-1 text-xs">
                  <Clock3 className="h-3.5 w-3.5" /> Pending Revision Under Review
                </Badge>
              ) : null}
            </div>

            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">
                {detail.title}
              </h1>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4 text-accent" />
                <span>
                  {detail.locality}, {detail.city}, {detail.state}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-baseline gap-4 border-y border-border py-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Asking Price
                </p>
                <p className="font-display text-2xl font-bold text-foreground">
                  {detail.price > 0
                    ? `${formatIndianPrice(detail.price).compactFormatted}${isRental ? " / mo" : ""}`
                    : "Price Not Set"}
                </p>
              </div>
              {detail.carpetAreaSqft ? (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Carpet Area
                  </p>
                  <p className="text-sm font-semibold text-foreground">
                    {formatAreaSqft(detail.carpetAreaSqft)}
                  </p>
                </div>
              ) : null}
              {detail.bedrooms !== null ? (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Configuration
                  </p>
                  <p className="text-sm font-semibold text-foreground">
                    {detail.bedrooms} BHK
                  </p>
                </div>
              ) : null}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Version
                </p>
                <p className="font-mono text-sm font-semibold text-foreground">
                  v{detail.version}
                </p>
              </div>
            </div>

            {/* Lifecycle Action Controls */}
            <div className="flex flex-wrap items-center gap-2">
              {detail.status === "DRAFT" || detail.status === "CHANGES_REQUESTED" ? (
                <Button
                  type="button"
                  variant="accent"
                  disabled={busyAction !== null}
                  onClick={() =>
                    void runAction(
                      detail.status === "CHANGES_REQUESTED" ? "RESUBMIT" : "SUBMIT"
                    )
                  }
                  className="gap-1.5"
                >
                  {busyAction === "SUBMIT" || busyAction === "RESUBMIT" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span>
                    {detail.status === "CHANGES_REQUESTED"
                      ? "Resubmit for Review"
                      : "Submit for Approval"}
                  </span>
                </Button>
              ) : null}

              {detail.status === "REJECTED" ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={busyAction !== null}
                  onClick={() => void runAction("REOPEN_DRAFT")}
                >
                  Reopen as Draft
                </Button>
              ) : null}

              {detail.status === "ACTIVE" ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busyAction !== null}
                    onClick={() => void runAction("PAUSE")}
                    className="gap-1.5"
                  >
                    <PauseCircle className="h-4 w-4" />
                    <span>Pause Listing</span>
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={busyAction !== null}
                    onClick={() =>
                      void runAction(isRental ? "MARK_RENTED" : "MARK_SOLD")
                    }
                  >
                    {isRental ? "Mark Rented" : "Mark Sold"}
                  </Button>
                </>
              ) : null}

              {detail.status === "PAUSED" ? (
                <Button
                  type="button"
                  variant="default"
                  disabled={busyAction !== null}
                  onClick={() => void runAction("RESUME")}
                  className="gap-1.5"
                >
                  <PlayCircle className="h-4 w-4" />
                  <span>Resume Public Listing</span>
                </Button>
              ) : null}

              {detail.status !== "ARCHIVED" ? (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busyAction !== null}
                  onClick={() => void runAction("ARCHIVE")}
                  className="gap-1.5 text-muted-foreground hover:text-destructive"
                >
                  <Archive className="h-4 w-4" />
                  <span>Archive</span>
                </Button>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      {feedback ? (
        <div
          role="status"
          className={
            feedback.type === "success"
              ? "flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3.5 text-sm font-medium text-success"
              : "flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm font-medium text-destructive"
          }
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {/* Moderator Notice / Pending Revision Alert */}
      {detail.moderationReason &&
      (detail.status === "CHANGES_REQUESTED" || detail.status === "REJECTED") ? (
        <div className="rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm">
          <p className="font-semibold text-foreground">Moderator Feedback</p>
          <p className="mt-1 text-muted-foreground">{detail.moderationReason}</p>
        </div>
      ) : null}

      {detail.pendingRevision ? (
        <Card className="border-warning/40 bg-warning/5 shadow-subtle">
          <CardHeader className="border-b border-warning/25 pb-3">
            <CardTitle className="flex items-center gap-2 font-display text-base">
              <Clock3 className="h-4 w-4 text-warning" />
              <span>Pending Revision Queued for Moderation</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-4 text-xs">
            <p className="text-muted-foreground">
              Submitted{" "}
              {new Intl.DateTimeFormat("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              }).format(new Date(detail.pendingRevision.submittedAt))}
              . Your published live listing remains visible to buyers/tenants until moderators approve or decline these changes.
            </p>
            <div className="grid gap-2 rounded-xl border border-border bg-surface p-3 sm:grid-cols-2">
              {typeof detail.pendingRevision.candidate.title === "string" ? (
                <div>
                  <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                    Proposed Title
                  </span>
                  <p className="font-semibold text-foreground">
                    {detail.pendingRevision.candidate.title}
                  </p>
                </div>
              ) : null}
              {typeof detail.pendingRevision.candidate.price === "number" ? (
                <div>
                  <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                    Proposed Price
                  </span>
                  <p className="font-semibold text-foreground">
                    {formatIndianPrice(detail.pendingRevision.candidate.price).compactFormatted}
                  </p>
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Engagement Snapshot */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        {[
          { label: "Total Views", value: detail.analytics.viewsTotal, icon: Eye },
          { label: "Unique Visitors", value: detail.analytics.uniqueViewsTotal, icon: Eye },
          { label: "Enquiries", value: detail.analytics.enquiryCount, icon: MessageSquareText },
          { label: "Saved Favorites", value: detail.analytics.favoriteCount, icon: Heart },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="border-border bg-surface shadow-subtle">
              <CardContent className="p-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{stat.label}</span>
                  <Icon className="h-3.5 w-3.5 text-accent" />
                </div>
                <p className="mt-1.5 font-display text-2xl font-bold text-foreground">
                  {stat.value.toLocaleString("en-IN")}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Gallery Preview & Moderation Timeline */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-4">
            <CardTitle className="font-display text-lg">
              Media Assets ({detail.media.length})
            </CardTitle>
            <Button asChild size="sm" variant="outline">
              <Link href={`/dashboard/properties/${detail.id}/edit`}>Manage Media</Link>
            </Button>
          </CardHeader>
          <CardContent className="p-4">
            {detail.media.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No media uploaded yet. Upload exterior, interior, or floor plan media before submitting.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {detail.media.map((m) => (
                  <div
                    key={m.id}
                    className="overflow-hidden rounded-xl border border-border bg-background/50"
                  >
                    <div className="relative h-24 w-full bg-surface-muted">
                      {m.mediaType === "IMAGE" || m.mediaType === "SITE_PLAN" || m.mediaType === "FLOOR_PLAN" ? (
                        <Image
                          src={m.url}
                          alt={m.altText || detail.title}
                          fill
                          unoptimized
                          sizes="180px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[11px] font-medium text-muted-foreground">
                          {m.mediaType}
                        </div>
                      )}
                      {m.isPrimary ? (
                        <span className="absolute left-1.5 top-1.5 rounded bg-primary/90 px-1.5 py-0.5 text-[9px] font-bold text-white">
                          Cover
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center justify-between px-2 py-1.5 text-[10px]">
                      <span className="truncate font-medium text-foreground">
                        {m.floorPlanTitle || m.mediaType}
                      </span>
                      <span className="text-muted-foreground">{m.moderationStatus}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-surface shadow-subtle">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle className="flex items-center gap-2 font-display text-lg">
              <History className="h-4 w-4 text-accent" />
              <span>Approval &amp; Status Timeline</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {detail.moderationHistory.length === 0 && detail.statusHistory.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                Status and moderation events will record here automatically.
              </p>
            ) : (
              <ol className="space-y-3">
                {(detail.moderationHistory.length > 0
                  ? detail.moderationHistory.map((h) => ({
                      id: h.id,
                      title: `${h.action.replaceAll("_", " ")} (${h.fromStatus ?? "NEW"} → ${h.toStatus})`,
                      reason: h.reason,
                      actor: h.actorName,
                      createdAt: h.createdAt,
                    }))
                  : detail.statusHistory.map((s) => ({
                      id: s.id,
                      title: `Status changed (${s.fromStatus ?? "NEW"} → ${s.toStatus})`,
                      reason: s.reason,
                      actor: s.changedByName,
                      createdAt: s.createdAt,
                    }))
                ).map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-xl border border-border bg-background/50 p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">{entry.title}</span>
                      <span className="text-[11px] text-muted-foreground">
                        {new Intl.DateTimeFormat("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(new Date(entry.createdAt))}
                      </span>
                    </div>
                    {entry.reason ? (
                      <p className="mt-1 text-muted-foreground">{entry.reason}</p>
                    ) : null}
                    <p className="mt-1 text-[11px] text-muted-foreground/80">
                      By: {entry.actor}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
