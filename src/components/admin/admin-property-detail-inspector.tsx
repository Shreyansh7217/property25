"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  ExternalLink,
  History,
  ImageIcon,
  Layers,
  Loader2,
  MapPin,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
} from "lucide-react";
import { PropertyStatusBadge } from "@/components/property/property-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatAreaSqft, formatIndianPrice } from "@/lib/utils/format";
import type { AdminPropertyInspectorDto } from "@/modules/properties/admin-detail-service";
import type { ListingStatusValue } from "@/validations/property-admin";

export interface AdminPropertyDetailInspectorProps {
  initialDetail: AdminPropertyInspectorDto;
}

export function AdminPropertyDetailInspector({
  initialDetail,
}: AdminPropertyDetailInspectorProps) {
  const router = useRouter();
  const [detail, setDetail] = React.useState(initialDetail);

  // Permitted metadata editor state
  const [title, setTitle] = React.useState(initialDetail.title);
  const [description, setDescription] = React.useState(initialDetail.description);
  const [price, setPrice] = React.useState(String(initialDetail.price));
  const [reraNo, setReraNo] = React.useState(initialDetail.reraRegistrationNo ?? "");
  const [isNegotiable, setIsNegotiable] = React.useState(initialDetail.isPriceNegotiable);
  const [isVerified, setIsVerified] = React.useState(initialDetail.isVerified);
  const [isFeatured, setIsFeatured] = React.useState(initialDetail.isFeatured);
  const [metaReason, setMetaReason] = React.useState("");
  const [savingMeta, setSavingMeta] = React.useState(false);

  // Moderation status transition state
  const [nextStatus, setNextStatus] = React.useState<ListingStatusValue>(
    initialDetail.allowedNextStatuses[0] ?? initialDetail.status
  );
  const [modReason, setModReason] = React.useState("");
  const [savingStatus, setSavingStatus] = React.useState(false);
  const [moderatingMediaId, setModeratingMediaId] = React.useState<string | null>(null);

  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function refreshInspector() {
    const res = await fetch(
      `/api/admin/properties/${encodeURIComponent(detail.id)}?scope=inspector`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const fresh = (await res.json()) as AdminPropertyInspectorDto;
      setDetail(fresh);
      setTitle(fresh.title);
      setDescription(fresh.description);
      setPrice(String(fresh.price));
      setReraNo(fresh.reraRegistrationNo ?? "");
      setIsNegotiable(fresh.isPriceNegotiable);
      setIsVerified(fresh.isVerified);
      setIsFeatured(fresh.isFeatured);
      setNextStatus(fresh.allowedNextStatuses[0] ?? fresh.status);
    }
    router.refresh();
  }

  async function handleSaveMetadata(event: React.FormEvent) {
    event.preventDefault();
    setSavingMeta(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/properties/${encodeURIComponent(detail.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            description,
            price: Number(price),
            reraRegistrationNo: reraNo.trim() ? reraNo.trim() : null,
            isPriceNegotiable: isNegotiable,
            isVerified,
            isFeatured,
            reason: metaReason.trim() || undefined,
          }),
        }
      );
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: payload.message ?? "Failed to update property metadata.",
        });
        return;
      }
      setMetaReason("");
      await refreshInspector();
      setFeedback({
        type: "success",
        text: "Permitted property metadata updated cleanly and logged in Audit Trail.",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while saving property updates.",
      });
    } finally {
      setSavingMeta(false);
    }
  }

  async function submitStatusTransition(targetStatus: ListingStatusValue) {
    if (!targetStatus) return;
    setSavingStatus(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/properties/${encodeURIComponent(detail.id)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nextStatus: targetStatus,
            reason: modReason.trim() || undefined,
            isVerified,
            isFeatured,
          }),
        }
      );
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: payload.message ?? "Status transition failed.",
        });
        return;
      }
      setModReason("");
      await refreshInspector();
      setFeedback({
        type: "success",
        text: `Listing status updated to ${targetStatus.replaceAll("_", " ")}.`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while updating listing status.",
      });
    } finally {
      setSavingStatus(false);
    }
  }

  async function handleStatusTransition(event: React.FormEvent) {
    event.preventDefault();
    await submitStatusTransition(nextStatus);
  }

  async function handleMediaModeration(
    mediaId: string,
    moderationStatus: "APPROVED" | "REJECTED"
  ) {
    setModeratingMediaId(mediaId);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/properties/${encodeURIComponent(detail.id)}/media/${encodeURIComponent(mediaId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            moderationStatus,
            moderationNote:
              moderationStatus === "REJECTED"
                ? modReason.trim() || "Rejected by moderation review"
                : null,
          }),
        }
      );
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: payload.message ?? "Failed to update media moderation status.",
        });
        return;
      }
      await refreshInspector();
      setFeedback({
        type: "success",
        text: `Media asset marked ${moderationStatus}.`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while updating media moderation.",
      });
    } finally {
      setModeratingMediaId(null);
    }
  }

  async function handleRevisionDecision(decision: "APPROVE" | "REJECT") {
    setSavingStatus(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/properties/${encodeURIComponent(detail.id)}/revision`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision,
            reason:
              modReason.trim() ||
              (decision === "APPROVE"
                ? "Approved pending owner revision"
                : "Declined pending revision"),
          }),
        }
      );
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: payload.message ?? "Could not process pending revision.",
        });
        return;
      }
      await refreshInspector();
      setFeedback({
        type: "success",
        text:
          decision === "APPROVE"
            ? "Pending revision approved and published live."
            : "Pending revision declined while previous approved listing stays live.",
      });
    } finally {
      setSavingStatus(false);
    }
  }

  const publicUrl =
    detail.status === "ACTIVE"
      ? `/property/${detail.slug}`
      : `/admin/properties/${detail.id}/preview`;

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface p-5 shadow-subtle sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1 text-xs">
              <Link href="/admin/properties">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Listings</span>
              </Link>
            </Button>
            <PropertyStatusBadge status={detail.status} />
            <Badge variant="outline" className="font-mono text-[11px]">
              Ref: {detail.referenceCode}
            </Badge>
            {detail.isVerified ? (
              <Badge variant="success" className="gap-1 text-[11px]">
                <ShieldCheck className="h-3 w-3" />
                Verified
              </Badge>
            ) : null}
          </div>
          <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
            {detail.title}
          </h2>
          <p className="text-xs text-muted-foreground">
            {detail.categoryName || detail.category} ·{" "}
            {detail.propertyTypeName || detail.propertyType} ·{" "}
            {detail.location.locality}, {detail.location.city}, {detail.location.state} ·{" "}
            {formatIndianPrice(detail.price).compactFormatted}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button asChild variant="accent" size="sm" className="gap-1.5">
            <Link href={`/admin/properties/${detail.id}/edit`}>
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit in Full Property Wizard</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href={publicUrl} target="_blank" rel="noopener noreferrer">
              <span>{detail.status === "ACTIVE" ? "View Live Page" : "Open Authorized Preview"}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>

      {feedback ? (
        <div
          role="status"
          className={
            feedback.type === "success"
              ? "rounded-xl border border-success/40 bg-success/10 p-3.5 text-sm font-medium text-success"
              : "rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm font-medium text-destructive"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-xl border border-border bg-surface-muted/60 p-1.5">
          <TabsTrigger value="overview" className="gap-1.5">
            <Building2 className="h-3.5 w-3.5" />
            <span>Overview &amp; Metadata Edit</span>
          </TabsTrigger>
          <TabsTrigger value="specifications" className="gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Specs &amp; Taxonomy ({detail.highlights.length})</span>
          </TabsTrigger>
          <TabsTrigger value="media" className="gap-1.5">
            <ImageIcon className="h-3.5 w-3.5" />
            <span>Media ({detail.categorizedMedia.totalCount})</span>
          </TabsTrigger>
          <TabsTrigger value="advertiser" className="gap-1.5">
            <UserCheck className="h-3.5 w-3.5" />
            <span>Location &amp; Owner</span>
          </TabsTrigger>
          <TabsTrigger value="moderation" className="gap-1.5">
            <History className="h-3.5 w-3.5" />
            <span>Moderation &amp; Audit ({detail.auditLogs.length})</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Overview & Safe Admin Metadata Editor */}
        <TabsContent value="overview" className="space-y-6">
          <form onSubmit={handleSaveMetadata} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Card className="border-border bg-surface lg:col-span-8">
              <CardHeader>
                <CardTitle className="text-base font-semibold">
                  Permitted Editorial &amp; Pricing Metadata
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label htmlFor="admin-prop-title" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Listing Title
                  </label>
                  <Input
                    id="admin-prop-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    minLength={5}
                    maxLength={180}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="admin-prop-desc" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Editorial Description
                  </label>
                  <textarea
                    id="admin-prop-desc"
                    rows={6}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    minLength={20}
                    maxLength={6000}
                    required
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="admin-prop-price" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Quoted Price (INR)
                    </label>
                    <Input
                      id="admin-prop-price"
                      type="number"
                      min={0}
                      step="1"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-prop-rera" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      RERA Registration No.
                    </label>
                    <Input
                      id="admin-prop-rera"
                      value={reraNo}
                      onChange={(e) => setReraNo(e.target.value)}
                      placeholder="e.g. GGM/712/444/2023/88"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="admin-meta-reason" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Audit / Edit Reason
                  </label>
                  <Input
                    id="admin-meta-reason"
                    value={metaReason}
                    onChange={(e) => setMetaReason(e.target.value)}
                    placeholder="Reason logged cleanly in AuditLog..."
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="border-border bg-surface lg:col-span-4">
              <CardHeader>
                <CardTitle className="text-base font-semibold">
                  Trust Flags &amp; Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                  <Checkbox
                    checked={isVerified}
                    onCheckedChange={(v) => setIsVerified(Boolean(v))}
                  />
                  <span>Mark as property25 Verified</span>
                </label>

                <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                  <Checkbox
                    checked={isFeatured}
                    onCheckedChange={(v) => setIsFeatured(Boolean(v))}
                  />
                  <span>Featured Merchandising Slot</span>
                </label>

                <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                  <Checkbox
                    checked={isNegotiable}
                    onCheckedChange={(v) => setIsNegotiable(Boolean(v))}
                  />
                  <span>Price Negotiable</span>
                </label>

                <div className="space-y-1 rounded-lg border border-border bg-surface-muted/40 p-3 text-xs text-muted-foreground">
                  <p>
                    <strong className="text-foreground">Slug:</strong>{" "}
                    <span className="font-mono">{detail.slug}</span>
                  </p>
                  <p>
                    <strong className="text-foreground">Created:</strong>{" "}
                    {new Date(detail.createdAt).toLocaleString("en-IN")}
                  </p>
                  <p>
                    <strong className="text-foreground">Published:</strong>{" "}
                    {detail.publishedAt
                      ? new Date(detail.publishedAt).toLocaleString("en-IN")
                      : "Not Published"}
                  </p>
                </div>

                <Button
                  type="submit"
                  variant="default"
                  disabled={savingMeta}
                  className="w-full gap-2"
                >
                  {savingMeta ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>Save Permitted Metadata</span>
                </Button>
              </CardContent>
            </Card>
          </form>
        </TabsContent>

        {/* Tab 2: Specs & Taxonomy */}
        <TabsContent value="specifications" className="space-y-5">
          <Card className="border-border bg-surface">
            <CardHeader>
              <CardTitle className="text-base font-semibold">
                Area Breakdown &amp; Key Highlights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {detail.highlights.map((item) => (
                  <div
                    key={item.key}
                    className="rounded-lg border border-border bg-surface-muted/35 p-3"
                  >
                    <p className="text-[11px] font-medium uppercase text-muted-foreground">
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-foreground">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              {detail.areaBreakdown.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {detail.areaBreakdown.map((area) => (
                    <div
                      key={area.key}
                      className="rounded-lg border border-border bg-surface p-3 text-xs"
                    >
                      <p className="font-semibold text-foreground">{area.label}</p>
                      <p className="mt-1 text-muted-foreground">
                        {formatAreaSqft(area.sqft)} ({area.sqYd.toLocaleString("en-IN")} sq.yd.)
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}

              {detail.dynamicAttributeSections.length > 0 ? (
                <div className="space-y-4">
                  {detail.dynamicAttributeSections.map((group) => (
                    <div
                      key={group.sectionName}
                      className="rounded-xl border border-border bg-surface-muted/25 p-4"
                    >
                      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {group.sectionName}
                      </h4>
                      <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        {group.fields.map((field) => (
                          <div key={field.key} className="rounded border border-border bg-surface p-2.5 text-xs">
                            <dt className="text-muted-foreground">{field.label}</dt>
                            <dd className="mt-0.5 font-semibold text-foreground">
                              {field.displayValue}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No custom dynamic attribute payloads stored on this record.
                </p>
              )}

              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Linked Amenities ({detail.amenities.length})
                </h4>
                {detail.amenities.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {detail.amenities.map((amenity) => (
                      <Badge key={amenity.id} variant="secondary" className="gap-1">
                        <CheckCircle2 className="h-3 w-3 text-accent" />
                        <span>{amenity.name}</span>
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No amenities linked.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Categorized Media */}
        <TabsContent value="media" className="space-y-4">
          <Card className="border-border bg-surface">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Layers className="h-4 w-4 text-accent" />
                <span>Photos ({detail.categorizedMedia.photos.length}), Floor Plans ({detail.categorizedMedia.floorPlans.length}), Video/Tour ({detail.categorizedMedia.videos.length + detail.categorizedMedia.virtualTours.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {detail.mediaModerationItems.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {detail.mediaModerationItems.map((mediaItem) => {
                    const isPreviewableImage =
                      mediaItem.mediaType === "IMAGE" ||
                      mediaItem.mediaType === "SITE_PLAN" ||
                      (mediaItem.mediaType === "FLOOR_PLAN" &&
                        !/\.pdf$/i.test(mediaItem.url));

                    return (
                      <div
                        key={mediaItem.id}
                        className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface-muted/30"
                      >
                        <div className="relative aspect-[16/10] w-full bg-surface-muted">
                          {isPreviewableImage ? (
                            <Image
                              src={mediaItem.url}
                              alt={mediaItem.altText || detail.title}
                              fill
                              unoptimized
                              sizes="(max-width: 768px) 100vw, 33vw"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full flex-col items-center justify-center p-3 text-center text-xs text-muted-foreground">
                              <ImageIcon className="mb-1 h-5 w-5" />
                              <span className="font-medium text-foreground">
                                {mediaItem.mediaType.replaceAll("_", " ")}
                              </span>
                              <a
                                href={mediaItem.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-1 underline"
                              >
                                Open Asset
                              </a>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-1 flex-col justify-between gap-2 p-2.5 text-[11px]">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <span className="truncate font-semibold text-foreground">
                                {mediaItem.floorPlanTitle ||
                                  mediaItem.mediaCategory ||
                                  mediaItem.mediaType.replaceAll("_", " ")}
                              </span>
                              <div className="flex items-center gap-1">
                                {mediaItem.isPrimary ? (
                                  <Badge variant="accent" className="px-1.5 py-0 text-[9px]">
                                    Primary
                                  </Badge>
                                ) : null}
                                <Badge
                                  variant={
                                    mediaItem.moderationStatus === "APPROVED"
                                      ? "success"
                                      : mediaItem.moderationStatus === "REJECTED"
                                        ? "destructive"
                                        : "warning"
                                  }
                                  className="px-1.5 py-0 text-[9px]"
                                >
                                  {mediaItem.moderationStatus}
                                </Badge>
                              </div>
                            </div>
                            {mediaItem.caption ? (
                              <p className="truncate text-muted-foreground">{mediaItem.caption}</p>
                            ) : null}
                            {mediaItem.moderationNote ? (
                              <p className="text-[10px] text-destructive">
                                Note: {mediaItem.moderationNote}
                              </p>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-1.5 pt-1">
                            <Button
                              type="button"
                              size="sm"
                              variant={
                                mediaItem.moderationStatus === "APPROVED" ? "outline" : "accent"
                              }
                              className="h-7 flex-1 text-[11px]"
                              disabled={
                                moderatingMediaId === mediaItem.id ||
                                mediaItem.moderationStatus === "APPROVED"
                              }
                              onClick={() => handleMediaModeration(mediaItem.id, "APPROVED")}
                            >
                              Approve
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-7 flex-1 border-destructive/40 text-[11px] text-destructive hover:bg-destructive/10"
                              disabled={
                                moderatingMediaId === mediaItem.id ||
                                mediaItem.moderationStatus === "REJECTED"
                              }
                              onClick={() => handleMediaModeration(mediaItem.id, "REJECTED")}
                            >
                              Reject
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No image or document assets attached to this property listing.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Location, Owner & Org (Admin authorized internal view) */}
        <TabsContent value="advertiser" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card className="border-border bg-surface">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <MapPin className="h-4 w-4 text-accent" />
                  <span>Geographic Hierarchy</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <p><strong>City:</strong> {detail.location.city}</p>
                <p><strong>State:</strong> {detail.location.state}</p>
                <p><strong>Locality:</strong> {detail.location.locality}</p>
                {detail.location.subLocality ? (
                  <p><strong>Sub-locality:</strong> {detail.location.subLocality}</p>
                ) : null}
                <p><strong>Pincode:</strong> {detail.location.pincode || "—"}</p>
                {detail.societyName ? (
                  <p><strong>Society / Project Name:</strong> {detail.societyName}</p>
                ) : null}
                <p className="rounded-md border border-border/70 bg-surface-muted/40 p-2">
                  <strong>Private Internal Street / Unit Address (Admin-Only):</strong>{" "}
                  {detail.privateAddress || "Not provided"}
                </p>
                <p className="font-mono">
                  <strong>Coordinates:</strong>{" "}
                  {detail.location.latitude !== null && detail.location.longitude !== null
                    ? `${detail.location.latitude}, ${detail.location.longitude}`
                    : "Not set"}
                </p>
              </CardContent>
            </Card>

            <Card className="border-border bg-surface">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <UserCheck className="h-4 w-4 text-accent" />
                  <span>Accountability &amp; Advertiser (Admin View)</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <p>
                  <strong>Owner:</strong> {detail.owner.fullName} ({detail.owner.email})
                </p>
                {detail.listedBy ? (
                  <p>
                    <strong>Listed By:</strong> {detail.listedBy.fullName} ({detail.listedBy.email})
                  </p>
                ) : null}
                {detail.organization ? (
                  <p>
                    <strong>Organization:</strong> {detail.organization.name} ({detail.organization.type} · {detail.organization.status})
                  </p>
                ) : null}
                {detail.project ? (
                  <p>
                    <strong>Project:</strong> {detail.project.name} ({detail.project.reraRegistrationNo || "No RERA"})
                  </p>
                ) : null}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 5: Moderation Transition & Audit History */}
        <TabsContent value="moderation" className="space-y-5">
          {detail.pendingRevision ? (
            <Card className="border-warning/40 bg-warning/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <History className="h-4 w-4 text-warning" />
                  <span>Pending Owner Revision Queued</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <p className="text-muted-foreground">
                  Submitted {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(detail.pendingRevision.submittedAt))}. The live listing remains active while this revision is reviewed.
                </p>
                <div className="grid gap-2 rounded-lg border border-border bg-surface p-3 sm:grid-cols-2">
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
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="accent"
                    disabled={savingStatus}
                    onClick={() => void handleRevisionDecision("APPROVE")}
                    className="gap-1.5"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Approve &amp; Apply Revision</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={savingStatus}
                    className="border-destructive/40 text-destructive hover:bg-destructive/10"
                    onClick={() => void handleRevisionDecision("REJECT")}
                  >
                    Reject Revision
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : null}

          <Card className="border-border bg-surface">
            <CardHeader>
              <CardTitle className="text-base font-semibold">
                Lifecycle Moderation Decision
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleStatusTransition} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="admin-next-status" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Transition To Status
                    </label>
                    <select
                      id="admin-next-status"
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value as ListingStatusValue)}
                      disabled={detail.allowedNextStatuses.length === 0}
                      className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
                    >
                      {detail.allowedNextStatuses.length > 0 ? (
                        detail.allowedNextStatuses.map((statusOption) => (
                          <option key={statusOption} value={statusOption}>
                            {statusOption.replaceAll("_", " ")}
                          </option>
                        ))
                      ) : (
                        <option value={detail.status}>{detail.status}</option>
                      )}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="admin-mod-reason" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Moderation Reason / Notes
                    </label>
                    <Input
                      id="admin-mod-reason"
                      value={modReason}
                      onChange={(e) => setModReason(e.target.value)}
                      placeholder="Mandatory rationale for rejections or audits"
                    />
                  </div>
                </div>

                {detail.moderationReason ? (
                  <p className="rounded-lg border border-border bg-surface-muted/40 p-3 text-xs text-muted-foreground">
                    <strong>Last recorded moderation note:</strong> {detail.moderationReason}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="submit"
                    variant="accent"
                    disabled={savingStatus || detail.allowedNextStatuses.length === 0}
                    className="gap-2"
                  >
                    {savingStatus ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    <span>Apply Status Transition</span>
                  </Button>
                  {detail.allowedNextStatuses.includes("ACTIVE") ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={savingStatus}
                      className="border-success/40 text-success hover:bg-success/10"
                      onClick={() => submitStatusTransition("ACTIVE")}
                    >
                      Approve &amp; Publish
                    </Button>
                  ) : null}
                  {detail.allowedNextStatuses.includes("CHANGES_REQUESTED") ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={savingStatus}
                      onClick={() => submitStatusTransition("CHANGES_REQUESTED")}
                    >
                      Request Changes
                    </Button>
                  ) : null}
                  {detail.allowedNextStatuses.includes("REJECTED") ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={savingStatus}
                      className="border-destructive/40 text-destructive hover:bg-destructive/10"
                      onClick={() => submitStatusTransition("REJECTED")}
                    >
                      Reject
                    </Button>
                  ) : null}
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="border-border bg-surface">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <ShieldCheck className="h-4 w-4 text-accent" />
                <span>Moderation History ({detail.moderationHistory?.length ?? 0})</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {detail.moderationHistory && detail.moderationHistory.length > 0 ? (
                <div className="divide-y divide-border">
                  {detail.moderationHistory.map((item) => (
                    <div key={item.id} className="py-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">
                          {item.action} · {item.fromStatus ?? "—"} → {item.toStatus}
                        </span>
                        <span className="text-muted-foreground">
                          {new Date(item.createdAt).toLocaleString("en-IN")} ·{" "}
                          {item.actorEmail || "System"}
                        </span>
                      </div>
                      {item.reason ? (
                        <p className="mt-1 text-muted-foreground">Reason: {item.reason}</p>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No moderation decisions recorded yet.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="border-border bg-surface">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <History className="h-4 w-4 text-accent" />
                <span>Chronological Audit Trail</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {detail.auditLogs.length > 0 ? (
                <div className="divide-y divide-border">
                  {detail.auditLogs.map((log) => (
                    <div key={log.id} className="py-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {log.action}
                        </Badge>
                        <span className="text-muted-foreground">
                          {new Date(log.createdAt).toLocaleString("en-IN")} ·{" "}
                          {log.actorEmail || "System"}
                        </span>
                      </div>
                      {log.metadata ? (
                        <pre className="mt-1.5 overflow-x-auto rounded bg-surface-muted/50 p-2 font-mono text-[11px] text-muted-foreground">
                          {JSON.stringify(log.metadata, null, 2)}
                        </pre>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No audit events recorded on this property yet.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
