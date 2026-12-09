"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Archive,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileEdit,
  Loader2,
  MapPin,
  PlusCircle,
  Rows3,
  Rows4,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { AdminPropertyImportDialog } from "@/components/admin/admin-property-import-dialog";
import {
  AdminDataTablePagination,
  AdminDataTableToolbar,
  AdminEmptyState,
  AdminErrorState,
  AdminKpiCard,
  AdminSlideDrawer,
  AdminStatusBadge,
  AdminTableSkeleton,
} from "@/components/admin/admin-primitives";
import { AdminShell } from "@/components/admin/admin-shell";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useIsMobileViewport } from "@/hooks/use-mobile-viewport";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatIndianPrice } from "@/lib/utils/format";
import type {
  AdminPropertyListResult,
  AdminPropertyRowDto,
} from "@/modules/properties/admin-service";
import type { ListingStatusValue } from "@/validations/property-admin";

interface PropertyDetailPayload {
  property: {
    id: string;
    slug?: string;
    referenceCode: string;
    title: string;
    description: string;
    status: ListingStatusValue;
    transactionType: string;
    category: string;
    propertyType: string;
    price: number;
    carpetAreaSqft: number | null;
    plotAreaSqft: number | null;
    reraRegistrationNo: string | null;
    isVerified: boolean;
    isFeatured: boolean;
    updatedAt?: string;
    publishedAt?: string | null;
    location: {
      city: string;
      locality: string;
      subLocality: string | null;
      state: string;
      pincode: string | null;
    };
    owner: { id: string; fullName: string; roles: string[]; status: string };
    organization: { id: string; name: string; type: string; status: string } | null;
    media: Array<{ id: string; url: string; altText: string | null; isPrimary: boolean }>;
  };
  allowedTransitions: ListingStatusValue[];
  auditLogs: Array<{
    id: string;
    action: string;
    actorName: string;
    previousState: unknown;
    nextState: unknown;
    createdAt: string;
  }>;
}

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function AdminPropertiesConsole({
  initialStatus = "ALL",
}: {
  initialStatus?: string;
}) {
  const [data, setData] = React.useState<AdminPropertyListResult>({
    items: [],
    totalCount: 0,
    page: 1,
    pageSize: 15,
    totalPages: 0,
    statusCounts: {},
    dbStatus: "connected",
  });
  const [q, setQ] = React.useState("");
  const [debouncedQ, setDebouncedQ] = React.useState("");
  const [status, setStatus] = React.useState(initialStatus);
  const [category, setCategory] = React.useState("ALL");
  const [transactionType, setTransactionType] = React.useState("ALL");
  const [sort, setSort] = React.useState("updated_desc");
  const [page, setPage] = React.useState(1);
  const isMobileViewport = useIsMobileViewport(767);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  // Quick View Slide Drawer state
  const [quickViewOpen, setQuickViewOpen] = React.useState(false);
  const [quickViewRow, setQuickViewRow] = React.useState<AdminPropertyRowDto | null>(null);
  const [quickViewDetail, setQuickViewDetail] = React.useState<PropertyDetailPayload | null>(null);
  const [quickViewLoading, setQuickViewLoading] = React.useState(false);

  // Status / Publish Dialog state
  const [reviewOpen, setReviewOpen] = React.useState(false);
  const [reviewDetail, setReviewDetail] = React.useState<PropertyDetailPayload | null>(null);
  const [reviewLoading, setReviewLoading] = React.useState(false);
  const [nextStatus, setNextStatus] = React.useState<ListingStatusValue>("ACTIVE");
  const [reason, setReason] = React.useState("");
  const [isVerified, setIsVerified] = React.useState(false);
  const [isFeatured, setIsFeatured] = React.useState(false);
  const [savingReview, setSavingReview] = React.useState(false);

  // Enterprise Bulk Selection, Table Density & Safe Bulk Operations (UI-17)
  const [importDialogOpen, setImportDialogOpen] = React.useState(false);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [tableDensity, setTableDensity] = React.useState<"comfortable" | "compact">("comfortable");
  const [bulkModalAction, setBulkModalAction] = React.useState<
    "PUBLISH" | "UNPUBLISH" | "ARCHIVE" | "MARK_VERIFIED" | null
  >(null);
  const [bulkReason, setBulkReason] = React.useState("");
  const [bulkRunning, setBulkRunning] = React.useState(false);
  const [bulkOutcome, setBulkOutcome] = React.useState<{
    action: string;
    requestedCount: number;
    succeededCount: number;
    failedCount: number;
    failedRecords: Array<{ id: string; title: string; reason: string }>;
  } | null>(null);

  // Reset bulk selection whenever filters or page change
  React.useEffect(() => {
    setSelectedIds([]);
  }, [page, status, category, transactionType, sort, debouncedQ]);

  // Debounce search input cleanly to avoid request storms
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQ(q.trim());
    }, 280);
    return () => window.clearTimeout(timer);
  }, [q]);

  const loadList = React.useCallback(
    async (targetPage = page, signal?: AbortSignal) => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          pageSize: "15",
          status,
          category,
          transactionType,
          sort,
        });
        if (debouncedQ) params.set("q", debouncedQ);

        const res = await fetch(`/api/admin/properties?${params.toString()}`, {
          cache: "no-store",
          signal,
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.message ?? "Could not load property inventory.");
        setData(body);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load property inventory.");
      } finally {
        setLoading(false);
      }
    },
    [page, status, category, transactionType, sort, debouncedQ]
  );

  React.useEffect(() => {
    const controller = new AbortController();
    void loadList(page, controller.signal);
    return () => controller.abort();
  }, [loadList, page]);

  const fetchPropertyDetail = async (id: string): Promise<PropertyDetailPayload> => {
    const res = await fetch(`/api/admin/properties/${encodeURIComponent(id)}`, {
      cache: "no-store",
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.message ?? "Could not load property details.");
    return body as PropertyDetailPayload;
  };

  const openQuickView = async (row: AdminPropertyRowDto) => {
    setQuickViewRow(row);
    setQuickViewOpen(true);
    setQuickViewDetail(null);
    setQuickViewLoading(true);
    setError("");
    try {
      const detail = await fetchPropertyDetail(row.id);
      setQuickViewDetail(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load property details.");
      setQuickViewOpen(false);
    } finally {
      setQuickViewLoading(false);
    }
  };

  const openReviewModal = async (rowOrId: AdminPropertyRowDto | string) => {
    const id = typeof rowOrId === "string" ? rowOrId : rowOrId.id;
    setReviewOpen(true);
    setReviewLoading(true);
    setReviewDetail(null);
    setReason("");
    setError("");
    try {
      const detail = await fetchPropertyDetail(id);
      setReviewDetail(detail);
      setNextStatus(detail.property.status);
      setIsVerified(detail.property.isVerified);
      setIsFeatured(detail.property.isFeatured);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load listing details.");
      setReviewOpen(false);
    } finally {
      setReviewLoading(false);
    }
  };

  const handleSubmitModeration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewDetail) return;
    setSavingReview(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(
        `/api/admin/properties/${encodeURIComponent(reviewDetail.property.id)}/status`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            nextStatus,
            reason: reason.trim() || undefined,
            isVerified,
            isFeatured,
          }),
        }
      );
      const body = await res.json();
      if (!res.ok) throw new Error(body.message ?? "Could not update property status.");
      setNotice(
        `Updated "${reviewDetail.property.title}" to ${String(body.status).replaceAll("_", " ")} and recorded an audit entry.`
      );
      setReviewOpen(false);
      setQuickViewOpen(false);
      await loadList(page);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setSavingReview(false);
    }
  };

  const hasActiveFilters =
    Boolean(q.trim()) ||
    status !== "ALL" ||
    category !== "ALL" ||
    transactionType !== "ALL" ||
    sort !== "updated_desc";

  const clearFilters = () => {
    setQ("");
    setDebouncedQ("");
    setStatus("ALL");
    setCategory("ALL");
    setTransactionType("ALL");
    setSort("updated_desc");
    setPage(1);
    setSelectedIds([]);
  };

  const visibleRowIds = React.useMemo(() => data.items.map((item) => item.id), [data.items]);
  const allVisibleSelected =
    visibleRowIds.length > 0 && visibleRowIds.every((id) => selectedIds.includes(id));

  const toggleSelectAllVisible = (checked: boolean) => {
    if (checked) {
      setSelectedIds(visibleRowIds);
    } else {
      setSelectedIds([]);
    }
  };

  const toggleSelectRow = (id: string, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? Array.from(new Set([...prev, id])) : prev.filter((item) => item !== id)
    );
  };

  const openBulkDialog = (
    action: "PUBLISH" | "UNPUBLISH" | "ARCHIVE" | "MARK_VERIFIED"
  ) => {
    setBulkModalAction(action);
    setBulkReason("");
    setBulkOutcome(null);
    setError("");
  };

  const handleConfirmBulkAction = async () => {
    if (!bulkModalAction || selectedIds.length === 0) return;
    if (bulkModalAction === "ARCHIVE" && bulkReason.trim().length < 5) {
      setError("Please provide an archive reason of at least 5 characters.");
      return;
    }
    setBulkRunning(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/admin/properties/bulk", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: bulkModalAction,
          propertyIds: selectedIds,
          reason: bulkReason.trim() || undefined,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.error ?? body.message ?? "Bulk property operation failed.");
      }
      setBulkOutcome({
        action: body.action ?? bulkModalAction,
        requestedCount: Number(body.requestedCount ?? selectedIds.length),
        succeededCount: Number(body.succeededCount ?? 0),
        failedCount: Number(body.failedCount ?? 0),
        failedRecords: Array.isArray(body.failedRecords) ? body.failedRecords : [],
      });
      const succeededSet = new Set<string>(
        Array.isArray(body.succeededIds) ? body.succeededIds : []
      );
      setSelectedIds((prev) => prev.filter((id) => !succeededSet.has(id)));
      if (Number(body.succeededCount ?? 0) > 0) {
        setNotice(
          `Bulk ${String(bulkModalAction).toLowerCase().replaceAll("_", " ")}: ${body.succeededCount} succeeded${
            body.failedCount > 0 ? `, ${body.failedCount} skipped/failed` : ""
          }. Audit entry recorded.`
        );
      }
      await loadList(page);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bulk operation failed.");
    } finally {
      setBulkRunning(false);
    }
  };

  const exportCsvHref = React.useMemo(() => {
    const params = new URLSearchParams();
    if (selectedIds.length > 0) {
      params.set("ids", selectedIds.join(","));
    } else {
      if (status !== "ALL") params.set("status", status);
      if (category !== "ALL") params.set("category", category);
      if (transactionType !== "ALL") params.set("transactionType", transactionType);
      if (debouncedQ) params.set("q", debouncedQ);
    }
    const qs = params.toString();
    return qs ? `/api/admin/properties/export?${qs}` : "/api/admin/properties/export";
  }, [selectedIds, status, category, transactionType, debouncedQ]);

  const cellPad = tableDensity === "compact" ? "px-3 py-2" : "px-4 py-3";

  const totalInventoryAll = Object.values(data.statusCounts).reduce((sum, n) => sum + n, 0);
  const liveCount = data.statusCounts.ACTIVE ?? 0;
  const pendingCount =
    (data.statusCounts.PENDING_MODERATION ?? 0) + (data.statusCounts.CHANGES_REQUESTED ?? 0);
  const draftCount = data.statusCounts.DRAFT ?? 0;

  return (
    <AdminShell
      title="Properties"
      eyebrow="Property Operations"
      description="Manage live and draft property listings, inspect details, verify disclosures, and publish changes to property25."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/properties">
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Public Search</span>
            </Link>
          </Button>
          <Button asChild variant="accent" size="sm" className="gap-1.5">
            <Link href="/admin/properties/new">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>Add Property</span>
            </Link>
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {error ? (
          <AdminErrorState
            title="Property operation failed"
            message={error}
            onRetry={() => void loadList(page)}
          />
        ) : null}

        {notice ? (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        ) : null}

        {/* Interactive Status KPI Cards */}
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <AdminKpiCard
            label="Total Properties"
            value={totalInventoryAll.toLocaleString("en-IN")}
            detail="All active & draft records"
            icon={Building2}
            active={status === "ALL"}
            onClick={() => {
              setStatus("ALL");
              setPage(1);
            }}
          />
          <AdminKpiCard
            label="Published Live"
            value={liveCount.toLocaleString("en-IN")}
            detail="Visible on public search"
            icon={CheckCircle2}
            tone="success"
            active={status === "ACTIVE"}
            onClick={() => {
              setStatus("ACTIVE");
              setPage(1);
            }}
          />
          <AdminKpiCard
            label="Pending Review"
            value={pendingCount.toLocaleString("en-IN")}
            detail="Moderation & revisions"
            icon={Clock}
            tone={pendingCount > 0 ? "warning" : "default"}
            active={status === "PENDING_MODERATION"}
            onClick={() => {
              setStatus("PENDING_MODERATION");
              setPage(1);
            }}
          />
          <AdminKpiCard
            label="Drafts"
            value={draftCount.toLocaleString("en-IN")}
            detail="Unpublished work in progress"
            icon={FileEdit}
            active={status === "DRAFT"}
            onClick={() => {
              setStatus("DRAFT");
              setPage(1);
            }}
          />
        </div>

        {/* Reusable Search & Filter Toolbar */}
        <AdminDataTableToolbar
          searchValue={q}
          onSearchChange={(val) => {
            setQ(val);
            setPage(1);
          }}
          onSearchSubmit={() => {
            setDebouncedQ(q.trim());
            setPage(1);
          }}
          searchPlaceholder="Search title, Ref code, city, locality, owner..."
          searchLabel="Search property listings"
          hasActiveFilters={hasActiveFilters}
          onClearFilters={clearFilters}
          resultSummary={`${data.totalCount.toLocaleString("en-IN")} matching`}
          filters={
            <>
              <Select
                value={status}
                onValueChange={(v) => {
                  setStatus(v);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Filter by listing status" className="h-9 w-[160px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  <SelectItem value="ACTIVE">Published Live</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="PENDING_MODERATION">Pending Review</SelectItem>
                  <SelectItem value="CHANGES_REQUESTED">Changes Requested</SelectItem>
                  <SelectItem value="PAUSED">Paused</SelectItem>
                  <SelectItem value="SOLD">Sold</SelectItem>
                  <SelectItem value="RENTED">Rented</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                  <SelectItem value="ARCHIVED">Archived</SelectItem>
                  <SelectItem value="EXPIRED">Expired</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={category}
                onValueChange={(v) => {
                  setCategory(v);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Filter by category" className="h-9 w-[145px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Categories</SelectItem>
                  <SelectItem value="RESIDENTIAL">Residential</SelectItem>
                  <SelectItem value="COMMERCIAL">Commercial</SelectItem>
                  <SelectItem value="PLOT_LAND">Plot / Land</SelectItem>
                  <SelectItem value="PG_COLIVING">PG / Co-living</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={transactionType}
                onValueChange={(v) => {
                  setTransactionType(v);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Filter by listing purpose" className="h-9 w-[128px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Purposes</SelectItem>
                  <SelectItem value="BUY">Buy / Sale</SelectItem>
                  <SelectItem value="RENT">Rent</SelectItem>
                  <SelectItem value="LEASE">Lease</SelectItem>
                  <SelectItem value="PG">PG / Co-living</SelectItem>
                  <SelectItem value="PLOT">Plot / Land</SelectItem>
                  <SelectItem value="COMMERCIAL">Commercial</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={sort}
                onValueChange={(v) => {
                  setSort(v);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Sort listings" className="h-9 w-[155px] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="updated_desc">Recently Updated</SelectItem>
                  <SelectItem value="created_desc">Newest Added</SelectItem>
                  <SelectItem value="price_desc">Price: High to Low</SelectItem>
                  <SelectItem value="price_asc">Price: Low to High</SelectItem>
                  <SelectItem value="status_asc">Status (A–Z)</SelectItem>
                </SelectContent>
              </Select>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setTableDensity((prev) =>
                    prev === "comfortable" ? "compact" : "comfortable"
                  )
                }
                aria-pressed={tableDensity === "compact"}
                title="Toggle table row density"
                className="hidden h-9 gap-1.5 text-xs md:inline-flex"
              >
                {tableDensity === "compact" ? (
                  <Rows4 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Rows3 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{tableDensity === "compact" ? "Compact" : "Comfortable"}</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setImportDialogOpen(true)}
                className="h-9 gap-1.5 text-xs"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Import Drafts</span>
              </Button>

              <Button asChild variant="outline" size="sm" className="h-9 gap-1.5 text-xs">
                <a href={exportCsvHref} download>
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{selectedIds.length > 0 ? "Export Selected" : "Export CSV"}</span>
                </a>
              </Button>
            </>
          }
        />

        {/* Contextual Safe Bulk Actions Toolbar */}
        {selectedIds.length > 0 ? (
          <div
            data-testid="bulk-selection-toolbar"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-primary">
              <Badge variant="accent" className="text-[11px]">
                {selectedIds.length} selected
              </Badge>
              <span className="text-muted-foreground">
                Every bulk change is validated per record and audit-logged.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="accent"
                onClick={() => openBulkDialog("PUBLISH")}
                className="h-8 text-xs"
              >
                Publish Eligible
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => openBulkDialog("UNPUBLISH")}
                className="h-8 text-xs"
              >
                Unpublish
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => openBulkDialog("MARK_VERIFIED")}
                className="h-8 text-xs"
              >
                Mark Verified
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => openBulkDialog("ARCHIVE")}
                className="h-8 gap-1 text-xs text-amber-800 hover:bg-amber-50"
              >
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Archive</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setSelectedIds([])}
                className="h-8 gap-1 text-xs"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </Button>
            </div>
          </div>
        ) : null}

        {/* Table / Skeleton / Empty State */}
        {loading ? (
          <AdminTableSkeleton
            rows={7}
            columns={6}
            showThumbnail={true}
            label="Loading property inventory..."
          />
        ) : data.items.length === 0 ? (
          <AdminEmptyState
            icon={Building2}
            title={
              hasActiveFilters
                ? "No properties match the current filters"
                : "No properties have been added yet"
            }
            description={
              hasActiveFilters
                ? "Try clearing your search query or adjusting status, category, or purpose filters."
                : "Create your first residential, commercial, plot, or PG property listing to publish on property25."
            }
            primaryAction={
              hasActiveFilters
                ? { label: "Clear Filters", onClick: clearFilters }
                : { label: "Add Property", href: "/admin/properties/new" }
            }
            secondaryAction={
              hasActiveFilters
                ? { label: "Add Property", href: "/admin/properties/new" }
                : undefined
            }
          />
        ) : (
          <Card className="overflow-hidden border-border bg-surface shadow-subtle">
            {isMobileViewport ? (
              <div
                data-testid="admin-properties-mobile-cards"
                className="divide-y divide-border"
              >
                {data.items.map((item) => (
                  <div key={item.id} className="space-y-3 p-4">
                    <div className="flex items-start gap-3">
                      <div className="pt-1">
                        <Checkbox
                          checked={selectedIds.includes(item.id)}
                          onCheckedChange={(checked) =>
                            toggleSelectRow(item.id, Boolean(checked))
                          }
                          aria-label={`Select ${item.title}`}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => void openQuickView(item)}
                        aria-label={`Quick view ${item.title}`}
                        className="flex h-14 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-section"
                      >
                        {item.primaryImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.primaryImageUrl}
                            alt={item.title}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <Building2
                            className="h-5 w-5 text-muted-foreground"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => void openQuickView(item)}
                          className="line-clamp-2 text-left text-sm font-bold text-primary hover:text-accent"
                        >
                          {item.title}
                        </button>
                        <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                          {item.referenceCode} · {item.locality}, {item.city}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="font-display text-sm font-extrabold text-primary">
                            {formatIndianPrice(item.price).compactFormatted}
                          </span>
                          <AdminStatusBadge status={item.status} />
                          {item.isVerified ? (
                            <Badge variant="success" className="text-[10px]">
                              Verified
                            </Badge>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void openQuickView(item)}
                        className="h-10 gap-1 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Quick View</span>
                      </Button>
                      <Button asChild variant="outline" size="sm" className="h-10 text-xs">
                        <Link href={`/admin/properties/${item.id}/edit`}>Edit</Link>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void openReviewModal(item)}
                        className="h-10 gap-1 text-xs"
                      >
                        <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                        <span>Status</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[990px] border-collapse text-left text-sm">
                <thead className="border-b border-border bg-section/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="w-10 px-4 py-3">
                      <Checkbox
                        checked={allVisibleSelected}
                        onCheckedChange={(checked) =>
                          toggleSelectAllVisible(Boolean(checked))
                        }
                        aria-label="Select all properties on this page"
                      />
                    </th>
                    <th className="px-4 py-3 font-semibold">Property</th>
                    <th className="px-4 py-3 font-semibold">Type &amp; Purpose</th>
                    <th className="px-4 py-3 font-semibold">Location</th>
                    <th className="px-4 py-3 font-semibold">Price</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Updated</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.items.map((item) => {
                    const isSelected = selectedIds.includes(item.id);
                    return (
                    <tr
                      key={item.id}
                      className={`align-middle transition-colors hover:bg-section/50 ${
                        isSelected ? "bg-accent/[0.04]" : ""
                      }`}
                    >
                      <td className={cellPad}>
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={(checked) =>
                            toggleSelectRow(item.id, Boolean(checked))
                          }
                          aria-label={`Select ${item.title}`}
                        />
                      </td>
                      <td className={cellPad}>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => void openQuickView(item)}
                            aria-label={`Quick view ${item.title}`}
                            className="flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-section transition hover:border-accent"
                          >
                            {item.primaryImageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.primaryImageUrl}
                                alt={item.title}
                                className="h-full w-full object-cover"
                                loading="lazy"
                              />
                            ) : (
                              <Building2
                                className="h-4 w-4 text-muted-foreground"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => void openQuickView(item)}
                              className="max-w-[240px] truncate text-left text-sm font-semibold text-primary transition-colors hover:text-accent"
                            >
                              {item.title}
                            </button>
                            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                              {item.referenceCode} · {item.mediaCount} photos
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className={`${cellPad} text-xs`}>
                        <p className="font-medium text-primary">
                          {item.propertyType.replaceAll("_", " ")}
                        </p>
                        <p className="text-muted-foreground">
                          {item.transactionType} · {item.category.replaceAll("_", " ")}
                        </p>
                      </td>

                      <td className={`${cellPad} text-xs`}>
                        <p className="font-medium text-primary">{item.locality}</p>
                        <p className="text-muted-foreground">
                          {item.city}, {item.state}
                        </p>
                      </td>

                      <td className={`whitespace-nowrap ${cellPad} text-sm font-semibold text-primary`}>
                        {formatIndianPrice(item.price).compactFormatted}
                      </td>

                      <td className={cellPad}>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <AdminStatusBadge status={item.status} />
                          {item.isVerified ? (
                            <Badge variant="success" className="gap-1 text-[10px]">
                              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                              <span>Verified</span>
                            </Badge>
                          ) : null}
                          {item.isFeatured ? (
                            <Badge variant="accent" className="gap-1 text-[10px]">
                              <Sparkles className="h-3 w-3" aria-hidden="true" />
                              <span>Featured</span>
                            </Badge>
                          ) : null}
                        </div>
                      </td>

                      <td className={`whitespace-nowrap ${cellPad} text-xs text-muted-foreground`}>
                        {formatShortDate(item.updatedAt)}
                      </td>

                      <td className={`whitespace-nowrap ${cellPad} text-right`}>
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => void openQuickView(item)}
                            className="h-8 gap-1 px-2.5 text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Quick View</span>
                          </Button>
                          <Button asChild variant="outline" size="sm" className="h-8 px-2.5 text-xs">
                            <Link href={`/admin/properties/${item.id}/edit`}>Edit</Link>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void openReviewModal(item)}
                            className="h-8 gap-1 px-2.5 text-xs"
                          >
                            <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                            <span>Status</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                  })}
                </tbody>
              </table>
              </div>
            )}

            <AdminDataTablePagination
              page={data.page}
              totalPages={data.totalPages}
              totalCount={data.totalCount}
              disabled={loading}
              onPageChange={setPage}
            />
          </Card>
        )}
      </div>

      {/* Property Quick View Slide Drawer */}
      <AdminSlideDrawer
        open={quickViewOpen}
        onClose={() => setQuickViewOpen(false)}
        title={quickViewDetail?.property.title ?? quickViewRow?.title ?? "Property Quick View"}
        subtitle={
          quickViewRow
            ? `Ref ${quickViewRow.referenceCode} · ${quickViewRow.locality}, ${quickViewRow.city}`
            : undefined
        }
        badge={
          quickViewDetail ? (
            <>
              <AdminStatusBadge status={quickViewDetail.property.status} />
              {quickViewDetail.property.isVerified ? (
                <Badge variant="success" className="text-[10px]">
                  Verified
                </Badge>
              ) : null}
              {quickViewDetail.property.isFeatured ? (
                <Badge variant="accent" className="text-[10px]">
                  Featured
                </Badge>
              ) : null}
            </>
          ) : null
        }
        testId="property-quick-view-drawer"
        footer={
          quickViewRow ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button asChild size="sm" variant="accent">
                  <Link href={`/admin/properties/${quickViewRow.id}/edit`}>Edit Property</Link>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link href={`/admin/properties/${quickViewRow.id}`}>Full Inspector</Link>
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {quickViewRow.status === "ACTIVE" ? (
                  <Button asChild size="sm" variant="ghost" className="gap-1">
                    <Link href={`/property/${quickViewRow.slug}`} target="_blank">
                      <span>Preview Live</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void openReviewModal(quickViewRow.id)}
                >
                  Change Status
                </Button>
              </div>
            </div>
          ) : null
        }
      >
        {quickViewLoading ? (
          <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
            <span>Loading property operational details...</span>
          </div>
        ) : quickViewDetail ? (
          <div className="space-y-5">
            {(() => {
              const cover = quickViewDetail.property.media[0];
              if (!cover) {
                return (
                  <div className="flex aspect-[16/9] items-center justify-center rounded-xl border border-dashed border-border bg-section text-xs text-muted-foreground">
                    No cover photograph attached yet
                  </div>
                );
              }
              return (
                <div className="overflow-hidden rounded-xl border border-border bg-section">
                  <MarketplaceImage
                    src={cover.url}
                    alt={cover.altText || quickViewDetail.property.title}
                    aspectClassName="aspect-[16/10]"
                    sizes="520px"
                  />
                </div>
              );
            })()}

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-section/60 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Listed Price
                </p>
                <p className="mt-1 font-display text-lg font-bold text-primary">
                  {formatIndianPrice(quickViewDetail.property.price).compactFormatted}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-section/60 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Classification
                </p>
                <p className="mt-1 text-sm font-semibold text-primary">
                  {quickViewDetail.property.propertyType.replaceAll("_", " ")}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {quickViewDetail.property.transactionType} ·{" "}
                  {quickViewDetail.property.category.replaceAll("_", " ")}
                </p>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-border bg-surface p-4 text-xs">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-primary">
                    {quickViewDetail.property.location.locality},{" "}
                    {quickViewDetail.property.location.city}
                  </p>
                  <p className="text-muted-foreground">
                    {quickViewDetail.property.location.state}
                    {quickViewDetail.property.location.pincode
                      ? ` · PIN ${quickViewDetail.property.location.pincode}`
                      : ""}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 border-t border-border pt-3">
                <div>
                  <span className="text-muted-foreground">Carpet / Plot Area</span>
                  <p className="font-semibold text-primary">
                    {quickViewDetail.property.carpetAreaSqft
                      ? `${quickViewDetail.property.carpetAreaSqft.toLocaleString("en-IN")} sq.ft`
                      : quickViewDetail.property.plotAreaSqft
                        ? `${quickViewDetail.property.plotAreaSqft.toLocaleString("en-IN")} sq.ft plot`
                        : "Not specified"}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">RERA Registration</span>
                  <p className="font-mono font-semibold text-primary">
                    {quickViewDetail.property.reraRegistrationNo ?? "Not provided"}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Advertiser</span>
                  <p className="font-semibold text-primary">
                    {quickViewDetail.property.organization?.name ??
                      quickViewDetail.property.owner.fullName}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Attached Media</span>
                  <p className="font-semibold text-primary">
                    {quickViewDetail.property.media.length} files
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Description Summary
              </h3>
              <p className="line-clamp-5 whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                {quickViewDetail.property.description}
              </p>
            </div>

            {quickViewDetail.auditLogs.length > 0 ? (
              <div className="space-y-2 rounded-xl border border-border bg-section/50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Recent Audit Trail</span>
                </p>
                <div className="space-y-1.5">
                  {quickViewDetail.auditLogs.slice(0, 4).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <code className="truncate font-mono text-[11px] text-accent">
                        {log.action}
                      </code>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {log.actorName} · {formatShortDate(log.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </AdminSlideDrawer>

      {/* Listing Status & Publication Dialog */}
      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Update Listing Status &amp; Publication</DialogTitle>
            <DialogDescription>
              Apply authorized status transitions, update verification badges against evidence, and record an audit trail entry.
            </DialogDescription>
          </DialogHeader>

          {reviewLoading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
              <span>Loading full property operational record...</span>
            </div>
          ) : reviewDetail ? (
            <form onSubmit={handleSubmitModeration} className="space-y-4">
              <div className="rounded-xl border border-border bg-section/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-primary">
                    {reviewDetail.property.title}
                  </p>
                  <AdminStatusBadge status={reviewDetail.property.status} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {reviewDetail.property.location.locality},{" "}
                  {reviewDetail.property.location.city} · Ref{" "}
                  {reviewDetail.property.referenceCode} ·{" "}
                  {formatIndianPrice(reviewDetail.property.price).compactFormatted}
                </p>
              </div>

              {reviewDetail.property.media.length > 0 ? (
                <div className="grid grid-cols-3 gap-2">
                  {reviewDetail.property.media.slice(0, 6).map((m) => (
                    <div key={m.id} className="overflow-hidden rounded-lg border border-border">
                      <MarketplaceImage
                        src={m.url}
                        alt={m.altText || reviewDetail.property.title}
                        aspectClassName="aspect-[16/10]"
                        sizes="200px"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No media attached to this listing.
                </p>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-primary">Next Status</label>
                  <Select
                    value={nextStatus}
                    onValueChange={(v) => setNextStatus(v as ListingStatusValue)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={reviewDetail.property.status}>
                        {reviewDetail.property.status.replaceAll("_", " ")} (Current)
                      </SelectItem>
                      {reviewDetail.allowedTransitions.map((st) => (
                        <SelectItem key={st} value={st}>
                          {st.replaceAll("_", " ")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col justify-end gap-2">
                  <label className="flex items-center gap-2 text-xs font-medium text-primary">
                    <Checkbox
                      checked={isVerified}
                      onCheckedChange={(s) => setIsVerified(Boolean(s))}
                    />
                    <span>Verified Property Flag</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-primary">
                    <Checkbox
                      checked={isFeatured}
                      onCheckedChange={(s) => setIsFeatured(Boolean(s))}
                    />
                    <span>Featured Showcase Flag</span>
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-primary">
                  Moderation Note / Status Reason
                </label>
                <Input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Required when Rejecting or Archiving (min 5 characters)..."
                />
              </div>

              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setReviewOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="accent" disabled={savingReview}>
                  {savingReview ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : null}
                  <span>Commit Status &amp; Audit Log</span>
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Safe Validated Bulk Action Confirmation & Partial-Failure Outcome Dialog */}
      <Dialog
        open={Boolean(bulkModalAction)}
        onOpenChange={(open) => {
          if (!open) {
            setBulkModalAction(null);
            setBulkOutcome(null);
          }
        }}
      >
        <DialogContent
          data-testid="bulk-confirm-dialog"
          className="max-h-[90vh] max-w-xl overflow-y-auto"
        >
          <DialogHeader>
            <DialogTitle>
              {bulkModalAction === "PUBLISH"
                ? "Confirm Bulk Publish"
                : bulkModalAction === "UNPUBLISH"
                  ? "Confirm Bulk Unpublish"
                  : bulkModalAction === "ARCHIVE"
                    ? "Confirm Bulk Archive"
                    : "Confirm Bulk Mark Verified"}
            </DialogTitle>
            <DialogDescription>
              {bulkModalAction === "PUBLISH"
                ? "Each selected property is validated individually for required title, description, price, and location. Incomplete drafts will never be published."
                : bulkModalAction === "UNPUBLISH"
                  ? "Selected live listings will transition to PAUSED and will be hidden from public search immediately."
                  : bulkModalAction === "ARCHIVE"
                    ? "Archived listings are removed from public discovery and require an audit reason."
                    : "Selected properties will receive the Verified badge with an immutable audit entry."}
            </DialogDescription>
          </DialogHeader>

          {bulkOutcome ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-border bg-section/60 p-3">
                  <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                    Requested
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-primary">
                    {bulkOutcome.requestedCount}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <p className="text-[11px] font-semibold uppercase text-emerald-800">
                    Succeeded
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-emerald-700">
                    {bulkOutcome.succeededCount}
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <p className="text-[11px] font-semibold uppercase text-amber-800">
                    Failed / Skipped
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-amber-700">
                    {bulkOutcome.failedCount}
                  </p>
                </div>
              </div>

              {bulkOutcome.failedRecords.length > 0 ? (
                <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Per-Record Validation &amp; Transition Issues</span>
                  </p>
                  <ul className="max-h-48 space-y-2 overflow-y-auto text-xs">
                    {bulkOutcome.failedRecords.map((rec) => (
                      <li
                        key={rec.id}
                        className="rounded-lg border border-amber-200/80 bg-surface p-2.5"
                      >
                        <p className="font-semibold text-primary">{rec.title}</p>
                        <p className="mt-0.5 text-amber-900">{rec.reason}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
                  All {bulkOutcome.succeededCount} selected records were updated and audit-logged cleanly.
                </p>
              )}

              <DialogFooter>
                <Button
                  type="button"
                  variant="accent"
                  onClick={() => {
                    setBulkModalAction(null);
                    setBulkOutcome(null);
                  }}
                >
                  Done
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-section/60 p-3.5 text-xs">
                <p className="font-semibold text-primary">
                  Selected Listings: {selectedIds.length} record{selectedIds.length === 1 ? "" : "s"}
                </p>
                <p className="mt-1 text-muted-foreground">
                  Maximum 50 records per batch. Permanent mass deletion is intentionally disabled for safety.
                </p>
              </div>

              {bulkModalAction === "ARCHIVE" || bulkModalAction === "UNPUBLISH" ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="bulk-operation-reason"
                    className="text-xs font-semibold text-primary"
                  >
                    {bulkModalAction === "ARCHIVE"
                      ? "Archive Reason (Required, min 5 characters)"
                      : "Optional Audit Reason"}
                  </label>
                  <Input
                    id="bulk-operation-reason"
                    value={bulkReason}
                    onChange={(e) => setBulkReason(e.target.value)}
                    placeholder={
                      bulkModalAction === "ARCHIVE"
                        ? "e.g., Duplicate inventory consolidated into primary listing"
                        : "Optional note for audit trail..."
                    }
                  />
                </div>
              ) : null}

              <DialogFooter>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setBulkModalAction(null)}
                  disabled={bulkRunning}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="accent"
                  disabled={
                    bulkRunning ||
                    (bulkModalAction === "ARCHIVE" && bulkReason.trim().length < 5)
                  }
                  onClick={() => void handleConfirmBulkAction()}
                >
                  {bulkRunning ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : null}
                  <span>Confirm Bulk Action</span>
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AdminPropertyImportDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        onImported={(count) => {
          setNotice(
            `Imported ${count} validated property ${count === 1 ? "draft" : "drafts"} (unpublished DRAFT status).`
          );
          void loadList(1);
        }}
      />
    </AdminShell>
  );
}
