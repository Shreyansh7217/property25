"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock3,
  Edit3,
  Eye,
  LayoutGrid,
  List,
  Loader2,
  MapPin,
  MessageSquareText,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { OwnerPropertyCard } from "@/components/owner/owner-property-card";
import {
  evaluateListingExpiry,
  getPermittedOwnerLifecycleActions,
  type OwnerActionDescriptor,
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
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils/cn";
import { readableLabel } from "@/lib/owner/listing-state";
import { formatIndianPrice } from "@/lib/utils/format";
import type { ManagedPropertyRowDto } from "@/modules/properties/posting-service";
import { needsOriginalPhoto } from "@/lib/media/media-utils";

export interface OwnerInventoryPayload {
  items: ManagedPropertyRowDto[];
  totalCount: number;
  statusCounts: Record<string, number>;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface OwnerPropertiesWorkspaceProps {
  initialData: OwnerInventoryPayload;
  isVerificationPending?: boolean;
  /** Optional initial state overrides for testing and dev preview */
  initialError?: string | null;
  initialViewMode?: "grid" | "list";
  /** Filters carried in the address, so coming back from a listing keeps the same view. */
  /** Shown above the list, for example when the owner's single slot is in use. */
  notice?: React.ReactNode;
  initialFilters?: { status?: string; q?: string; category?: string; sort?: string };
}

const STATUS_TABS = [
  { id: "ALL", label: "All Properties" },
  { id: "ACTIVE", label: "Published" },
  { id: "PENDING_MODERATION", label: "Under Review" },
  { id: "CHANGES_REQUESTED", label: "Changes Needed" },
  { id: "DRAFT", label: "Drafts" },
  { id: "PAUSED", label: "Paused" },
  { id: "EXPIRED", label: "Expired" },
  { id: "REJECTED", label: "Not Approved" },
  { id: "UNDER_OFFER", label: "Under Offer" },
  { id: "SOLD", label: "Sold" },
  { id: "RENTED", label: "Rented" },
  { id: "ARCHIVED", label: "Archived" },
] as const;

/** The rest appear only when the owner has a property there, so the row stays short. */
const ALWAYS_SHOWN = new Set<string>(["ALL", "ACTIVE", "PENDING_MODERATION", "DRAFT", "EXPIRED"]);

const CATEGORY_OPTIONS = [
  { value: "ALL", label: "All Categories" },
  { value: "residential", label: "Residential" },
  { value: "commercial", label: "Commercial" },
  { value: "plots-land", label: "Plots & Land" },
] as const;

const SORT_OPTIONS = [
  { value: "updated_desc", label: "Recently Updated" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "views_desc", label: "Most Viewed" },
] as const;

function formatUpdatedShort(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function OwnerPropertiesWorkspace({
  initialData,
  isVerificationPending = false,
  initialError = null,
  initialViewMode = "grid",
  initialFilters = {},
  notice = null,
}: OwnerPropertiesWorkspaceProps) {
  const [data, setData] = React.useState<OwnerInventoryPayload>(initialData);
  const [searchInput, setSearchInput] = React.useState(initialFilters.q ?? "");
  const [committedQuery, setCommittedQuery] = React.useState(initialFilters.q ?? "");
  const [status, setStatus] = React.useState<string>(initialFilters.status ?? "ALL");
  const [category, setCategory] = React.useState<string>(initialFilters.category ?? "ALL");
  const [city, setCity] = React.useState<string>("");
  const [sort, setSort] = React.useState<string>(initialFilters.sort ?? "updated_desc");
  const [viewMode, setViewMode] = React.useState<"grid" | "list">(initialViewMode);
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);

  const [loading, setLoading] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(initialError);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [pendingConfirm, setPendingConfirm] = React.useState<{
    property: ManagedPropertyRowDto;
    descriptor: OwnerActionDescriptor;
  } | null>(null);

  const requestCounterRef = React.useRef(0);
  const didMountSearchRef = React.useRef(false);

  const fetchInventory = React.useCallback(
    async (overrides?: {
      page?: number;
      q?: string;
      status?: string;
      category?: string;
      city?: string;
      sort?: string;
    }) => {
      const targetPage = overrides?.page ?? 1;
      const targetQ = overrides?.q ?? committedQuery;
      const targetStatus = overrides?.status ?? status;
      const targetCategory = overrides?.category ?? category;
      const targetCity = overrides?.city ?? city;
      const targetSort = overrides?.sort ?? sort;

      const reqId = ++requestCounterRef.current;
      setLoading(true);
      setLoadError(null);

      try {
        const params = new URLSearchParams();
        if (targetQ.trim()) params.set("q", targetQ.trim());
        if (targetStatus !== "ALL") params.set("status", targetStatus);
        if (targetCategory !== "ALL") params.set("category", targetCategory);
        if (targetCity.trim()) params.set("city", targetCity.trim());
        if (targetSort) params.set("sort", targetSort);
        const shown = new URLSearchParams(params);
        if (targetSort === "updated_desc") shown.delete("sort");
        window.history.replaceState(null, "", `${window.location.pathname}${shown.size ? `?${shown}` : ""}`);
        params.set("page", String(targetPage));
        params.set("pageSize", "12");

        const res = await fetch(`/api/account/properties?${params.toString()}`, {
          cache: "no-store",
        });

        if (reqId !== requestCounterRef.current) return;

        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          setLoadError(
            body.message ??
              "We could not load your property portfolio right now. Please try again."
          );
          return;
        }

        const nextData = (await res.json()) as OwnerInventoryPayload;
        if (reqId !== requestCounterRef.current) return;
        setData(nextData);
      } catch {
        if (reqId !== requestCounterRef.current) return;
        setLoadError(
          "Connection interrupted while fetching your properties. Your last confirmed list remains visible."
        );
      } finally {
        if (reqId === requestCounterRef.current) {
          setLoading(false);
        }
      }
    },
    [committedQuery, status, category, city, sort]
  );

  // Debounced search against authoritative full-portfolio API
  React.useEffect(() => {
    if (!didMountSearchRef.current) {
      didMountSearchRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      const trimmed = searchInput.trim();
      setCommittedQuery(trimmed);
      void fetchInventory({ page: 1, q: trimmed });
    }, 320);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  async function executeLifecycleMutation(
    property: ManagedPropertyRowDto,
    descriptor: OwnerActionDescriptor
  ) {
    setBusyId(property.id);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/account/properties/${encodeURIComponent(property.id)}/status`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action: descriptor.action,
            expectedVersion: property.version,
          }),
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text:
            body.message ??
            "Could not update this property status. Refresh and try again.",
        });
        return;
      }

      setFeedback({
        type: "success",
        text: `Updated "${property.title}" to ${readableLabel(String(body.status)).toLowerCase()}.`,
      });
      await fetchInventory({ page: data.page });
    } catch {
      setFeedback({
        type: "error",
        text: "Network error while updating listing status. Please retry.",
      });
    } finally {
      setBusyId(null);
    }
  }

  function handleRequestLifecycleAction(
    property: ManagedPropertyRowDto,
    descriptor: OwnerActionDescriptor
  ) {
    if (descriptor.requiresConfirmation) {
      setPendingConfirm({ property, descriptor });
      return;
    }
    void executeLifecycleMutation(property, descriptor);
  }

  function handleResetFilters() {
    setSearchInput("");
    setCommittedQuery("");
    setStatus("ALL");
    setCategory("ALL");
    setCity("");
    setSort("updated_desc");
    void fetchInventory({
      page: 1,
      q: "",
      status: "ALL",
      category: "ALL",
      city: "",
      sort: "updated_desc",
    });
  }

  const counts = data.statusCounts;
  const totalPortfolioCount = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const activeCount = counts.ACTIVE ?? 0;
  const pendingReviewCount = counts.PENDING_MODERATION ?? 0;
  const attentionCount =
    (counts.CHANGES_REQUESTED ?? 0) + (counts.DRAFT ?? 0) + (counts.REJECTED ?? 0);

  const hasActiveFilters =
    status !== "ALL" ||
    category !== "ALL" ||
    Boolean(committedQuery.trim()) ||
    Boolean(city.trim()) ||
    sort !== "updated_desc";

  const activeFilterCount =
    (category !== "ALL" ? 1 : 0) +
    (city.trim() ? 1 : 0) +
    (sort !== "updated_desc" ? 1 : 0);

  const isTrueEmptyPortfolio =
    totalPortfolioCount === 0 && data.items.length === 0 && !hasActiveFilters;
  const isSinglePropertyPortfolio =
    totalPortfolioCount === 1 && data.items.length === 1 && !hasActiveFilters;

  const summaryMetrics = [
    {
      label: "Total Properties",
      value: totalPortfolioCount,
      sub: `${(counts.SOLD ?? 0) + (counts.RENTED ?? 0)} sold or rented`,
      icon: Building2,
      iconTone: "bg-slate-blue-50 text-slate-blue-700",
    },
    {
      label: "Published Live",
      value: activeCount,
      sub: `${counts.PAUSED ?? 0} paused`,
      icon: CheckCircle2,
      iconTone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Under Review",
      value: pendingReviewCount,
      sub: "Awaiting moderation",
      icon: Clock3,
      iconTone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Needs Attention",
      value: attentionCount,
      sub: `${counts.CHANGES_REQUESTED ?? 0} ${(counts.CHANGES_REQUESTED ?? 0) === 1 ? "change" : "changes"} · ${counts.DRAFT ?? 0} ${(counts.DRAFT ?? 0) === 1 ? "draft" : "drafts"}`,
      icon: AlertTriangle,
      iconTone: "bg-primary/10 text-primary",
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* 1. CALM ARCHITECTURAL PAGE HEADER */}
      <header className="flex flex-col justify-between gap-4 border-b border-border/80 pb-6 sm:flex-row sm:items-end">
        <div className="max-w-2xl space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              Property Portfolio
            </p>
            {totalPortfolioCount > 0 ? (
              <Badge
                variant="outline"
                className="border-border bg-surface text-[11px] font-semibold text-foreground tabular-nums"
              >
                {totalPortfolioCount}{" "}
                {totalPortfolioCount === 1 ? "Property" : "Properties"}
              </Badge>
            ) : null}
          </div>
          <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-foreground sm:text-[32px]">
            My properties
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            Manage your listings, update details and photos, track approval progress, and control visibility.
          </p>
        </div>

        <Button
          asChild
          size="lg"
          disabled={isVerificationPending}
          className="h-12 w-full shrink-0 gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-subtle hover:bg-primary-hover sm:h-11 sm:w-auto"
        >
          <Link href="/post-property">
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>Post Property</span>
          </Link>
        </Button>
      </header>

      {/* Owner Verification Notice (Honest Owner Copy — Never Broker Agency Copy) */}
      {isVerificationPending ? (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/75 p-4 text-sm sm:flex-row sm:items-center sm:p-5">
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-800"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-foreground">
                Owner Verification Pending
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Complete your owner profile details so submitted property listings can proceed through moderation smoothly.
              </p>
            </div>
          </div>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-10 shrink-0 border-amber-300 bg-surface text-xs font-semibold sm:h-9"
          >
            <Link href="/dashboard/owner/profile">Review Owner Profile</Link>
          </Button>
        </div>
      ) : null}

      {notice}

      {/* Mutation Feedback Banner */}
      {feedback ? (
        <div
          role="status"
          className={cn(
            "flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-sm font-medium",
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
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setFeedback(null)}
            className="rounded-md p-1 opacity-75 hover:opacity-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Recoverable Load Error Banner (Never Disguised as Empty Portfolio) */}
      {loadError ? (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-destructive"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-foreground">
                Unable to refresh property inventory
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">{loadError}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => void fetchInventory({ page: data.page })}
            className="h-10 shrink-0 gap-1.5 border-border bg-surface text-xs font-semibold sm:h-9"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", loading && "animate-spin")}
              aria-hidden="true"
            />
            <span>Retry</span>
          </Button>
        </div>
      ) : null}

      {/* 2. COMPACT 4-CARD INVENTORY SUMMARY (Real Complete DB Status Totals) */}
      {!isTrueEmptyPortfolio ? (
        <section aria-label="Property inventory summary">
          <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
            {summaryMetrics.map((metric) => {
              const Icon = metric.icon;
              return (
                <Card
                  key={metric.label}
                  className="rounded-2xl border-border bg-surface shadow-subtle"
                >
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground sm:text-[13px]">
                        {metric.label}
                      </span>
                      <span
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                          metric.iconTone
                        )}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <p className="mt-2.5 font-display text-[26px] font-bold leading-none tracking-tight text-foreground tabular-nums sm:text-[30px]">
                      {metric.value.toLocaleString("en-IN")}
                    </p>
                    <p className="mt-1.5 truncate text-xs text-muted-foreground">
                      {metric.sub}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* 3. STATUS TABS + SEARCH + FILTERS + SORT + VIEW SWITCH */}
      {!isTrueEmptyPortfolio ? (
        <section
          aria-label="Filter and search properties"
          className="space-y-3.5 rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-5"
        >
          {/* Accessible Horizontally Scrollable Status Tabs */}
          <div
            role="group"
            aria-label="Filter properties by status"
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            {STATUS_TABS.filter((tab) => ALWAYS_SHOWN.has(tab.id) || (counts[tab.id] ?? 0) > 0 || status === tab.id).map((tab) => {
              const count =
                tab.id === "ALL" ? totalPortfolioCount : (counts[tab.id] ?? 0);
              const active = status === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setStatus(tab.id);
                    void fetchInventory({ page: 1, status: tab.id });
                  }}
                  className={cn(
                    "inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground shadow-subtle"
                      : "border-border bg-background/60 text-foreground/80 hover:border-primary/35 hover:bg-background"
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                      active
                        ? "bg-white/20 text-white"
                        : "bg-surface text-muted-foreground"
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search, Desktop Filter Controls, Mobile Filter Trigger & View Switch */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Search Input */}
            <div className="relative w-full lg:max-w-[340px]">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search your properties"
                aria-label="Search your properties by title, locality, city, or reference"
                className="h-11 rounded-xl border-border bg-background/50 pl-9 pr-9 text-sm sm:h-10"
              />
              {searchInput ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchInput("");
                    setCommittedQuery("");
                    void fetchInventory({ page: 1, q: "" });
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-surface hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {/* Desktop Inline Filters & Sort */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Mobile Filter Sheet Trigger */}
              <Button
                type="button"
                variant="outline"
                onClick={() => setMobileFiltersOpen(true)}
                className="h-11 flex-1 gap-2 rounded-xl border-border bg-surface text-xs font-semibold sm:h-10 sm:flex-none lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                <span>Filters &amp; Sort</span>
                {activeFilterCount > 0 ? (
                  <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                    {activeFilterCount}
                  </span>
                ) : null}
              </Button>

              {/* Desktop Category Filter */}
              <div className="hidden lg:block">
                <Select
                  value={category}
                  onValueChange={(val) => {
                    setCategory(val);
                    void fetchInventory({ page: 1, category: val });
                  }}
                >
                  <SelectTrigger
                    aria-label="Filter by category"
                    className="h-10 w-[160px] rounded-xl border-border bg-background/50 text-xs font-medium"
                  >
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORY_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Desktop Sort Selector */}
              <div className="hidden lg:block">
                <Select
                  value={sort}
                  onValueChange={(val) => {
                    setSort(val);
                    void fetchInventory({ page: 1, sort: val });
                  }}
                >
                  <SelectTrigger
                    aria-label="Sort properties"
                    className="h-10 w-[176px] rounded-xl border-border bg-background/50 text-xs font-medium"
                  >
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    {SORT_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Optional Grid vs Compact List Toggle (Omitted for single-property owners) */}
              {totalPortfolioCount > 1 ? (
                <div
                  role="group"
                  aria-label="Switch inventory layout"
                  className="inline-flex h-11 items-center rounded-xl border border-border bg-background/60 p-1 sm:h-10"
                >
                  <button
                    type="button"
                    aria-pressed={viewMode === "grid"}
                    onClick={() => setViewMode("grid")}
                    className={cn(
                      "inline-flex h-full items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors",
                      viewMode === "grid"
                        ? "bg-surface text-primary shadow-subtle"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Cards</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={viewMode === "list"}
                    onClick={() => setViewMode("list")}
                    className={cn(
                      "inline-flex h-full items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors",
                      viewMode === "list"
                        ? "bg-surface text-primary shadow-subtle"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <List className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Compact List</span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          {/* Active Filter Chips */}
          {hasActiveFilters ? (
            <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3 text-xs">
              <span className="font-medium text-muted-foreground">Active filters:</span>
              {status !== "ALL" ? (
                <button
                  type="button"
                  onClick={() => {
                    setStatus("ALL");
                    void fetchInventory({ page: 1, status: "ALL" });
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/5 px-2.5 py-1 font-medium text-primary hover:bg-primary/10"
                >
                  <span>
                    Status: {STATUS_TABS.find((t) => t.id === status)?.label ?? status}
                  </span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
              {category !== "ALL" ? (
                <button
                  type="button"
                  onClick={() => {
                    setCategory("ALL");
                    void fetchInventory({ page: 1, category: "ALL" });
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/5 px-2.5 py-1 font-medium text-primary hover:bg-primary/10"
                >
                  <span>
                    Category:{" "}
                    {CATEGORY_OPTIONS.find((c) => c.value === category)?.label ?? category}
                  </span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
              {city.trim() ? (
                <button
                  type="button"
                  onClick={() => {
                    setCity("");
                    void fetchInventory({ page: 1, city: "" });
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/5 px-2.5 py-1 font-medium text-primary hover:bg-primary/10"
                >
                  <span>City: {city.trim()}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
              {committedQuery.trim() ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setCommittedQuery("");
                    void fetchInventory({ page: 1, q: "" });
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/5 px-2.5 py-1 font-medium text-primary hover:bg-primary/10"
                >
                  <span>Search: &ldquo;{committedQuery.trim()}&rdquo;</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : null}
              <button
                type="button"
                onClick={handleResetFilters}
                className="ml-auto font-semibold text-slate-blue-700 underline-offset-4 hover:text-primary hover:underline"
              >
                Clear all
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* 4. INVENTORY DISPLAY STATES: TRUE EMPTY / FILTER EMPTY / SPOTLIGHT / GRID / COMPACT LIST */}
      <div className="relative">
        {loading ? (
          <div
            role="status"
            aria-label="Updating property list"
            className="mb-4 flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-medium text-muted-foreground shadow-subtle"
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden="true" />
            <span>Updating your property listings...</span>
          </div>
        ) : null}

        {isTrueEmptyPortfolio ? (
          <Card className="overflow-hidden rounded-2xl border-border bg-surface shadow-card">
            <CardContent className="mx-auto max-w-2xl space-y-5 px-6 py-12 text-center sm:px-10">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
                <Building2 className="h-7 w-7" aria-hidden="true" />
              </div>
              <div className="space-y-2">
                <h2 className="font-display text-2xl font-bold text-foreground">
                  Your first property starts here
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Add your property details and clear photographs to prepare your listing for review and marketplace publication.
                </p>
              </div>
              <ol className="grid grid-cols-1 gap-3 text-left text-xs sm:grid-cols-3">
                <li className="rounded-xl border border-border/80 bg-background/60 p-3.5">
                  <span className="font-display text-sm font-bold text-primary">01</span>
                  <p className="mt-1 font-semibold text-foreground">Add accurate details</p>
                  <p className="mt-0.5 text-muted-foreground">
                    Location, property specs, and expected price.
                  </p>
                </li>
                <li className="rounded-xl border border-border/80 bg-background/60 p-3.5">
                  <span className="font-display text-sm font-bold text-primary">02</span>
                  <p className="mt-1 font-semibold text-foreground">Upload bright photos</p>
                  <p className="mt-0.5 text-muted-foreground">
                    Pick a crisp cover photo and optional floor plan.
                  </p>
                </li>
                <li className="rounded-xl border border-border/80 bg-background/60 p-3.5">
                  <span className="font-display text-sm font-bold text-primary">03</span>
                  <p className="mt-1 font-semibold text-foreground">Review &amp; submit</p>
                  <p className="mt-0.5 text-muted-foreground">
                    Track transparent moderation directly here.
                  </p>
                </li>
              </ol>
              <div className="pt-2">
                <Button
                  asChild
                  size="lg"
                  className="h-12 w-full gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary-hover sm:h-11 sm:w-auto"
                >
                  <Link href="/post-property">
                    <PlusCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Post Property</span>
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : data.items.length === 0 ? (
          <Card className="rounded-2xl border-dashed border-border bg-surface shadow-subtle">
            <CardContent className="mx-auto max-w-md space-y-4 px-6 py-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background text-slate-blue-700">
                <Search className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-foreground">
                  No matching properties found
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  None of your properties match the selected status or search filters. Clear filters to view all{" "}
                  {totalPortfolioCount.toLocaleString("en-IN")} listings.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={handleResetFilters}
                className="h-10 rounded-xl border-border bg-surface text-xs font-semibold"
              >
                Clear all filters
              </Button>
            </CardContent>
          </Card>
        ) : isSinglePropertyPortfolio ? (
          <OwnerPropertyCard
            property={data.items[0]!}
            variant="spotlight"
            onLifecycleAction={handleRequestLifecycleAction}
            busy={busyId === data.items[0]!.id}
          />
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {data.items.map((item) => (
              <OwnerPropertyCard
                key={item.id}
                property={item}
                variant="grid"
                onLifecycleAction={handleRequestLifecycleAction}
                busy={busyId === item.id}
              />
            ))}
          </div>
        ) : (
          /* COMPACT OWNER LIST VIEW (Responsive rows, zero broker CRM bloat) */
          <Card className="overflow-hidden rounded-2xl border-border bg-surface shadow-subtle">
            <div className="divide-y divide-border/80">
              {data.items.map((item) => {
                const isRental =
                  item.purposeCode === "RENT" || item.purposeCode === "LEASE";
                const formattedPrice =
                  item.price > 0
                    ? `${formatIndianPrice(item.price).compactFormatted}${isRental ? " / mo" : ""}`
                    : "Price not set";
                const expiry = evaluateListingExpiry(item.expiresAt, item.status);
                const permitted = getPermittedOwnerLifecycleActions(
                  item.status,
                  item.purposeCode
                );
                const quickPrimaryAction = permitted.find(
                  (a) => a.action === "SUBMIT" || a.action === "RESUBMIT" || a.action === "RESUME"
                );

                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-background/50 lg:flex-row lg:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
                      <div className="relative h-[60px] w-[80px] shrink-0 overflow-hidden rounded-xl border border-border bg-background">
                        {item.coverImageUrl ? (
                          <Image
                            src={item.coverImageUrl}
                            alt={item.title}
                            fill
                            unoptimized={needsOriginalPhoto(item.coverImageUrl)}
                            sizes="80px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-blue-700">
                            <Building2 className="h-4 w-4" aria-hidden="true" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <PropertyStatusBadge status={item.status} />
                          {item.hasPendingRevision ? (
                            <Badge variant="warning" className="text-[10px]">
                              Revision Pending
                            </Badge>
                          ) : null}
                          <span className="text-[11px] text-muted-foreground">
                            {readableLabel(item.propertyTypeName)} · Ref {item.referenceCode} · Updated {formatUpdatedShort(item.updatedAt)}
                          </span>
                        </div>

                        <Link
                          href={`/dashboard/owner/properties/${item.id}`}
                          className="block truncate font-display text-[15px] font-semibold text-foreground hover:text-primary hover:underline"
                        >
                          {item.title}
                        </Link>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                            <span>
                              {item.locality}, {item.city}
                            </span>
                          </span>
                          <span className="font-semibold text-foreground tabular-nums">
                            {formattedPrice}
                          </span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Eye className="h-3.5 w-3.5 text-slate-blue-700" aria-hidden="true" />
                            {item.viewsTotal} views
                          </span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <MessageSquareText className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                            {item.enquiryCount} enquiries
                          </span>
                          {expiry.kind !== "none" ? (
                            <span className="text-slate-blue-700">{expiry.label}</span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Button
                        asChild
                        size="sm"
                        className="h-9 bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                      >
                        <Link href={`/dashboard/owner/properties/${item.id}`}>Manage</Link>
                      </Button>
                      <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="h-9 gap-1.5 border-border bg-surface px-3 text-xs font-medium"
                      >
                        <Link href={`/dashboard/owner/properties/${item.id}/edit`}>
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </Link>
                      </Button>
                      {quickPrimaryAction ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyId === item.id}
                          onClick={() =>
                            handleRequestLifecycleAction(item, quickPrimaryAction)
                          }
                          className="h-9 border-primary/30 bg-primary/5 px-3 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground"
                        >
                          {quickPrimaryAction.shortLabel}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}
      </div>

      {/* 5. PAGINATION (Only when multiple pages exist) */}
      {data.totalPages > 1 ? (
        <nav
          aria-label="Property inventory pagination"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-xs"
        >
          <p className="text-muted-foreground tabular-nums">
            Showing page <strong className="text-foreground">{data.page}</strong> of{" "}
            <strong className="text-foreground">{data.totalPages}</strong> (
            {data.totalCount.toLocaleString("en-IN")} matching properties)
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading || data.page <= 1}
              onClick={() => void fetchInventory({ page: data.page - 1 })}
              className="h-9 px-3 text-xs font-semibold"
            >
              Previous
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading || data.page >= data.totalPages}
              onClick={() => void fetchInventory({ page: data.page + 1 })}
              className="h-9 px-3 text-xs font-semibold"
            >
              Next
            </Button>
          </div>
        </nav>
      ) : null}

      {/* MOBILE FILTER & SORT SHEET */}
      <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
        <SheetContent
          side="bottom"
          className="property25-theme property25-owner-shell rounded-t-2xl border-t border-border bg-surface p-6"
        >
          <SheetTitle className="font-display text-lg font-bold text-foreground">
            Filter &amp; Sort Properties
          </SheetTitle>
          <SheetDescription className="mt-1 text-xs text-muted-foreground">
            Refine your property inventory by category, city, or ordering.
          </SheetDescription>

          <div className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="owner-mobile-category"
                className="text-xs font-semibold text-foreground"
              >
                Property Category
              </label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="owner-mobile-category" className="h-11 rounded-xl">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORY_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="owner-mobile-city"
                className="text-xs font-semibold text-foreground"
              >
                City
              </label>
              <Input
                id="owner-mobile-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Bengaluru, Pune, Mumbai"
                className="h-11 rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="owner-mobile-sort"
                className="text-xs font-semibold text-foreground"
              >
                Sort Order
              </label>
              <Select value={sort} onValueChange={setSort}>
                <SelectTrigger id="owner-mobile-sort" className="h-11 rounded-xl">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  handleResetFilters();
                  setMobileFiltersOpen(false);
                }}
                className="h-11 flex-1 rounded-xl text-xs font-semibold"
              >
                Reset
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setMobileFiltersOpen(false);
                  void fetchInventory({ page: 1 });
                }}
                className="h-11 flex-1 rounded-xl bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
              >
                Apply Filters
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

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
              {pendingConfirm?.descriptor.confirmTitle}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm leading-relaxed text-muted-foreground">
              {pendingConfirm?.descriptor.confirmDescription}
            </AlertDialogDescription>
            {pendingConfirm ? (
              <div className="mt-2 rounded-xl border border-border bg-background/70 px-3.5 py-2.5 text-xs">
                <p className="font-semibold text-foreground">
                  {pendingConfirm.property.title}
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  {pendingConfirm.property.locality}, {pendingConfirm.property.city}
                </p>
              </div>
            ) : null}
          </div>
          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertDialogCancel className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-foreground hover:bg-background">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!pendingConfirm) return;
                const { property, descriptor } = pendingConfirm;
                setPendingConfirm(null);
                void executeLifecycleMutation(property, descriptor);
              }}
              className={cn(
                "inline-flex h-10 items-center justify-center rounded-xl px-4 text-xs font-semibold",
                pendingConfirm?.descriptor.tone === "destructive"
                  ? "bg-destructive text-white hover:bg-destructive/90"
                  : "bg-primary text-primary-foreground hover:bg-primary-hover"
              )}
            >
              {pendingConfirm?.descriptor.confirmButtonLabel}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
