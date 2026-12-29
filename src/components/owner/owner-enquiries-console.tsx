"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Filter,
  Inbox,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquareText,
  Phone,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { OwnerEnquiryDetailPanel } from "@/components/owner/owner-enquiry-detail-panel";
import {
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppHref,
  flattenOwnerSiteVisits,
  formatIstCompact,
  getBuyerInitials,
  getOwnerEnquiryIntentLabel,
  getOwnerEnquiryStatusMeta,
  getSiteVisitStatusMeta,
  OWNER_ENQUIRY_STATUS_TABS,
  type OwnerEnquiryPropertyOption,
} from "@/components/owner/owner-enquiry-helpers";
import { OwnerRouteSkeleton } from "@/components/owner/owner-route-skeleton";
import { OwnerSiteVisitsWorkspace } from "@/components/owner/owner-site-visits-workspace";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils/cn";
import {
  DEFAULT_CRM_PORTALS_CMS_CONFIG,
  type CrmPortalsConfigPayload,
} from "@/validations/crm";

export interface OwnerEnquirySiteVisitDto {
  id: string;
  scheduledAt: string;
  requestedWindow?: string | null;
  timezone?: string;
  status: string;
  agentNotes?: string | null;
}

export interface OwnerEnquiryWorkspaceItem {
  id: string;
  leadId?: string | null;
  propertyId: string | null;
  propertyTitle: string | null;
  propertySlug: string | null;
  propertyReferenceCode: string | null;
  senderDisplayName: string;
  senderContactSummary?: string | null;
  senderEmail?: string | null;
  senderPhone?: string | null;
  preferredContactMethod?: string | null;
  preferredCallbackTime?: string | null;
  message: string;
  intent: string;
  status: string;
  source: string;
  nextFollowUpAt?: string | null;
  respondedAt: string | null;
  createdAt: string;
  siteVisits?: OwnerEnquirySiteVisitDto[];
}

export interface OwnerEnquirySummaryCounts {
  total: number;
  newCount: number;
  contactedCount: number;
  visitScheduledCount: number;
}

interface EnquiryListFilters {
  intent: string;
  sort: "newest" | "oldest";
  q: string;
  period: string;
}

const PERIOD_OPTIONS = [
  { value: "ALL", label: "Any date" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

/** Keeps the filters in the address, so opening a property and coming back does not lose them. */
function rememberFilters(params: URLSearchParams) {
  const shown = new URLSearchParams(params);
  shown.delete("page");
  shown.delete("pageSize");
  const query = shown.toString();
  window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
}

export interface OwnerEnquiriesConsoleProps {
  initialData: {
    items: OwnerEnquiryWorkspaceItem[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  properties: OwnerEnquiryPropertyOption[];
  enquiryFeatureNotice: string;
  cms?: CrmPortalsConfigPayload;
  allowOwnerFollowUps?: boolean;
  /** Optional URL-driven preselected property filter (`?propertyId=...`) */
  initialPropertyId?: string;
  /** Optional URL-driven preselected status filter (`?status=...`) */
  initialStatus?: string;
  initialIntent?: string;
  initialSort?: "newest" | "oldest";
  initialSearch?: string;
  /** Received within this many days, or "ALL". */
  initialPeriod?: string;
  /** Set when a link pointed at an enquiry this owner cannot open. */
  linkedEnquiryMissing?: boolean;
  /** Where the Site Visits tab goes. Without it the tab switches in place. */
  visitsHref?: string;
  /** Optional workspace tab (`inbox` | `visits`) */
  initialTab?: "inbox" | "visits";
  /** Optional visits view mode (`agenda` | `calendar`) */
  initialVisitsView?: "agenda" | "calendar";
  /** Optional URL-driven enquiry selection (`?enquiryId=...`) */
  initialEnquiryId?: string | null;
  /** Authoritative server-wide summary counts so multi-page owners never see partial totals */
  summaryCounts?: OwnerEnquirySummaryCounts;
  /** Optional recoverable error message (e.g., failed initial hydration) */
  initialError?: string | null;
  /** Optional loading skeleton preview flag */
  initialLoading?: boolean;
  /** Optional flag to start with desktop neutral "Select an enquiry" state */
  initialNoSelection?: boolean;
}

export function OwnerEnquiriesConsole({
  initialData,
  properties,
  enquiryFeatureNotice,
  cms = DEFAULT_CRM_PORTALS_CMS_CONFIG,
  allowOwnerFollowUps = true,
  initialPropertyId = "ALL",
  initialStatus = "ALL",
  initialIntent = "ALL",
  initialSort = "newest",
  initialSearch = "",
  initialPeriod = "ALL",
  linkedEnquiryMissing = false,
  visitsHref,
  initialTab = "inbox",
  initialVisitsView = "agenda",
  initialEnquiryId = null,
  summaryCounts,
  initialError = null,
  initialLoading = false,
  initialNoSelection = false,
}: OwnerEnquiriesConsoleProps) {
  const router = useRouter();
  const [workspaceTab, setWorkspaceTab] = React.useState<"inbox" | "visits">(initialTab);
  const [data, setData] = React.useState(initialData);
  const [propertyId, setPropertyId] = React.useState(initialPropertyId || "ALL");
  const [status, setStatus] = React.useState(initialStatus || "ALL");
  const [intentFilter, setIntentFilter] = React.useState<string>(initialIntent);
  const [sortOrder, setSortOrder] = React.useState<"newest" | "oldest">(initialSort);
  const [period, setPeriod] = React.useState<string>(initialPeriod);
  const [searchText, setSearchText] = React.useState(initialSearch);
  const [committedSearch, setCommittedSearch] = React.useState(initialSearch);

  const [selectedId, setSelectedId] = React.useState<string | null>(() => {
    if (initialNoSelection) return null;
    if (initialEnquiryId && initialData.items.some((x) => x.id === initialEnquiryId)) {
      return initialEnquiryId;
    }
    return initialData.items[0]?.id ?? null;
  });
  const [mobileDetailOpen, setMobileDetailOpen] = React.useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);

  const [loading, setLoading] = React.useState(initialLoading);
  const [actionBusy, setActionBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(initialError);

  // Prevent stale fetch responses from overwriting newer filter requests
  const requestSeqRef = React.useRef(0);

  React.useEffect(() => {
    setData(initialData);
  }, [initialData]);

  React.useEffect(() => {
    setErrorMsg(initialError);
  }, [initialError]);

  React.useEffect(() => {
    setLoading(initialLoading);
  }, [initialLoading]);

  const propertyMap = React.useMemo(() => {
    const map = new Map<string, OwnerEnquiryPropertyOption>();
    for (const prop of properties) {
      map.set(prop.id, prop);
    }
    return map;
  }, [properties]);

  const selectedPropertyOption =
    propertyId !== "ALL" ? propertyMap.get(propertyId) ?? null : null;

  const isMultiPage = data.totalPages > 1 || data.totalCount > data.items.length;

  const load = React.useCallback(
    async (nextPage = 1, nextPropId = propertyId, nextStatus = status, changes: Partial<EnquiryListFilters> = {}) => {
      const next: EnquiryListFilters = { intent: intentFilter, sort: sortOrder, q: committedSearch, period, ...changes };
      const seq = ++requestSeqRef.current;
      setLoading(true);
      setErrorMsg(null);
      try {
        const params = new URLSearchParams({
          page: String(nextPage),
          pageSize: String(data.pageSize || 20),
        });
        if (nextPropId !== "ALL") params.set("propertyId", nextPropId);
        if (nextStatus !== "ALL") params.set("status", nextStatus);
        if (next.intent !== "ALL") params.set("intent", next.intent);
        if (next.sort !== "newest") params.set("sort", next.sort);
        if (next.q) params.set("q", next.q);
        if (next.period !== "ALL") params.set("receivedWithinDays", next.period);
        rememberFilters(params);
        const res = await fetch(`/api/owner/enquiries?${params.toString()}`, {
          cache: "no-store",
        });
        if (seq !== requestSeqRef.current) return;

        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          setErrorMsg(
            typeof errBody?.message === "string"
              ? errBody.message
              : "Could not refresh your buyer enquiries right now. Please try again."
          );
          return;
        }
        const body = (await res.json()) as OwnerEnquiriesConsoleProps["initialData"];
        if (seq !== requestSeqRef.current) return;

        setData(body);
        setSelectedId((prev) => {
          if (prev && body.items.some((x) => x.id === prev)) return prev;
          return body.items[0]?.id ?? null;
        });
      } catch {
        if (seq !== requestSeqRef.current) return;
        setErrorMsg(
          "Network connection interrupted while loading enquiries. Your previously loaded records remain below."
        );
      } finally {
        if (seq === requestSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [committedSearch, data.pageSize, intentFilter, period, propertyId, sortOrder, status]
  );

  // Search runs over every enquiry on the server, not only the page on screen.
  React.useEffect(() => {
    const next = searchText.trim();
    if (next === committedSearch) return;
    const timer = window.setTimeout(() => {
      setCommittedSearch(next);
      void load(1, propertyId, status, { q: next });
    }, 320);
    return () => window.clearTimeout(timer);
  }, [committedSearch, load, propertyId, searchText, status]);

  // A link to one enquiry opens it on small screens, where the detail sits in a sheet.
  React.useEffect(() => {
    if (initialEnquiryId && !linkedEnquiryMissing && window.innerWidth < 1280) setMobileDetailOpen(true);
  }, [initialEnquiryId, linkedEnquiryMissing]);

  const runOwnerAction = React.useCallback(
    async (
      enquiryId: string,
      body: Record<string, unknown>,
      successText: string
    ): Promise<boolean> => {
      setActionBusy(true);
      setFeedback(null);
      setErrorMsg(null);
      try {
        const res = await fetch(`/api/owner/enquiries/${encodeURIComponent(enquiryId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setErrorMsg(
            typeof json?.message === "string"
              ? json.message
              : "Unable to complete this update right now. Please try again."
          );
          return false;
        }
        setFeedback(successText);
        await load(data.page, propertyId, status);
        return true;
      } catch {
        setErrorMsg(
          "Connection interrupted before confirmation. Refresh the inbox to verify the latest status before trying again."
        );
        return false;
      } finally {
        setActionBusy(false);
      }
    },
    [data.page, load, propertyId, status]
  );

  const visibleItems = data.items;

  const selectedItem = React.useMemo(() => {
    if (!selectedId) return null;
    return visibleItems.find((item) => item.id === selectedId) ?? null;
  }, [selectedId, visibleItems]);

  const allFlattenedVisits = React.useMemo(
    () => flattenOwnerSiteVisits(data.items, propertyMap),
    [data.items, propertyMap]
  );

  // Honest summary metrics: prefer authoritative server summaryCounts; otherwise exact when complete single page
  const computedMetrics = React.useMemo(() => {
    const isUnfilteredComplete =
      !isMultiPage && propertyId === "ALL" && status === "ALL";
    const total = summaryCounts?.total ?? (propertyId === "ALL" && status === "ALL" ? data.totalCount : null);
    const newCount =
      summaryCounts?.newCount ??
      (isUnfilteredComplete
        ? data.items.filter((i) => i.status === "NEW").length
        : null);
    const contactedCount =
      summaryCounts?.contactedCount ??
      (isUnfilteredComplete
        ? data.items.filter((i) => i.status === "CONTACTED").length
        : null);
    const visitScheduledCount =
      summaryCounts?.visitScheduledCount ??
      (isUnfilteredComplete
        ? data.items.filter((i) => i.status === "SITE_VISIT_SCHEDULED").length
        : null);
    const pendingVisitRequests = allFlattenedVisits.filter(
      (v) => v.meta.isPendingRequest
    ).length;

    return {
      total: total ?? data.totalCount,
      newCount,
      contactedCount,
      visitScheduledCount,
      pendingVisitRequests,
    };
  }, [
    allFlattenedVisits,
    data.items,
    data.totalCount,
    isMultiPage,
    propertyId,
    status,
    summaryCounts,
  ]);

  const hasActiveFilters =
    propertyId !== "ALL" ||
    status !== "ALL" ||
    intentFilter !== "ALL" ||
    period !== "ALL" ||
    committedSearch.length > 0 ||
    sortOrder !== "newest";

  function changePeriod(value: string) {
    setPeriod(value);
    void load(1, propertyId, status, { period: value });
  }

  function clearAllFilters() {
    setPropertyId("ALL");
    setStatus("ALL");
    setIntentFilter("ALL");
    setPeriod("ALL");
    setSearchText("");
    setCommittedSearch("");
    setSortOrder("newest");
    void load(1, "ALL", "ALL", { intent: "ALL", sort: "newest", q: "", period: "ALL" });
  }

  function handleSelectEnquiry(item: OwnerEnquiryWorkspaceItem) {
    setSelectedId(item.id);
    setFeedback(null);
    setErrorMsg(null);
    if (typeof window !== "undefined" && window.innerWidth < 1280) {
      setMobileDetailOpen(true);
    }
  }

  function handleListKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (visibleItems.length === 0) return;
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const currentIndex = visibleItems.findIndex((i) => i.id === selectedId);
    const nextIndex =
      e.key === "ArrowDown"
        ? Math.min(visibleItems.length - 1, currentIndex + 1)
        : Math.max(0, currentIndex <= 0 ? 0 : currentIndex - 1);
    const target = visibleItems[nextIndex];
    if (target) {
      setSelectedId(target.id);
    }
  }

  if (loading && data.items.length === 0 && !errorMsg) {
    return (
      <OwnerRouteSkeleton
        variant="enquiries"
        label="Loading your buyer enquiries..."
      />
    );
  }

  const isTrueFirstTimeEmpty =
    data.totalCount === 0 && !hasActiveFilters && !errorMsg;

  return (
    <div className="space-y-6">
      {/* 1. CALM ARCHITECTURAL PAGE HEADER */}
      <header className="flex flex-col justify-between gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-end">
        <div className="min-w-0 max-w-2xl space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              Property Owner Communication
            </p>
            <Badge
              variant="outline"
              className="border-border bg-surface text-[11px] font-semibold text-foreground tabular-nums"
            >
              {data.totalCount.toLocaleString("en-IN")}{" "}
              {data.totalCount === 1 ? "enquiry" : "enquiries"}
            </Badge>
          </div>
          <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-foreground sm:text-[32px]">
            {workspaceTab === "visits" ? "Site visits" : "Buyer enquiries"}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            {workspaceTab === "visits"
              ? "Review property visit requests and manage your upcoming appointments in IST."
              : "Review interest in your properties and connect directly with prospective buyers."}
          </p>
        </div>

        {/* Workspace Switcher: Enquiry Inbox vs Site Visits */}
        <div className="flex shrink-0 items-center gap-2">
          <div
            role="tablist"
            aria-label="Owner communication workspace"
            className="inline-flex rounded-xl border border-border bg-surface p-1 shadow-subtle"
          >
            <button
              type="button"
              role="tab"
              aria-selected={workspaceTab === "inbox"}
              onClick={() => setWorkspaceTab("inbox")}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors",
                workspaceTab === "inbox"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Enquiry Inbox</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={workspaceTab === "visits"}
              onClick={() => (visitsHref ? router.push(visitsHref) : setWorkspaceTab("visits"))}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors",
                workspaceTab === "visits"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Site Visits</span>
              {allFlattenedVisits.length > 0 ? (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                    workspaceTab === "visits"
                      ? "bg-white/20 text-white"
                      : "bg-primary/10 text-primary"
                  )}
                >
                  {allFlattenedVisits.length}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </header>

      {/* FEEDBACK & RECOVERABLE ERROR ALERTS */}
      {feedback ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-950"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss status message"
            className="rounded-md p-1 text-emerald-800 hover:bg-emerald-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {linkedEnquiryMissing ? (
        <p role="status" className="rounded-xl border border-border bg-surface px-4 py-3 text-sm text-muted-foreground">
          The enquiry you opened is no longer available, or it belongs to another account. Your other enquiries are below.
        </p>
      ) : null}

      {errorMsg ? (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3.5 text-xs sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5 text-destructive">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold text-foreground">Unable to complete request</p>
              <p className="mt-0.5 text-muted-foreground">{errorMsg}</p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() => void load(data.page, propertyId, status)}
            className="h-9 shrink-0 gap-1.5 rounded-lg border-border bg-surface text-xs font-semibold"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      ) : null}

      {/* WORKSPACE TAB B — SITE VISITS & SCHEDULE */}
      {workspaceTab === "visits" ? (
        <OwnerSiteVisitsWorkspace
          visits={allFlattenedVisits}
          properties={properties}
          selectedPropertyId={propertyId}
          onSelectPropertyId={(nextProp) => {
            setPropertyId(nextProp);
            void load(1, nextProp, status);
          }}
          actionBusy={actionBusy}
          actionError={errorMsg}
          onRunAction={runOwnerAction}
          onOpenEnquiry={(enqId) => {
            setSelectedId(enqId);
            setWorkspaceTab("inbox");
            if (typeof window !== "undefined" && window.innerWidth < 1280) {
              setMobileDetailOpen(true);
            }
          }}
          initialViewMode={initialVisitsView}
          isPartialPageData={isMultiPage}
        />
      ) : (
        /* WORKSPACE TAB A — BUYER ENQUIRIES INBOX */
        <div className="space-y-5">
          {/* 2. COMPACT SUMMARY METRICS (ONLY REAL AUTHORIZED DATA) */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground sm:text-[13px]">
                  Total Enquiries
                </p>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 font-display text-[26px] font-bold leading-none text-foreground tabular-nums sm:text-[30px]">
                {computedMetrics.total.toLocaleString("en-IN")}
              </p>
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                Across your owned listings
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground sm:text-[13px]">
                  New Enquiries
                </p>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Inbox className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 font-display text-[26px] font-bold leading-none text-foreground tabular-nums sm:text-[30px]">
                {computedMetrics.newCount !== null
                  ? computedMetrics.newCount.toLocaleString("en-IN")
                  : "—"}
              </p>
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                Status currently marked New
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground sm:text-[13px]">
                  Responded
                </p>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-blue-50 text-slate-blue-700">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 font-display text-[26px] font-bold leading-none text-foreground tabular-nums sm:text-[30px]">
                {computedMetrics.contactedCount !== null
                  ? computedMetrics.contactedCount.toLocaleString("en-IN")
                  : "—"}
              </p>
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                Marked responded by you
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-4 shadow-subtle sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground sm:text-[13px]">
                  Visit Scheduled
                </p>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 font-display text-[26px] font-bold leading-none text-foreground tabular-nums sm:text-[30px]">
                {computedMetrics.visitScheduledCount !== null
                  ? computedMetrics.visitScheduledCount.toLocaleString("en-IN")
                  : "—"}
              </p>
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                {computedMetrics.pendingVisitRequests > 0
                  ? `${computedMetrics.pendingVisitRequests} pending request${computedMetrics.pendingVisitRequests === 1 ? "" : "s"}`
                  : "Coordinated property visits"}
              </p>
            </div>
          </div>

          {/* 3. ACCESSIBLE STATUS TABS + PROPERTY FILTER + SEARCH TOOLBAR */}
          <div className="space-y-3 rounded-2xl border border-border bg-surface p-3.5 shadow-subtle sm:p-4">
            {/* Status Tabs (Horizontal scroll on mobile) */}
            <div
              role="tablist"
              aria-label="Filter enquiries by status"
              className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5"
            >
              {OWNER_ENQUIRY_STATUS_TABS.map((tab) => {
                const active = status === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setStatus(tab.value);
                      void load(1, propertyId, tab.value);
                    }}
                    className={cn(
                      "h-9 shrink-0 rounded-xl px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "bg-primary text-primary-foreground shadow-subtle"
                        : "bg-background text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Search + Property Filter + Sort Toolbar */}
            <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center">
              {/* Compact Search Input */}
              <div className="relative w-full xl:w-[270px] xl:shrink-0">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search enquiries"
                  aria-label="Search enquiries"
                  className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-8 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-10"
                />
                {searchText ? (
                  <button
                    type="button"
                    aria-label="Clear search text"
                    onClick={() => setSearchText("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              {/* Desktop / Tablet Filters */}
              <div className="hidden min-w-0 flex-1 flex-wrap items-center gap-2 sm:flex">
                <select
                  aria-label="Filter by property"
                  value={propertyId}
                  onChange={(e) => {
                    setPropertyId(e.target.value);
                    void load(1, e.target.value, status);
                  }}
                  className="h-10 min-w-[180px] flex-1 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="ALL">All Properties ({properties.length})</option>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                      {p.locality ? ` · ${p.locality}` : ""}
                      {typeof p.enquiryCount === "number" ? ` (${p.enquiryCount})` : ""}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by enquiry type"
                  value={intentFilter}
                  onChange={(e) => {
                    setIntentFilter(e.target.value);
                    void load(1, propertyId, status, { intent: e.target.value });
                  }}
                  className="h-10 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="ALL">All enquiry types</option>
                  <option value="BUY_ENQUIRY">Purchase enquiry</option>
                  <option value="RENT_ENQUIRY">Rental enquiry</option>
                  <option value="SITE_VISIT_REQUEST">Site visit request</option>
                  <option value="CALLBACK_REQUEST">Callback request</option>
                  <option value="BROCHURE_REQUEST">Details request</option>
                </select>

                <select
                  aria-label="Filter by date received"
                  value={period}
                  onChange={(e) => changePeriod(e.target.value)}
                  className="h-10 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {PERIOD_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>

                <select
                  aria-label="Sort enquiries"
                  value={sortOrder}
                  onChange={(e) => {
                    const sort = e.target.value as "newest" | "oldest";
                    setSortOrder(sort);
                    void load(1, propertyId, status, { sort });
                  }}
                  className="h-10 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                </select>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={loading}
                  onClick={() => void load(data.page, propertyId, status)}
                  className="h-10 gap-1.5 rounded-xl border-border bg-surface px-3 text-xs font-medium"
                >
                  {loading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>Refresh</span>
                </Button>
              </div>

              {/* Mobile Filter Sheet Trigger */}
              <div className="flex items-center gap-2 sm:hidden">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="h-11 flex-1 justify-center gap-2 rounded-xl border-border bg-background text-xs font-semibold"
                >
                  <SlidersHorizontal className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                  <span>Filter &amp; Sort</span>
                  {hasActiveFilters ? (
                    <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
                  ) : null}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={loading}
                  aria-label="Refresh enquiries"
                  onClick={() => void load(data.page, propertyId, status)}
                  className="h-11 w-11 shrink-0 rounded-xl border-border bg-background"
                >
                  <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} aria-hidden="true" />
                </Button>
              </div>
            </div>

            {/* Active filters */}
            {hasActiveFilters ? (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedPropertyOption ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/5 px-2.5 py-1 text-[11px] font-medium text-primary">
                      <Building2 className="h-3 w-3" aria-hidden="true" />
                      <span className="max-w-[200px] truncate">{selectedPropertyOption.title}</span>
                      <button
                        type="button"
                        aria-label="Remove property filter"
                        onClick={() => {
                          setPropertyId("ALL");
                          void load(1, "ALL", status);
                        }}
                        className="rounded-full p-0.5 hover:bg-primary/15"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ) : null}

                  {status !== "ALL" ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground">
                      <span>Status: {getOwnerEnquiryStatusMeta(status).label}</span>
                      <button
                        type="button"
                        aria-label="Remove status filter"
                        onClick={() => {
                          setStatus("ALL");
                          void load(1, propertyId, "ALL");
                        }}
                        className="rounded-full p-0.5 hover:bg-surface-muted"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ) : null}

                  {intentFilter !== "ALL" ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground">
                      <span>Type: {getOwnerEnquiryIntentLabel(intentFilter)}</span>
                      <button
                        type="button"
                        aria-label="Remove enquiry type filter"
                        onClick={() => {
                          setIntentFilter("ALL");
                          void load(1, propertyId, status, { intent: "ALL" });
                        }}
                        className="rounded-full p-0.5 hover:bg-surface-muted"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ) : null}

                  {period !== "ALL" ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground">
                      <span>{PERIOD_OPTIONS.find((option) => option.value === period)?.label}</span>
                      <button type="button" aria-label="Remove date filter" onClick={() => changePeriod("ALL")} className="rounded-full p-0.5 hover:bg-surface-muted">
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ) : null}

                  {committedSearch ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground">
                      <span>Search: &ldquo;{committedSearch}&rdquo;</span>
                      <button type="button" aria-label="Clear search" onClick={() => setSearchText("")} className="rounded-full p-0.5 hover:bg-surface-muted">
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ) : null}
                </div>

                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Clear all
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* 4. MAIN INBOX WORKSPACE (EMPTY STATES OR 2-PANEL SPLIT INBOX) */}
          {isTrueFirstTimeEmpty ? (
            /* FIRST-TIME OWNER EMPTY STATE */
            <div className="rounded-2xl border border-border bg-surface px-6 py-12 text-center shadow-subtle">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background text-slate-blue-700">
                <MessageSquareText className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-lg font-bold text-foreground">
                No buyer enquiries yet
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
                Enquiries for your properties will appear here when prospective buyers contact you through Property25.
              </p>
              {enquiryFeatureNotice && !enquiryFeatureNotice.includes("Prompt 13") ? (
                <p className="mx-auto mt-2 max-w-md text-xs text-muted-foreground">
                  {enquiryFeatureNotice}
                </p>
              ) : null}
              <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                <Button
                  asChild
                  className="h-10 rounded-xl bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                >
                  <Link href="/dashboard/owner/properties">View My Properties</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-10 rounded-xl border-border bg-surface px-5 text-xs font-semibold"
                >
                  <Link href="/post-property">Post Property</Link>
                </Button>
              </div>
            </div>
          ) : visibleItems.length === 0 ? (
            /* FILTERED EMPTY STATE */
            <div className="rounded-2xl border border-border bg-surface px-6 py-10 text-center shadow-subtle">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background text-slate-blue-700">
                <Filter className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-3 font-display text-base font-bold text-foreground">
                No enquiries match your filters
              </h2>
              <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
                {selectedPropertyOption
                  ? `No enquiries matched for "${selectedPropertyOption.title}" with the current status or search filter.`
                  : "Try adjusting your status tab, property selection, or search query."}
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={clearAllFilters}
                className="mt-4 h-10 rounded-xl"
              >
                Clear all filters
              </Button>
            </div>
          ) : (
            /* 2-PANEL RESPONSIVE SPLIT INBOX (DESKTOP xl+ 368px + FLEX; TABLET/MOBILE FULL-WIDTH LIST + ACCESSIBLE SHEET) */
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(320px,368px)_minmax(0,1fr)] xl:items-start">
              {/* LEFT PANEL — ENQUIRY LIST */}
              <div
                aria-label="Buyer enquiries list"
                onKeyDown={handleListKeyDown}
                className="min-w-0 overflow-hidden rounded-2xl border border-border bg-surface shadow-subtle"
              >
                <div className="flex items-center justify-between border-b border-border/80 px-4 py-3">
                  <p className="text-xs font-semibold text-foreground tabular-nums">
                    Showing {visibleItems.length} of {data.totalCount}
                  </p>
                  <span className="text-[11px] text-muted-foreground">
                    {cms.ownerHeading ? "Direct enquiries" : "Inbox"}
                  </span>
                </div>

                <div className="divide-y divide-border/80 xl:max-h-[760px] xl:overflow-y-auto">
                  {visibleItems.map((item) => {
                    const isSelected = selectedItem?.id === item.id;
                    const sMeta = getOwnerEnquiryStatusMeta(item.status);
                    const latestVisit = item.siteVisits?.[0] ?? null;
                    const latestVisitMeta = latestVisit
                      ? getSiteVisitStatusMeta(latestVisit.status)
                      : null;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-current={isSelected ? "true" : undefined}
                        onClick={() => handleSelectEnquiry(item)}
                        className={cn(
                          "group relative flex w-full items-start gap-3 p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                          isSelected
                            ? "bg-primary/[0.045]"
                            : "bg-surface hover:bg-background/70"
                        )}
                      >
                        {/* Active left accent indicator */}
                        {isSelected ? (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-2.5 left-0 w-1 rounded-r-full bg-primary"
                          />
                        ) : null}

                        {/* Buyer Initials Avatar */}
                        <div
                          aria-hidden="true"
                          className={cn(
                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-xs font-bold",
                            item.status === "NEW"
                              ? "border-primary/30 bg-primary/10 text-primary"
                              : "border-slate-blue-200 bg-slate-blue-50 text-slate-blue-700"
                          )}
                        >
                          {getBuyerInitials(item.senderDisplayName)}
                        </div>

                        {/* Scannable Row Body (NO private phone/email in list!) */}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <span className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                              {item.senderDisplayName}
                            </span>
                            <time className="shrink-0 whitespace-nowrap text-[11px] text-muted-foreground tabular-nums">
                              {formatIstCompact(item.createdAt).split(",")[0]}
                            </time>
                          </div>

                          {item.propertyTitle ? (
                            <p className="truncate text-xs font-medium text-slate-blue-700">
                              {item.propertyTitle}
                            </p>
                          ) : null}

                          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                            {item.message}
                          </p>

                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <Badge
                              variant="outline"
                              className={cn(
                                "gap-1 px-2 py-0 text-[10px] font-semibold",
                                sMeta.badgeClass
                              )}
                            >
                              <span
                                aria-hidden="true"
                                className={cn("h-1.5 w-1.5 rounded-full", sMeta.dotClass)}
                              />
                              {sMeta.shortLabel}
                            </Badge>

                            {latestVisit && latestVisitMeta ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-medium text-slate-blue-700">
                                <CalendarClock className="h-2.5 w-2.5 text-primary" aria-hidden="true" />
                                {latestVisitMeta.label}
                              </span>
                            ) : null}

                            {item.nextFollowUpAt ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
                                <Clock3 className="h-2.5 w-2.5 text-slate-blue-700" aria-hidden="true" />
                                Reminder
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Pagination Bar */}
                {data.totalPages > 1 ? (
                  <div className="flex items-center justify-between border-t border-border/80 bg-background/50 px-4 py-2.5 text-xs">
                    <span className="text-muted-foreground tabular-nums">
                      Page {data.page} of {data.totalPages}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={loading || data.page <= 1}
                        onClick={() => void load(data.page - 1, propertyId, status)}
                        className="h-8 gap-1 rounded-lg px-2.5 text-xs"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Prev</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={loading || data.page >= data.totalPages}
                        onClick={() => void load(data.page + 1, propertyId, status)}
                        className="h-8 gap-1 rounded-lg px-2.5 text-xs"
                      >
                        <span>Next</span>
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>

              {/* RIGHT PANEL — DESKTOP ENQUIRY DETAILS OR NEUTRAL UNSELECTED STATE */}
              <div className="hidden min-w-0 xl:block">
                {selectedItem ? (
                  <OwnerEnquiryDetailPanel
                    enquiry={selectedItem}
                    property={
                      selectedItem.propertyId
                        ? propertyMap.get(selectedItem.propertyId) ?? null
                        : null
                    }
                    allowOwnerFollowUps={allowOwnerFollowUps}
                    actionBusy={actionBusy}
                    onRunAction={runOwnerAction}
                  />
                ) : (
                  <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-border bg-surface p-10 text-center shadow-subtle">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background text-slate-blue-700">
                      <MessageSquareText className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h2 className="mt-4 font-display text-lg font-bold text-foreground">
                      Select an enquiry
                    </h2>
                    <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
                      Choose an enquiry from the list to view the buyer&apos;s message, related property details, and site visit requests.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MOBILE / TABLET FULL-SCREEN ENQUIRY DETAIL SHEET */}
      <Sheet open={mobileDetailOpen && Boolean(selectedItem)} onOpenChange={setMobileDetailOpen}>
        <SheetContent
          side="right"
          closeLabel="Close enquiry details"
          className="property25-theme property25-owner-shell flex h-full w-full max-w-full flex-col gap-0 overflow-hidden bg-background p-0 sm:max-w-xl"
        >
          {selectedItem ? (
            <>
              <div className="flex items-center gap-2 border-b border-border bg-surface px-4 py-3 pr-14">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setMobileDetailOpen(false)}
                  className="h-10 gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-slate-blue-700"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Enquiries</span>
                </Button>
                <div className="min-w-0 flex-1">
                  <SheetTitle className="truncate font-display text-sm font-bold text-foreground">
                    {selectedItem.senderDisplayName}
                  </SheetTitle>
                  <SheetDescription className="truncate text-[11px] text-muted-foreground">
                    {selectedItem.propertyTitle ?? "Property enquiry"}
                  </SheetDescription>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-4">
                <OwnerEnquiryDetailPanel
                  enquiry={selectedItem}
                  property={
                    selectedItem.propertyId
                      ? propertyMap.get(selectedItem.propertyId) ?? null
                      : null
                  }
                  allowOwnerFollowUps={allowOwnerFollowUps}
                  actionBusy={actionBusy}
                  onRunAction={runOwnerAction}
                  onNavigate={() => setMobileDetailOpen(false)}
                  inSheet
                />
              </div>

              {/* Sticky Mobile Communication Bar (Only when direct contact is authorized) */}
              {(selectedItem.senderPhone || selectedItem.senderEmail) ? (
                <div className="border-t border-border bg-surface px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                  <div className="flex items-center gap-2">
                    {buildTelHref(selectedItem.senderPhone) ? (
                      <Button
                        asChild
                        className="h-12 flex-1 gap-1.5 rounded-xl bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                      >
                        <a href={buildTelHref(selectedItem.senderPhone)!}>
                          <Phone className="h-4 w-4" aria-hidden="true" />
                          <span>Call</span>
                        </a>
                      </Button>
                    ) : null}

                    {buildWhatsAppHref(selectedItem.senderPhone) ? (
                      <Button
                        asChild
                        variant="outline"
                        className="h-12 flex-1 gap-1.5 rounded-xl border-border bg-surface text-xs font-semibold text-foreground"
                      >
                        <a
                          href={buildWhatsAppHref(selectedItem.senderPhone)!}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                          <span>WhatsApp</span>
                        </a>
                      </Button>
                    ) : null}

                    {buildMailtoHref(
                      selectedItem.senderEmail,
                      selectedItem.propertyTitle,
                      selectedItem.senderDisplayName
                    ) ? (
                      <Button
                        asChild
                        variant="outline"
                        className="h-12 flex-1 gap-1.5 rounded-xl border-border bg-surface text-xs font-semibold text-foreground"
                      >
                        <a
                          href={
                            buildMailtoHref(
                              selectedItem.senderEmail,
                              selectedItem.propertyTitle,
                              selectedItem.senderDisplayName
                            )!
                          }
                        >
                          <Mail className="h-4 w-4 text-slate-blue-700" aria-hidden="true" />
                          <span>Email</span>
                        </a>
                      </Button>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      {/* MOBILE FILTER SHEET */}
      <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
        <SheetContent
          side="bottom"
          closeLabel="Close enquiry filters"
          className="property25-theme property25-owner-shell rounded-t-2xl border-t border-border bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
        >
          <SheetHeader className="pb-4">
            <SheetTitle className="font-display text-lg text-foreground">
              Filter &amp; sort enquiries
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              Narrow your buyer enquiries by property, type, or chronological order.
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-4">
            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-foreground">Property</span>
              <select
                value={propertyId}
                onChange={(e) => {
                  setPropertyId(e.target.value);
                  void load(1, e.target.value, status);
                }}
                className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
              >
                <option value="ALL">All Properties ({properties.length})</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-foreground">Enquiry type</span>
              <select
                value={intentFilter}
                onChange={(e) => {
                    setIntentFilter(e.target.value);
                    void load(1, propertyId, status, { intent: e.target.value });
                  }}
                className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
              >
                <option value="ALL">All enquiry types</option>
                <option value="BUY_ENQUIRY">Purchase enquiry</option>
                <option value="RENT_ENQUIRY">Rental enquiry</option>
                <option value="SITE_VISIT_REQUEST">Site visit request</option>
                <option value="CALLBACK_REQUEST">Callback request</option>
                <option value="BROCHURE_REQUEST">Details request</option>
              </select>
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-foreground">Date received</span>
              <select
                value={period}
                onChange={(e) => changePeriod(e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
              >
                {PERIOD_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-foreground">Sort order</span>
              <select
                value={sortOrder}
                onChange={(e) => {
                    const sort = e.target.value as "newest" | "oldest";
                    setSortOrder(sort);
                    void load(1, propertyId, status, { sort });
                  }}
                className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </label>

            <div className="flex gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  clearAllFilters();
                  setMobileFiltersOpen(false);
                }}
                className="h-11 flex-1 rounded-xl"
              >
                Clear all
              </Button>
              <Button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="h-11 flex-1 rounded-xl bg-primary text-primary-foreground hover:bg-primary-hover"
              >
                Apply Filters
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
