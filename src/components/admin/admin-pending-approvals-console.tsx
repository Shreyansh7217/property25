"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  AdminConfirmDialog,
  AdminEmptyPanel,
  AdminErrorPanel,
  AdminFamilyStatusBadge,
  AdminMetricCard,
  AdminPanel,
} from "@/components/admin/admin-enterprise-primitives";
import {
  AdminPropertySubnav,
  PropertyCompletenessPanel,
  PropertyMediaGalleryViewer,
  PropertyModerationChecklist,
  PropertyThumbnail,
  StructuredRejectionDialog,
  formatAdminShortDate,
  formatRelativeAge,
  formatSafeIndianPrice,
} from "@/components/admin/property-management-primitives";
import { validatePropertyForPublication } from "@/lib/admin/bulk-property-helpers";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import type { AdminPropertyInspectorDto } from "@/modules/properties/admin-detail-service";
import type {
  AdminPropertyListResult,
  AdminPropertyRowDto,
} from "@/modules/properties/admin-service";
import type { ListingStatusValue } from "@/validations/property-admin";
import { formatCodeWords } from "@/lib/property/listing-words";

type ModerationQueueTab = "PENDING_MODERATION" | "CHANGES_REQUESTED" | "REJECTED";

export function AdminPendingApprovalsConsole({
  initialList,
  preloadedInspectorDetails,
}: {
  initialList?: AdminPropertyListResult;
  preloadedInspectorDetails?: Record<string, AdminPropertyInspectorDto>;
} = {}) {
  const [queueTab, setQueueTab] = React.useState<ModerationQueueTab>("PENDING_MODERATION");
  const [categoryFilter, setCategoryFilter] = React.useState("ALL");
  const [query, setQuery] = React.useState("");
  const [debouncedQuery, setDebouncedQuery] = React.useState("");

  const [listData, setListData] = React.useState<AdminPropertyListResult>(
    initialList ?? {
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 25,
      totalPages: 0,
      statusCounts: {},
      dbStatus: "connected",
    }
  );
  const [listLoading, setListLoading] = React.useState(!initialList);
  const [listError, setListError] = React.useState("");
  const skipFirstFetchRef = React.useRef(Boolean(initialList));

  const [selectedId, setSelectedId] = React.useState<string | null>(
    initialList?.items[0]?.id ?? null
  );
  const [detail, setDetail] = React.useState<AdminPropertyInspectorDto | null>(
    initialList?.items[0]?.id
      ? preloadedInspectorDetails?.[initialList.items[0].id] ?? null
      : null
  );
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [detailError, setDetailError] = React.useState("");

  // Decision controls
  const [approvalNote, setApprovalNote] = React.useState("");
  const [markVerifiedOnApprove, setMarkVerifiedOnApprove] = React.useState(false);
  const [confirmApproveOpen, setConfirmApproveOpen] = React.useState(false);
  const [structuredDialogMode, setStructuredDialogMode] = React.useState<
    "REJECTED" | "CHANGES_REQUESTED" | null
  >(null);
  const [busyDecision, setBusyDecision] = React.useState(false);
  const [moderatingMediaId, setModeratingMediaId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 280);
    return () => window.clearTimeout(timer);
  }, [query]);

  const loadQueue = React.useCallback(
    async (signal?: AbortSignal) => {
      setListLoading(true);
      setListError("");
      try {
        const params = new URLSearchParams({
          page: "1",
          pageSize: "25",
          status: queueTab,
          category: categoryFilter,
          sort: "created_desc",
        });
        if (debouncedQuery) params.set("q", debouncedQuery);
        const res = await fetch(`/api/admin/properties?${params.toString()}`, {
          cache: "no-store",
          signal,
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.message ?? "Could not load moderation queue.");
        setListData(body);
        setSelectedId((prev) => {
          const items = (body.items ?? []) as AdminPropertyRowDto[];
          if (prev && items.some((i) => i.id === prev)) return prev;
          return items[0]?.id ?? null;
        });
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setListError(err instanceof Error ? err.message : "Could not load moderation queue.");
      } finally {
        setListLoading(false);
      }
    },
    [queueTab, categoryFilter, debouncedQuery]
  );

  React.useEffect(() => {
    if (skipFirstFetchRef.current) {
      skipFirstFetchRef.current = false;
      return;
    }
    const controller = new AbortController();
    void loadQueue(controller.signal);
    return () => controller.abort();
  }, [loadQueue]);

  const loadDetail = React.useCallback(
    async (propertyId: string, signal?: AbortSignal) => {
      if (preloadedInspectorDetails?.[propertyId]) {
        setDetail(preloadedInspectorDetails[propertyId]);
        setMarkVerifiedOnApprove(preloadedInspectorDetails[propertyId].isVerified);
        setDetailError("");
        setDetailLoading(false);
        return;
      }
      setDetailLoading(true);
      setDetailError("");
      try {
        const res = await fetch(
          `/api/admin/properties/${encodeURIComponent(propertyId)}?scope=inspector`,
          { cache: "no-store", signal }
        );
        const body = await res.json();
        if (!res.ok) throw new Error(body.message ?? "Could not load property review details.");
        setDetail(body as AdminPropertyInspectorDto);
        setMarkVerifiedOnApprove(Boolean((body as AdminPropertyInspectorDto).isVerified));
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setDetailError(
          err instanceof Error ? err.message : "Could not load property review details."
        );
      } finally {
        setDetailLoading(false);
      }
    },
    [preloadedInspectorDetails]
  );

  React.useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    setApprovalNote("");
    const controller = new AbortController();
    void loadDetail(selectedId, controller.signal);
    return () => controller.abort();
  }, [selectedId, loadDetail]);

  const submitStatusDecision = async (
    targetStatus: ListingStatusValue,
    reasonText?: string
  ) => {
    if (!detail) return;
    setBusyDecision(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/properties/${encodeURIComponent(detail.id)}/status`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            nextStatus: targetStatus,
            reason: reasonText?.trim() || undefined,
            isVerified: targetStatus === "ACTIVE" ? markVerifiedOnApprove : detail.isVerified,
          }),
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.message ?? body.error ?? "Moderation decision could not be saved.");
      }

      setConfirmApproveOpen(false);
      setStructuredDialogMode(null);
      setApprovalNote("");
      setFeedback({
        type: "success",
        text: `Updated "${detail.title}" (${detail.referenceCode}) to ${targetStatus.replaceAll(
          "_",
          " "
        )} and recorded moderation audit history.`,
      });
      await loadQueue();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save moderation decision.",
      });
    } finally {
      setBusyDecision(false);
    }
  };

  const handleModerateMedia = async (mediaId: string, decision: "APPROVED" | "REJECTED") => {
    if (!detail) return;
    setModeratingMediaId(mediaId);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/properties/${encodeURIComponent(detail.id)}/media/${encodeURIComponent(mediaId)}`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            moderationStatus: decision,
            moderationNote:
              decision === "REJECTED"
                ? approvalNote.trim() || "Flagged during listing moderation review"
                : null,
          }),
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message ?? "Could not update media status.");
      setFeedback({ type: "success", text: `Property photo marked ${decision}.` });
      await loadDetail(detail.id);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Media moderation update failed.",
      });
    } finally {
      setModeratingMediaId(null);
    }
  };

  const visibleItems = React.useMemo(() => {
    if (!initialList) return listData.items;
    return listData.items.filter((item) => {
      const matchTab = item.status === queueTab;
      const matchCat = categoryFilter === "ALL" || item.category === categoryFilter;
      const qLower = debouncedQuery.toLowerCase();
      const matchQ =
        !qLower ||
        item.title.toLowerCase().includes(qLower) ||
        item.referenceCode.toLowerCase().includes(qLower) ||
        item.city.toLowerCase().includes(qLower) ||
        item.locality.toLowerCase().includes(qLower) ||
        item.ownerName.toLowerCase().includes(qLower);
      return matchTab && matchCat && matchQ;
    });
  }, [initialList, listData.items, queueTab, categoryFilter, debouncedQuery]);

  const pendingCount = listData.statusCounts.PENDING_MODERATION ?? 0;
  const changesCount = listData.statusCounts.CHANGES_REQUESTED ?? 0;
  const publishedCount = listData.statusCounts.ACTIVE ?? 0;
  const rejectedCount = listData.statusCounts.REJECTED ?? 0;

  const publicationCheck = React.useMemo(() => {
    if (!detail) return null;
    return validatePropertyForPublication({
      id: detail.id,
      title: detail.title,
      description: detail.description,
      price: detail.price,
      category: detail.category,
      propertyType: detail.propertyType,
      status: detail.status,
      location: { city: detail.location.city, locality: detail.location.locality },
      mediaCount: detail.mediaModerationItems.length,
    });
  }, [detail]);

  const canApprove = Boolean(detail?.allowedNextStatuses.includes("ACTIVE"));
  const canRequestChanges = Boolean(detail?.allowedNextStatuses.includes("CHANGES_REQUESTED"));
  const canReject = Boolean(detail?.allowedNextStatuses.includes("REJECTED"));

  return (
    <div data-testid="admin-pending-approvals-console" className="space-y-5">
      <AdminPropertySubnav active="pending" pendingBadgeCount={pendingCount} />

      {/* 4 Moderation Queue KPI Cards */}
      <section
        aria-label="Property moderation queue summary"
        className="grid grid-cols-2 gap-3 sm:gap-3.5 xl:grid-cols-4"
      >
        <button
          type="button"
          onClick={() => setQueueTab("PENDING_MODERATION")}
          className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AdminMetricCard
            label="Pending Approval"
            value={pendingCount.toLocaleString("en-IN")}
            supportingText="Waiting for a decision"
            icon={<Clock className="h-4 w-4" aria-hidden="true" />}
            tone="warning"
            className={
              queueTab === "PENDING_MODERATION"
                ? "border-amber-400 ring-1 ring-amber-600/20"
                : undefined
            }
          />
        </button>

        <button
          type="button"
          onClick={() => setQueueTab("CHANGES_REQUESTED")}
          className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AdminMetricCard
            label="Changes Requested"
            value={changesCount.toLocaleString("en-IN")}
            supportingText="Waiting for the advertiser"
            icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
            tone={changesCount > 0 ? "warning" : "slate"}
            className={
              queueTab === "CHANGES_REQUESTED"
                ? "border-amber-400 ring-1 ring-amber-600/20"
                : undefined
            }
          />
        </button>

        <AdminMetricCard
          label="Published Live"
          value={publishedCount.toLocaleString("en-IN")}
          supportingText="Visible to buyers"
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
          tone="success"
          href="/admin/properties?status=ACTIVE"
        />

        <button
          type="button"
          onClick={() => setQueueTab("REJECTED")}
          className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AdminMetricCard
            label="Rejected Listings"
            value={rejectedCount.toLocaleString("en-IN")}
            supportingText="Not approved"
            icon={<XCircle className="h-4 w-4" aria-hidden="true" />}
            tone={rejectedCount > 0 ? "danger" : "slate"}
            className={
              queueTab === "REJECTED" ? "border-rose-400 ring-1 ring-rose-600/20" : undefined
            }
          />
        </button>
      </section>

      {listError ? (
        <AdminErrorPanel
          title="Could not load moderation queue"
          message={listError}
          onRetry={() => void loadQueue()}
        />
      ) : null}

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs font-semibold",
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          )}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Filter & Queue Switcher Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-p25-neutral-200 bg-surface p-3.5 shadow-subtle lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[230px] flex-1 sm:flex-initial">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-blue-600"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, ref code, city, or submitter..."
              aria-label="Search moderation queue"
              className="h-9 w-full rounded-lg border border-p25-neutral-200 bg-surface pl-8 pr-3 text-xs text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-ring/20"
            />
          </div>

          <div role="tablist" aria-label="Moderation queue stage" className="flex flex-wrap gap-1">
            {(
              [
                { id: "PENDING_MODERATION", label: `Pending (${pendingCount})` },
                { id: "CHANGES_REQUESTED", label: `Changes Requested (${changesCount})` },
                { id: "REJECTED", label: `Rejected (${rejectedCount})` },
              ] as const
            ).map((tab) => {
              const active = queueTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setQueueTab(tab.id)}
                  className={cn(
                    "h-8 rounded-full border px-3 text-xs font-semibold transition-colors",
                    active
                      ? "border-burgundy-700 bg-burgundy-700 text-white"
                      : "border-p25-neutral-200 bg-surface text-slate-blue-700 hover:border-burgundy-300"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <select
          aria-label="Filter queue by property category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-9 rounded-lg border border-p25-neutral-200 bg-surface px-3 text-xs font-medium text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none"
        >
          <option value="ALL">All Categories</option>
          <option value="RESIDENTIAL">Residential</option>
          <option value="COMMERCIAL">Commercial</option>
          <option value="PLOT_LAND">Plot &amp; Land</option>
          <option value="PG_COLIVING">PG &amp; Co-living</option>
        </select>
      </div>

      {/* 3-Zone Split Property Review Workspace */}
      {listLoading ? (
        <div className="grid gap-5 xl:grid-cols-12">
          <Skeleton className="h-[480px] rounded-xl xl:col-span-4" />
          <Skeleton className="h-[480px] rounded-xl xl:col-span-5" />
          <Skeleton className="h-[480px] rounded-xl xl:col-span-3" />
        </div>
      ) : visibleItems.length === 0 ? (
        <AdminEmptyPanel
          icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
          title={
            queueTab === "PENDING_MODERATION"
              ? "No pending property approvals"
              : `No listings in ${queueTab.replaceAll("_", " ").toLowerCase()}`
          }
          description="New listings appear here when they are submitted."
          action={
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/properties">View All Properties</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 xl:grid-cols-12">
          {/* LEFT ZONE (3 cols): Scannable Moderation Queue */}
          <div className="min-w-0 xl:col-span-3 xl:sticky xl:top-20 xl:max-h-[calc(100dvh-6rem)] xl:self-start xl:overflow-y-auto">
            <AdminPanel
              title="Moderation Queue"
              badge={
                <span className="rounded-full bg-ivory-100 px-2 py-0.5 text-[11px] font-bold text-burgundy-700 tabular-nums">
                  {visibleItems.length}
                </span>
              }
              noPadding
            >
              <div className="max-h-[680px] divide-y divide-p25-neutral-200 overflow-y-auto">
                {visibleItems.map((row) => {
                  const selected = row.id === selectedId;
                  return (
                    <button
                      key={row.id}
                      type="button"
                      data-testid={`moderation-queue-item-${row.id}`}
                      onClick={() => setSelectedId(row.id)}
                      className={cn(
                        "flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                        selected ? "bg-burgundy-50/80" : "hover:bg-ivory-50/70"
                      )}
                    >
                      <PropertyThumbnail
                        src={row.primaryImageUrl}
                        alt={row.title}
                        mediaCount={row.mediaCount}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-xs font-bold text-p25-neutral-900">
                          {row.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-blue-700">
                          {row.locality}, {row.city} · {formatSafeIndianPrice(row.price)}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                          <AdminFamilyStatusBadge status={row.status} family="publication" />
                          <span className="font-mono text-[10.5px] text-slate-blue-600">
                            {formatRelativeAge(row.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-[10.5px] text-slate-blue-700">
                          By {row.organizationName ?? row.ownerName} ·{" "}
                          <span className="font-mono">{row.referenceCode}</span>
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </AdminPanel>
          </div>

          {/* CENTER ZONE (5 cols): Media, Specs, Location & Completeness Inspector */}
          <div className="min-w-0 space-y-5 xl:col-span-5">
            {detailLoading ? (
              <div className="space-y-4 rounded-xl border border-p25-neutral-200 bg-surface p-5">
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="aspect-[16/9] w-full rounded-xl" />
                <Skeleton className="h-28 w-full rounded-xl" />
              </div>
            ) : detailError ? (
              <AdminErrorPanel
                title="Could not load property review record"
                message={detailError}
                onRetry={() => selectedId && void loadDetail(selectedId)}
              />
            ) : detail ? (
              <AdminPanel
                testId="moderation-review-inspector"
                title={detail.title}
                description={`${detail.referenceCode} · Submitted ${formatAdminShortDate(
                  detail.createdAt
                )} · ${detail.transactionType} · ${formatCodeWords(detail.propertyType)}`}
                icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
                badge={<AdminFamilyStatusBadge status={detail.status} family="publication" />}
                action={
                  <Button asChild variant="outline" size="sm" className="h-8 gap-1 text-xs">
                    <Link href={`/admin/properties/${encodeURIComponent(detail.id)}`}>
                      <span>Full Inspector</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </Button>
                }
              >
                <div className="space-y-4">
                  <PropertyMediaGalleryViewer
                    items={detail.mediaModerationItems}
                    propertyTitle={detail.title}
                    onModerateMedia={(mediaId, decision) =>
                      void handleModerateMedia(mediaId, decision)
                    }
                    moderatingMediaId={moderatingMediaId}
                  />

                  {/* Price, Location & Submitter Summary */}
                  <div className="grid gap-3 rounded-xl border border-p25-neutral-200 bg-ivory-50/60 p-3.5 text-xs sm:grid-cols-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                        Asking Price &amp; Specs
                      </p>
                      <p className="mt-1 font-display text-base font-bold text-p25-neutral-900">
                        {formatSafeIndianPrice(detail.price)}
                      </p>
                      <p className="mt-0.5 text-slate-blue-700">
                        {detail.bedrooms ? `${detail.bedrooms} BHK · ` : ""}
                        {detail.carpetAreaSqft
                          ? `${detail.carpetAreaSqft.toLocaleString("en-IN")} sq.ft carpet`
                          : detail.plotAreaSqft
                            ? `${detail.plotAreaSqft.toLocaleString("en-IN")} sq.ft plot`
                            : "Area not specified"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-blue-700">
                        Location &amp; Submitter
                      </p>
                      <p className="mt-1 flex items-center gap-1 font-semibold text-p25-neutral-900">
                        <MapPin className="h-3 w-3 shrink-0 text-burgundy-700" aria-hidden="true" />
                        <span className="truncate">
                          {detail.location.locality}, {detail.location.city}
                        </span>
                      </p>
                      <p className="mt-0.5 truncate text-slate-blue-700">
                        {detail.organization?.name ?? detail.owner.fullName} (
                        {detail.owner.roles[0] ? formatCodeWords(detail.owner.roles[0]) : "Owner"})
                      </p>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="space-y-1">
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-blue-700">
                      Submitted Description
                    </p>
                    <p className="whitespace-pre-line rounded-xl border border-p25-neutral-200 bg-surface p-3 text-xs leading-relaxed text-p25-neutral-900">
                      {detail.description || "No listing description provided."}
                    </p>
                  </div>

                  {/* Completeness Audit */}
                  <PropertyCompletenessPanel
                    compact
                    input={{
                      title: detail.title,
                      description: detail.description,
                      price: detail.price,
                      city: detail.location.city,
                      locality: detail.location.locality,
                      carpetAreaSqft: detail.carpetAreaSqft,
                      builtUpAreaSqft: detail.builtUpAreaSqft,
                      superBuiltUpAreaSqft: detail.superBuiltUpAreaSqft,
                      plotAreaSqft: detail.plotAreaSqft,
                      bedrooms: detail.bedrooms,
                      mediaCount: detail.mediaModerationItems.length,
                      reraRegistrationNo: detail.reraRegistrationNo,
                    }}
                  />
                </div>
              </AdminPanel>
            ) : null}
          </div>

          {/* RIGHT ZONE (4 cols): Checklist, Warnings & Audited Decisions */}
          <div className="min-w-0 space-y-4 xl:col-span-4 xl:sticky xl:top-20 xl:max-h-[calc(100dvh-6rem)] xl:self-start xl:overflow-y-auto">
            {detail ? (
              <AdminPanel
                title="Moderation Decision"
                description="You decide. Every decision is recorded."
                icon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
              >
                <div className="space-y-4">
                  <PropertyModerationChecklist
                    propertyId={detail.id}
                    completenessInput={{
                      title: detail.title,
                      description: detail.description,
                      price: detail.price,
                      city: detail.location.city,
                      locality: detail.location.locality,
                      carpetAreaSqft: detail.carpetAreaSqft,
                      builtUpAreaSqft: detail.builtUpAreaSqft,
                      superBuiltUpAreaSqft: detail.superBuiltUpAreaSqft,
                      plotAreaSqft: detail.plotAreaSqft,
                      bedrooms: detail.bedrooms,
                      mediaCount: detail.mediaModerationItems.length,
                      reraRegistrationNo: detail.reraRegistrationNo,
                    }}
                  />

                  {publicationCheck && !publicationCheck.eligible ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-[11px] text-amber-950">
                      <p className="font-bold">Publication warnings detected:</p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4">
                        {publicationCheck.reasons.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <label className="block space-y-1.5 text-xs font-semibold text-p25-neutral-900">
                    <span>Approval / Review Note (Optional for approve)</span>
                    <textarea
                      rows={2}
                      maxLength={400}
                      value={approvalNote}
                      onChange={(e) => setApprovalNote(e.target.value)}
                      placeholder="Optional note for the record..."
                      className="w-full rounded-xl border border-p25-neutral-200 bg-surface px-3 py-2 text-xs text-p25-neutral-900 focus:border-burgundy-700 focus:outline-none focus:ring-2 focus:ring-ring/20"
                    />
                  </label>

                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-p25-neutral-900">
                    <Checkbox
                      checked={markVerifiedOnApprove}
                      onCheckedChange={(v) => setMarkVerifiedOnApprove(Boolean(v))}
                    />
                    <span>Apply Verified Badge upon approval</span>
                  </label>

                  <div className="flex flex-col gap-2 pt-1">
                    {canApprove ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyDecision}
                        onClick={() => setConfirmApproveOpen(true)}
                        className="h-10 w-full bg-burgundy-700 text-xs font-semibold text-white hover:bg-burgundy-800"
                      >
                        Approve &amp; Publish Listing
                      </Button>
                    ) : null}

                    <div className="grid grid-cols-2 gap-2">
                      {canRequestChanges ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyDecision}
                          onClick={() => setStructuredDialogMode("CHANGES_REQUESTED")}
                          className="h-9 border-amber-300 text-xs font-semibold text-amber-900 hover:bg-amber-50"
                        >
                          Request Changes
                        </Button>
                      ) : null}

                      {canReject ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyDecision}
                          onClick={() => setStructuredDialogMode("REJECTED")}
                          className="h-9 border-rose-300 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Reject Listing
                        </Button>
                      ) : null}
                    </div>

                    <Button asChild variant="ghost" size="sm" className="h-8 gap-1 text-xs">
                      <Link href={`/admin/properties/${encodeURIComponent(detail.id)}/preview`} target="_blank">
                        <span>Open Authorized Preview</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>

                  {detail.moderationHistory && detail.moderationHistory.length > 0 ? (
                    <div className="space-y-2 border-t border-p25-neutral-200 pt-3">
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-blue-700">
                        Prior Moderation History
                      </p>
                      <ul className="space-y-2">
                        {detail.moderationHistory.slice(0, 4).map((entry) => (
                          <li
                            key={entry.id}
                            className="rounded-lg border border-p25-neutral-200 bg-ivory-50/50 p-2.5 text-[11px]"
                          >
                            <p className="font-semibold text-p25-neutral-900">
                              {entry.fromStatus ? `${formatCodeWords(entry.fromStatus)} → ` : ""}
                              {formatCodeWords(entry.toStatus)}
                            </p>
                            <p className="mt-0.5 text-slate-blue-700">
                              {entry.actorEmail ?? "Admin"} · {formatAdminShortDate(entry.createdAt)}
                            </p>
                            {entry.reason ? (
                              <p className="mt-1 text-p25-neutral-900">{entry.reason}</p>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </AdminPanel>
            ) : null}
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Approve & Publish */}
      {detail ? (
        <>
          <AdminConfirmDialog
            open={confirmApproveOpen}
            onOpenChange={setConfirmApproveOpen}
            title={`Approve & Publish "${detail.title}"?`}
            description={`Transitions ${detail.referenceCode} from ${detail.status.replaceAll(
              "_",
              " "
            )} to ACTIVE (Published Live) on Property25 public search${
              markVerifiedOnApprove ? " with the Platform Verified badge" : ""
            } and records an audit entry.`}
            confirmLabel={busyDecision ? "Publishing..." : "Confirm Approve & Publish"}
            busy={busyDecision}
            onConfirm={() => void submitStatusDecision("ACTIVE", approvalNote)}
          />

          <StructuredRejectionDialog
            open={Boolean(structuredDialogMode)}
            onOpenChange={(open) => {
              if (!open) setStructuredDialogMode(null);
            }}
            mode={structuredDialogMode ?? "REJECTED"}
            propertyTitle={detail.title}
            referenceCode={detail.referenceCode}
            busy={busyDecision}
            onConfirm={(formattedReason) => {
              if (!structuredDialogMode) return;
              void submitStatusDecision(structuredDialogMode, formattedReason);
            }}
          />
        </>
      ) : null}
    </div>
  );
}
