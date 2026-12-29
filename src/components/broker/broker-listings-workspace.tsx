"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownWideNarrow,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Eye,
  FileText,
  Filter,
  Heart,
  LayoutGrid,
  Loader2,
  MapPin,
  MessageSquareText,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Table2,
  Tag,
  X,
} from "lucide-react";
import {
  BrokerStatusBadge,
  BusinessMetricCard,
  DashboardPageHeader,
} from "@/components/broker/broker-dashboard-primitives";
import {
  ManagedPropertyGridCard,
  PropertyExpiryBadge,
  PropertyIdentityCell,
  PropertyInventorySkeleton,
  PropertyRowActionMenu,
  PropertyStatusConfirmDialog,
  formatPaymentEntitlementLabel,
  formatPropertyDateIst,
  formatPropertyListingStatusLabel,
  formatPropertyPriceSummary,
  formatPurposeLabel,
  type BrokerInventoryPayload,
  type BrokerInventoryProperty,
  type BrokerPropertyStatusCommand,
} from "@/components/broker/broker-property-primitives";
import { listingRequest } from "@/components/broker/listing-checkout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { BROKER_OFFER } from "@/lib/broker/listing-offer";
import { cn } from "@/lib/utils/cn";

export type Inventory = BrokerInventoryPayload;

const COLUMN_PREFS_KEY = "p25.broker.propertyColumns";
const VIEW_PREFS_KEY = "p25.broker.propertyView";

const PRIMARY_STATUS_TABS = [
  { value: "ALL", label: "All Properties", countKeys: [] as string[] },
  { value: "PUBLISHED", label: "Published", countKeys: ["ACTIVE"] },
  { value: "PENDING_APPROVAL", label: "Pending Review", countKeys: ["PENDING_MODERATION"] },
  { value: "DRAFT", label: "Draft", countKeys: ["DRAFT"] },
  { value: "CHANGES_REQUESTED", label: "Needs changes", countKeys: ["CHANGES_REQUESTED"] },
  { value: "REJECTED", label: "Rejected", countKeys: ["REJECTED"] },
  { value: "PAUSED", label: "Paused", countKeys: ["PAUSED"] },
  { value: "EXPIRED", label: "Expired", countKeys: ["EXPIRED"] },
] as const;

const STATUS_COMMAND_DONE: Record<BrokerPropertyStatusCommand, string> = {
  SUBMIT: "sent for review",
  RESUBMIT: "sent for review again",
  PAUSE: "paused",
  RESUME: "live again",
  MARK_SOLD: "marked as sold",
  MARK_RENTED: "marked as rented",
  REOPEN_DRAFT: "moved back to drafts",
  ARCHIVE: "archived",
};

const ALL_STATUS_OPTIONS = [
  { value: "ALL", label: "All Listing Statuses" },
  { value: "PUBLISHED", label: "Published (Live)" },
  { value: "PENDING_APPROVAL", label: "Pending Review" },
  { value: "DRAFT", label: "Draft" },
  { value: "PENDING_PAYMENT", label: "Pending Payment" },
  { value: "PAYMENT_FAILED", label: "Payment Failed" },
  { value: "PAYMENT_COMPLETED", label: "Payment Completed" },
  { value: "CHANGES_REQUESTED", label: "Changes Requested" },
  { value: "REJECTED", label: "Rejected" },
  { value: "PAUSED", label: "Paused" },
  { value: "EXPIRED", label: "Expired" },
  { value: "SOLD", label: "Sold" },
  { value: "RENTED", label: "Rented" },
  { value: "ARCHIVED", label: "Archived" },
] as const;

const SORT_OPTIONS = [
  { value: "updated_desc", label: "Recently Updated" },
  { value: "created_desc", label: "Newest Created" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "views_desc", label: "Most Viewed" },
] as const;

type SortValue = (typeof SORT_OPTIONS)[number]["value"];

function readSort(value: string | null | undefined): SortValue {
  return SORT_OPTIONS.find((opt) => opt.value === value)?.value ?? "updated_desc";
}

interface OptionalPropertyColumns {
  location: boolean;
  performance: boolean;
  updated: boolean;
}

const DEFAULT_COLUMNS: OptionalPropertyColumns = {
  location: true,
  performance: true,
  // The end date matters more day to day; "Updated" can be switched on under Columns.
  updated: false,
};

export interface BrokerListingsWorkspaceProps {
  initial: Inventory;
  heading?: string;
  description?: string;
  defaultStatus?: string;
  /** Optional custom view mode initial value for tests / dev showroom */
  initialViewMode?: "table" | "grid";
  /** Optional loader override for isolated tests & dev showroom */
  onFetchInventory?: (params: URLSearchParams) => Promise<Inventory>;
  /** Optional status command override for isolated tests & dev showroom */
  onExecuteStatusCommand?: (
    property: BrokerInventoryProperty,
    command: BrokerPropertyStatusCommand
  ) => Promise<void>;
}

export function BrokerListingsWorkspace({
  initial,
  heading = "My Properties",
  description = "See what is live, what needs your attention and when each listing ends.",
  defaultStatus,
  initialViewMode,
  onFetchInventory,
  onExecuteStatusCommand,
}: BrokerListingsWorkspaceProps) {
  const router = useRouter();
  const params = useSearchParams();
  const initialStatus = defaultStatus ?? params?.get("status") ?? "ALL";

  const [data, setData] = React.useState<Inventory>(initial);
  const [status, setStatus] = React.useState(initialStatus);
  const [q, setQ] = React.useState(() => (defaultStatus ? "" : params?.get("q") ?? ""));
  const [sort, setSort] = React.useState<SortValue>(() => readSort(params?.get("sort")));
  const [viewMode, setViewMode] = React.useState<"table" | "grid">(initialViewMode ?? "table");
  const [visibleColumns, setVisibleColumns] =
    React.useState<OptionalPropertyColumns>(DEFAULT_COLUMNS);

  // Mobile viewport detection (zero-duplicate desktop table + mobile card rendering)
  const [isMobileViewport, setIsMobileViewport] = React.useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = React.useState(false);
  const [draftStatus, setDraftStatus] = React.useState(initialStatus);
  const [draftSort, setDraftSort] = React.useState<SortValue>("updated_desc");

  // Status confirmation dialog & feedback state
  const [pendingAction, setPendingAction] = React.useState<{
    property: BrokerInventoryProperty;
    command: BrokerPropertyStatusCommand;
  } | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [actionBusy, setActionBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const reqSeqRef = React.useRef(0);
  const abortRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(max-width: 767px)");
    if (!mq || typeof mq.matches !== "boolean") return;
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", sync);
      return () => mq.removeEventListener("change", sync);
    }
    return undefined;
  }, []);

  // Hydrate non-sensitive column/view preferences
  React.useEffect(() => {
    try {
      const rawCols = window.localStorage.getItem(COLUMN_PREFS_KEY);
      if (rawCols) {
        const parsed = JSON.parse(rawCols) as Partial<OptionalPropertyColumns>;
        setVisibleColumns((prev) => ({
          location: typeof parsed.location === "boolean" ? parsed.location : prev.location,
          performance:
            typeof parsed.performance === "boolean" ? parsed.performance : prev.performance,
          updated: typeof parsed.updated === "boolean" ? parsed.updated : prev.updated,
        }));
      }
      if (!initialViewMode) {
        const rawView = window.localStorage.getItem(VIEW_PREFS_KEY);
        if (rawView === "grid" || rawView === "table") setViewMode(rawView);
      }
    } catch {
      // Ignore storage access errors
    }
  }, [initialViewMode]);

  const toggleColumn = (key: keyof OptionalPropertyColumns) => {
    setVisibleColumns((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(COLUMN_PREFS_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const switchViewMode = (mode: "table" | "grid") => {
    setViewMode(mode);
    try {
      window.localStorage.setItem(VIEW_PREFS_KEY, mode);
    } catch {
      // Ignore
    }
  };

  const loadInventory = React.useCallback(
    async (overrides?: { status?: string; q?: string; sort?: SortValue; page?: number }) => {
      const nextStatus = overrides?.status ?? status;
      const nextQ = overrides?.q ?? q;
      const nextSort = overrides?.sort ?? sort;
      const nextPage = overrides?.page ?? 1;

      const seq = ++reqSeqRef.current;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setBusy(true);
      setError(null);

      try {
        const query = new URLSearchParams({
          status: nextStatus,
          page: String(nextPage),
          sort: nextSort,
        });
        if (nextQ.trim()) query.set("q", nextQ.trim());

        let payload: Inventory;
        if (onFetchInventory) {
          payload = await onFetchInventory(query);
        } else {
          const res = await fetch(`/api/broker/properties?${query.toString()}`, {
            cache: "no-store",
            signal: controller.signal,
          });
          if (!res.ok) {
            const errJson = await res.json().catch(() => ({}));
            throw new Error(
              res.status === 401
                ? "Your session expired. Sign in again to view your properties."
                : errJson?.message ?? errJson?.error ?? "Unable to load property inventory."
            );
          }
          payload = (await res.json()) as Inventory;
        }

        if (seq !== reqSeqRef.current) return;
        setData(payload);
        setStatus(nextStatus);
        setSort(nextSort);
        if (!onFetchInventory) {
          // Keep the view in the address bar so it is still there after opening a property.
          const url = new URL(window.location.href);
          const put = (key: string, value: string, fallback: string) =>
            value && value !== fallback
              ? url.searchParams.set(key, value)
              : url.searchParams.delete(key);
          if (!defaultStatus) put("status", nextStatus, "ALL");
          put("q", nextQ.trim(), "");
          put("sort", nextSort, "updated_desc");
          put("page", String(nextPage), "1");
          window.history.replaceState(window.history.state, "", url);
        }
      } catch (err) {
        if ((err as Error)?.name === "AbortError" || seq !== reqSeqRef.current) return;
        setError(err instanceof Error ? err.message : "Network error loading properties.");
      } finally {
        if (seq === reqSeqRef.current) setBusy(false);
      }
    },
    [status, q, sort, onFetchInventory, defaultStatus]
  );

  // Going back from a property can restore an older copy of this page than the address bar shows.
  React.useEffect(() => {
    if (onFetchInventory || !window.location.search) return;
    const url = new URLSearchParams(window.location.search);
    const wanted = {
      status: defaultStatus ?? url.get("status") ?? "ALL",
      q: url.get("q") ?? "",
      sort: readSort(url.get("sort")),
      page: Math.max(1, Number(url.get("page")) || 1),
    };
    if (
      wanted.status === initialStatus &&
      wanted.q === (params?.get("q") ?? "") &&
      wanted.sort === readSort(params?.get("sort")) &&
      wanted.page === initial.page
    ) {
      return;
    }
    setQ(wanted.q);
    void loadInventory(wanted);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced server search (skip initial mount)
  const searchMountedRef = React.useRef(false);
  React.useEffect(() => {
    if (!searchMountedRef.current) {
      searchMountedRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      void loadInventory({ q, page: 1 });
    }, 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const executeConfirmedStatus = async () => {
    if (!pendingAction) return;
    const { property, command } = pendingAction;
    setActionBusy(true);
    setFeedback(null);
    try {
      if (onExecuteStatusCommand) {
        await onExecuteStatusCommand(property, command);
      } else {
        await listingRequest(
          `/api/account/properties/${property.id}/status`,
          { action: command, expectedVersion: property.version },
          "PATCH"
        );
      }
      setPendingAction(null);
      await loadInventory({ page: data.page });
      setFeedback({
        type: "success",
        text: `Updated "${property.title}": ${STATUS_COMMAND_DONE[command]}.`,
      });
      router.refresh();
    } catch (err) {
      setPendingAction(null);
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Property status update failed.",
      });
    } finally {
      setActionBusy(false);
    }
  };

  // Real server-side statusCounts aggregates (never fabricated from paginated slices)
  const statusCounts = data.statusCounts;
  const totalScopedProperties = statusCounts
    ? Object.values(statusCounts).reduce((sum, n) => sum + Number(n || 0), 0)
    : data.totalCount;
  const publishedTotal = Number(statusCounts?.ACTIVE ?? 0);
  const pendingReviewTotal = Number(statusCounts?.PENDING_MODERATION ?? 0);
  const draftsAndActionTotal =
    Number(statusCounts?.DRAFT ?? 0) +
    Number(statusCounts?.REJECTED ?? 0) +
    Number(statusCounts?.CHANGES_REQUESTED ?? 0);

  const getTabCount = (tab: (typeof PRIMARY_STATUS_TABS)[number]): number | null => {
    if (!statusCounts) return null;
    if (tab.value === "ALL") return totalScopedProperties;
    return tab.countKeys.reduce((sum, key) => sum + Number(statusCounts[key] ?? 0), 0);
  };

  const resetAllFilters = () => {
    setQ("");
    setStatus("ALL");
    setSort("updated_desc");
    void loadInventory({ status: "ALL", q: "", sort: "updated_desc", page: 1 });
  };

  // Active Filter Chips
  const activeChips: Array<{ id: string; label: string; onRemove: () => void }> = [];
  if (q.trim()) {
    activeChips.push({
      id: "q",
      label: `Search: "${q.trim()}"`,
      onRemove: () => {
        setQ("");
        void loadInventory({ q: "", page: 1 });
      },
    });
  }
  if (status !== "ALL") {
    const statusLabel =
      ALL_STATUS_OPTIONS.find((opt) => opt.value === status)?.label ??
      formatPropertyListingStatusLabel(status);
    activeChips.push({
      id: "status",
      label: `Status: ${statusLabel}`,
      onRemove: () => {
        setStatus("ALL");
        void loadInventory({ status: "ALL", page: 1 });
      },
    });
  }
  if (sort !== "updated_desc") {
    const sortLabel = SORT_OPTIONS.find((opt) => opt.value === sort)?.label ?? sort;
    activeChips.push({
      id: "sort",
      label: `Sort: ${sortLabel}`,
      onRemove: () => {
        setSort("updated_desc");
        void loadInventory({ sort: "updated_desc", page: 1 });
      },
    });
  }

  const hasActiveFilters = activeChips.length > 0;
  const pageSize = data.pageSize ?? 20;
  const rangeStart = data.totalCount === 0 ? 0 : (data.page - 1) * pageSize + 1;
  const rangeEnd = Math.min(data.totalCount, data.page * pageSize);

  return (
    <div className="space-y-4" data-testid="broker-listings-workspace">
      {/* 1. Compact Architectural Property Workspace Header */}
      <DashboardPageHeader
        eyebrow="Property management"
        title={heading}
        badges={
          <Badge variant="outline" className="bg-warm/70 text-[11px] font-semibold tabular-nums">
            {data.totalCount.toLocaleString("en-IN")} propert
            {data.totalCount === 1 ? "y" : "ies"}
          </Badge>
        }
        description={<p>{description}</p>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="compact" className="h-10 gap-1.5 px-3 text-xs">
              <Link href="/dashboard/broker/listing-checkout">
                <Tag className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>{BROKER_OFFER.newPrice} Listing Checkout</span>
              </Link>
            </Button>
            <Button asChild size="compact" className="h-10 gap-1.5 px-3.5 text-xs">
              <Link href="/dashboard/broker/properties/new">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add Property</span>
              </Link>
            </Button>
          </div>
        }
      />

      {/* 2. Compact Real-Server Inventory Summary Strip */}
      {statusCounts ? (
        <section aria-label="Property inventory summary">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <button
              type="button"
              onClick={() => void loadInventory({ status: "ALL", page: 1 })}
              className="text-left focus-visible:rounded-2xl"
            >
              <BusinessMetricCard
                label="Total Inventory"
                value={totalScopedProperties}
                supportingText="All statuses"
                icon={<Building2 className="h-4 w-4" />}
                tone="slate"
                className={cn(status === "ALL" && "border-primary/40")}
              />
            </button>

            <button
              type="button"
              onClick={() => void loadInventory({ status: "PUBLISHED", page: 1 })}
              className="text-left focus-visible:rounded-2xl"
            >
              <BusinessMetricCard
                label="Published Live"
                value={publishedTotal}
                supportingText="Buyers can see these now"
                icon={<CheckCircle2 className="h-4 w-4" />}
                tone="success"
                className={cn(status === "PUBLISHED" && "border-success/50")}
              />
            </button>

            <button
              type="button"
              onClick={() => void loadInventory({ status: "PENDING_APPROVAL", page: 1 })}
              className="text-left focus-visible:rounded-2xl"
            >
              <BusinessMetricCard
                label="Pending Review"
                value={pendingReviewTotal}
                supportingText="Property25 is checking these"
                icon={<Clock className="h-4 w-4" />}
                tone={pendingReviewTotal > 0 ? "warning" : "slate"}
                className={cn(status === "PENDING_APPROVAL" && "border-warning/50")}
              />
            </button>

            <button
              type="button"
              onClick={() => void loadInventory({ status: "DRAFT", page: 1 })}
              className="text-left focus-visible:rounded-2xl"
            >
              <BusinessMetricCard
                label="Drafts & Revisions"
                value={draftsAndActionTotal}
                supportingText={`${statusCounts.DRAFT ?? 0} ${statusCounts.DRAFT === 1 ? "draft" : "drafts"} · ${(statusCounts.REJECTED ?? 0) + (statusCounts.CHANGES_REQUESTED ?? 0)} to correct`}
                icon={<FileText className="h-4 w-4" />}
                tone="primary"
                className={cn(
                  (status === "DRAFT" || status === "REJECTED") && "border-primary/50"
                )}
              />
            </button>
          </div>
        </section>
      ) : null}

      {/* Feedback Banner */}
      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium",
            feedback.type === "error"
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : "border-success/30 bg-success/10 text-success"
          )}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="rounded p-1 hover:bg-black/5"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* 3. Shopify-Style Primary Status Tabs */}
      <div className="overflow-x-auto rounded-2xl border border-border bg-surface px-3 pt-1 shadow-subtle">
        <div
          role="tablist"
          aria-label="Filter inventory by listing status"
          className="flex min-w-max items-center gap-1"
        >
          {PRIMARY_STATUS_TABS.map((tab) => {
            const isSelected = status === tab.value;
            const count = getTabCount(tab);
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={isSelected}
                disabled={busy}
                onClick={() => void loadInventory({ status: tab.value, page: 1 })}
                className={cn(
                  "relative inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2.5 text-xs font-semibold transition-colors",
                  isSelected
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>{tab.label}</span>
                {count !== null ? (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                      isSelected
                        ? "bg-primary-subtle text-primary"
                        : "bg-surface-muted text-muted-foreground"
                    )}
                  >
                    {count}
                  </span>
                ) : null}
                {isSelected ? (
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

      {/* 4. Two-Tier Operational Search, Filter, Sort & View Toolbar */}
      <section
        aria-label="Property search and filters"
        className="space-y-3 rounded-2xl border border-border bg-surface p-3.5 shadow-subtle sm:p-4"
      >
        <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
          {/* Left: Debounced Server Search + Mobile Filter Trigger */}
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="relative min-w-0 flex-1 xl:max-w-[360px]">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-blue-700"
                aria-hidden="true"
              />
              <input
                type="text"
                role="searchbox"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    void loadInventory({ q: e.currentTarget.value, page: 1 });
                  }
                }}
                placeholder="Search by title or reference code"
                aria-label="Search properties"
                className="h-9 w-full rounded-lg border border-border bg-warm/40 pl-9 pr-8 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-surface focus:outline-none"
              />
              {q ? (
                <button
                  type="button"
                  onClick={() => {
                    setQ("");
                    void loadInventory({ q: "", page: 1 });
                  }}
                  aria-label="Clear property search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <Button
              type="button"
              size="compact"
              variant="outline"
              onClick={() => {
                setDraftStatus(status);
                setDraftSort(sort);
                setMobileFilterOpen(true);
              }}
              className="h-9 shrink-0 gap-1.5 text-xs md:hidden"
            >
              <Filter className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Filter &amp; Sort</span>
            </Button>
          </div>

          {/* Right: Status Dropdown + Server Sort + Columns Menu + Table/Grid Switcher */}
          <div className="hidden flex-wrap items-center gap-2 md:flex">
            <select
              aria-label="Filter by lifecycle or payment status"
              value={status}
              disabled={busy}
              onChange={(e) => void loadInventory({ status: e.target.value, page: 1 })}
              className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
            >
              {ALL_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <div className="inline-flex items-center gap-1.5">
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden="true" />
              ) : (
                <ArrowDownWideNarrow
                  className="h-3.5 w-3.5 text-slate-blue-700"
                  aria-hidden="true"
                />
              )}
              <select
                aria-label="Sort properties"
                value={sort}
                disabled={busy}
                onChange={(e) =>
                  void loadInventory({ sort: e.target.value as SortValue, page: 1 })
                }
                className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {viewMode === "table" ? (
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    size="compact"
                    variant="outline"
                    className="h-9 gap-1.5 px-2.5 text-xs"
                  >
                    <SlidersHorizontal
                      className="h-3.5 w-3.5 text-slate-blue-700"
                      aria-hidden="true"
                    />
                    <span>Columns</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  className="property25-theme property25-broker-shell w-52 p-3 text-xs"
                >
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                    Optional Columns
                  </p>
                  <div className="space-y-1.5">
                    {(
                      [
                        { key: "location", label: "Location" },
                        { key: "performance", label: "Views & Enquiries" },
                        { key: "updated", label: "Updated Date" },
                      ] as const
                    ).map((col) => (
                      <label
                        key={col.key}
                        className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 hover:bg-warm"
                      >
                        <input
                          type="checkbox"
                          checked={visibleColumns[col.key]}
                          onChange={() => toggleColumn(col.key)}
                          className="h-3.5 w-3.5 rounded border-border accent-primary"
                        />
                        <span className="font-medium text-foreground">{col.label}</span>
                      </label>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            ) : null}

            {/* Table vs Grid Switcher */}
            <div className="inline-flex shrink-0 rounded-lg border border-border bg-warm/60 p-0.5">
              <button
                type="button"
                aria-pressed={viewMode === "table"}
                onClick={() => switchViewMode("table")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                  viewMode === "table"
                    ? "bg-surface text-primary shadow-subtle"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Table</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "grid"}
                onClick={() => switchViewMode("grid")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                  viewMode === "grid"
                    ? "bg-surface text-primary shadow-subtle"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Grid</span>
              </button>
            </div>
          </div>
        </div>

        {/* Active Filter Chips */}
        {hasActiveFilters ? (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
            <span className="text-[11px] font-semibold text-muted-foreground">Active:</span>
            {activeChips.map((chip) => (
              <span
                key={chip.id}
                className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary-subtle px-2.5 py-0.5 text-[11px] font-semibold text-primary"
              >
                <span>{chip.label}</span>
                <button
                  type="button"
                  onClick={chip.onRemove}
                  aria-label={`Remove filter ${chip.label}`}
                  className="rounded-full p-0.5 hover:bg-primary/15"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={resetAllFilters}
              className="ml-1 text-[11px] font-semibold text-slate-blue-700 underline-offset-4 hover:text-foreground hover:underline"
            >
              Clear all
            </button>
          </div>
        ) : null}
      </section>

      {/* 5. Recoverable Error Banner */}
      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </span>
          <Button
            type="button"
            size="compact"
            variant="outline"
            onClick={() => void loadInventory({ page: data.page })}
            className="h-8 gap-1.5 border-destructive/30 bg-surface text-destructive hover:bg-destructive/5"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : null}

      {/* 6. Inventory Results: Skeleton / Empty / Table / Grid / Mobile Cards */}
      {busy && data.items.length === 0 ? (
        <PropertyInventorySkeleton rows={6} />
      ) : data.items.length === 0 ? (
        <section className="rounded-2xl border border-border bg-surface px-6 py-12 text-center shadow-subtle">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-warm text-slate-blue-700">
            <Building2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-foreground">
            {hasActiveFilters ? "No properties match your active filters" : "No properties in your inventory yet"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-lg text-sm leading-relaxed text-muted-foreground">
            {hasActiveFilters
              ? "Try another search, or clear the filters to see all your properties."
              : `Add a property and save it as a draft for free. Publishing costs ${BROKER_OFFER.newPrice} per listing for ${BROKER_OFFER.days} days, with at least ${BROKER_OFFER.minListings} listings in the first payment.`}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {hasActiveFilters ? (
              <Button type="button" size="default" onClick={resetAllFilters}>
                Clear All Filters
              </Button>
            ) : (
              <>
                <Button asChild size="default" className="gap-1.5">
                  <Link href="/dashboard/broker/properties/new">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add New Property</span>
                  </Link>
                </Button>
                <Button asChild size="default" variant="outline" className="gap-1.5">
                  <Link href="/dashboard/broker/listing-checkout">
                    <Tag className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span>{BROKER_OFFER.newPrice} Listing Checkout</span>
                  </Link>
                </Button>
              </>
            )}
          </div>
        </section>
      ) : !isMobileViewport && viewMode === "table" ? (
        /* Enterprise Desktop Property Inventory Table */
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="h-11 border-b border-border bg-warm/50 text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                  <th className="px-4 py-2.5">Property</th>
                  {visibleColumns.location ? <th className="px-3 py-2.5">Location</th> : null}
                  <th className="px-3 py-2.5">Price</th>
                  <th className="px-3 py-2.5">Status</th>
                  {visibleColumns.performance ? (
                    <th className="px-3 py-2.5">Views &amp; Enquiries</th>
                  ) : null}
                  <th className="px-3 py-2.5">Valid Until</th>
                  {visibleColumns.updated ? (
                    <th className="hidden px-3 py-2.5 xl:table-cell">Updated (IST)</th>
                  ) : null}
                  <th className="sticky right-0 border-l border-border/60 bg-warm px-3 py-2.5 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.items.map((property) => {
                  const price = formatPropertyPriceSummary(
                    property.price,
                    property.priceFrequency,
                    property.purposeCode
                  );
                  const paymentBadge = formatPaymentEntitlementLabel(property.paymentStatus);

                  return (
                    <tr
                      key={property.id}
                      onClick={() => router.push(`/dashboard/broker/properties/${property.id}`)}
                      className="group cursor-pointer transition-colors duration-150 hover:bg-warm/45"
                    >
                      <td className="min-w-[300px] max-w-[380px] px-4 py-3 align-top">
                        <PropertyIdentityCell property={property} />
                        {property.moderationReason ? (
                          <p className="mt-1.5 inline-flex items-start gap-1 rounded-md border border-warning/30 bg-warning/10 px-2 py-1 text-[10px] text-foreground">
                            <AlertTriangle
                              className="mt-0.5 h-3 w-3 shrink-0 text-warning"
                              aria-hidden="true"
                            />
                            <span className="line-clamp-2">{property.moderationReason}</span>
                          </p>
                        ) : null}
                      </td>

                      {visibleColumns.location ? (
                        <td className="max-w-[165px] px-3 py-3 align-top">
                          <p className="truncate font-medium text-foreground">
                            {property.locality}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                            <MapPin className="h-3 w-3 shrink-0 text-slate-blue-700" aria-hidden="true" />
                            <span>{property.city}</span>
                          </p>
                        </td>
                      ) : null}

                      <td className="whitespace-nowrap px-3 py-3 align-top">
                        <p
                          aria-label={price.accessibleFull}
                          className="font-display text-[14px] font-bold tabular-nums text-foreground"
                        >
                          {price.primary}
                        </p>
                        <p className="mt-0.5 text-[10px] font-medium text-muted-foreground">
                          {formatPurposeLabel(property.purposeCode)}
                        </p>
                      </td>

                      <td className="min-w-[156px] px-3 py-3 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <BrokerStatusBadge
                            status={property.status}
                            customLabel={formatPropertyListingStatusLabel(property.status)}
                          />
                          {paymentBadge ? (
                            <Badge
                              variant="outline"
                              className={cn(
                                "whitespace-nowrap text-[10px] font-semibold",
                                paymentBadge.tone === "success" &&
                                  "border-success/30 bg-success/5 text-success",
                                paymentBadge.tone === "warning" &&
                                  "border-warning/35 bg-warning/10 text-warning",
                                paymentBadge.tone === "destructive" &&
                                  "border-destructive/30 bg-destructive/10 text-destructive"
                              )}
                            >
                              {paymentBadge.label}
                            </Badge>
                          ) : null}
                        </div>
                      </td>

                      {visibleColumns.performance ? (
                        <td className="whitespace-nowrap px-3 py-3 align-top">
                          <div className="space-y-1 text-[11px]">
                            <p className="inline-flex items-center gap-1.5 font-semibold tabular-nums text-foreground">
                              <Eye className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                              <span title={`${property.uniqueViewsTotal.toLocaleString("en-IN")} different visitors`}>
                                {property.viewsTotal.toLocaleString("en-IN")}{" "}
                                {property.viewsTotal === 1 ? "view" : "views"}
                              </span>
                            </p>
                            <div className="flex items-center gap-3 text-muted-foreground">
                              <Link
                                href={`/dashboard/broker/leads?q=${encodeURIComponent(property.referenceCode)}`}
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                              >
                                <MessageSquareText className="h-3 w-3" aria-hidden="true" />
                                <span>
                                  {property.enquiryCount}{" "}
                                  {property.enquiryCount === 1 ? "enquiry" : "enquiries"}
                                </span>
                              </Link>
                              <span
                                title={`Saved by ${property.favoriteCount} ${property.favoriteCount === 1 ? "buyer" : "buyers"}`}
                                className="inline-flex items-center gap-1 tabular-nums"
                              >
                                <Heart className="h-3 w-3" aria-hidden="true" />
                                <span>{property.favoriteCount}</span>
                              </span>
                            </div>
                          </div>
                        </td>
                      ) : null}

                      <td className="min-w-[130px] px-3 py-3 align-top text-[11px]">
                        {property.expiresAt ? (
                          <>
                            {property.status !== "EXPIRED" ? (
                              <p
                                suppressHydrationWarning
                                className="mb-1 font-medium tabular-nums text-foreground"
                              >
                                {formatPropertyDateIst(property.expiresAt)}
                              </p>
                            ) : null}
                            <PropertyExpiryBadge
                              propertyId={property.id}
                              expiresAt={property.expiresAt}
                              status={property.status}
                            />
                          </>
                        ) : (
                          <span className="text-muted-foreground">
                            {["SOLD", "RENTED", "ARCHIVED"].includes(property.status)
                              ? "Closed"
                              : ["ACTIVE", "PAUSED", "UNDER_OFFER", "EXPIRED"].includes(property.status)
                                ? "No end date recorded"
                                : "Not published yet"}
                          </span>
                        )}
                      </td>

                      {visibleColumns.updated ? (
                        <td className="hidden whitespace-nowrap px-3 py-3 align-top text-[11px] tabular-nums text-muted-foreground xl:table-cell">
                          <p suppressHydrationWarning>{formatPropertyDateIst(property.updatedAt)}</p>
                          {property.createdAt ? (
                            <p suppressHydrationWarning className="mt-0.5 text-[10px]">
                              Added {formatPropertyDateIst(property.createdAt)}
                            </p>
                          ) : null}
                        </td>
                      ) : null}

                      <td
                        className="sticky right-0 border-l border-border/50 bg-surface px-3 py-3 text-right align-top shadow-[-8px_0_12px_-10px_rgba(30,41,54,0.16)] transition-colors group-hover:bg-warm"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            asChild
                            size="compact"
                            variant="outline"
                            className="h-8 gap-1 px-2.5 text-xs"
                          >
                            <Link href={`/dashboard/broker/properties/${property.id}/edit`}>
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </Link>
                          </Button>
                          <Button
                            asChild
                            size="compact"
                            variant="ghost"
                            className="hidden h-8 px-2 text-xs text-primary 2xl:inline-flex"
                          >
                            <Link href={`/dashboard/broker/properties/${property.id}`}>
                              Manage
                            </Link>
                          </Button>
                          <PropertyRowActionMenu
                            property={property}
                            busy={busy || actionBusy}
                            onRequestStatusAction={(prop, command) =>
                              setPendingAction({ property: prop, command })
                            }
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-warm/35 px-4 py-3 text-xs">
            <span className="tabular-nums text-muted-foreground">
              Showing <strong className="text-foreground">{rangeStart}</strong>–
              <strong className="text-foreground">{rangeEnd}</strong> of{" "}
              <strong className="text-foreground">
                {data.totalCount.toLocaleString("en-IN")}
              </strong>{" "}
              properties
            </span>
            {data.totalPages > 1 ? <div className="flex items-center gap-2">
              <span className="tabular-nums text-muted-foreground">
                Page {data.page} of {Math.max(1, data.totalPages)}
              </span>
              <Button
                type="button"
                size="compact"
                variant="outline"
                disabled={busy || data.page <= 1}
                onClick={() => void loadInventory({ page: data.page - 1 })}
                className="h-8 gap-1 px-2.5 text-xs"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Previous</span>
              </Button>
              <Button
                type="button"
                size="compact"
                variant="outline"
                disabled={busy || data.page >= data.totalPages}
                onClick={() => void loadInventory({ page: data.page + 1 })}
                className="h-8 gap-1 px-2.5 text-xs"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div> : null}
          </div>
        </div>
      ) : (
        /* Property Grid View (Desktop Grid OR Purpose-Built Mobile Cards) */
        <div className="space-y-4">
          <div
            data-testid={isMobileViewport ? "mobile-property-cards" : "desktop-property-grid"}
            className={cn(
              "grid gap-4",
              isMobileViewport ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
            )}
          >
            {data.items.map((property) => (
              <ManagedPropertyGridCard
                key={property.id}
                property={property}
                busy={busy || actionBusy}
                isMobile={isMobileViewport}
                onRequestStatusAction={(prop, command) =>
                  setPendingAction({ property: prop, command })
                }
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-xs shadow-subtle">
            <span className="tabular-nums text-muted-foreground">
              Showing <strong className="text-foreground">{rangeStart}</strong>–
              <strong className="text-foreground">{rangeEnd}</strong> of{" "}
              <strong className="text-foreground">{data.totalCount}</strong> properties
            </span>
            {data.totalPages > 1 ? <div className="flex items-center gap-2">
              <Button
                type="button"
                size="compact"
                variant="outline"
                disabled={busy || data.page <= 1}
                onClick={() => void loadInventory({ page: data.page - 1 })}
                className={cn(isMobileViewport ? "h-10 px-3" : "h-8 px-2.5")}
              >
                Previous
              </Button>
              <Button
                type="button"
                size="compact"
                variant="outline"
                disabled={busy || data.page >= data.totalPages}
                onClick={() => void loadInventory({ page: data.page + 1 })}
                className={cn(isMobileViewport ? "h-10 px-3" : "h-8 px-2.5")}
              >
                Next
              </Button>
            </div> : null}
          </div>
        </div>
      )}

      {/* Mobile Filter & Sort Sheet */}
      <Sheet open={mobileFilterOpen} onOpenChange={setMobileFilterOpen}>
        <SheetContent
          side="right"
          closeLabel="Close property filters"
          className="property25-theme property25-broker-shell flex w-full flex-col gap-0 p-0 sm:max-w-[380px]"
        >
          <div className="border-b border-border px-5 py-4 pr-12">
            <SheetTitle className="font-display text-base font-bold">
              Filter &amp; Sort Inventory
            </SheetTitle>
            <SheetDescription className="mt-0.5 text-xs">
              Choose which of your properties to show, and in what order.
            </SheetDescription>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-xs">
            <div className="space-y-1.5">
              <label htmlFor="mob-prop-status" className="block font-semibold text-foreground">
                Listing &amp; Payment Status
              </label>
              <select
                id="mob-prop-status"
                value={draftStatus}
                onChange={(e) => setDraftStatus(e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-xs text-foreground"
              >
                {ALL_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="mob-prop-sort" className="block font-semibold text-foreground">
                Sort Order
              </label>
              <select
                id="mob-prop-sort"
                value={draftSort}
                onChange={(e) => setDraftSort(e.target.value as SortValue)}
                className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-xs text-foreground"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 border-t border-border bg-warm/50 p-4">
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={() => {
                setMobileFilterOpen(false);
                resetAllFilters();
              }}
            >
              Reset
            </Button>
            <Button
              type="button"
              className="h-11"
              onClick={() => {
                setMobileFilterOpen(false);
                void loadInventory({ status: draftStatus, sort: draftSort, page: 1 });
              }}
            >
              Apply
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Consequential Status Change Confirmation Dialog */}
      <PropertyStatusConfirmDialog
        pendingAction={
          pendingAction
            ? {
                propertyId: pendingAction.property.id,
                propertyTitle: pendingAction.property.title,
                currentStatus: pendingAction.property.status,
                command: pendingAction.command,
              }
            : null
        }
        busy={actionBusy}
        onOpenChange={(open) => !open && setPendingAction(null)}
        onConfirm={executeConfirmedStatus}
      />
    </div>
  );
}
