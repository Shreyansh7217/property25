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
  ClipboardList,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Heart,
  History,
  Loader2,
  MapPin,
  Maximize2,
  MessageSquareText,
  PauseCircle,
  PlayCircle,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import {
  BrokerStatusBadge,
  BusinessMetricCard,
} from "@/components/broker/broker-dashboard-primitives";
import {
  PropertyCompletenessChecklist,
  PropertyStatusConfirmDialog,
  formatListingKind,
  formatListingWords,
  formatPropertyListingStatusLabel,
  formatPropertyPriceSummary,
  formatPurposeLabel,
  type BrokerPropertyStatusCommand,
} from "@/components/broker/broker-property-primitives";
import { ListingDocumentationEditor } from "@/components/broker/listing-documentation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCrmTimestampIst } from "@/lib/crm/ist-calendar";
import { cn } from "@/lib/utils/cn";
import { formatAreaSqft } from "@/lib/utils/format";
import type { BrokerPropertyDetail } from "@/types/broker-dashboard";
import { needsOriginalPhoto } from "@/lib/media/media-utils";

type CockpitTab = "overview" | "media" | "approval" | "documentation" | "team";

export function BrokerPropertyCockpit({
  initialDetail,
  eligibleAgents,
  initialTab = "overview",
  disableDocumentationFetch = false,
}: {
  initialDetail: BrokerPropertyDetail;
  eligibleAgents: Array<{ userId: string; fullName: string; roleLabel: string }>;
  initialTab?: CockpitTab;
  /** Used only by dev showroom preview where live API session is absent */
  disableDocumentationFetch?: boolean;
}) {
  const router = useRouter();
  const [detail, setDetail] = React.useState(initialDetail);
  const [activeTab, setActiveTab] = React.useState<CockpitTab>(initialTab);
  const [selectedAgentId, setSelectedAgentId] = React.useState(
    initialDetail.activeAssignment?.assignedToUserId ?? "__UNASSIGNED__"
  );
  const [assignmentNote, setAssignmentNote] = React.useState("");
  const [pendingCommand, setPendingCommand] = React.useState<BrokerPropertyStatusCommand | null>(
    null
  );
  const [lightboxMedia, setLightboxMedia] = React.useState<
    BrokerPropertyDetail["media"][number] | null
  >(null);
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const isRental = detail.purposeCode === "RENT" || detail.purposeCode === "LEASE";
  const price = formatPropertyPriceSummary(detail.price, detail.priceFrequency, detail.purposeCode);
  const cover = detail.media.find((m) => m.isPrimary) ?? detail.media[0];

  async function refresh() {
    const res = await fetch(`/api/broker/properties/${encodeURIComponent(detail.id)}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const fresh = (await res.json()) as BrokerPropertyDetail;
      setDetail(fresh);
      setSelectedAgentId(fresh.activeAssignment?.assignedToUserId ?? "__UNASSIGNED__");
    }
    router.refresh();
  }

  async function executeStatusCommand(action: BrokerPropertyStatusCommand) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/account/properties/${encodeURIComponent(detail.id)}/status`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action, expectedVersion: detail.version }),
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: "error", text: body.message ?? "Status update failed." });
        return;
      }
      setFeedback({
        type: "success",
        text: `Updated status to ${formatPropertyListingStatusLabel(String(body.status ?? action))}.`,
      });
      await refresh();
    } catch {
      setFeedback({ type: "error", text: "The change could not be saved. Check your connection and try again." });
    } finally {
      setPendingCommand(null);
      setBusy(false);
    }
  }

  async function saveAssignment(event: React.FormEvent) {
    event.preventDefault();
    if (!detail.organization) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/broker/agency/assignments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          agencyId: detail.organization.id,
          propertyId: detail.id,
          assignedToUserId: selectedAgentId === "__UNASSIGNED__" ? null : selectedAgentId,
          note: assignmentNote || null,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: body.message ?? "Could not update property assignment.",
        });
        return;
      }
      setAssignmentNote("");
      setFeedback({
        type: "success",
        text: body.assigneeName
          ? `Assigned "${detail.title}" to ${body.assigneeName}.`
          : `Removed active agent assignment from "${detail.title}".`,
      });
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  const lightboxIndex = lightboxMedia
    ? detail.media.findIndex((item) => item.id === lightboxMedia.id)
    : -1;
  const stepLightbox = (step: -1 | 1) => {
    const count = detail.media.length;
    if (lightboxIndex < 0 || count < 2) return;
    setLightboxMedia(detail.media[(lightboxIndex + step + count) % count] ?? null);
  };

  const showRejectionCallout =
    Boolean(detail.moderationReason) ||
    detail.status === "REJECTED" ||
    detail.status === "CHANGES_REQUESTED";

  return (
    <div className="space-y-5" data-testid="broker-property-cockpit">
      {/* 1. Architectural Cockpit Header */}
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="min-w-0 space-y-2">
            <Link
              href="/dashboard/broker/properties"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>All properties</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <BrokerStatusBadge
                status={detail.status}
                customLabel={formatPropertyListingStatusLabel(detail.status)}
              />
              <Badge variant="outline" className="bg-warm/60 font-mono text-[11px]">
                {detail.referenceCode}
              </Badge>
              <Badge variant="outline" className="text-[11px] font-medium text-slate-blue-700">
                {formatPurposeLabel(detail.purposeCode)} ·{" "}
                {formatListingKind(detail.categoryName, detail.propertyTypeName)}
              </Badge>
              {detail.isVerified ? (
                <Badge
                  variant="outline"
                  className="gap-1 border-success/35 bg-success/10 text-[11px] font-semibold text-success"
                >
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  Verified Listing
                </Badge>
              ) : null}
              {detail.organization ? (
                <Badge variant="outline" className="gap-1 text-[11px]">
                  <Building2 className="h-3 w-3 text-slate-blue-700" aria-hidden="true" />
                  {detail.organization.name}
                </Badge>
              ) : null}
            </div>

            <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground sm:text-[28px]">
              {detail.title}
            </h1>

            <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground sm:text-sm">
              <MapPin className="h-4 w-4 shrink-0 text-slate-blue-700" aria-hidden="true" />
              <span>
                {detail.locality}, {detail.city}, {detail.state}
              </span>
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {detail.canEdit ? (
              <Button asChild size="compact" className="h-9 gap-1.5 px-3 text-xs">
                <Link href={`/dashboard/broker/properties/${detail.id}/edit`}>
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit &amp; Media</span>
                </Link>
              </Button>
            ) : null}
            <Button asChild size="compact" variant="outline" className="h-9 gap-1.5 px-3 text-xs">
              <Link href={`/dashboard/broker/properties/${detail.id}/analytics`}>
                <BarChart3 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Analytics</span>
              </Link>
            </Button>
            <Button asChild size="compact" variant="outline" className="h-9 gap-1.5 px-3 text-xs">
              <Link href={`/dashboard/broker/properties/${detail.id}/preview`}>
                <Eye className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Private Preview</span>
              </Link>
            </Button>
            {detail.status === "ACTIVE" ? (
              <Button asChild size="compact" variant="outline" className="h-9 gap-1.5 px-3 text-xs border-primary/35 text-primary hover:bg-primary-subtle">
                <Link href={`/property/${detail.slug}`} target="_blank">
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Live Listing</span>
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      {/* Moderation Rejection / Changes-Requested Alert */}
      {showRejectionCallout ? (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-xs sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            <div>
              <p className="font-semibold text-foreground">
                What the reviewer said ({formatPropertyListingStatusLabel(detail.status)})
              </p>
              <p className="mt-0.5 leading-relaxed text-foreground/90">
                {detail.moderationReason ??
                  "Check the details and photos, then send the listing for review again."}
              </p>
            </div>
          </div>
          {detail.canEdit ? (
            <div className="flex shrink-0 items-center gap-2">
              <Button asChild size="compact" variant="outline" className="h-8 bg-surface text-xs">
                <Link href={`/dashboard/broker/properties/${detail.id}/edit`}>Edit Listing</Link>
              </Button>
              {["REJECTED", "CHANGES_REQUESTED"].includes(detail.status) ? (
                <Button
                  type="button"
                  size="compact"
                  disabled={busy}
                  onClick={() => setPendingCommand("RESUBMIT")}
                  className="h-8 text-xs"
                >
                  Resubmit
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Feedback Banner */}
      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center gap-2 rounded-xl border p-3.5 text-xs font-medium",
            feedback.type === "success"
              ? "border-success/35 bg-success/10 text-success"
              : "border-destructive/35 bg-destructive/10 text-destructive"
          )}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {/* 2. Real Engagement Performance Strip (Views vs Unique Visitors Clearly Separated) */}
      <section aria-label="Property performance snapshot">
        <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
          <BusinessMetricCard
            label="Total Views"
            value={detail.analytics.viewsTotal}
            supportingText="Times the page was opened"
            icon={<Eye className="h-4 w-4" />}
            tone="slate"
          />
          <BusinessMetricCard
            label="Unique Visitors"
            value={detail.analytics.uniqueViewsTotal}
            supportingText="Different people"
            icon={<Eye className="h-4 w-4" />}
            tone="slate"
          />
          <Link
            href={`/dashboard/broker/leads?q=${encodeURIComponent(detail.referenceCode)}`}
            className="block focus-visible:rounded-2xl">
            <BusinessMetricCard
              label="Property Enquiries"
              value={detail.analytics.enquiryCount}
              supportingText="See these leads"
              icon={<MessageSquareText className="h-4 w-4" />}
              tone="primary"
            />
          </Link>
          <BusinessMetricCard
            label="Saved Favorites"
            value={detail.analytics.favoriteCount}
            supportingText="Buyers who saved it"
            icon={<Heart className="h-4 w-4" />}
            tone="success"
          />
        </div>
      </section>

      {/* 3. Cockpit Section Tabs */}
      <div className="overflow-x-auto rounded-2xl border border-border bg-surface px-3 pt-1 shadow-subtle">
        <div
          role="tablist"
          aria-label="Property management sections"
          className="flex min-w-max items-center gap-1"
        >
          {(
            [
              { id: "overview", label: "Overview" },
              { id: "media", label: `Media (${detail.media.length})` },
              { id: "approval", label: `Approval & Timeline (${detail.moderationHistory.length})` },
              { id: "documentation", label: "Ownership & Docs" },
              { id: "team", label: "Team & Assignment" },
            ] as const
          ).map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative whitespace-nowrap px-3.5 py-2.5 text-xs font-semibold transition-colors",
                  selected ? "text-primary" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
                {selected ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 bottom-0 h-[2px] rounded-t-full bg-primary"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Tab Panels */}
      {activeTab === "overview" ? (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left Main Column */}
          <div className="space-y-5 lg:col-span-8">
            <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
              <div className="grid gap-5 p-5 md:grid-cols-[240px_minmax(0,1fr)]">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-border bg-warm md:h-full md:aspect-auto">
                  {cover ? (
                    <Image
                      src={cover.url}
                      alt={cover.altText || detail.title}
                      fill
                      unoptimized={needsOriginalPhoto(cover.url)}
                      sizes="240px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-1.5 text-xs text-muted-foreground">
                      <Building2 className="h-6 w-6" aria-hidden="true" />
                      <span>No cover photo</span>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <dl className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-3">
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                        Asking Price
                      </dt>
                      <dd
                        aria-label={price.accessibleFull}
                        className="mt-1 font-display text-xl font-bold tabular-nums text-primary"
                      >
                        {price.primary}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                        Carpet Area
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-foreground">
                        {detail.carpetAreaSqft ? formatAreaSqft(detail.carpetAreaSqft) : "Not set"}
                      </dd>
                    </div>
                    {detail.bedrooms !== null && detail.bedrooms !== undefined ? (
                      <div>
                        <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                          Configuration
                        </dt>
                        <dd className="mt-1 text-sm font-semibold text-foreground">
                          {detail.bedrooms} BHK
                        </dd>
                      </div>
                    ) : null}
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                        Legal Owner Record
                      </dt>
                      <dd className="mt-1 font-semibold text-foreground">
                        {detail.legalOwnerName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                        Listed By
                      </dt>
                      <dd className="mt-1 font-semibold text-foreground">{detail.listedByName}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                        Assigned Agent
                      </dt>
                      <dd className="mt-1 font-semibold text-primary">
                        {detail.activeAssignment?.assignedToName ?? "Unassigned"}
                      </dd>
                    </div>
                  </dl>

                  {/* Publication & Lifecycle Actions */}
                  {detail.canEdit ? (
                    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3.5">
                      {detail.status === "DRAFT" ||
                      detail.status === "CHANGES_REQUESTED" ||
                      detail.status === "REJECTED" ? (
                        <Button
                          type="button"
                          size="compact"
                          disabled={busy}
                          onClick={() =>
                            setPendingCommand(detail.status === "DRAFT" ? "SUBMIT" : "RESUBMIT")
                          }
                          className="h-9 gap-1.5 text-xs"
                        >
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {detail.status === "DRAFT"
                              ? "Submit for Approval"
                              : "Resubmit for Review"}
                          </span>
                        </Button>
                      ) : null}

                      {detail.status === "ACTIVE" ? (
                        <>
                          <Button
                            type="button"
                            size="compact"
                            variant="outline"
                            disabled={busy}
                            onClick={() => setPendingCommand("PAUSE")}
                            className="h-9 gap-1.5 text-xs"
                          >
                            <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Pause Visibility</span>
                          </Button>
                          <Button
                            type="button"
                            size="compact"
                            variant="outline"
                            disabled={busy}
                            onClick={() =>
                              setPendingCommand(isRental ? "MARK_RENTED" : "MARK_SOLD")
                            }
                            className="h-9 text-xs"
                          >
                            {isRental ? "Mark Rented" : "Mark Sold"}
                          </Button>
                        </>
                      ) : null}

                      {detail.status === "PAUSED" ? (
                        <Button
                          type="button"
                          size="compact"
                          disabled={busy}
                          onClick={() => setPendingCommand("RESUME")}
                          className="h-9 gap-1.5 text-xs"
                        >
                          <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Resume Live</span>
                        </Button>
                      ) : null}

                      {detail.status !== "ARCHIVED" ? (
                        <Button
                          type="button"
                          size="compact"
                          variant="ghost"
                          disabled={busy}
                          onClick={() => setPendingCommand("ARCHIVE")}
                          className="h-9 gap-1.5 text-xs text-destructive"
                        >
                          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Archive</span>
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </section>

            {/* Property Description */}
            <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
              <h2 className="font-display text-base font-bold text-foreground">
                Listing Description
              </h2>
              <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-foreground/90">
                {detail.description?.trim() ||
                  "No property description recorded yet. Edit this listing to add an accurate description."}
              </p>
            </section>
          </div>

          {/* Right Rail: Listing Completeness */}
          <div className="space-y-5 lg:col-span-4">
            <PropertyCompletenessChecklist
              title={detail.title}
              price={detail.price}
              description={detail.description}
              carpetAreaSqft={detail.carpetAreaSqft}
              mediaCount={detail.media.length}
              locality={detail.locality}
              city={detail.city}
            />
          </div>
        </div>
      ) : activeTab === "media" ? (
        /* Media Gallery Overview Panel */
        <section
          data-testid="cockpit-media-panel"
          className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-subtle"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3.5">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                <Camera className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Photos and files ({detail.media.length})</span>
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Photos, floor plans, videos and brochures you uploaded for this listing.
              </p>
            </div>
            {detail.canEdit ? (
              <Button asChild size="compact" className="h-9 gap-1.5 px-3 text-xs">
                <Link href={`/dashboard/broker/properties/${detail.id}/edit`}>
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Upload, Reorder &amp; Set Cover</span>
                </Link>
              </Button>
            ) : null}
          </div>

          {detail.media.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-warm/30 px-6 py-10 text-center text-xs text-muted-foreground">
              <Camera className="mx-auto h-7 w-7 text-slate-blue-700/50" aria-hidden="true" />
              <p className="mt-2 font-semibold text-foreground">No media uploaded yet</p>
              <p className="mt-1">
                A cover photograph is required before submitting this listing for moderation review.
              </p>
              {detail.canEdit ? (
                <Button asChild size="compact" variant="outline" className="mt-4">
                  <Link href={`/dashboard/broker/properties/${detail.id}/edit`}>
                    Open Media Uploader
                  </Link>
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
              {detail.media.map((item, idx) => (
                <div
                  key={item.id}
                  className="group overflow-hidden rounded-xl border border-border bg-warm/30"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxMedia(item)}
                    className="relative block aspect-[4/3] w-full overflow-hidden bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <Image
                      src={item.url}
                      alt={item.altText || `${detail.title} media ${idx + 1}`}
                      fill
                      unoptimized={needsOriginalPhoto(item.url)}
                      sizes="260px"
                      className="object-cover transition-transform duration-150 group-hover:scale-[1.02]"
                    />
                    <span className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#1E2936]/85 text-white opacity-95 shadow-subtle group-hover:opacity-100">
                      <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    {item.isPrimary ? (
                      <span className="absolute left-2 top-2 rounded-md bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                        Cover
                      </span>
                    ) : null}
                  </button>
                  <div className="flex items-center justify-between gap-2 px-3 py-2 text-[11px]">
                    <span className="truncate font-semibold text-foreground">
                      {formatListingWords(item.mediaType)}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      {formatListingWords(item.moderationStatus)}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : activeTab === "approval" ? (
        /* Approval Tracking & Chronological Moderation Timeline */
        <section
          data-testid="cockpit-approval-panel"
          className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-subtle"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3.5">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                <History className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Approval &amp; Moderation Timeline</span>
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Every recorded step of the review for this listing.
              </p>
            </div>
            <BrokerStatusBadge
              status={detail.status}
              customLabel={formatPropertyListingStatusLabel(detail.status)}
            />
          </div>

          {detail.moderationHistory.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-warm/30 px-6 py-8 text-center text-xs text-muted-foreground">
              Nothing here yet. The history starts when you send this listing for review.
            </div>
          ) : (
            <ol className="relative space-y-3 pl-5 before:absolute before:bottom-2 before:left-[11px] before:top-2 before:w-px before:bg-border">
              {detail.moderationHistory.map((h) => (
                <li key={h.id} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute -left-5 mt-1 flex h-[22px] w-[22px] items-center justify-center rounded-full border border-primary/30 bg-primary-subtle text-primary"
                  >
                    <History className="h-3 w-3" />
                  </span>
                  <div className="rounded-xl border border-border bg-warm/35 p-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-foreground">
                        {h.action
                          .toLowerCase()
                          .replaceAll("_", " ")
                          .replace(/\b\w/g, (ch) => ch.toUpperCase())}{" "}
                        <span className="font-normal text-muted-foreground">
                          ({h.fromStatus ? formatPropertyListingStatusLabel(h.fromStatus) : "New"} →{" "}
                          {formatPropertyListingStatusLabel(h.toStatus)})
                        </span>
                      </p>
                      <span
                        suppressHydrationWarning
                        className="text-[11px] tabular-nums text-muted-foreground"
                      >
                        {formatCrmTimestampIst(h.createdAt, true)} IST
                      </span>
                    </div>
                    {h.reason ? (
                      <p className="mt-1.5 leading-relaxed text-foreground/90">{h.reason}</p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      ) : activeTab === "documentation" ? (
        /* Ownership & Private Documentation */
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-subtle">
          <div className="mb-4 flex items-center gap-2 border-b border-border pb-3">
            <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-foreground">
              Private Ownership &amp; Verification Documents
            </h2>
          </div>
          {disableDocumentationFetch ? (
            <div className="rounded-xl border border-border bg-warm/40 p-4 text-xs text-muted-foreground">
              Private ownership documentation editor loads `/api/broker/properties/{detail.id}
              /documentation` in authenticated broker sessions. Supporting documents remain private
              and payment does not verify property ownership.
            </div>
          ) : (
            <ListingDocumentationEditor propertyId={detail.id} />
          )}
        </section>
      ) : (
        /* Team & Assignment Panel */
        <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-subtle">
          <div className="border-b border-border pb-3">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
              <UserCheck className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Agent Assignment &amp; Audit History</span>
            </h2>
          </div>

          {detail.canReassign && detail.organization ? (
            <form
              onSubmit={(e) => void saveAssignment(e)}
              className="grid gap-3 rounded-xl border border-border bg-warm/40 p-4 text-xs md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end"
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="cockpit-agent-select"
                  className="block font-semibold text-foreground"
                >
                  Authorized Agency Member
                </label>
                <select
                  id="cockpit-agent-select"
                  aria-label="Select assigned agent"
                  value={selectedAgentId}
                  onChange={(e) => setSelectedAgentId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground"
                >
                  <option value="__UNASSIGNED__">— Unassigned —</option>
                  {eligibleAgents.map((agent) => (
                    <option key={agent.userId} value={agent.userId}>
                      {agent.fullName} ({agent.roleLabel})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="cockpit-agent-note"
                  className="block font-semibold text-foreground"
                >
                  Handover Note (Optional)
                </label>
                <input
                  id="cockpit-agent-note"
                  value={assignmentNote}
                  onChange={(e) => setAssignmentNote(e.target.value)}
                  placeholder="e.g., Handle weekend site visits and seller coordination"
                  className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-xs text-foreground"
                />
              </div>
              <Button type="submit" size="compact" disabled={busy} className="h-10 gap-1.5 px-4">
                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Save Assignment</span>
              </Button>
            </form>
          ) : (
            <p className="rounded-xl border border-border bg-warm/35 p-4 text-xs text-muted-foreground">
              {detail.organization
                ? `Currently assigned to ${detail.activeAssignment?.assignedToName ?? "Unassigned"}. Only Agency Owners or Managers can reassign inventory.`
                : "Independent broker listing (not managed under a shared multi-agent agency)."}
            </p>
          )}

          {detail.assignmentHistory.length > 0 ? (
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Assignment Audit Log
              </p>
              {detail.assignmentHistory.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-border bg-warm/35 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{h.assignedToName}</span>
                    <Badge variant={h.isActive ? "success" : "outline"} className="text-[10px]">
                      {h.isActive ? "Active" : "Ended"}
                    </Badge>
                  </div>
                  <p suppressHydrationWarning className="mt-0.5 text-[11px] text-muted-foreground">
                    Assigned by {h.assignedByName} · {formatCrmTimestampIst(h.createdAt, true)} IST
                  </p>
                  {h.note ? <p className="mt-1 text-foreground/90">{h.note}</p> : null}
                </div>
              ))}
            </div>
          ) : null}
        </section>
      )}

      {/* Lightbox Media Preview Dialog */}
      <Dialog open={Boolean(lightboxMedia)} onOpenChange={(o) => !o && setLightboxMedia(null)}>
        <DialogContent
          className="property25-theme property25-broker-shell sm:max-w-[760px]"
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") stepLightbox(-1);
            if (event.key === "ArrowRight") stepLightbox(1);
          }}
        >
          <DialogHeader>
            <DialogTitle className="font-display text-base font-bold">
              {lightboxMedia?.isPrimary ? "Cover Photograph · " : ""}
              {lightboxMedia ? formatListingWords(lightboxMedia.mediaType) : ""}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {detail.title}
              {lightboxIndex >= 0 ? ` · ${lightboxIndex + 1} of ${detail.media.length}` : ""}
            </DialogDescription>
          </DialogHeader>
          {lightboxMedia ? (
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border bg-warm">
              {lightboxMedia.mediaType === "VIDEO" ? (
                <video
                  key={lightboxMedia.id}
                  src={lightboxMedia.url}
                  controls
                  preload="metadata"
                  className="h-full w-full object-contain"
                />
              ) : (
                <Image
                  src={lightboxMedia.url}
                  alt={lightboxMedia.altText || detail.title}
                  fill
                  unoptimized
                  sizes="720px"
                  className="object-contain"
                />
              )}
              {detail.media.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => stepLightbox(-1)}
                    aria-label="Previous photo"
                    className="absolute left-2 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface/95 text-foreground shadow-subtle hover:text-primary"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepLightbox(1)}
                    aria-label="Next photo"
                    className="absolute right-2 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface/95 text-foreground shadow-subtle hover:text-primary"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Status Confirmation Dialog */}
      <PropertyStatusConfirmDialog
        pendingAction={
          pendingCommand
            ? {
                propertyId: detail.id,
                propertyTitle: detail.title,
                currentStatus: detail.status,
                command: pendingCommand,
              }
            : null
        }
        busy={busy}
        onOpenChange={(open) => !open && setPendingCommand(null)}
        onConfirm={async () => {
          if (pendingCommand) await executeStatusCommand(pendingCommand);
        }}
      />
    </div>
  );
}
