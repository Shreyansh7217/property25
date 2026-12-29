"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  Archive,
  Building2,
  CheckCircle2,
  Clock,
  Columns3,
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
  Star,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { AdminPropertyImportDialog } from "@/components/admin/admin-property-import-dialog";
import {
  AdminFamilyStatusBadge,
  AdminMetricCard,
} from "@/components/admin/admin-enterprise-primitives";
import {
  AdminDataTablePagination,
  AdminDataTableToolbar,
  AdminEmptyState,
  AdminErrorState,
  AdminSlideDrawer,
  AdminTableSkeleton,
} from "@/components/admin/admin-primitives";
import {
  AdminPropertySubnav,
  PropertyCompletenessPanel,
  PropertyThumbnail,
  formatSafeIndianPrice,
} from "@/components/admin/property-management-primitives";
import { AdminShell } from "@/components/admin/admin-shell";
import { MarketplaceImage } from "@/components/shared/marketplace-media";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminUrlFilters } from "@/components/admin/use-admin-url-filters";
import { cn } from "@/lib/utils/cn";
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
import type {
  AdminPropertyListResult,
  AdminPropertyRowDto,
} from "@/modules/properties/admin-service";
import type { ListingStatusValue } from "@/validations/property-admin";
import { formatCodeWords, formatListingWords, formatPurposeLabel } from "@/lib/property/listing-words";
import { needsOriginalPhoto } from "@/lib/media/media-utils";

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

export type AdminPropertyQuickViewPayload = PropertyDetailPayload;

export function AdminPropertiesConsole({
  initialStatus = "ALL",
  initialCategory = "ALL",
  initialTransactionType = "ALL",
  initialFeaturedOnly = "ALL",
  initialVerifiedOnly = "ALL",
  initialQuery = "",
  initialSort = "updated_desc",
  initialPage = 1,
  initialData,
  preloadedQuickView,
  skipShell = false,
}: {
  initialStatus?: string;
  initialCategory?: string;
  initialTransactionType?: string;
  initialFeaturedOnly?: string;
  initialVerifiedOnly?: string;
  initialQuery?: string;
  initialSort?: string;
  initialPage?: number;
  initialData?: AdminPropertyListResult;
  preloadedQuickView?: Record<string, PropertyDetailPayload>;
  skipShell?: boolean;
} = {}) {
  const [data, setData] = React.useState<AdminPropertyListResult>(
    initialData ?? {
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 15,
      totalPages: 0,
      statusCounts: {},
      dbStatus: "connected",
    }
  );
  const [q, setQ] = React.useState(initialQuery);
  const [debouncedQ, setDebouncedQ] = React.useState(initialQuery);
  const [status, setStatus] = React.useState(initialStatus);
  const [category, setCategory] = React.useState(initialCategory);
  const [transactionType, setTransactionType] = React.useState(initialTransactionType);
  const [featuredOnly, setFeaturedOnly] = React.useState(initialFeaturedOnly);
  const [verifiedOnly, setVerifiedOnly] = React.useState(initialVerifiedOnly);
  const [sort, setSort] = React.useState(initialSort);
  const [page, setPage] = React.useState(initialData?.page ?? initialPage);
  const isMobileViewport = useIsMobileViewport(767);
  const [loading, setLoading] = React.useState(!initialData);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const skipFirstFetchRef = React.useRef(Boolean(initialData));

  // Column visibility toggles
  const [columnsOpen, setColumnsOpen] = React.useState(false);
  const [showListedByCol, setShowListedByCol] = React.useState(false);
  const [showUpdatedCol, setShowUpdatedCol] = React.useState(false);

  // Quick View Slide Drawer state
  const [quickViewOpen, setQuickViewOpen] = React.useState(false);
  const [quickViewRow, setQuickViewRow] = React.useState<AdminPropertyRowDto | null>(null);
  const [quickViewDetail, setQuickViewDetail] = React.useState<PropertyDetailPayload | null>(null);
  const [quickViewLoading, setQuickViewLoading] = React.useState(false);
  const [quickViewTab, setQuickViewTab] = React.useState<"overview" | "quality" | "activity">(
    "overview"
  );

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
    "PUBLISH" | "UNPUBLISH" | "ARCHIVE" | "MARK_VERIFIED" | "MARK_FEATURED" | null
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
  }, [page, status, category, transactionType, featuredOnly, verifiedOnly, sort, debouncedQ]);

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
        if (featuredOnly !== "ALL") params.set("featuredOnly", featuredOnly);
        if (verifiedOnly !== "ALL") params.set("verifiedOnly", verifiedOnly);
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
        // A cancelled request must not switch off the loader of the one that replaced it.
        if (!signal?.aborted) setLoading(false);
      }
    },
    [page, status, category, transactionType, featuredOnly, verifiedOnly, sort, debouncedQ]
  );

  React.useEffect(() => {
    if (skipFirstFetchRef.current) {
      skipFirstFetchRef.current = false;
      return;
    }
    const controller = new AbortController();
    void loadList(page, controller.signal);
    return () => controller.abort();
  }, [loadList, page]);

  useAdminUrlFilters(
    {
      q: debouncedQ,
      status: status === "ALL" ? null : status,
      category: category === "ALL" ? null : category,
      transactionType: transactionType === "ALL" ? null : transactionType,
      featured: featuredOnly === "ALL" ? null : featuredOnly,
      verified: verifiedOnly === "ALL" ? null : verifiedOnly,
      sort: sort === "updated_desc" ? null : sort,
      page: page > 1 ? String(page) : null,
    },
    !skipShell,
    (saved) => {
      setQ(saved.q ?? "");
      setDebouncedQ(saved.q ?? "");
      setStatus(saved.status ?? "ALL");
      setCategory(saved.category ?? "ALL");
      setTransactionType(saved.transactionType ?? "ALL");
      setFeaturedOnly(saved.featured ?? "ALL");
      setVerifiedOnly(saved.verified ?? "ALL");
      setSort(saved.sort ?? "updated_desc");
      setPage(Number(saved.page ?? 1));
    }
  );

  const fetchPropertyDetail = async (id: string): Promise<PropertyDetailPayload> => {
    if (preloadedQuickView?.[id]) {
      return preloadedQuickView[id];
    }
    const res = await fetch(`/api/admin/properties/${encodeURIComponent(id)}`, {
      cache: "no-store",
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.message ?? "Could not load property details.");
    return body as PropertyDetailPayload;
  };

  const openQuickView = async (row: AdminPropertyRowDto) => {
    setQuickViewRow(row);
    setQuickViewTab("overview");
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
        `Updated "${reviewDetail.property.title}" to ${formatCodeWords(String(body.status))} and recorded an audit entry.`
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
    featuredOnly !== "ALL" ||
    verifiedOnly !== "ALL" ||
    sort !== "updated_desc";

  const clearFilters = () => {
    setQ("");
    setDebouncedQ("");
    setStatus("ALL");
    setCategory("ALL");
    setTransactionType("ALL");
    setFeaturedOnly("ALL");
    setVerifiedOnly("ALL");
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
    action: "PUBLISH" | "UNPUBLISH" | "ARCHIVE" | "MARK_VERIFIED" | "MARK_FEATURED"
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
        throw new Error(body.message ?? body.error ?? "Bulk property operation failed.");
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

  const cellPad = tableDensity === "compact" ? "px-2.5 py-2" : "px-3 py-3";

  const totalInventoryAll = Object.values(data.statusCounts).reduce((sum, n) => sum + n, 0);
  const liveCount = data.statusCounts.ACTIVE ?? 0;
  const pendingApprovalCount = data.statusCounts.PENDING_MODERATION ?? 0;
  const changesRequestedCount = data.statusCounts.CHANGES_REQUESTED ?? 0;
  const draftCount = data.statusCounts.DRAFT ?? 0;
  const rejectedCount = data.statusCounts.REJECTED ?? 0;

  const activeFilterChips: Array<{ id: string; label: string; onRemove: () => void }> = [];
  if (status !== "ALL") {
    activeFilterChips.push({
      id: "status",
      label: `Status: ${formatCodeWords(status)}`,
      onRemove: () => {
        setStatus("ALL");
        setPage(1);
      },
    });
  }
  if (category !== "ALL") {
    activeFilterChips.push({
      id: "category",
      label: `Category: ${formatCodeWords(category)}`,
      onRemove: () => {
        setCategory("ALL");
        setPage(1);
      },
    });
  }
  if (transactionType !== "ALL") {
    activeFilterChips.push({
      id: "tx",
      label: `Purpose: ${transactionType}`,
      onRemove: () => {
        setTransactionType("ALL");
        setPage(1);
      },
    });
  }
  if (featuredOnly === "true") {
    activeFilterChips.push({
      id: "featured",
      label: "Featured only",
      onRemove: () => {
        setFeaturedOnly("ALL");
        setPage(1);
      },
    });
  }
  if (verifiedOnly === "true") {
    activeFilterChips.push({
      id: "verified",
      label: "Verified only",
      onRemove: () => {
        setVerifiedOnly("ALL");
        setPage(1);
      },
    });
  }
  if (debouncedQ) {
    activeFilterChips.push({
      id: "q",
      label: `Search: "${debouncedQ}"`,
      onRemove: () => {
        setQ("");
        setDebouncedQ("");
        setPage(1);
      },
    });
  }

  const workspaceBody = (
    <div className="space-y-5">
      <AdminPropertySubnav
        active={featuredOnly === "true" ? "featured" : "all"}
        pendingBadgeCount={pendingApprovalCount}
      />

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
          className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>{notice}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-[11px] hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* 6 Honest Backend-Sourced Property Inventory KPI Cards (Zero Double Counting) */}
      <section
        aria-label="Property inventory overview"
        className="grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-3 2xl:grid-cols-6"
      >
        <button
          type="button"
          onClick={() => {
            setStatus("ALL");
            setFeaturedOnly("ALL");
            setPage(1);
          }}
          className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AdminMetricCard
            label="Total Properties"
            value={totalInventoryAll.toLocaleString("en-IN")}
            supportingText="All listings"
            icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
            tone="brand"
            className={
              status === "ALL" && featuredOnly === "ALL"
                ? "border-burgundy-300 ring-1 ring-burgundy-700/15"
                : undefined
            }
          />
        </button>

        <button
          type="button"
          onClick={() => {
            setStatus(status === "ACTIVE" ? "ALL" : "ACTIVE");
            setPage(1);
          }}
          className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AdminMetricCard
            label="Published Live"
            value={liveCount.toLocaleString("en-IN")}
            supportingText="Visible to buyers"
            icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
            tone="success"
            className={
              status === "ACTIVE" ? "border-emerald-400 ring-1 ring-emerald-600/20" : undefined
            }
          />
        </button>

        <button
          type="button"
          onClick={() => {
            setStatus(status === "PENDING_MODERATION" ? "ALL" : "PENDING_MODERATION");
            setPage(1);
          }}
          className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AdminMetricCard
            label="Pending Approval"
            value={pendingApprovalCount.toLocaleString("en-IN")}
            supportingText="Awaiting moderation"
            icon={<Clock className="h-4 w-4" aria-hidden="true" />}
            tone={pendingApprovalCount > 0 ? "warning" : "slate"}
            className={
              status === "PENDING_MODERATION"
                ? "border-amber-400 ring-1 ring-amber-600/20"
                : undefined
            }
          />
        </button>

        <button
          type="button"
          onClick={() => {
            setStatus(status === "CHANGES_REQUESTED" ? "ALL" : "CHANGES_REQUESTED");
            setPage(1);
          }}
          className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AdminMetricCard
            label="Changes Requested"
            value={changesRequestedCount.toLocaleString("en-IN")}
            supportingText="Sent back to the advertiser"
            icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
            tone={changesRequestedCount > 0 ? "warning" : "slate"}
            className={
              status === "CHANGES_REQUESTED"
                ? "border-amber-400 ring-1 ring-amber-600/20"
                : undefined
            }
          />
        </button>

        <button
          type="button"
          onClick={() => {
            setStatus(status === "DRAFT" ? "ALL" : "DRAFT");
            setPage(1);
          }}
          className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AdminMetricCard
            label="Drafts"
            value={draftCount.toLocaleString("en-IN")}
            supportingText="Not submitted yet"
            icon={<FileEdit className="h-4 w-4" aria-hidden="true" />}
            tone="slate"
            className={
              status === "DRAFT" ? "border-slate-blue-400 ring-1 ring-slate-blue-700/20" : undefined
            }
          />
        </button>

        <button
          type="button"
          onClick={() => {
            setStatus(status === "REJECTED" ? "ALL" : "REJECTED");
            setPage(1);
          }}
          className="rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AdminMetricCard
            label="Rejected"
            value={rejectedCount.toLocaleString("en-IN")}
            supportingText="Not approved"
            icon={<XCircle className="h-4 w-4" aria-hidden="true" />}
            tone={rejectedCount > 0 ? "danger" : "slate"}
            className={
              status === "REJECTED" ? "border-rose-400 ring-1 ring-rose-600/20" : undefined
            }
          />
        </button>
      </section>

      {/* Quick Operational Segment Switcher */}
      <div
        role="group"
        aria-label="Quick property inventory segments"
        className="flex flex-wrap items-center gap-1.5"
      >
        {[
          {
            id: "all",
            label: "All Listings",
            active:
              category === "ALL" &&
              transactionType === "ALL" &&
              featuredOnly === "ALL" &&
              verifiedOnly === "ALL",
            onClick: () => {
              setCategory("ALL");
              setTransactionType("ALL");
              setFeaturedOnly("ALL");
              setVerifiedOnly("ALL");
              setPage(1);
            },
          },
          {
            id: "residential",
            label: "Residential",
            active: category === "RESIDENTIAL",
            onClick: () => {
              setCategory(category === "RESIDENTIAL" ? "ALL" : "RESIDENTIAL");
              setPage(1);
            },
          },
          {
            id: "commercial",
            label: "Commercial",
            active: category === "COMMERCIAL",
            onClick: () => {
              setCategory(category === "COMMERCIAL" ? "ALL" : "COMMERCIAL");
              setPage(1);
            },
          },
          {
            id: "buy",
            label: "Sale Listings",
            active: transactionType === "BUY",
            onClick: () => {
              setTransactionType(transactionType === "BUY" ? "ALL" : "BUY");
              setPage(1);
            },
          },
          {
            id: "rent",
            label: "Rental Listings",
            active: transactionType === "RENT",
            onClick: () => {
              setTransactionType(transactionType === "RENT" ? "ALL" : "RENT");
              setPage(1);
            },
          },
          {
            id: "featured",
            label:
              typeof data.featuredCount === "number"
                ? `Featured (${data.featuredCount})`
                : "Featured Only",
            active: featuredOnly === "true",
            onClick: () => {
              setFeaturedOnly(featuredOnly === "true" ? "ALL" : "true");
              setPage(1);
            },
          },
          {
            id: "verified",
            label: "Verified Only",
            active: verifiedOnly === "true",
            onClick: () => {
              setVerifiedOnly(verifiedOnly === "true" ? "ALL" : "true");
              setPage(1);
            },
          },
        ].map((seg) => (
          <button
            key={seg.id}
            type="button"
            aria-pressed={seg.active}
            onClick={seg.onClick}
            className={cn(
              "h-8 rounded-full border px-3 text-xs font-semibold transition-colors",
              seg.active
                ? "border-burgundy-700 bg-burgundy-700 text-white"
                : "border-p25-neutral-200 bg-surface text-slate-blue-700 hover:border-burgundy-300 hover:text-p25-neutral-900"
            )}
          >
            {seg.label}
          </button>
        ))}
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
        searchPlaceholder="Search title, Ref code, city, locality, owner, or project..."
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
              <SelectTrigger aria-label="Filter by listing status" className="h-9 w-[155px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="ACTIVE">Published Live</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="PENDING_MODERATION">Pending Review</SelectItem>
                <SelectItem value="CHANGES_REQUESTED">Changes Requested</SelectItem>
                <SelectItem value="PAUSED">Paused</SelectItem>
                <SelectItem value="UNDER_OFFER">Under Offer</SelectItem>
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
              <SelectTrigger aria-label="Filter by category" className="h-9 w-[140px] text-xs">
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
              <SelectTrigger aria-label="Filter by listing purpose" className="h-9 w-[124px] text-xs">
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
              <SelectTrigger aria-label="Sort listings" className="h-9 w-[150px] text-xs">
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

            <div className="relative">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setColumnsOpen((prev) => !prev)}
                className="hidden h-9 gap-1.5 text-xs md:inline-flex"
              >
                <Columns3 className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Columns</span>
              </Button>
              {columnsOpen ? (
                <div className="absolute right-0 top-10 z-30 w-48 space-y-2 rounded-xl border border-p25-neutral-200 bg-surface p-3 text-xs shadow-lg">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-blue-700">
                    Optional Columns
                  </p>
                  <label className="flex cursor-pointer items-center gap-2 text-p25-neutral-900">
                    <input
                      type="checkbox"
                      checked={showListedByCol}
                      onChange={(e) => setShowListedByCol(e.target.checked)}
                      className="h-3.5 w-3.5 accent-burgundy-700"
                    />
                    <span>Listed By / Agency</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-p25-neutral-900">
                    <input
                      type="checkbox"
                      checked={showUpdatedCol}
                      onChange={(e) => setShowUpdatedCol(e.target.checked)}
                      className="h-3.5 w-3.5 accent-burgundy-700"
                    />
                    <span>Last Updated</span>
                  </label>
                </div>
              ) : null}
            </div>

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

      {activeFilterChips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-blue-700">Active filters:</span>
          {activeFilterChips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={chip.onRemove}
              className="inline-flex items-center gap-1 rounded-full border border-burgundy-200 bg-ivory-100 px-2.5 py-0.5 text-[11px] font-semibold text-burgundy-700 transition hover:bg-burgundy-50"
            >
              <span>{chip.label}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          ))}
          <button
            type="button"
            onClick={clearFilters}
            className="ml-1 text-[11px] font-semibold text-slate-blue-700 hover:text-burgundy-700 hover:underline"
          >
            Reset all
          </button>
        </div>
      ) : null}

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
                Each listing is checked separately and every change is recorded.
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
                onClick={() => openBulkDialog("MARK_FEATURED")}
                className="h-8 gap-1 text-xs"
              >
                <Star className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                <span>Mark Featured</span>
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
                          <Image
                            src={item.primaryImageUrl}
                            alt={item.title}
                            width={64}
                            height={56}
                            unoptimized={needsOriginalPhoto(item.primaryImageUrl)}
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
                          <span className="font-display text-sm font-extrabold text-p25-neutral-900">
                            {formatSafeIndianPrice(item.price)}
                          </span>
                          <AdminFamilyStatusBadge status={item.status} family="publication" />
                          {item.isVerified ? (
                            <Badge variant="success" className="text-[10px]">
                              Verified
                            </Badge>
                          ) : null}
                          {item.isFeatured ? (
                            <Badge variant="accent" className="text-[10px]">
                              Featured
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
                <table className="w-full min-w-[860px] border-collapse text-left text-sm">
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
                    {showListedByCol ? (
                      <th className="px-4 py-3 font-semibold">Listed By</th>
                    ) : null}
                    <th className="px-4 py-3 font-semibold">Status</th>
                    {showUpdatedCol ? (
                      <th className="px-4 py-3 font-semibold">Updated</th>
                    ) : null}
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
                            aria-label={`Quick view ${item.title}${item.mediaCount ? `, photos: ${item.mediaCount}` : ""}`}
                            className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <PropertyThumbnail
                              src={item.primaryImageUrl}
                              alt={item.title}
                              mediaCount={item.mediaCount}
                              size="sm"
                            />
                          </button>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => void openQuickView(item)}
                              className="line-clamp-2 max-w-[260px] text-left text-[13px] font-semibold leading-snug text-p25-neutral-900 transition-colors hover:text-burgundy-700"
                            >
                              {item.title}
                            </button>
                            <p className="mt-0.5 font-mono text-[11px] text-slate-blue-700">
                              {item.referenceCode}
                              {item.projectName ? ` · ${item.projectName}` : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className={`${cellPad} text-xs`}>
                        <p className="font-semibold text-p25-neutral-900">
                          {formatListingWords(item.propertyType)}
                        </p>
                        <p className="text-slate-blue-700">
                          {formatPurposeLabel(item.transactionType)} · {formatListingWords(item.category)}
                        </p>
                      </td>

                      <td className={`${cellPad} text-xs`}>
                        <p className="font-semibold text-p25-neutral-900">{item.locality}</p>
                        <p className="text-slate-blue-700">
                          {item.city}, {item.state}
                        </p>
                      </td>

                      <td className={`whitespace-nowrap ${cellPad} text-sm font-bold text-p25-neutral-900 tabular-nums`}>
                        {formatSafeIndianPrice(item.price)}
                      </td>

                      {showListedByCol ? (
                        <td className={`${cellPad} text-xs`}>
                          <p className="max-w-[140px] truncate font-semibold text-p25-neutral-900">
                            {item.organizationName ?? item.ownerName}
                          </p>
                          <p className="text-[11px] text-slate-blue-700">
                            {item.ownerRoles?.[0] ? formatCodeWords(item.ownerRoles[0]) : "Account"}
                          </p>
                        </td>
                      ) : null}

                      <td className={cellPad}>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <AdminFamilyStatusBadge status={item.status} family="publication" />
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

                      {showUpdatedCol ? (
                        <td className={`whitespace-nowrap ${cellPad} text-xs text-slate-blue-700`}>
                          {formatShortDate(item.updatedAt)}
                        </td>
                      ) : null}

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
              <AdminFamilyStatusBadge status={quickViewDetail.property.status} family="publication" />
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
          <div role="status" aria-busy="true" className="space-y-4 py-2">
            <Skeleton className="aspect-[16/9] w-full rounded-xl" />
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-20 rounded-xl" />
              <Skeleton className="h-20 rounded-xl" />
            </div>
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        ) : quickViewDetail ? (
          <div className="space-y-4">
            {/* Drawer Tab Switcher */}
            <div
              role="tablist"
              aria-label="Property quick view sections"
              className="grid grid-cols-3 gap-1 rounded-xl border border-p25-neutral-200 bg-ivory-50 p-1"
            >
              {(
                [
                  { id: "overview", label: "Overview" },
                  { id: "quality", label: "Quality & Media" },
                  { id: "activity", label: `Activity (${quickViewDetail.auditLogs.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={quickViewTab === tab.id}
                  onClick={() => setQuickViewTab(tab.id)}
                  className={cn(
                    "h-8 rounded-lg text-xs font-semibold transition-colors",
                    quickViewTab === tab.id
                      ? "bg-surface text-burgundy-700 shadow-subtle"
                      : "text-slate-blue-700 hover:text-p25-neutral-900"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {quickViewTab === "overview" ? (
              <div className="space-y-4">
                {(() => {
                  const cover = quickViewDetail.property.media[0];
                  if (!cover) {
                    return (
                      <div className="flex aspect-[16/9] items-center justify-center rounded-xl border border-dashed border-p25-neutral-300 bg-ivory-50 text-xs text-slate-blue-700">
                        No cover photograph attached yet
                      </div>
                    );
                  }
                  return (
                    <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border border-p25-neutral-200 bg-ivory-50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={cover.url}
                        alt={cover.altText || quickViewDetail.property.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  );
                })()}

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/60 p-3.5">
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-blue-700">
                      Asking Price
                    </p>
                    <p className="mt-1 font-display text-lg font-bold text-p25-neutral-900 tabular-nums">
                      {formatSafeIndianPrice(quickViewDetail.property.price)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-p25-neutral-200 bg-ivory-50/60 p-3.5">
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-blue-700">
                      Classification
                    </p>
                    <p className="mt-1 text-sm font-semibold text-p25-neutral-900">
                      {formatCodeWords(quickViewDetail.property.propertyType)}
                    </p>
                    <p className="text-[11px] text-slate-blue-700">
                      {quickViewDetail.property.transactionType} ·{" "}
                      {formatCodeWords(quickViewDetail.property.category)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-p25-neutral-200 bg-surface p-4 text-xs">
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-burgundy-700" aria-hidden="true" />
                    <div>
                      <p className="font-semibold text-p25-neutral-900">
                        {quickViewDetail.property.location.locality},{" "}
                        {quickViewDetail.property.location.city}
                      </p>
                      <p className="text-slate-blue-700">
                        {quickViewDetail.property.location.state}
                        {quickViewDetail.property.location.pincode
                          ? ` · PIN ${quickViewDetail.property.location.pincode}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 border-t border-p25-neutral-200 pt-3">
                    <div>
                      <span className="text-slate-blue-700">Carpet / Plot Area</span>
                      <p className="font-semibold text-p25-neutral-900">
                        {quickViewDetail.property.carpetAreaSqft
                          ? `${quickViewDetail.property.carpetAreaSqft.toLocaleString("en-IN")} sq.ft`
                          : quickViewDetail.property.plotAreaSqft
                            ? `${quickViewDetail.property.plotAreaSqft.toLocaleString("en-IN")} sq.ft plot`
                            : "Not specified"}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-blue-700">RERA Registration</span>
                      <p className="break-all font-mono font-semibold text-p25-neutral-900">
                        {quickViewDetail.property.reraRegistrationNo ?? "Not provided"}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-blue-700">Listed By</span>
                      <p className="font-semibold text-p25-neutral-900">
                        {quickViewDetail.property.organization?.name ??
                          quickViewDetail.property.owner.fullName}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-blue-700">Attached Media</span>
                      <p className="font-semibold text-p25-neutral-900">
                        {quickViewDetail.property.media.length} files
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-blue-700">
                    Description Summary
                  </h3>
                  <p className="line-clamp-5 whitespace-pre-line text-xs leading-relaxed text-slate-blue-700">
                    {quickViewDetail.property.description}
                  </p>
                </div>
              </div>
            ) : quickViewTab === "quality" ? (
              <div className="space-y-4">
                <PropertyCompletenessPanel
                  compact
                  input={{
                    title: quickViewDetail.property.title,
                    description: quickViewDetail.property.description,
                    price: quickViewDetail.property.price,
                    city: quickViewDetail.property.location.city,
                    locality: quickViewDetail.property.location.locality,
                    carpetAreaSqft: quickViewDetail.property.carpetAreaSqft,
                    plotAreaSqft: quickViewDetail.property.plotAreaSqft,
                    mediaCount: quickViewDetail.property.media.length,
                    reraRegistrationNo: quickViewDetail.property.reraRegistrationNo,
                  }}
                />
                {quickViewDetail.property.media.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-blue-700">
                      Uploaded Media ({quickViewDetail.property.media.length})
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {quickViewDetail.property.media.map((m) => (
                        <div
                          key={m.id}
                          className="overflow-hidden rounded-lg border border-p25-neutral-200 bg-ivory-50"
                        >
                          <MarketplaceImage
                            src={m.url}
                            alt={m.altText || quickViewDetail.property.title}
                            aspectClassName="aspect-[16/10]"
                            sizes="180px"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-p25-neutral-300 bg-ivory-50/50 p-4 text-xs text-slate-blue-700">
                    No photographs have been attached to this listing yet.
                  </p>
                )}
              </div>
            ) : quickViewDetail.auditLogs.length > 0 ? (
              <div className="space-y-2 rounded-xl border border-p25-neutral-200 bg-ivory-50/50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-blue-700">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Recorded Administrative Activity</span>
                </p>
                <div className="divide-y divide-p25-neutral-200">
                  {quickViewDetail.auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs first:pt-1 last:pb-0"
                    >
                      <code className="truncate font-mono text-[11px] text-burgundy-700">
                        <span className="block font-sans">{formatCodeWords(log.action)}</span>
<span className="block font-mono text-[10.5px] font-normal opacity-80">{log.action}</span>
                      </code>
                      <span className="shrink-0 text-[11px] text-slate-blue-700">
                        {log.actorName} · {formatShortDate(log.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-p25-neutral-300 bg-ivory-50/50 p-4 text-xs text-slate-blue-700">
                No admin changes recorded for this property yet.
              </p>
            )}
          </div>
        ) : null}
      </AdminSlideDrawer>

      {/* Listing Status & Publication Dialog */}
      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Update Listing Status &amp; Publication</DialogTitle>
            <DialogDescription>
              Change the status or badges. The change is recorded.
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
                  <p className="text-sm font-bold text-p25-neutral-900">
                    {reviewDetail.property.title}
                  </p>
                  <AdminFamilyStatusBadge status={reviewDetail.property.status} family="publication" />
                </div>
                <p className="mt-1 text-xs text-slate-blue-700">
                  {reviewDetail.property.location.locality},{" "}
                  {reviewDetail.property.location.city} · Ref{" "}
                  {reviewDetail.property.referenceCode} ·{" "}
                  {formatSafeIndianPrice(reviewDetail.property.price)}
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
                    <SelectTrigger aria-label="Next Status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={reviewDetail.property.status}>
                        {formatCodeWords(reviewDetail.property.status)} (Current)
                      </SelectItem>
                      {reviewDetail.allowedTransitions.map((st) => (
                        <SelectItem key={st} value={st}>
                          {formatCodeWords(st)}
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
                <label htmlFor="admin-properties-console-moderation-note-status-reason" className="text-xs font-semibold text-primary">
                  Moderation Note / Status Reason
                </label>
                <Input id="admin-properties-console-moderation-note-status-reason"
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
                    : bulkModalAction === "MARK_FEATURED"
                      ? "Confirm Bulk Mark Featured"
                      : "Confirm Bulk Mark Verified"}
            </DialogTitle>
            <DialogDescription>
              {bulkModalAction === "PUBLISH"
                ? "Each selected property is validated individually for required title, description, price, and location. Incomplete drafts will never be published."
                : bulkModalAction === "UNPUBLISH"
                  ? "Selected live listings will transition to PAUSED and will be hidden from public search immediately."
                  : bulkModalAction === "ARCHIVE"
                    ? "Archived listings are removed from public discovery and require an audit reason."
                    : "Selected properties will receive the Verified badge and the change is recorded."}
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
                  All {bulkOutcome.succeededCount} selected records were updated and audit-logged.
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
    </div>
  );

  if (skipShell) {
    return workspaceBody;
  }

  return (
    <AdminShell
      title={featuredOnly === "true" ? "Featured Properties" : "Property Management"}
      eyebrow="Property Operations"
      description={
        featuredOnly === "true"
          ? "Review editorial featured listings across residential and commercial inventory. Scheduled paid featured campaigns remain planned."
          : "Manage live, pending, draft, and moderated property listings, inspect disclosures, and apply audited transitions across Property25."
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/properties">
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Public Search</span>
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            className="gap-1.5 bg-burgundy-700 text-white hover:bg-burgundy-800"
          >
            <Link href="/admin/properties/new">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>Add Property</span>
            </Link>
          </Button>
        </div>
      }
    >
      {workspaceBody}
    </AdminShell>
  );
}
